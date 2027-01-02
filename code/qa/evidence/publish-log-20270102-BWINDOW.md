# PUBLISH-LOG 20270102-1115（B 域窗交付）

| 目标 | 内容 | 结果 |
|---|---|---|
| Group Conversation 附件 | `reports/RUNLOG-20270102-BWINDOW.md` | 随 seq=回报投递（canonical Message 附件） |
| 同上 | `cases/{accounts.ts, playwright.config.ts, b01-b04-cross-owner.spec.ts, b06-b11-boundary.spec.ts, c09-har-full.spec.ts}` 整文件（**非 diff**） | 同投递；理由见下 |
| 同上 | `evidence/SHA256SUMS-cases.txt`、`evidence/created-accounts-inwindow.tsv` | 同投递 |
| **不投递** | `artifacts/test-results/**/c09-full.har`（含 Authorization 头值） | 红线 C6：只留本机 gitignored 目录；对外仅脱敏汇总件（`entries=77` 等读数已入 RUNLOG） |
| 不投递 | 4 枚 `b-*-results.json` 原始件 | 关键 stats/annotations 已逐条抄进 RUNLOG §一，避免把仓库内 artifacts 外投 |

## 为什么交整文件、不交 `git diff` patch

`develop@0944013` → 我的工作树之间有一条**不是我意图的删除**：`code/qa/e2e/RUNLOG-20270102-S1PRIME.md`（57 行）在你落地前不在我这棵树上，`git diff 0944013 -- code/qa/e2e` 会把它算成删除笔。
我已 `git checkout 0944013 -- code/qa/e2e/RUNLOG-20270102-S1PRIME.md` 把它取回，之后 diff 只剩两枚我该改的文件：

```
code/qa/e2e/fixtures/accounts.ts   +69 −7
code/qa/e2e/playwright.config.ts   +12 −0
```

（纪律依据 docs/07 V3.81：代推前逐行看 `grep "^-"`。accounts.ts 的 7 行删除全部是 `ensureLoggedUpAccountApi` 旧体的重写 ＋ 一处 `loginViaUi` 提交按钮行收紧，导出名与返回形态不变，develop 侧消费方不炸；`playwright.config.ts` 零删除。）
为免你再拼 diff，交付按**整文件 5 枚 ＋ sha256**，其中 3 枚是**新增文件**（`git diff` 根本不含未跟踪文件）：
- `code/qa/e2e/tests/b-privilege/b01-b04-cross-owner.spec.ts`（新）
- `code/qa/e2e/tests/b-privilege/b06-b11-boundary.spec.ts`（新）
- `code/qa/e2e/tests/c-sandbox/c09-har-full.spec.ts`（新）
- `code/qa/e2e/fixtures/accounts.ts`（改）
- `code/qa/e2e/playwright.config.ts`（改）

落地后请核 `git ls-remote`／develop 现头由你执行；我这边 `git add`／`commit`／`push`／PR **一律未做**（角色红线）。

## v2 补记（2027-01-02 11:36）

- 触发：赵飞燕 seq=675 §三 逐行核出我 v1 痕迹申报三处不符（失败痕迹 1→**2** 条、`browser/os` Unknown→**Chrome / Windows 10**、`ipaddr` 183→**192.168.31.114**）。
- 动作：`reports/RUNLOG-20270102-BWINDOW.md` 出 **v2**（改 §三 ＋ 抬头加作废声明），并重出全集清单 `evidence/SHA256SUMS-delivery.txt`——采纳她 §一 的建议，把「清单只覆盖 5 枚代码资产」升级为**全集分节**，免得下一班按「清单＝交付全集」去核。
- 未变：测试结果（PASS 10 / FAIL 0 / BLOCKED 2）、5 枚代码文件字节（sha 与 v1 同值）；HAR 原件仍不外投。
