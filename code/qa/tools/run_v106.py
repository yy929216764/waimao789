"""V1.0.6 / R1.0.6 executor for the authoritative waimao789 schema.

Landed at ``code/qa/tools/run_v106.py`` as a shared QA/BE runner (PM V3.36 4).
Target DB is the single authoritative ``waimao789`` schema (PM V3.35 2); this
tool refuses to run against any other schema name.

Modes
  split-check  offline, no DB needed: prove statement segmentation + ordering
  preflight    run step 0 only (read-only) and apply the script's own gate
  apply        run steps 1-5 in order, capture the step 3 / step 5 outputs;
               requires --confirm-apply AND re-adjudicates step 0 read-only
               before any write, so a non-portal.* duplicate group stops the
               run before the backup table is created or any DELETE is issued
               (PM V3.43 guard)
  verify       re-run the read-only checks (safe to run repeatedly)
  rollback     run R1.0.6 (drop index -> restore backup rows -> drop backup table); requires --yes

Credentials are read from ``.local-creds/db.env`` (gitignored at .gitignore:63)
and are never printed. Search order: ``--env PATH``, then ``./<.local-creds/db.env>``
(session working dir root, per PM V3.36 1), then ``<repo root>/.local-creds/db.env``.

Required keys in that file::

    DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME
"""

import argparse
import io
import os
import re
import sys

try:  # Windows consoles default to GBK; step outputs must stay byte-faithful.
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")
except Exception:
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SQL_DIR_DEFAULT = os.path.join(REPO_ROOT, "code", "ruoyi-ai", "docs", "script", "sql", "portal")
V106 = "V1.0.6__sys_config_key_unique.sql"
R106 = "R1.0.6__sys_config_key_unique_rollback.sql"
AUTHORITATIVE_DB = "waimao789"

V106_ORDER = [
    "step0_duplist",
    "step1_backup_ddl", "step1_backup_rows",
    "step2_dedupe",
    "step3_residual",
    "step4_set_dup", "step4_set_hasidx", "step4_set_ddl",
    "step4_prepare", "step4_execute", "step4_deallocate", "step4_result_msg",
    "step5_residual_count", "step5_index_cols",
]
READONLY_ROLES = {"step0_duplist", "step3_residual", "step4_result_msg",
                  "step5_residual_count", "step5_index_cols"}


class Blocked(Exception):
    """A precondition failed; nothing was mutated."""


# --------------------------------------------------------------------------- #
# credentials
# --------------------------------------------------------------------------- #

def env_candidates(cli_path):
    out = []
    if cli_path:
        out.append(os.path.abspath(cli_path))
    out.append(os.path.abspath(os.path.join(os.getcwd(), ".local-creds", "db.env")))
    out.append(os.path.abspath(os.path.join(REPO_ROOT, ".local-creds", "db.env")))
    return out


def load_env(cli_path):
    tried = env_candidates(cli_path)
    path = next((p for p in tried if os.path.exists(p)), None)
    if path is None:
        raise Blocked("未找到凭据文件。已尝试：\n  " + "\n  ".join(tried)
                      + "\n请按 PM V3.36 ① 把账号写入本会话工作目录根下的 .local-creds/db.env。")
    cfg = {}
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            cfg[k.strip()] = v.strip().strip('"').strip("'")
    for key in ("DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"):
        if not cfg.get(key):
            raise Blocked("%s 缺少 %s" % (path, key))
    if cfg["DB_NAME"] != AUTHORITATIVE_DB:
        raise Blocked("PM V3.35 ② 裁定唯一权威业务库为 %s，收到的是 %r，拒绝执行。"
                      % (AUTHORITATIVE_DB, cfg["DB_NAME"]))
    print("env file: %s (credentials not echoed)" % path)
    return cfg


def connect(cfg):
    try:
        import pymysql
    except ImportError:
        raise Blocked("缺少 pymysql。Windows 可用：python -m pip install --target .local-deps pymysql cryptography")
    try:
        return pymysql.connect(
            host=cfg["DB_HOST"], port=int(cfg.get("DB_PORT", "3306")),
            user=cfg["DB_USER"], password=cfg["DB_PASSWORD"],
            database=cfg["DB_NAME"], charset="utf8mb4", autocommit=False,
            connect_timeout=10,
        )
    except Exception as exc:
        msg = str(exc)
        if "cryptography" in msg:
            raise Blocked("MySQL 8 的 caching_sha2_password 需要 cryptography 包才能完成认证握手。"
                          "请先安装：python -m pip install --target .local-deps cryptography")
        raise Blocked("连接失败：%s: %s" % (type(exc).__name__, msg[:240]))


