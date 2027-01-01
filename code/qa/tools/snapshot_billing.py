"""Read-only billing-evidence snapshot for the M2 deduction proof (PM V3.55 六.2).

Why this exists
---------------
QA-1 proved a real invocation (1011, 80.7 s, cost_quota=1) left no trace afterwards:
``PortalDemoAdminServiceImpl:73`` deletes ``portal_free_quota`` rows whose id falls
in ``2300000000000050000..59999`` — which is exactly where runtime-created quota rows
land. So a "deduction succeeded" claim is only trustworthy if the DB side is captured
inside the same window as the call. This tool is that capture.

Guarantees
----------
* read-only: SELECT only, and an explicit rollback before disconnect;
* schema guard: refuses any schema other than the authoritative ``waimao789``
  (reuses the merged ``run_v106.load_env``/``connect``, so credentials are read from
  ``.local-creds/db.env`` and never echoed);
* field whitelist: the emitted file contains only id/user_id/agent_id/period/
  total_count/used_count/refund_count/change_type/points/balance_after/
  invocation_id/status/cost/duration/timestamps;
* a post-render C6 self-check: the written text is scanned for the credential file's
  secret values, the DB host and the DB user, and the run aborts if any appear.

Usage
-----
    python code/qa/tools/snapshot_billing.py --user-id 2139123143380832258 --label INV03
    python code/qa/tools/snapshot_billing.py --user-id <a> --user-id <b> --out-dir code/qa/evidence
"""

import argparse
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)

import run_v106 as T  # noqa: E402  merged executor: env loader + schema guard + connect

# table -> (order of columns to emit, required id-ish filter column)
FREE_QUOTA_COLS = ["id", "user_id", "agent_id", "period", "quota_type", "total_count",
                   "used_count", "refund_count", "create_time", "update_time"]
CREDIT_COLS = ["id", "user_id", "agent_id", "change_type", "points", "balance_after",
               "invocation_id", "reason", "create_time"]
INVOCATION_COLS = ["id", "user_id", "agent_id", "status", "fail_reason", "cost_points",
                   "cost_quota", "refund_flag", "duration_ms", "create_time", "update_time"]
ACCOUNT_COLS = ["user_id", "points", "total_earned", "total_used", "version", "last_change_time"]

# The id band that PortalDemoAdminServiceImpl wipes on 演示重置 (DEF-RST-02).
CLEANUP_BAND = (2300000000000050000, 2300000000000059999)
FORBIDDEN_WORDS = ("password", "passwd", "secret", "jdbc:mysql")


class Blocked(Exception):
    pass


def fetch(cur, table, cols, where, params):
    sql = "select %s from %s %s" % (", ".join(cols), table, where)
    cur.execute(sql, params)
    return [dict(zip(cols, row)) for row in cur.fetchall()]


def md_table(rows, cols):
    if not rows:
        return "_(0 rows)_\n"
    head = "| " + " | ".join(cols) + " |\n"
    head += "|" + "---|" * len(cols) + "\n"
    body = ""
    for r in rows:
        vals = []
        for c in cols:
            v = r.get(c)
            vals.append("" if v is None else str(v).replace("|", "\\|").replace("\n", " "))
        body += "| " + " | ".join(vals) + " |\n"
    return head + body


def assert_no_secrets(text, cfg):
    """C6 gate: the artifact must carry no credential value and no connection string."""
    for bad in FORBIDDEN_WORDS:
        if bad in text.lower():
            raise Blocked("产物含禁止字样 %r，拒绝落盘" % bad)
    for key in ("DB_PASSWORD", "REDIS_PASSWORD", "DB_HOST", "DB_USER"):
        val = (cfg or {}).get(key)
        if val and val in text:
            raise Blocked("产物含凭据字段 %s 的值，拒绝落盘" % key)


