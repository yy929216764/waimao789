# WP-12｜E2E 自动化脚手架（v1.1 已按 PM 拍板落地）

> 状态：**Playwright（@playwright/test + TS）已定版并落地**（PM 拍板 #1，2027-01-01）。浏览器复用系统 Edge（`channel: 'msedge'`，回退 `QA_CHANNEL=chrome`），**不下载 Playwright 浏览器二进制**。依赖装本机：`npm install`（npmmirror 实测可达，6 packages / 8s）；`node_modules/`、`artifacts/`、`.env.local` 已 `.gitignore` 不入库。
> 验证证据：`tsc --noEmit` 0 error；`npx playwright test --list` = **15 tests in 3 files**（portal project，A01–A15）。运行：`npm run test:p0`（--grep @P0）；页面就绪前会因环境断言失败/skip，属预期。


## 1. 工具选型建议

**首选：Playwright（@playwright/test，TypeScript）**

理由（对应本项目硬需求）：
1. **SSE 消费断言**：`page.waitForResponse` + CDP 网络事件可拿到 `text/event-stream` 帧序（meta/content/done/error），Cypress 对 SSE 与 fetch+ReadableStream 观测弱；
2. **iframe 沙箱测试**（C 域核心）：原生 frame 定位、`page.on('console'/'dialog')` 跨 frame 收集、可直接对 srcdoc 属性 dump；
3. **网络层拦截**：`page.route` 一处搞定 500 注入、延迟、断网（`context.setOffline`），支撑 E 域全部状态用例；
4. **多上下文/多用户**（B 域越权）：同测两个 `browserContext` = 账号 X/Y 互访，天然隔离 Cookie/令牌；
5. **响应式与设备模拟**：`viewport`/`devices` 覆盖 1440/1920/390 + 断点矩阵；`toHaveScreenshot` 内置视觉 diff（D13）；
6. **与前端同栈 TS**：叶问/黄飞鸿工程均 Vue3+TS，类型共享契约 VO；
7. trace viewer + 视频/截图 artifacts 满足本角色「证据优先」交付。

备选：Cypress（E2E 生态熟、但 SSE/多上下文/iframe 安全断言均要绕路）。**不推荐** Selenium（证据采集与等待模型成本高）。

浏览器策略：优先 `channel: 'msedge'/'chrome'` 复用 114 系统浏览器，规避 GitHub/CDN 不可达导致浏览器二进制下载失败；离线不可行时再评估 `npx playwright install`（需 npm 源可达，见未决项）。

## 2. 目录规划（确认后创建）

```
code/qa/e2e/
├── 12-e2e-cases.md          # 本文档同级：用例清单（已交付）
├── README.md                # 本文件
├── playwright.config.ts     # 双 project：portal-web / admin-web；baseURL 读环境变量
├── .env.example             # 仅变量名（QA_BASE_URL / QA_ADMIN_URL / QA_API_BASE /
│                            #   QA_MAIL_DOMAIN / QA_USER_A_EMAIL / QA_USER_A_PASS /
│                            #   QA_USER_B_* / QA_ADMIN_USER / QA_ADMIN_PASS）
├── fixtures/
│   ├── accounts.ts          # 注册 qa-e2e-{ts} 账号、双用户上下文、后台令牌代持
│   ├── seed.ts              # 种子锚点常量：agent slug、44/24/128/12/6 计数、草稿/下架样本
│   └── net.ts               # route 助手：mock500 / delay / offline / captureSSE / har
├── tests/
│   ├── a-golden/            # A 域 20 条
│   ├── b-authz/             # B 域 11 条
│   ├── c-sandbox/           # C 域 14 条
│   ├── d-responsive/        # D 域 14 条（含快照生成 spec）
│   └── e-states/            # E 域 17 条
├── helpers/assertions.ts    # 契约断言库：R.code/固定文案族/令牌不进URL/HAR grep 脱敏
└── snapshots/               # D13 视觉基线（入库策略待 PM 定：直接提交 or LFS）
```

## 3. 运行约定

- **环境**：`PORTAL=http://192.168.31.114:5173`、`ADMIN=http://192.168.31.114:5174`、后端 `http://192.168.31.183:6039`（vite 代理目标 `VITE_PROXY_TARGET` 已按 WP-07/08 派单约定支持）；Redis/MySQL 常驻 114。
- **凭据红线**：口令/邮箱一律环境变量注入（本机 `.env.local`，仓库外或 gitignore）；`playwright.config` 禁打码前打印；报告/HAR 落盘前脱敏 `Authorization`。**任何口令不入仓库、入截图、入 PR。**
- **数据隔离**：每轮跑新建 `qa-e2e-{runId}-*` 账号，不共用演示账号；结果断言只读自身数据。后台「重置演示数据」会清账号，跑前需协调窗口。
- **标签**：`@P0 @smoke`（第一批 15 条）、`@blocking-on-stub`（A11–A13/C02–C06 待桩故障注入）、`@admin`（B05/E15 待 WP-07 登录）。
- **CI**：一期不接（无自托管 runner 前提），以本地 `npx playwright test --grep @P0` + HTML 报告为准；报告与 trace 归入群共享目录 qa 输出区。
- **证据留存**：失败自动截图+trace；每轮执行产出 `runs/{date}/summary.md`（通过/失败/阻塞计数 + 缺陷登记指向群消息）。

## 4. 与既有测试资产的边界

| 资产 | 归属 | 关系 |
|---|---|---|
| 接口自动化（状态码/账本/并发/幂等后端侧） | 赵飞燕 WP-11a `code/qa/api/` | 互补；本项目共享 `.env.local` 变量名约定，避免各造账号体系 |
| 视觉还原度逐页走查表 | 貂蝉 WP-10b `docs/ui/04` | 复用其判定标准；D 域为其做自动化预筛与回归 diff |
| 缺陷登记 | 群消息 + 本目录 `runs/` 索引 | 不改契约、不改他人代码；修复后同路径复测闭环 |

## 5. 落地进度

1. ✅ config/fixtures/helpers + A 域 15 条 spec 骨架（PR #10 → `develop`=164e964）；
2. ✅ **只读对齐校准（2027-01-01，PM 建议项 1）**：据叶问 `feature/WP-08-portal-web` 实码（AppModal/AuthModal/AppToast/stores/auth.ts）——弹窗根 `.modal-backdrop .modal-panel[role=dialog]`（≤560 加 `.drawer-mobile`）、Tab 容器 `.auth-tabs`、提交 `.auth-submit`（「注册并领取积分/登录/立即开始使用」）、邮箱 placeholder `name@example.com`、Toast `.toast-stack .toast-*`、**localStorage 键 `portal_token`/`portal_clientid`/`portal_user`**；`selectors.ts`/`accounts.ts`/A13 已同步。工具详情表单与结果页 DOM 落地后再做第二轮校准；
3. ⏳ M2 骨架闭环合入 → 唤醒跑第一批；
4. ⏳ 与赵飞燕对齐账号/种子常量共享；虚竹回报 Stub 延迟/样本开关名后接 A11–A13/C 域（通道口径 seq=251/252：`custom_api`+Key 非空走真调；26 智能体 `platform_app_code` 恒 NULL、`enable_thinking` 全 '0'）；
5. ⏳ D13 基线在页面首版合入的同一轮建立（产物本机 artifacts/，关键截图进群共享目录）。