# --------------------------------------------------------------------------- #
# SQL parsing
# --------------------------------------------------------------------------- #

def split_statements(text):
    """Quote-aware split on ';', dropping -- and block comments."""
    out, buf, in_str, i = [], [], False, 0
    while i < len(text):
        if not in_str and text[i:i + 2] == "--":
            j = text.find("\n", i)
            i = len(text) if j < 0 else j
            continue
        if not in_str and text[i:i + 2] == "/*":
            j = text.find("*/", i)
            i = len(text) if j < 0 else j + 2
            continue
        ch = text[i]
        if in_str:
            if ch == "\\":
                buf.append(text[i:i + 2])
                i += 2
                continue
            if ch == "'":
                in_str = False
            buf.append(ch)
        elif ch == "'":
            in_str = True
            buf.append(ch)
        elif ch == ";":
            stmt = "".join(buf).strip()
            if stmt:
                out.append(stmt)
            buf = []
        else:
            buf.append(ch)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        out.append(tail)
    return out


def norm(stmt):
    return re.sub(r"\s+", " ", stmt).upper()


def classify_v106(stmt):
    s = norm(stmt)
    if s.startswith("SELECT 'V1.0.6") and " AS STEP" in s:
        return "step0_duplist" if "GROUP_CONCAT" in s else "step3_residual"
    if s.startswith("CREATE TABLE"):
        return "step1_backup_ddl"
    if s.startswith("INSERT INTO SYS_CONFIG_DUPBAK"):
        return "step1_backup_rows"
    if s.startswith("DELETE"):
        return "step2_dedupe"
    if s.startswith("SET @DUP"):
        return "step4_set_dup"
    if s.startswith("SET @HAS_IDX"):
        return "step4_set_hasidx"
    if s.startswith("SET @DDL"):
        return "step4_set_ddl"
    if s.startswith("PREPARE"):
        return "step4_prepare"
    if s.startswith("EXECUTE"):
        return "step4_execute"
    if s.startswith("DEALLOCATE"):
        return "step4_deallocate"
    if " AS V106_RESULT" in s:
        return "step4_result_msg"
    if "RESIDUAL_DUP_GROUPS" in s:
        return "step5_residual_count"
    if "SEQ_IN_INDEX" in s:
        return "step5_index_cols"
    return "unknown"


def classify_r106(stmt, counters):
    s = norm(stmt)
    if s.startswith("SET @HAS_IDX"):
        return "rb_set_hasidx"
    if s.startswith("SET @DDL"):
        return "rb_set_ddl"
    if s.startswith("SET @HAS_BAK"):
        return "rb_set_hasbak"
    if s.startswith("SET @DML"):
        return "rb_set_dml"
    if s.startswith("PREPARE"):
        counters["p"] = counters.get("p", 0) + 1
        return "rb_prepare_%d" % counters["p"]
    if s.startswith("EXECUTE"):
        counters["e"] = counters.get("e", 0) + 1
        return "rb_execute_%d" % counters["e"]
    if s.startswith("DEALLOCATE"):
        counters["d"] = counters.get("d", 0) + 1
        return "rb_deallocate_%d" % counters["d"]
    if s.startswith("DROP TABLE"):
        return "rb_drop_bak"
    if " AS R106_RESULT" in s:
        return "rb_result_msg"
    if " AS SYS_CONFIG_ROWS" in s:
        return "rb_row_count"
    return "unknown"


def read_script(sql_dir, name):
    path = os.path.join(sql_dir, name)
    if not os.path.exists(path):
        raise Blocked("找不到脚本 %s" % path)
    with open(path, "r", encoding="utf-8") as fh:
        return fh.read()