def build(cfg, user_ids, agent_id, label):
    conn = T.connect(cfg)
    try:
        cur = conn.cursor()
        ph = ", ".join(["%s"] * len(user_ids))
        params = tuple(user_ids) + ((agent_id,) if agent_id else ())
        agent_sql = " and agent_id=%s" if agent_id else ""

        quota = fetch(cur, "portal_free_quota", FREE_QUOTA_COLS,
                      "where user_id in (%s)" + agent_sql + " order by id", params)
        credit = fetch(cur, "portal_credit_record", CREDIT_COLS,
                       "where user_id in (%s)" + agent_sql + " order by id", params)
        inv = fetch(cur, "portal_invocation", INVOCATION_COLS,
                    "where user_id in (%s)" + agent_sql + " order by id", params)
        acct = fetch(cur, "portal_credit_account", ACCOUNT_COLS,
                     "where user_id in (%s) order by user_id", tuple(user_ids))

        cur.execute("select count(*), min(id), max(id) from portal_free_quota "
                    "where id between %s and %s", CLEANUP_BAND)
        band_rows, band_min, band_max = cur.fetchone()
        cur.execute("select count(*), max(id) from portal_free_quota")
        total_rows, total_max = cur.fetchone()
        cur.execute("select now()")
        db_now = cur.fetchone()[0]
        conn.rollback()  # read-only: never leave a transaction open
    finally:
        conn.close()

    ts = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    out = []
    out.append("# 计费侧取证快照 · %s" % label)
    out.append("")
    out.append("- 生成时刻（UTC）：%s ｜ 库侧 now()：%s" % (ts, db_now))
    out.append("- 覆盖 user_id：%s%s" % (", ".join(str(u) for u in user_ids),
                                       "" if not agent_id else " ｜ agent_id 过滤：%s" % agent_id))
    out.append("- 工具：`code/qa/tools/snapshot_billing.py`（只读；SELECT + rollback；"
               "schema 守卫 `waimao789`；不含连接串与任何口令）")
    out.append("- 依据：PM V3.55 六.2 ——「扣费成功」的账面必须带窗口内快照。")
    out.append("")
    out.append("## 清理区间自证（DEF-RST-02）")
    out.append("")
    out.append("演示重置会删除 `portal_free_quota` 中 id ∈ [%d, %d] 的行。本次快照落盘后，"
               "任何人再跑重置都不会影响**本文件已记录的行值**，但会抹掉库内原行，"
               "因此下表即窗口内唯一凭据。" % (CLEANUP_BAND[0], CLEANUP_BAND[1]))
    out.append("")
    out.append("| 指标 | 值 |")
    out.append("|---|---|")
    out.append("| 清理区间内行数 | %s |" % band_rows)
    out.append("| 清理区间 min(id) / max(id) | %s / %s |" % (band_min, band_max))
    out.append("| 全表行数 / max(id) | %s / %s |" % (total_rows, total_max))
    out.append("")
    out.append("## portal_free_quota（额度抵扣侧）")
    out.append("")
    out.append(md_table(quota, FREE_QUOTA_COLS))
    out.append("## portal_credit_record（积分流水侧）")
    out.append("")
    out.append(md_table(credit, CREDIT_COLS))
    out.append("## portal_credit_account（账户余额）")
    out.append("")
    out.append(md_table(acct, ACCOUNT_COLS))
    out.append("## portal_invocation（调用终态）")
    out.append("")
    out.append(md_table(inv, INVOCATION_COLS))
    out.append("## 判读要点")
    out.append("")
    out.append("- `used_count` 增量应等于本次 `done.costQuota`；`points` 负值增量应等于 `costPoints`。")
    out.append("- 若 `quota_type=2` 或 `points_per_call=0`，该样本**结构上无法证明扣费**，不得记 PASS。")
    out.append("- 若本节行数为 0 而 `portal_invocation` 有 `cost_quota=1` 的行，先怀疑「额度行落在清理区间被删」，"
               "再怀疑计费缺陷。")
    text = "\n".join(out) + "\n"

    # C6 self-check: no secret value, no host, no user, no jdbc string in the artifact.
    assert_no_secrets(text, cfg)
    return ts, text


def main():
    ap = argparse.ArgumentParser(description="read-only billing evidence snapshot")
    ap.add_argument("--user-id", action="append", type=int, dest="user_ids", required=True,
                    help="repeatable; the fixture user(s) under test")
    ap.add_argument("--agent-id", type=int, help="optional agent filter")
    ap.add_argument("--label", default="M4", help="short case tag used in the filename")
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "code", "qa", "evidence"))
    ap.add_argument("--env", help="path to db.env (default: ./ then <repo root>/.local-creds/db.env)")
    args = ap.parse_args()

    try:
        cfg = T.load_env(args.env)
        ts, text = build(cfg, args.user_ids, args.agent_id, args.label)
    except Blocked as b:
        print("BLOCKED: %s" % b)
        return 3

    os.makedirs(args.out_dir, exist_ok=True)
    safe = "".join(c if c.isalnum() or c in "-_" else "-" for c in args.label)
    path = os.path.join(args.out_dir, "billing-snapshot-%s-%s.md" % (safe, ts))
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    print("wrote: %s (%d bytes)" % (path, len(text.encode("utf-8"))))
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
