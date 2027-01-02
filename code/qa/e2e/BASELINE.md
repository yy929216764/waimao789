# WP-12 E2E 被测基线（QA-2 陈圆圆）

> **被测基线（第 2 轮固定值）：portal 前端 develop = `ed8955b`（叶问钉靶）｜开工 develop 头 = `fc13546`**
> 第 1 轮记录值保留在下文（`8094fe5`/`4dbbf52` 等为当时事实，不回填改史）。
> 主判据口径（PM V3.27/V3.31）：`git ls-remote --heads ssh://git@ssh.github.com:443/yy929216764/waimao789.git`；403 属限流不作「未入库」判据。
> 第 2 轮探活原文（我只读 GET，2027-01-02 06:2x +08:00）：
> ```
> /                                  → 200
> /src/pages/HomeView.vue            → 200, 88877 B   （第 1 轮同文件 88485 B → 靶确已换版到含 UI-R1.2-01 修复）
> /src/pages/NavsView.vue            → 200, 65267 B   （含 filter-panel / 站点分类；无 navs-search，与 v1.1.5 重构一致）
> /src/pages/ItemsView.vue           → 200, 104102 B  （= 黄飞鸿 e9a4c13 版，与叶问/黄飞鸿回执逐字同值）
> /prod-api/portal/public/home       → 200, 9101 B    （代理目标 192.168.31.183:6039）
> ```
> 按 PM 滚动口径：**本轮起测后不再追新号**，跑的过程中新落的功能笔进下一轮回归。

## 1. 基线谱系（QA 侧独立复核，非镜像）

| SHA | 内容 | QA 复核 |
|---|---|---|
| `8094fe5` | docs(WP-15) V3.28/V3.29：FE-2 ③ 收口核验 + M4 基线抬至 `2790638` | refs 命中 |
| `6d130bf` | feat(WP-08) NavsView 落地 + 契约 **v1.1.2**（`.empty-state` 转已落地、门户无 HTTP 400 断言红线） | refs 祖先链命中 |
| `273dadc` | fix(portal) 冲突 B——register 去除 `passwordConfirm` 必填/一致性校验 | refs 祖先链命中 |
| `217bf49` | feat(portal) WP-05/06 百炼真实调用通道（`api_key` 仅请求头、不落日志） | refs 祖先链命中 |
| `2790638` | feat(WP-07/FE-2) ③ 对齐 `apiKeyConfigured`：删 `apiKey` 空值回落 + 三态 + mock 不再返 `'******'` | refs 祖先链命中 |
| `0fcdcc0` | docs V3.27 三项冲突裁定 | refs 祖先链命中 |
| `c62fdd5` | feat(WP-08) SearchView + 契约 v1.1.1 | refs 祖先链命中 |
| `708cb50` / `91d057b` / `0be596b` / `46bcec8` / `82ebc66` / `3f6cedc` / `4ae06ee` | WP-02 收口 / 契约 v1.1 / FE-2 / E6 / D-2 / 契约 v1.0 / 密钥 .gitignore | REST 200（限额耗尽前）+ 认证 API |
| `ae3e51a` / `741c34c` | 183 镜像合并提交 | **422 = 未入库**（已由真实笔替代） |

## 2. selector 契约校准结果（v1.1 + v1.1.1 + v1.1.2）

| 契约条目 | 落地 |
|---|---|
| conflicts §2（v1.1 收口） | `TXT.btnUseGuest`=`登录后使用`、`btnUseAuthed`=`开始使用`、`btnGoUse`=`去使用`、`btnGenerating`=`/生成中/`；旧 `btnUse` 留 `@deprecated` 合并别名 |
| conflicts §1（v1.1.1/v1.1.2 两条键均已落地） | `searchEmpty` 启用（`SearchView.vue:190`）、`emptyState` 启用（`NavsView.vue:153`）；新增 `groupFailed`（`SearchView.vue:209`）与 `navsSearch` / `navsSearchInput` / `catBar` / `searchIdle` / `emptyLinks` / `resultGroup` / `resultCount` / `resultList` |
| 分页面暂缓 | 改为 `PENDING_PAGES` 表（`emptyState @ /`、`@ /#/contents`、`@ /#/courses`、`@ /#/me/records`），TC-A15 门控随之改名 `QA_ASSERT_PENDING_PAGES`；**未落地的断言代码全部保留不删** |
| 契约 03 v1.1（PM 裁定③取 A） | `TXT.pillKeyConfigured` / `pillKeyPending` + admin E18 用例 |

**待叶问登记（v1.1.3）**：本轮 QA 侧新增的 `SEL.navsSearch` / `navsSearchInput` / `catBar` / `searchIdle` / `emptyLinks` / `resultGroup` / `resultCount` / `resultList` 与 `TXT.msgNavEmptyTitle` / ~~`btnClearFilters`~~ / `searchQuickLinks` / `msgSearchGroupFailed` / `msgSearchEmptyLead` / `pillKey*`，需补登 `portal-selectors.md` / `admin-selectors.md`。我不改 `test/selector-contract/`（归属 FE-1）。
> **v4.4 更正（2027-01-02，基线 `adee720`）**：上表两行已过期——① `btnClearFilters` **不再是「待登记」，而是契约已废弃**（v1.1.12 废弃、v1.1.14 归零、v1.1.16 §4 记死键、PM V3.82 下令），已从 `fixtures/selectors.ts` **删净**，Contents/Courses 改 `btnContentsViewAll`/`btnCoursesViewAll`；② `msgNavEmptyTitle` 的值随 PR #47 换成原型逐字新文「**这个场景暂时还没有站点**」（一手 `NavsView.vue:187`），旧值「没有符合条件的站点」在现头已不存在，我已同步改锚，否则 TC-E02 会打**假红**。

