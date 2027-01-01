"""Offline checks for snapshot_billing.py's C6 gate (no DB, no credentials touched).

Run: python code/qa/tools/test_snapshot_billing.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snapshot_billing as S  # noqa: E402

CLEAN = ("# 计费侧取证快照 · INV03\n"
         "| 2300000000000050143 | 2139126897790439426 | 20001 | ALL | 1 | 3 | 1 | 0 |\n"
         "| 2300000000000040092 | x | register_gift | 100 | 100 | 注册赠送积分 |\n")
CFG = {"DB_HOST": "192.168.31.114", "DB_USER": "portal_app",
       "DB_PASSWORD": "Sup3rSecretDB", "REDIS_PASSWORD": "Sup3rSecretRedis"}

CASES = [
    ("clean artifact passes", CLEAN, CFG, False),
    ("literal word password is caught", CLEAN + "db.password = <value>\n", CFG, True),
    ("jdbc connection string is caught", CLEAN + "url=jdbc:mysql://h/db\n", CFG, True),
    ("db host value is caught", CLEAN + "host 192.168.31.114 seen\n", CFG, True),
    ("db user value is caught", CLEAN + "login as portal_app\n", CFG, True),
    ("db password value is caught", CLEAN + "pw Sup3rSecretDB leaked\n", CFG, True),
    ("redis password value is caught", CLEAN + "AUTH Sup3rSecretRedis\n", CFG, True),
    ("empty credential values must not false-positive", CLEAN,
     {"DB_HOST": "", "DB_USER": "", "DB_PASSWORD": "", "REDIS_PASSWORD": ""}, False),
    ("missing cfg keys must not crash", CLEAN, {}, False),
    ("Chinese reason text passes", CLEAN + "| 调用「出口合规风险体检」失败自动退回 |\n", CFG, False),
]


def main():
    failed = 0
    for name, text, cfg, expect_block in CASES:
        try:
            S.assert_no_secrets(text, cfg)
            got = False
        except S.Blocked:
            got = True
        ok = got == expect_block
        failed += 0 if ok else 1
        print("%-4s %s (blocked=%s, expected=%s)" % ("PASS" if ok else "FAIL", name, got, expect_block))
    print("\n%d/%d passed" % (len(CASES) - failed, len(CASES)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