def plan_v106(sql_dir):
    roles = [(classify_v106(s), s) for s in split_statements(read_script(sql_dir, V106))]
    got = [r for r, _ in roles]
    if got != V106_ORDER:
        raise Blocked("V1.0.6 语句结构与我核验过的版本不一致，拒绝执行（防止把 DELETE 当只读输出）。\n  got=%s" % got)
    return roles


def plan_r106(sql_dir):
    counters = {}
    roles = [(classify_r106(s, counters), s) for s in split_statements(read_script(sql_dir, R106))]
    expected = ["rb_set_hasidx", "rb_set_ddl", "rb_prepare_1", "rb_execute_1", "rb_deallocate_1",
                "rb_set_hasbak", "rb_set_dml", "rb_prepare_2", "rb_execute_2", "rb_deallocate_2",
                "rb_drop_bak", "rb_result_msg", "rb_row_count"]
    got = [r for r, _ in roles]
    if got != expected:
        raise Blocked("R1.0.6 语句结构不一致，拒绝执行。\n  got=%s" % got)
    return roles


def run(cur, sql):
    cur.execute(sql)
    cols = [d[0] for d in cur.description] if cur.description else []
    rows = cur.fetchall() if cur.description else []
    return cols, rows


def show(tag, cols, rows):
    print("<<%s>> cols=%s rows=%d" % (tag, cols, len(rows)))
    for r in rows:
        print("   ", r)


# --------------------------------------------------------------------------- #
# modes
# --------------------------------------------------------------------------- #

def mode_split_check(sql_dir):
    v = [classify_v106(s) for s in split_statements(read_script(sql_dir, V106))]
    print("V1.0.6 -> %d statements, matches expected order: %s" % (len(v), v == V106_ORDER))
    for i, r in enumerate(v, 1):
        print("  %2d  %s" % (i, r))
    r = [c for c, _ in plan_r106(sql_dir)]
    print("R1.0.6 -> %d statements, matches expected order: %s" % (len(r), True))
    print("  %s" % r)
    return 0


def mode_preflight(cfg, sql_dir):
    roles = dict(plan_v106(sql_dir))
    conn = connect(cfg)
    try:
        cols, rows = run(conn.cursor(), roles["step0_duplist"])
        show("第 0 步 执行前重复键清单", cols, rows)
        non_portal = [x for x in rows if not str(x[2] or "").startswith("portal.")]
        print("\n重复键组数=%d；其中非 portal.* 基线键组数=%d" % (len(rows), len(non_portal)))
        if non_portal:
            print("GATE=STOP 脚本头「执行前必读」：清单出现非 portal.* 的基线键时，"
                  "先回报 PM 再决定是否去重。本次不进入写入阶段。")
            for x in non_portal:
                print("   tenant=%s key=%s cnt=%s ids=%s" % (x[1], x[2], x[3], x[4]))
            return 2
        print("GATE=PASS 全部重复键均为 portal.*（或无重复），可执行 apply。")
        return 0
    finally:
        conn.close()


def _adjudicate_step0(cur, sql):
    """Run the read-only step 0 and return (rows, offenders).

    offenders = duplicate groups whose config_key is NOT portal.*, which per the
    script header must be reported to PM before any de-duplication is allowed.
    """
    cols, rows = run(cur, sql)
    show("第 0 步 执行前重复键清单", cols, rows)
    return rows, [r for r in rows if not str(r[2] or "").startswith("portal.")]