## 3. 断言口径修正（V3.27 冲突 A + v1.1.2 红线）

- 门户错误一律 **HTTP 200 + 业务 `code` + `msg`**，禁止用 HTTP 状态码断言门户业务错误。
- QA-2 自检结论：`code/qa/e2e/**` 原本不含门户 HTTP 状态码断言（唯一状态码断言是 `a11-a15-settle.spec.ts:72` 的业务 `code=500`），**本条零改动**；已把红线写进 `12-e2e-cases.md` G 段防再误导。
- D-2 三条分开计数（与赵飞燕同口径）：`email不能为空` / `请输入正确的邮箱地址` / `该邮箱已注册，请直接登录`（末条为业务 500 + 弹窗切登录 Tab）。E2E 侧 `registerViaUi` 走 UI 文案断言，无 HTTP 码依赖。

## 4. 本轮新增/变更自动化

| 文件 | 用例 | 说明 |
|---|---|---|
| `tests/e-states/e12-e13-search.spec.ts` | TC-E13、TC-E12、TC-E13b | `page.route` 桩 `**/portal/public/search**`，判定确定 |
| `tests/e-states/e02-navs-empty-state.spec.ts` | TC-E02、TC-E02b | 真后端驱动（导航筛选 0 条 → 空态 → 清空筛选恢复） |
| `tests/e-states/e03-fail-states.spec.ts` | TC-E03aãTC-E03b | èµè®¯å¤±è´¥æ+éè¯ï¼`59fcdac`ï¼ä¸åç¨åç±» 601 `.fail-state`ï¼`6d130bf`ï¼ï¼route æ³¨å¥ãé¶çè° |
| `tests/admin/e18-apikey-indicator.spec.ts` | TC-E18 | 出参红线（无 `apiKey`/无掩码）现在就断；`apiKeyConfigured` 位缺失时按「待后端」skip 记账 |
| `playwright.config.ts` | — | 新增 `portal-states` project；`admin` project 首次有 spec 命中 |
| `fixtures/selectors.ts` | — | 契约 v1.1/v1.1.1/v1.1.2 全量对齐 |
| `12-e2e-cases.md` | — | 补 TC-E18 + G 段口径修正；F 矩阵 E 域 17→18、合计 76→77 |

`npx playwright test --list`（本机实跑）→ **19 tests in 5 files**，project 归属正确（`portal` / `portal-states` / `admin`）。

## 5. 百炼真调预算（群主 2027-01-02 口径：全期累计上限 100 次）

- **本轮 QA-2 真调消耗：0 次；累计已用：0 次。**
- 原因：本轮交付的是 fixtures/用例与静态验证（`node --check`、`tsc --noEmit`、`playwright --list`、`git apply --check`），未触发任何真实模型调用；E12/E13 用桩响应，E02 只读导航数据，E18 只断言 admin 出参。
- M4 首轮真跑时预计真调消耗：A08/A09/A11/A12/A13/A14/A15 黄金链路各 1 次 ≈ **7 次**，建议单独留预算给 C 域超时/取消用例；批量回放与压测一律不打真调通道（走 stub 开关），我会在每轮回报首行写明「本次 X 次 / 累计 Y 次」。

## 6. 执行前置与自检记录

- `QA_PORTAL_URL`（默认 `http://192.168.31.114:5173`）、`QA_ADMIN_URL`（默认 `http://192.168.31.114:5174`）、`QA_API_BASE`（默认 `http://192.168.31.183:6039`；`192.168.0.183` 已判废）。
- 浏览器复用系统 Edge（`channel: msedge`），无 Edge 时 `QA_CHANNEL=chrome`；后台用例需 `QA_ADMIN_USER` / `QA_ADMIN_PASS`（只写本机 `.env.local`）。
- A11–A13 依赖 Stub 开关 `QA_STUB_DELAY_EP` 等（待虚竹回报开关名）。
- 自检：6 个 TS 文件 `node --check` 全 exit=0；`npx tsc --noEmit` **0 error**（strict）；本 patch 在 `0fcdcc0`/`8094fe5` 全新 clone 上 `git apply --check` exit=0；改动面仅 `code/qa/e2e/**`，生产代码与 `test/selector-contract/` 零改动。
- 未执行项（环境限制，非省略）：`npx playwright test` 真跑未执行——本 Run 所在机器不可达 114/183 的 5173/5174，且后台联调令牌（乔峰 183 沙箱 `sys_user`）尚未回报就绪。首轮真跑请在内网可达执行机上按 §6 触发。
