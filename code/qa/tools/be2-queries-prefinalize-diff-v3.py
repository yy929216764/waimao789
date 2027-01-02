"""Pre-finalization diff v3 (read-only, no invoke, zero DB writes, zero passwords in script).
v3 per PM seq=590 yi (T rewrite, ruling-level) + zhao feiyan seq=585:
  (a) T = per-agent EFFECTIVE timeout: ext timeout_seconds in [30,600] wins,
      dirty/NULL/out-of-range falls back to portal.invoke.timeout (default 120);
      column value != effective value (PortalInvokeServiceImpl:135 @cb9faba,
      effectiveTimeoutSeconds(ctx), constants PortalConstants:157-158, intro a1dd92a);
  (b) build-segment footnote: rows before the 19:30 restart likely served by the
      pre-restart build (old global-only T); today all 10 agents ext=120 in [30,600]
      so both semantics agree, 26/500 unchanged; build attribution routed to qiao feng;
  (c) 1068-1071 attribution wording converged (no dual-record): PM seq=581 si adopted
      zhao feiyan seq=557 wu; cite ledger@f0e8f3a:145 (file-verified seq=567/585);
  (d) ledger pin advanced 1a3a5f1 -> cb9faba (R-2 + :104 citation refresh; count
      structure unchanged, verified by git diff 1a3a5f1..cb9faba).
v2 base (P1 four items, PM seq=541/550): ledger side PARSES the ledger file (no
hardcoded EXPECTED); per-row user_id/request_no/client_ip/fail_reason/cost_quota/
cost_points; artifact destined for code/qa/evidence/ (PM pushes); credentials from
local properties; explicit column-type normalization; columns: header per segment.
Verdict order: T0 named -> T1 duration band -> T2 token formula (NULL precondition) -> T3 -> fallback-high.
Ledger copy integrity: git blob sha1 must equal LEDGER_BLOB or ABORT."""
import hashlib
import os
import re
import sys

import pymysql

HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.path.join(HERE, "ledger-cb9faba.md")
LEDGER_COMMIT = "cb9faba1866c18ad7fad492222c0d2c0fa514610"
LEDGER_BLOB = "7feaed2585dc67ece559b4c2d62804e725769b59"
T_MIN, T_MAX = 30, 600          # PortalConstants:157-158 @cb9faba
GLOBAL_TIMEOUT_DEFAULT = 120    # portal.invoke.timeout default

# ---------- ledger integrity gate ----------
raw = open(LEDGER, "rb").read()
blob_sha1 = hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest()
if blob_sha1 != LEDGER_BLOB:
    sys.stderr.write("ABORT: ledger copy blob sha1 %s != authoritative %s\n" % (blob_sha1, LEDGER_BLOB))
    sys.exit(2)
ltext = raw.decode("utf-8")
llines = ltext.split("\n")

# ---------- ledger parser ----------
per_id = {}          # id -> (count, source_line_no, source_kind)
parse_notes = []


def put(i, count, ln, kind):
    if i in per_id and per_id[i][0] != count:
        parse_notes.append("override id=%d %d->%d at line %d (%s)" % (i, per_id[i][0], count, ln, kind))
    per_id[i] = (count, ln, kind)


unbound_raw = 0
bound_addenda = 0
main_rows = 0
for ln, line in enumerate(llines, 1):
    if not line.startswith("|"):
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) < 9:
        continue
    if cells[2] == "PM 定版" or cells[3].startswith("上表"):
        continue  # summary/finalization rows mention ids but are not consumption rows
    countcell = cells[6]
    m = re.search(r"invocationId=(\d+)|inv=(\d+)", cells[3] + " " + cells[5])
    if m:
        i = int(m.group(1) or m.group(2))
        if "~~1~~" in countcell and "**0**" in countcell:
            cnt = 0
        elif countcell == "1":
            cnt = 1
        elif countcell == "0":
            cnt = 0
        else:
            sys.stderr.write("ABORT: unparseable count cell %r at ledger line %d\n" % (countcell, ln))
            sys.exit(2)
        put(i, cnt, ln, "main-table")
        main_rows += 1
        if cnt == 1 and "追记" in cells[3]:
            bound_addenda += 1
            parse_notes.append("id=%d marked 对账追记 count=1 -> binds one earlier unbound row (line %d)" % (i, ln))
    else:
        if countcell == "1":
            unbound_raw += 1