def mode_apply(cfg, sql_dir, confirm):
    roles = plan_v106(sql_dir)

    # --- gate 1: explicit confirmation, because step 2 issues DELETE on sys_config
    if not confirm:
        raise Blocked(
            "apply 的第 1 步建备份表、第 2 步对 sys_config 执行 DELETE 去重，属不可逆写入。"
            "需带 --confirm-apply 显式二次确认（PM V3.43⑥）。"
            "先跑 `preflight` 拿第 0 步清单交 PM 判读，再带确认位执行。")

    conn = connect(cfg)
    try:
        cur = conn.cursor()

        # --- gate 2: judge step 0 BEFORE touching anything, never after the DELETE
        print("----- 前置判读（只读，未写入）-----")
        rows, offenders = _adjudicate_step0(cur, dict(roles)["step0_duplist"])
        if offenders:
            print("GATE=STOP 第 0 步出现非 portal.* 的基线键重复组：%d 组。" % len(offenders))
            for x in offenders:
                print("   tenant=%s key=%s cnt=%s ids=%s" % (x[1], x[2], x[3], x[4]))
            raise Blocked("脚本头「执行前必读」规定：此情形须先回报 PM 再决定是否去重。"
                          "本次未建备份表、未执行 DELETE。")
        print("GATE=PASS 重复组共 %d，全部为 portal.* 或无重复，允许进入写入。" % len(rows))

        phase = None
        for role, sql in roles:
            if role == "step0_duplist":
                continue  # already evaluated above
            p = role.split("_")[0]
            if p != phase:
                phase = p
                print("\n----- %s -----" % (p.replace("step", "第 ") + " 步"))
            cols, rows = run(cur, sql)
            if role in READONLY_ROLES:
                show(role, cols, rows)
            if role in ("step1_backup_rows", "step2_dedupe", "step4_execute"):
                conn.commit()
        conn.commit()
        print("\nV1.0.6 apply 完成。按 portal/README:36，sys_config_dupbak_v106 保留至验收通过再删。")
        return 0
    except Blocked as b:
        conn.rollback()
        print("BLOCKED: %s" % b)
        return 3
    except Exception as exc:
        conn.rollback()
        print("FAILED: %s: %s" % (type(exc).__name__, str(exc)[:300]))
        print("未提交阶段已回滚；第 1/2 步若已提交可原样重跑（脚本幂等），或执行 rollback。")
        return 1
    finally:
        conn.close()


def mode_verify(cfg, sql_dir):
    roles = dict(plan_v106(sql_dir))
    conn = connect(cfg)
    try:
        cur = conn.cursor()
        for role in ("step0_duplist", "step3_residual", "step5_residual_count", "step5_index_cols"):
            cols, rows = run(cur, roles[role])
            show(role, cols, rows)
        return 0
    finally:
        conn.close()


def mode_rollback(cfg, sql_dir):
    roles = plan_r106(sql_dir)
    conn = connect(cfg)
    try:
        cur = conn.cursor()
        for role, sql in roles:
            cols, rows = run(cur, sql)
            if role in ("rb_result_msg", "rb_row_count"):
                show(role, cols, rows)
            if role in ("rb_execute_1", "rb_execute_2", "rb_drop_bak"):
                conn.commit()
        conn.commit()
        print("R1.0.6 rollback 完成（先删索引 → 恢复备份行 → 删备份表）。")
        return 0
    except Exception as exc:
        conn.rollback()
        print("FAILED: %s: %s" % (type(exc).__name__, str(exc)[:300]))
        return 1
    finally:
        conn.close()


def main():
    ap = argparse.ArgumentParser(description="V1.0.6 / R1.0.6 executor (waimao789)")
    ap.add_argument("mode", choices=["split-check", "preflight", "apply", "verify", "rollback"],
                    nargs="?", default="split-check")
    ap.add_argument("--env", help="path to db.env (default: ./.local-creds/db.env, then <repo root>/.local-creds/db.env)")
    ap.add_argument("--sql-dir", default=SQL_DIR_DEFAULT, help="directory holding the portal SQL scripts")
    ap.add_argument("--yes", action="store_true",
                    help="explicit confirmation, required by 'rollback' (drops the unique index; PM V3.42 suggestion)")
    ap.add_argument("--confirm-apply", action="store_true", dest="confirm_apply",
                    help="explicit confirmation, required by 'apply' (step 2 DELETEs sys_config rows; PM V3.43 guard)")
    args = ap.parse_args()

    try:
        if args.mode == "split-check":
            return mode_split_check(args.sql_dir)
        if args.mode == "rollback" and not args.yes:
            print("BLOCKED: rollback 会删除 uk_config_key_tenant 唯一索引，需显式 --yes 二次确认（V3.42 建议）")
            return 3
        cfg = load_env(args.env)
        if args.mode == "apply":
            return mode_apply(cfg, args.sql_dir, args.confirm_apply)
        return {"preflight": mode_preflight, "verify": mode_verify,
                "rollback": mode_rollback}[args.mode](cfg, args.sql_dir)
    except Blocked as b:
        print("BLOCKED: %s" % b)
        return 3


if __name__ == "__main__":
    sys.exit(main())