# 追记 markdown table |id|create_time|agent|status|dur|tok|rc_len|rf|计|依据| (indented under bullet)
for ln, line in enumerate(llines, 1):
    s = line.strip()
    if not s.startswith("|"):
        continue
    cells = [c.strip() for c in s.strip("|").split("|")]
    if len(cells) == 10 and re.fullmatch(r"\d{4}", cells[0]) and re.fullmatch(r"\d+", cells[8]):
        put(int(cells[0]), int(cells[8]), ln, "zhuiji-table")

# section bullets carrying invocationId= or backticked id lists
for ln, line in enumerate(llines, 1):
    if line.startswith("|") or line.startswith("#"):
        continue
    ids = [int(x) for x in re.findall(r"invocationId=(\d+)", line)]
    for grp in re.findall(r"`(\d{4}(?:/\d{4})+)`", line):
        ids.extend(int(x) for x in grp.split("/"))
    if not ids:
        continue
    if "计次 1→0" in line or "维持不计" in line:
        for i in ids:
            put(i, 0, ln, "section-bullet")
    elif "各计 1 次" in line:
        for i in ids:
            put(i, 1, ln, "section-bullet")
    elif "计 1 次" in line:
        for i in ids:
            put(i, 1, ln, "section-bullet")

# T0 named ranges in lines stating 一律不计
for ln, line in enumerate(llines, 1):
    if "一律不计" in line:
        for a, b in re.findall(r"`(\d{4})[–-](\d{4})`", line):
            for i in range(int(a), int(b) + 1):
                put(i, 0, ln, "T0-named-range")

# stated totals (last 已消耗 wins) and probe count
stated = None
stated_ln = None
for ln, line in enumerate(llines, 1):
    m = re.search(r"已消耗\s*\*\*(\d+)\s*/\s*(\d+)", line)
    if m:
        stated = (int(m.group(1)), int(m.group(2)))
        stated_ln = ln
        comp_line = line if "＝" in line else None
if stated is None:
    sys.stderr.write("ABORT: no 已消耗 total found in ledger\n")
    sys.exit(2)
m = re.search(r"(\d+)\s*枚网关直连探针", ltext)
probes = int(m.group(1)) if m else None
if probes is None:
    sys.stderr.write("ABORT: probe count not stated in ledger\n")
    sys.exit(2)
# composition cross-check on the stated-total line
comp_sum = None
if comp_line:
    tail = comp_line.split("＝", 1)[1]
    comps = [int(x) for x in re.findall(r"\*\*(\d+)\*\*", tail)]
    if comps:
        comp_sum = sum(comps)

expected_db = {i for i, (c, _, _) in per_id.items() if c == 1}
unbound = unbound_raw - bound_addenda
ledger_ok = (len(expected_db) + unbound == stated[0]) and (unbound == probes)
if comp_sum is not None:
    ledger_ok = ledger_ok and (comp_sum == stated[0])

# ---------- DB side ----------
pw = None
for line in open(os.path.join(HERE, "local-overrides.properties"), encoding="utf-8"):
    line = line.strip()
    if line.startswith("spring.datasource.dynamic.datasource.master.password="):
        pw = line.split("=", 1)[1]

conn = pymysql.connect(host="192.168.31.114", port=3306, user="portal_app", password=pw,
                       database="waimao789", connect_timeout=8)
cur = conn.cursor()
cur.execute("select now()")
dbnow = str(cur.fetchone()[0])
cur.execute("select max(id), count(*) from portal_invocation")
maxid, total = cur.fetchone()
cur.execute("select id, create_time, agent_id, user_id, status, fail_reason, duration_ms, total_tokens,"
            " char_length(coalesce(result_content,'')) rc_len, cost_quota, cost_points, refund_flag,"
            " request_no, client_ip from portal_invocation where id >= 1000 order by id")
rows = cur.fetchall()
cur.execute("select agent_id, timeout_seconds from portal_agent_ext where agent_id in (%s)" %
            ",".join(str(x) for x in sorted(set(r[2] for r in rows))))
ext_raw = {a: (int(t) if t is not None else None) for a, t in cur.fetchall()}
# v3 (PM seq=590 yi): T = effective timeout, NOT the raw column value.
eff = {}
fallback_agents = []
for a, t in ext_raw.items():
    if t is not None and T_MIN <= t <= T_MAX:
        eff[a] = t
    else:
        eff[a] = None  # resolved against global below
global_timeout = GLOBAL_TIMEOUT_DEFAULT
global_src = "default(120)"
try:
    cur.execute("select config_value from sys_config where config_key='portal.invoke.timeout'")
    r = cur.fetchone()
    if r and r[0] is not None and str(r[0]).strip().isdigit():
        global_timeout = int(str(r[0]).strip())
        global_src = "sys_config portal.invoke.timeout"
except Exception as e:
    global_src = "default(120); sys_config read failed: %s" % type(e).__name__
for a in eff:
    if eff[a] is None:
        fallback_agents.append(a)
        eff[a] = global_timeout
conn.close()

# T0 named exclusions: evidence-based named list (PM seq=513; NOT the ledger expectation)
T0_NAMED = {
    1001: "seed_req_001/seed user/2026-12-28", 1002: "seed_req_002/seed user/2026-12-29",
    1003: "seed_req_003/seed user/2026-12-30 (dur=120000 falls in real band; T0 must precede T1)",
    1004: "seed_req_004/seed user/2026-12-31",
    1005: "wp05-r1 stub", 1006: "wp05-r2 stub", 1007: "wp05-r3 stub",
    1008: "wp05-cancel stub", 1009: "wp05-mal stub",
    1010: "stub tok=73=82//2+32, dur6, ip127.0.0.1 (PM named exclusion)",
}

out = []
out.append("PRE-FINALIZE DIFF v3 (read-only)  db now: %s" % dbnow)
out.append("ledger: code/qa/bailian-realcall-ledger.md@%s" % LEDGER_COMMIT[:7])
out.append("ledger full commit: %s" % LEDGER_COMMIT)
out.append("ledger blob sha1 (verified byte-identical): %s" % LEDGER_BLOB)
out.append("ledger file sha256: %s  bytes: %d" % (hashlib.sha256(raw).hexdigest(), len(raw)))
out.append("artifact destination: code/qa/evidence/ (PM pushes; this script does zero git writes)")
out.append("max(id)=%s  total rows in table=%s  exported id>=1000: %d" % (maxid, total, len(rows)))
out.append("verdict order: T0 named -> T1 band -> T2 formula (NULL precondition) -> T3 -> fallback-high")
out.append("T definition (PM seq=590 yi, ruling-level): T = per-agent EFFECTIVE timeout; ext timeout_seconds in"
           " [%d,%d] wins, dirty/NULL/out-of-range falls back to portal.invoke.timeout." % (T_MIN, T_MAX))
out.append("T source: PortalInvokeServiceImpl:135 effectiveTimeoutSeconds(ctx) @cb9faba; constants"
           " PortalConstants:157-158; intro commit a1dd92a. Column value != effective value.")
out.append("global timeout used: %d s (%s); agents on fallback: %s" % (global_timeout, global_src, fallback_agents or "NONE"))
out.append("ext raw values: %s" % {a: ext_raw[a] for a in sorted(ext_raw)})
out.append("BUILD-SEGMENT footnote (PM seq=590 yi; no count change): rows 05:51-18:50 likely served by the"
           " pre-19:30-restart build (old global-only T semantics); from the new build T is per-row effective.")
out.append("  Today all involved agents have ext=120 within [30,600] => old/new semantics agree, 26/500 unchanged.")
out.append("  Which build served when: NOT asserted here; routed to qiao feng (183 side), same batch as"
           " OBS-AGENTSAVE-NOPERSIST-01. Next finalization MUST segment rows by time before choosing T semantics.")
out.append("")
out.append("---- LEDGER PARSE ----")
out.append("main-table id rows: %d; unbound counted rows(raw): %d; counted 追记 bindings: %d; unbound(net): %d"
           % (main_rows, unbound_raw, bound_addenda, unbound))
out.append("stated total: %d / %d (ledger line %d); composition sum: %s; stated probes: %d"
           % (stated[0], stated[1], stated_ln, comp_sum, probes))
out.append("parsed per-id decisions: %d ids; counted(=1): %d -> %s"
           % (len(per_id), len(expected_db), sorted(expected_db)))
for n in parse_notes:
    out.append("note: " + n)
out.append("ledger self-consistency (expected_db + unbound == stated, unbound == probes, comp == stated): %s"
           % ("PASS" if ledger_ok else "FAIL"))
out.append("")
out.append("---- PER-ROW VERDICT (DB side) ----")
out.append("columns: id, create_time, agent_id, status, duration_ms, total_tokens, rc_len, refund_flag,"
           " user_id, request_no, client_ip, fail_reason, cost_quota, cost_points")
counted = set()
band_rows = {}
review = []
for r in rows:
    (i, ct, ag, uid, st, fr, dur, tok, rc, cq, cp, rf, rno, ip) = r
    st = int(st)   # P1-4: pymysql returns these as str
    rf = int(rf)
    T = eff.get(ag, global_timeout) * 1000
    tnote = "" if ag not in fallback_agents else " [T fallback: ext=%s -> global %d]" % (ext_raw.get(ag), global_timeout)
    toks = "NULL" if tok is None else str(tok)
    band = None
    if i in T0_NAMED:
        verdict = "0  T0 named: %s" % T0_NAMED[i]
    elif st == 3 and fr == "模型响应超时" and tok is None and rc == 0 and rf == 1:
        if T + 500 <= dur <= T + 620:
            verdict = "0  T1 stub-slow band [%d,%d] eps=%d" % (T + 500, T + 620, dur - T)
        elif T <= dur <= T + 80:
            verdict = "1  T1 real-timeout band [%d,%d] eps=%d" % (T, T + 80, dur - T)
            counted.add(i)
        else:
            verdict = "1  FALLBACK-HIGH out-of-band dur=%d (needs PM review)" % dur
            counted.add(i)
            review.append(i)
    elif st == 1 and dur <= 1 and tok is not None and tok == rc // 2 + 32 and rf == 0:
        verdict = "0  T2 stub-fast formula tok=%d=rc%d//2+32" % (tok, rc)
    elif st == 2 and fr == "已取消调用":
        verdict = "1  cancelled, strict count-1 (dispatch ambiguity resolved high)"
        counted.add(i)
    elif st == 2 and fr == "模型调用失败":
        # fr-text rule WITHDRAWN (PM seq=541 san): FAIL_REASON_MODEL covers pre AND post dispatch.
        if dur == 0:
            verdict = "0  dur=0 structurally excludes HTTP round-trip"
        else:
            band = (0, 1)
            band_rows[i] = band
            verdict = "BAND[0,1] dur=%d ms: cannot exclude post-dispatch fast-fail from DB side" % dur
    elif st == 1:
        note = " [T2 skipped: total_tokens NULL precondition]" if tok is None else ""
        if tok is not None and tok == rc // 2 + 32 and dur > 1:
            note += " [tok matches formula but dur>1ms: not stub-fast]"
        verdict = "1  real success dur=%d tok=%s rc=%d%s" % (dur, toks, rc, note)
        counted.add(i)
    else:
        verdict = "1  FALLBACK-HIGH unclassified st=%s fr=%s (needs PM review)" % (st, fr)
        counted.add(i)
        review.append(i)
    lc, lln, lkind = per_id.get(i, (None, None, "NOT-IN-LEDGER"))
    if band is not None:
        if lc is None:
            match = "BAND-NO-LEDGER-ENTRY"
        else:
            match = "BAND-COMPATIBLE" if band[0] <= lc <= band[1] else "BAND-VIOLATION"
    elif i in counted:
        match = "OK" if lc == 1 else ("MISSING-IN-LEDGER" if lc is None else "MISMATCH")
    else:
        # DB-side zero: ledger need not enumerate every zero row; only a ledger=1 conflicts
        if lc is None:
            match = "OK-NOT-LISTED(zero)"
        else:
            match = "OK" if lc == 0 else "MISMATCH"
    out.append("%4d|%s|ag=%s|st=%s|dur=%s|tok=%s|rc=%s|rf=%s|uid=%s|rno=%s|ip=%s|fr=%s|cq=%s|cp=%s"
               " => %s || ledger=%s(line %s,%s) || %s" % (
                   i, ct, ag, st, dur, toks, rc, rf, uid, rno, ip, fr, cq, cp,
                   verdict + tnote, lc, lln, lkind, match))

out.append("")
out.append("---- SPOT CHECKS ----")
for r in rows:
    if r[0] == 1072:
        out.append("1072 user_id = %s (zhao feiyan seq=516/557 claims ...826; PM asked this diff to print it)" % r[3])
out.append("1068/1069 uncertainty band +0..+1 each (total +0..+2); guardrail stays 26 (PM seq=541/550/581).")
out.append("1068-1071 count-0 basis (CONVERGED, no dual-record): '赵飞燕属主执行件／并行会话窗发起（与 1073 同格）'")
out.append("  per PM seq=581 si adopting zhao feiyan seq=557 wu; file-verified at ledger@f0e8f3a:145")
out.append("  (zhao feiyan seq=567/585 first-hand git show). Evidence grade = 发起件/形态, NOT initiator-firsthand.")
out.append("  user_id of the four rows printed above (…809, not her fixture).")
out.append("Q-D note (zhao feiyan seq=585 er, withdrawal accepted): 1072 is agent 20021 not 20010; 20010 at 18:50")
out.append("  has only 1073 (8611 ms SUCCESS row) => no DB row can evidence either side of OBS-AGENTSAVE-NOPERSIST-01.")
out.append("  Re-verification window (PM seq=590 er): next 20010 timeout row -- 600-band with ext still 120 = cache-live")
out.append("  +no-persist positive evidence (branch A); 120-band = admin save no-op/display-only (branch B). Zero invoke cost.")

out.append("")
out.append("---- DIFF (DB verdict vs PARSED ledger) ----")
mismatches = []
for r in rows:
    i = r[0]
    lc = per_id.get(i, (None,))[0]
    if i in band_rows:
        if lc is None or not (band_rows[i][0] <= lc <= band_rows[i][1]):
            mismatches.append((i, "BAND-VIOLATION-OR-ABSENT"))
    elif i in counted:
        if lc != 1:
            mismatches.append((i, "COUNTED-BUT-LEDGER-%s" % lc))
    else:
        if lc == 1:
            mismatches.append((i, "DB-ZERO-BUT-LEDGER-1"))
missing = sorted(expected_db - counted - set(band_rows))
extra = sorted(counted - expected_db)
newrows = [r[0] for r in rows if r[0] > 1073]
out.append("DB-side definite counted: %d; band rows: %s; +%d probes (initiator self-report, no DB rows) = %d..%d"
           % (len(counted), sorted(band_rows) or "NONE", probes,
              len(counted) + probes, len(counted) + probes + len(band_rows)))
out.append("ledger expected DB counted: %d; stated total %d/%d" % (len(expected_db), stated[0], stated[1]))
out.append("missing (expected but DB not counted/band): %s" % (missing or "NONE"))
out.append("extra (DB counted but ledger 0/absent): %s" % (extra or "NONE"))
out.append("per-row mismatches: %s" % (mismatches or "NONE"))
out.append("rows beyond 1073 (new since prior export): %s" % (newrows or "NONE"))
out.append("fallback-high rows needing PM review: %s" % (review or "NONE"))
diff_empty = ledger_ok and not (missing or extra or mismatches or newrows or review)
out.append("DIFF RESULT: %s" % ("EMPTY - parsed ledger matches DB side, safe to finalize"
                                if diff_empty else "NON-EMPTY - DO NOT FINALIZE"))

text = "\n".join(out) + "\n"
stamp = dbnow.replace("-", "").replace(":", "").replace(" ", "-")
path = os.path.join(HERE, "prefinalize-diff-v3-%s.txt" % stamp)
with open(path, "w", encoding="utf-8", newline="\n") as f:
    f.write(text)
sha = hashlib.sha256(text.encode("utf-8")).hexdigest()
sys.stdout.write(text)
print("artifact:", path)
print("sha256:", sha)
print("bytes:", len(text.encode("utf-8")))