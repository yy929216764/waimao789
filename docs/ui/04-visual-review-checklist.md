# UI 契约 · 04 还原度走查表（WP-10b · 骨架）

| 项目 | 内容 |
|---|---|
| 版本 | **v1.6**（2027-01-02：§7.5 **自我补正**——我在 §7.4/§7.2 写的 `.ai-tool-tab` **不是原型类名**：`client.css:929-934` 只有容器＋后代选择器（`a` / `a.active` / `a span`），`app.js:797-804` 子项是裸 `<a class="active">`，词形正则 `ai-tool-tab[^s]` 在 `client.css`/`app.js`/`index.html` **命中 0**。改判「容器＝`.ai-tool-tabs` 原型自带 ／ `.ai-tool-tab`＝工程显式类，须分栏登记」，并钉死 QA 首选 `role=tablist` 语义锚点与 `.ai-tool-tabs a span` 徽标位、≤640 横滚逐值（`:1069-1071`）；同时确认黄飞鸿 `.agent-card→.tool-card` 与原 `.tool-card→.toolbox-card`（原型 `app.js:705`）**必须同笔**，免造新同名两义）｜v1.5（§6.3.2 R1.2 收口复测：被测 `ed8955b`，**UI-R1.2-01 关闭**（390 溢出 47px→0、`.hero-copy` `auto`→`0px`、轨道 421.4→358px，同数据态 4/4 复现）、**UI-R1.2-02 关闭**（§2.8 类名 15/15 存在／行号 15/19 逐字中／运行时 13/16，未命中三条属状态态）→ **D 域四页三断点签「无阻塞缺陷」**；§7.4 追加裁定两项：`#/items` 智能体列数 **3 列**（原型 `.tool-grid:391`，「3 vs 4 冲突」系误引首页 `.ai-grid`）＋ 卡片三套名不合并 ＋ §7.1 补**原则 4**）｜v1.4（R1.2 确认性复跑 `32002d1`：R1 四项 P1 独立复验 4/4 关闭并与 §6.3 互证；**更正 §6.3「`#/` 390 溢出＝测量假象」定性**，新开 UI-R1.2-01/02/03；定论「390 vs ≤980」＝980 系原型 `client.css:795` 自带阈值，非放宽）｜v1.3（R1.1 复走查）｜v1.2（R1 首轮）｜v1.1 增量骨架 |
| 走查人 | 貂蝉（UI 设计）主责；陈圆圆（QA-2）协作复核（WP-12） |
| 基准 | 冻结原型 `docs/高保真原型/`（`index.html` / `admin.html`）＋ `02` §4–§7 ＋ 本目录 `01-design-tokens.md` |
| 断点 | 桌面 1440px、桌面 1920px、移动 390px（`03` §5.3）；辅助抽查 980 / 640 / 560 |
| R1 被测基线 | `develop`（走查时实测远端头 `6d130bf`，`git ls-remote --heads origin develop` 复核；派单基线 `6f5730d`，走查期间 develop 已前推 WP-08 NavsView） |
| R1 取证方式 | 本地 `vite dev`（mock 数据，`VITE_USE_MOCK=true`）+ Chromium 真机渲染：8 路由 × 3 断点全页截图 46 张 + 计算样式量化度量（横向溢出 / 顶栏 / 容器宽 / 网格列数 / 状态类命中 / 实际渲染色值）；同框渲染冻结原型做 A/B 对照。控制台零 error/warning。 |
| R1.1 被测基线 | 运行时基线 = 叶问 seq=91 声明的 114:5173 serve 工作树 = PR #37 分支 `e749948`（develop `a35ab22` 之上；实测时刻远端 develop 已 `f16c106`，`e749948` 服务端 `git ls-remote --heads` 复核一致）。**联调模式为真后端**（`VITE_USE_MOCK=false` → 183:6039），非 mock。 |
| R1.1 取证方式 | 同一套 Playwright/Chromium 脚本与同一判据复跑（`navs` 五档断点 1440/1920/980/640/390 + 新落地 7 路由 × 1440/390），叠加源码级复验（worktree 检出 `e749948` 后 grep 色值/断点/列数/留白）；溢出可疑项用全新上下文复测 4 次排除测量假象。控制台零 error。 |

## 1. 通用走查项（每页必查）

| # | 检查项 | 判定标准 | 结果（R1，门户前台已落地视图） |
|---|---|---|---|
| G1 | 横向溢出 | 三个断点下页面级无横向滚动条；表格只允许容器内滚动 | **通过**：8 路由 × 1440/1920/390 实测 `documentElement.scrollWidth − innerWidth = 0`（含 404 与失败态） |
| G2 | 文字与布局 | 无文字裁切导致不可读、无重叠、无破版；容器 `min(1600px, 100%-64px)`、≤640 边距 32px | **通过**：容器实测 1376 / 1600 / 358px，与公式一致；无破版 |
| G3 | 配色与圆角 | 品牌蓝 / 浅底 / 墨色 / 8 套分类色与 Tokens 一致，无自创色值 | **不通过**：分类色体系未使用（UI-R1-03）＋ 离 Token 色值（UI-R1-05/06） |
| G4 | 组件风格 | 卡片、图标、按钮、Pill、输入框风格统一，hover/active/focus/disabled 齐全 | **部分通过**：按钮/Pill/输入框风格统一；卡片圆角与阴影未取 Token（UI-R1-06） |
| G5 | 状态覆盖 | 加载 / 空态 / 异常失败 / 权限不足按 `02-page-states.md` 呈现 | **部分通过**：`.fail-state`（404/停用分类）✓、`.empty-state` ✓、`.search-empty` ✓、`.gen-skeleton`/`.sandbox-loading` ✓；空态与失败态视觉降级（UI-R1-07） |
| G6 | 弹窗行为 | 关闭按钮 / 遮罩 / Esc 均可关；表单校验错误有明确提示且不丢已填内容 | **通过**：Esc 关闭实测生效；注册校验保留已填值（`bad-email` 仍在框内） |
| G7 | 顶栏 | 72px、胶囊导航高亮正确；未滚动仅发丝线，滚动 >6px 出现轻投影；无通栏公告 | **通过**：实测高 72px、`position: sticky`、未滚动 `box-shadow: none` + 1px 发丝线，滚动后 `0 12px 26px -20px rgba(10,16,32,.3)` |
| G8 | 筛选与滚动 | 筛选面板不吸顶；移动端频道切换与筛选可横向滚动 | **不通过**：不吸顶 ✓（`static`），但 390 下分类条 `flex-wrap: wrap`、`overflow-x: visible`，换行 5 行而非横滚（UI-R1-04） |
| G9 | 无障碍 | `:focus-visible` 可见；弹窗 `role="dialog" aria-modal="true"`；Esc 关闭；开关 `aria-pressed` | **通过**：skip-link 在首个 Tab 位、焦点 `outline: solid 2px`；弹窗 `role=dialog` + `aria-modal=true`；Esc 可关 |

## 2. 前台逐路由走查表（12 路由）

> 图例：**✅ 通过**｜**⚠️ 有缺陷**（列缺陷号）｜**⏸ 待走查**（页面仍为占位组件 `PagePlaceholder`，或依赖登录/真调数据，转 R2）。
> R1 结论口径：只对本轮已落地并可渲染的视图出判定；占位视图不计缺陷、不计通过。

| 路由 | 页面 | 1440 | 1920 | 390 | 备注 |
|---|---|---|---|---|---|
| `#/` | 首页（Hero 公告+搜索+资讯面板 / AI 工具 / 常用资源 / 公开课程） | **⚠️ P2×2** | 同左 | ✅ | R2 首轮：`.hero-layout` 网格 `minmax(0,1.618fr) minmax(0,1fr)` 与原型一致 ✓、横向溢出 0 ✓（390 全新上下文复测 4 次均为 0）、课程卡 3 张 ✓；缺陷 UI-R1.1-05（`.hero-search` 实测 620px，原型 ≤1600 为 680px，且 HomeView 无 `@media (min-width:1600px)`，「≥1600 改 1.5:1 / 搜索 760」未落地）＋ UI-R1.1-06（实测时刻公告胶囊 `.hero-notice` 未出现，观察项） |
| `#/navs` | 资源导航 | **✅ R1.1 复验通过** | ✅ | ✅ | R1 四项 P1（UI-R1-01～04）**全部关闭**，实测见 §6.2；残留 1 项 P2（UI-R1.1-01 筛选面板吸顶）。视觉与冻结原型 A/B 已一致：面包屑 + 232px 分类面板 + 分类色组头 + 三列卡 |
| `#/items` | AI 工具·AI 智能体 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `ItemsView.vue` 占位；待落地后走双视图切换 / 三列卡 / 排序 |
| `#/items?tab=toolbox` | AI 工具·工具箱 | ⏸ R2 | ⏸ R2 | ⏸ R2 | 同上（16 环节 + 5 类型筛选） |
| `#/tool/:code` | 工具箱工具详情 | **⚠️ P2×1** | ✅ | ⚠️ | 主体通过：无溢出、无失败态误报、P0「后续接入」Pill 在位；缺面包屑（UI-R1-10）。实测 `#/tool/A01`（128 条工具箱数据） |
| `#/item/:slug` | AI 智能体详情 | ✅ | ✅ | ✅ | 实测 `#/item/country-market-radar`：面包屑 ✓、运行卡 `.run-card` `sticky top:92px` ✓、无溢出 ✓；不存在 slug → `.fail-state` ✓。计费预演 / 余额不足 / 积分退回三态依赖登录与真调，转 R2 |
| `#/result/:id` | 调用结果 | **⚠️ P2×1** | ✅ | ✅ | 未登录访问：当前页弹登录弹窗 ✓、hash 未被整页改写 ✓；但同页同时渲染 `.fail-state`（应为未登录引导态）→ UI-R1-10。已登录正文/沙箱自适应高度转 R2（M2 真调闭环后） |
| `#/contents` | 资讯列表 | **⚠️ P2×2** | ✅ | ✅ | R2 首轮：12 张资讯卡 + 4 个频道 Tab 渲染、横向溢出 0；缺陷＝类名偏离（UI-R1.1-04，见 §7 裁定）＋ `var(--brand,#1450f2)` 死值 4 处（UI-R1.1-02） |
| `#/content/:id` | 资讯详情 | **✅ P2×1** | ✅ | ✅ | R2 首轮：面包屑 ✓、相关阅读 3 张 `.content-card` ✓、正文无 `<img>` 依赖 ✓、横向溢出 0 ✓；正文容器沿用 `.article-card` 与列表卡片同名不同义 → 随 §7 裁定改 `.article-shell` |
| `#/courses` | 公开课程 | **⚠️ P2×1** | ✅ | ✅ | R2 首轮：6 张课程卡、横向溢出 0；缺陷＝`CoursesView.vue:333 rgb(20 80 242 / 8%)` 自创品牌蓝**实渲**，实测 `#/courses` 6 个 `.course-level` 命中 `20, 80, 242`（UI-R1.1-02） |
| `#/course/:id` | 课程详情 | **✅** | ✅ | ✅ | R2 首轮：面包屑 ✓、头图走 `--cat-grad` 渐变（实测 `linear-gradient(135deg, rgb(238,244,255) …)`，无 `<img>`，符合契约）✓、更多课程 3 张 ✓、横向溢出 0 ✓ |
| `#/search?q=` | 全局搜索 / 命令面板 | **⚠️ P2×1** | ✅ | ✅ | 结构通过：五分组渲染、`.search-empty` 空结果态在位、无溢出；离 Token 色 23 处（UI-R1-05）。键盘上下选择/回车转 R2 |
| `#/login`、`#/register`、`#/me` 及子页 | 登录注册弹窗 / 个人中心 | ✅（弹窗）/ **⚠️ P2×1**（`#/me*`） | 同左 | 同左 | 弹窗 ≤560 实测转底部抽屉：`border-radius: 24 24 0 0`、`bottom: 0`、宽 = 视口 390、`max-height: 776.48px = 92vh` ✓、`role=dialog`+`aria-modal` ✓、Esc ✓；注册校验保留已填内容 + `--error-ring` ✓。**`#/me`、`#/me/points`、`#/me/records` R2 首轮通过**：游客态实测 `.auth-guide=1` + 弹窗 1 + **`.fail-state=0`**，与 `test/selector-contract` v1.1.4 及 `02` §2 P 列一致；缺陷＝弹窗不随路由清理（UI-R1.1-03） |

## 3. 后台逐页走查表（20 页）

> R1 未覆盖后台：本轮派单范围为门户前台（WP-08/09）视觉还原，后台 20 页依赖真后端冒烟，整体转 **R3**。
> R1 已顺带核验一项 `04` §4 ④ 收口项：**后台深色侧栏 `--adm-*` Token 迁移已闭环**——`admin-web/src/styles/tokens.css` 内定义 38 项，`admin.css` 中 49 处 `--adm-*` 全部为 `var()` 引用、**无残留自补定义块**（`grep '^\s*--adm-[a-z-]*:' admin.css` → 0 命中），符合 §4 ④ 验收口径。

| 分组 | 路由 | 页面 | 1440 | 1920 | 390 | 备注 |
|---|---|---|---|---|---|---|
| 工作台 | `#/dashboard` | 运营概览 | 待走查 | 待走查 | 待走查 | 统计卡、最近调用、分类分布、快捷操作、最近审计 |
| 门户内容 | `#/categories` | 分类管理 | 待走查 | 待走查 | 待走查 | 停用分类同步隐藏前台 |
| 门户内容 | `#/navs` | 资源导航 | 待走查 | 待走查 | 待走查 | 列表/筛选/上下架 |
| 门户内容 | `#/contents` | 资讯内容 | 待走查 | 待走查 | 待走查 | 频道、来源链接校验 |
| 门户内容 | `#/courses` | 公开课程 | 待走查 | 待走查 | 待走查 | 大纲每行一章 |
| AI 能力 | `#/items` | AI 工具管理 | 待走查 | 待走查 | 待走查 | 11 列；AI 接入配置分组；输入字段可视化构建 |
| AI 能力 | `#/providers` | 模型供应商 | 待走查 | 待走查 | 待走查 | 7 列无密钥字段 |
| AI 能力 | `#/models` | 模型管理 | 待走查 | 待走查 | 待走查 | 10 列；密钥仅掩码/待配置；条件字段 |
| AI 能力 | `#/mcp` | MCP 工具 | 待走查 | 待走查 | 待走查 | 被引用禁删 |
| 用户与计费 | `#/users` | 用户管理 | 待走查 | 待走查 | 待走查 | 12 列；积分调整必填原因 |
| 用户与计费 | `#/rules` | 积分规则 | 待走查 | 待走查 | 待走查 | 注册赠送/每日登录/公告 |
| 用户与计费 | `#/invocations` | 调用记录 | 待走查 | 待走查 | 待走查 | 详情含消耗与退回 |
| 系统管理 | `#/depts` | 组织架构 | 待走查 | 待走查 | 待走查 | 树形表格、展开折叠、删除守卫 |
| 系统管理 | `#/roles` | 角色权限 | 待走查 | 待走查 | 待走查 | 权限树级联、全部权限回显 |
| 系统管理 | `#/menus` | 菜单权限 | 待走查 | 待走查 | 待走查 | 三级树、按钮类型联动 |
| 系统管理 | `#/tenants` | 企业管理 | 待走查 | 待走查 | 待走查 | 租户 + 套餐双表、续期 |
| 系统管理 | `#/dict` | 字典管理 | 待走查 | 待走查 | 待走查 | 左类型右数据 |
| 系统管理 | `#/configs` | 参数设置 | 待走查 | 待走查 | 待走查 | 内置参数不可删、刷新缓存 |
| 系统管理 | `#/loginlogs` | 登录日志 | 待走查 | 待走查 | 待走查 | 解锁、清空二次确认 |
| 系统管理 | `#/logs` | 审计日志 | 待走查 | 待走查 | 待走查 | 检索与详情 |

## 4. 前端 A/B 对 UI 契约可落地确认（M1 出口项，v1.1 增量）

| 确认方 | 范围 | 结论 | 待确认 / 转办事项 | 日期 |
|---|---|---|---|---|
| 叶问（前台 A，WP-08a portal-web） | `02` §1/§2 全表（L/E/X/P，含游客引导登录、积分不足、调用失败退回）＋ `03` 前台组件（顶栏 / 命令面板 / 卡片族 / 双视图 / 频道切换 / 筛选面板 / 运行卡 / 登录注册弹窗 / 结果页框架） | **可行，无阻塞缺口** | 补注 4 项已在 v1.1 处理：① 频道色 / 类型色 / 断点正式命名（`01` §3 / §4 / §6）；② `#/me/points`、`#/me/records` 补列（`02` §2）；③ ≤980 顶栏搜索 / 账号收纳进抽屉明示（`03` §2）；④ 演示账号一键登录「原型专有、不进生产」无冲突（`02` §2.1） | 2027-01-01 |
| 黄飞鸿（后台 B，WP-07a admin-web） | `02` §3 管理后台状态枚举 ＋ `03` §4 后台组件引擎；另 A1 用户管理两 Tab、API 契约 `03-api-admin.md` §12 四项口径、API 契约 20 页总览 | **可行，无阻塞缺口** | 3 项待契约口径已闭环（回执经 PM 2027-01-01 转达）：① 数据守卫引用数：`R.msg` 返回含 `{n}` 具体原因——确认，`http.ts` 已对「HTTP 2xx 且 `code !== 200`」统一按业务 toast 展示 `R.msg`（含 `{n}`），601 无需特判；② 模型按供应商过滤：`GET /system/model/modelList?category=chat&providerCode=`，前端以 `providerCode` 为 key 与 `/system/provider/list` 的 `providerName` 本地映射——确认；③ 角色「全部权限」：前端全量展开 `menuIds` 提交、`menuCheckStrictly` 保留父子 id、回显与全量菜单集合比对——确认。另确认：A1 两 Tab（门户用户 `/portal/admin/user/portal/**` ↔ 后台账号 `/system/user/**`）、后台登录复用 `/auth/login` + `clientid: pc` + `Authorization: Bearer`、20 页 key 与 WP-07a 路由一一对应；④ 深色侧栏 `--adm-*` 缺口：已在 `01` §7 收编为正式 Token，WP-07 迁入 `tokens.css` 并删 `admin.css` 自补块。黄飞鸿所提 7 项字段/入参级契约调整属 API/DB 契约范围（PM 判定与 UI 契约无关，已转乔峰写入契约 v1.0 定稿） | 2027-01-01 |

结论：前台 A（叶问）与后台 B（黄飞鸿）均已确认「可行，无阻塞缺口」，M1 出口项「前端 A/B 确认状态可落地」已闭环（`02` §4 已勾选）。

## 5. 走查结论记录（阶段 6/7 填写）

| 轮次 | 日期 | 范围 | 问题数（P0 阻断 / P1 严重 / P2 一般） | 关闭情况 | 结论 |
|---|---|---|---|---|---|
| R1.1 | 2027-01-02 | ① R1 四项 P1 复验（`#/navs` 五档断点）② 随 PR 收的 P2 复验 ③ 新落地 5 组视图首轮（`#/`、`#/contents`、`#/content/:id`、`#/courses`、`#/course/:id`、`#/me`、`#/me/points`、`#/me/records`） | 复验关闭 **4 P1 + 4 P2**；新开 **0 P0 / 0 P1 / 6 P2** | R1 的 UI-R1-01～04（P1）与断点集、底部留白、NavsView 离 Token、图标配色（P2）已实测关闭；UI-R1-05 部分关闭（NavsView 归零，SearchView 23 处未动）；UI-R1-06/07/10/11 未在本 PR 范围 | **通过**：`#/navs` 与冻结原型 A/B 已一致，前台 12 路由中 11 条完成首轮判定（`#/items` 双视图仍待落地）；R1.1 新开 6 项均为 P2，可随 M4 一并收，不阻塞合入 |
| R1.2（确认性复跑） | 2027-01-02 | develop `32002d1`（含 `1c58aa1`）+ **mock 数据** + 隔离 worktree 自建 serve，第二人独立取数；范围＝R1 四项 P1 复验 ＋ `#/navs`、`#/contents`、`#/courses`、`#/` 四页三断点逐断点留证 ＋ PM 点名的「390 vs ≤980」口径差定点验证 | 复验关闭 **4 P1**（与 §6.3 数值互证）；新开 **0 P0 / 1 P1 / 2 P2**；**更正 1 条**（§6.3 的「`#/` 390 溢出＝测量假象」） | UI-R1-01～04 独立复验全关闭；口径差结论＝980 系原型 `client.css:795` 自带阈值、非放宽，390 实测横滚 424px 且页面溢出 0；`UI-R1.2-01` 以 A/B/C/D 单变量二分证成因 | **R1 四项 P1 确认关闭，D 域三断点留证自本笔覆盖四页**；但 `UI-R1.2-01`（首页 390 横向溢出 47px，公告文案触发）为 **main 前必修 P1**——一行 `.hero-copy{min-width:0}` 即可归零，已证；`UI-R1.2-02` 首页锚点零登记需先补契约，否则 QA 启用 `#/` 断言必假红 |
| R1.2 收口（`ed8955b`） | 2027-01-02 | 叶问钉住的现网靶 `ed8955b`（v1.1.9：`.hero-copy{min-width:0}` 修复 + §2.8 首页锚点登记）；同法隔离 worktree 5211 + mock，四页 × 三断点重打戳 ＋ 390 归零判据 ＋ §2.8 grep 核对 | 关闭 **UI-R1.2-01（P1）＋ UI-R1.2-02（P2）**；仍在册 **1 P2**（UI-R1.1-01 面板吸顶，三轮读数一致） | 390 页面溢出 `47px → 0`（4/4 全新上下文，公告 41 字仍渲染＝同数据态对照）；`.hero-copy` `auto → 0px`；轨道 `421.406px → 358px`；§2.8 类名 15/15 存在、行号 15/19 中（4 处为区间起点）、运行时 13/16（未命中三条属状态态）；R1 四项 P1 在新靶复现关闭 | **D 域四页三断点可签「无阻塞缺陷」（0 P0 / 0 P1）**——§6.3.1 预设的签字条件已满足。唯 `#/items` 按 §7.4 裁定另计：智能体与工具箱桌面均应为 **3 列**（原型 `.tool-grid:391`／`.toolbox-grid:955`），现实现 4 列，首轮整体暂缓 | 
| — | — | — | — | — | 待阶段 6/7 |

## 6. R1 缺陷清单（2027-01-02，走查人 貂蝉；均指派 FE-1 叶问）

严重级口径：**P0** 阻断（功能不可用/破版）｜**P1** 严重（偏离冻结契约或原型主结构，影响验收）｜**P2** 一般（细节还原、Token 治理）。
每条给出「契约/原型依据 → 实测证据 → 落点文件:行 → 修复要求」。证据为 Chromium 计算样式实测值，非目测。

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| UI-R1-01 | P1 | `#/navs` 站点网格为 **4 列**，契约与原型均为 **3 列** | `04` §2 备注「右三列站点卡」；原型 `client.css:356 .nav-grid{repeat(3,…)}` | 实现 1440→`335px×4`、1920→`391px×4`；原型 1440→`364px×3` | `NavsView.vue:266` | 改 `repeat(3, minmax(0,1fr))`，并按原型断点降级：≤980 两列、≤640 单列（原型 `client.css:789/897`） |
| UI-R1-02 | P1 | `#/navs` 信息架构偏离：缺左侧 232px 分类筛选面板、缺按分类分组（分类色组头 +「全部 N 个 →」）、缺面包屑 | `04` §2 备注「左筛选静态」；原型 `app.js:1047-1097`（`filter-panel` + `nav-group` + `crumbsHtml`）、`client.css:431-432` | 实现无 `.filter-panel`、无分组、`crumbs=false`（同工程 `#/item/:slug` 已有面包屑，组件可复用） | `NavsView.vue:108-189` | 采用 `catalog-layout`（232px + `minmax(0,1fr)`）：左侧分类面板（含计数、选中态品牌蓝），右侧「共 N 个站点 · 按热度排序」+ 按分类分组；补面包屑（首页 › 资源导航 › 分类） |
| UI-R1-03 | P1 | 8 套分类色未落地：站点卡 logo 底统一浅蓝，且该浅蓝是**自创品牌蓝** `#1450f2`（Token 品牌蓝为 `--brand:#045cf2`） | `01` §2 分类色 8 套；`tokens.css:100-148` 已定义 `.cat-*`；原型卡片按分类着色（`app.js:1068 cat-<color>`） | 实测 `.site-logo` `background: rgba(20, 80, 242, .08)` 而 `color: rgb(4, 92, 242)`——同一元素双色；该色族命中 44 个元素 | `NavsView.vue:297-298` | 卡片按所属分类挂 `.cat-*` 类，logo 底/图标取 `var(--cat-soft)`/`var(--cat)`；删除 `rgb(20 80 242 / 8%)` |
| UI-R1-04 | P1 | 违反 G8：移动端分类条不换行横滚缺失，390 下换行 5 行，把首屏站点卡挤出折叠线 | `04` §1 G8；原型 `client.css:795-796`（≤980 `.filter-panel{display:flex;overflow-x:auto;scrollbar-width:none}`） | 390 实测 `.cat-bar` `flex-wrap: wrap`、`overflow-x: visible`、chips 高约 5 行 | `NavsView.vue:223-241`、`:437` | 分类条在 ≤980 改 `flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none`（或按 UI-R1-02 改为左侧面板 + 移动端横滚条） |
| UI-R1-05 | P2 | 离 Token 色值：`NavsView` 25 处、`SearchView` 23 处 `var(--x, 自创fallback)`，fallback 与 Token 实值不符（永不生效的误导性死值），另有自创实色 | `tokens.css:4` 「不得另起一套色值」；`01` §1 | 实测 `rgb(107,116,128)`/`rgb(229,233,240)` 未渲染（fallback 死值确认）；`.site-badge.hot` 实渲 `rgb(194,65,12)` ≠ `--warning #c77700`；`.site-tag` 底 `rgb(243,245,249)` 非任何 Token | `NavsView.vue:202,211,233,278,297,321,325,347,380,410`、`SearchView.vue:251,254,272,281,319,328,350,372,409,433,442` | 去掉全部 fallback 字面量，改纯 `var(--token)`；角标语义色改 `--success`/`--warning`，浅底改 `--canvas`/`--surface-2`/`--brand-softer` |
| UI-R1-06 | P2 | 卡片圆角 16px、搜索框 14px、hover 阴影 `0 10px 26px rgb(15 23 42/8%)` 均未取 Token | `01` §5 `--radius*`/`--shadow-*` | 实测 `.site-card` `border-radius: 16px`（Token 为 14/20/28） | `NavsView.vue:279,284-288,212` | 圆角与阴影统一引用 `var(--radius-lg)`/`var(--shadow-sm)` 等 |
| UI-R1-07 | P2 | 空态与失败态视觉降级：图标底用灰 `rgb(241,244,249)`，原型为品牌浅底 + 品牌色图标；空态标题层级与按钮层级偏高 | `02` §1 E/X 行；原型 `app.js:1036`（`fail-ico` 用 `--brand-soft`/`--brand`）、`app.js:1061`（`h3` + `btn-ghost btn-sm`） | 实测 `.fail-icon`/`.empty-icon` `background: rgb(241,244,249)`、`color: rgb(102,112,133)`；空态标题 `H2` + `btn btn-primary` | `NavsView.vue:367-413` | 图标底改 `var(--brand-soft)`、图标色 `var(--brand)`；空态标题降为 `h3` 语义、按钮改次级；文案对齐原型「浏览全部站点」 |
| UI-R1-08 | P2 | 自创断点 900 / 620，不在契约断点集内 | `tokens.css:85-90` §6（≤1600/≤1320/≤1180/≤980/≤768/≤640/≤560） | `NavsView.vue:432,437` | 同左 | 改用契约断点 980 / 640（与 UI-R1-01/04 合并修复） |
| UI-R1-09 | P2 | 列表底部留白 64px，原型 72px | 原型 `client.css:431 .catalog-layout{padding:26px 0 72px}` | 实测 `.navs-page` `padding-bottom: 0px`，网格底到页脚 64px | `NavsView.vue:193` | 页面容器补 `padding-bottom: 72px` |
| UI-R1-10 | P2 | ① `#/tool/:code` 缺面包屑；② `#/result/:id` 未登录时除登录弹窗外同页仍渲染 `.fail-state`，语义应为「未登录引导」而非「结果不存在」 | `02` §2 `#/result/:id` P 列「未登录＝当前页弹登录弹窗 + `redirect` 回跳」 | 实测 `#/tool/A01` `crumbs=false`；`#/result/inv-1` 未登录：`.modal-panel` 出现 ✓、hash 保持 ✓，但 `fail-state=true` | `ToolDetailView.vue`、`ResultView.vue` 守卫顺序 | 工具详情补面包屑；结果页在鉴权守卫未通过时只呈现引导态（弹窗 + 未登录占位），不渲染数据失败态 |
| UI-R1-11 | P2 | 页脚统计 Pill 缺 2 个（原型 3 个：资源站点数 / AI 工具数 / 失效自动退回） | 原型 `index.html` 页脚 + `app.js:382` 区 | 实测实现页脚仅「失效自动退回」 | `AppFooter.vue` | 补齐两个统计 Pill（数据取公开统计接口，失败时隐藏不报错） |

### 6.1 R1 通过项（可作为后续轮次的回归基线）

- G1 横向溢出：8 路由 × 3 断点全部 `overflowX = 0`。
- G2 容器宽度：1376 / 1600 / 358px，与 `min(1600px, 100%-64px)` 及 ≤640 边距口径一致。
- G7 顶栏：72px、`sticky`、未滚动仅发丝线、滚动后轻投影，与 `04` §1 G7 完全一致。
- G6/G9 弹窗与无障碍：`role=dialog` + `aria-modal=true`、Esc 关闭生效、≤560 底部抽屉（`24 24 0 0`、`bottom:0`、`max-height=92vh`）、skip-link 首位、`:focus-visible` `outline: solid 2px`、注册校验保留已填内容并套 `--error-ring`。
- 智能体详情页：面包屑、运行卡 `sticky top:92px`、不存在时 `.fail-state`，均符合契约。
- 后台 `--adm-*` Token 迁移（`04` §4 ④）已闭环。

### 6.3 R1.1 复走查（2027-01-02，走查人 貂蝉；被测 PR #37 分支 `e749948`，真后端 183:6039）

**R1 四项 P1 复验：4/4 关闭**（判据与 R1 完全一致，同一脚本复跑）

| R1 编号 | 判据 | R1.1 实测值 | 结论 |
|---|---|---|---|
| UI-R1-01 | 网格列数与断点 | 1440 `364px×3`｜1920 `438.67px×3`｜980 `453px×2`｜640 `608px×1`｜390 `358px×1`；`?cat=market` 同口径 | **关闭**（与原型 `client.css:356/789/897` 一致） |
| UI-R1-02 | 面包屑 + 232px 分类面板 + 分类分组 | `crumbs=true` 全断点（含带 `?cat=`）；`.catalog-layout` + `.filter-panel` + `.nav-group` 渲染；「共 44 个站点 · 按热度排序」在位 | **关闭** |
| UI-R1-03 | 分类色落地 + 自创蓝归零 | 卡片容器类名含 `cat-blue` 等 8 套类；`NavsView.vue` 内 `#1450f2`/`rgb(20 80 242)` grep 命中 **0**；运行时 off-brand 元素 **0** | **关闭** |
| UI-R1-04 | ≤980 分类面板横滚 | 980/640/390 实测 `position: static` + `overflow-x: auto`，页面级 `overflowX = 0` | **关闭** |

**随 PR 收的 P2 复验**：断点集 900/620 → 1180/980/640 ✓；底部留白 `padding: 26px 0 72px` ✓（`NavsView.vue:335`）；空态/失败态图标改走 `var(--cat-grad)/var(--cat-soft)` ✓；`NavsView` 离 Token 死值 25 → **0** ✓。`UI-R1-05` 仅部分关闭（`SearchView` 23 处未动，叶问已声明下一笔单独收）。

**R1.1 新开缺陷（0 P0 / 0 P1 / 6 P2，均指派 FE-1）**

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| UI-R1.1-01 | P2 | 筛选面板吸顶，违反 G8 | `04` §1 G8「筛选面板不吸顶」；原型全文件 `sticky` 仅用于 header / `.detail-rail` / `.account-side`（`client.css:5/507/667`），`.filter-panel` 无 | 实测 1440/1920 `.filter-panel` `position: sticky`、`top: 92px` | `NavsView.vue:342-343` | 删 `position: sticky; top: 92px`（≤980 已是 `static`，保留横滚） |
| UI-R1.1-02 | P2 | 自创品牌蓝在新落地视图复现 | `tokens.css:4`「不得另起一套色值」；`--brand: #045cf2` | 实渲：`#/courses` 6 个 `.course-level` 命中 `20, 80, 242`（`CoursesView.vue:333`）；死值 `var(--brand,#1450f2)`：`ContentsView.vue:235/239/351/367`、`CoursesView.vue:220/224/225/332`、`SearchView.vue` 多处 | 同左 | 实渲值改 `var(--brand-soft)`/`rgb(4 92 242 / 8%)`；死值 fallback 全删 |
| UI-R1.1-03 | P2 | 未登录弹窗不随路由清理，遮挡公开页 | `02` §1 P-游客引导：「**当前页**弹出」＋记录 redirect | 实测：`#/me` 游客弹窗打开后导航到 `#/contents`，`.modal-panel` 仍为 1；干净上下文直接访问 `#/content/9` 为 0；Esc 可关 | `App.vue`（路由 watch 只关 drawer）、`stores/auth` | 路由变更时关闭 AuthModal（保留 `redirect` 与已填草稿），与 drawer 同处理 |
| UI-R1.1-04 | P2 | 资讯卡 / 频道切换类名双轨，且 `.article-card` 同名两义 | 原型 `client.css:941 .content-card`、`client.css:929 .channel-tabs`；`03` §39 `.channel-tabs`；`portal-selectors` 已登记 `articleCard → .content-card` | 实测 `#/contents`：`.article-card`=12、`.ch-tab`=4、`.content-card`=0；`#/content/:id`：`.article-card`=1（正文容器）+ `.content-card`=3（相关阅读） | `ContentsView.vue:115/124/161`、`ContentDetailView.vue:142` | 按 §7 裁定改名；统一前 QA 用并集选择器（§7.3），不因类名差异判缺陷（PM V3.45 ④） |
| UI-R1.1-05 | P2 | 首页搜索宽与 ≥1600 升档未落地 | `04` §2「≥1600 改 1.5:1、搜索最大 760」；原型 `client.css:138`（≤1600 为 680px）、`:140-141`（≥1600 为 1.5fr + 760px） | 实测 1440 `.hero-search` `max-width: 620px`；`HomeView.vue` 媒体查询仅 1260/1180/980/768/560，**无** `@media (min-width: 1600px)` | `HomeView.vue:345-356` 与媒体查询区 | 默认 680px，补 `@media (min-width:1600px)` 改 `1.5fr` + 760px |
| UI-R1.1-06 | P2（观察项） | 首页公告胶囊实测未出现 | `02` §2 `#/` E 列「公告未配置则不显示胶囊」——未配置时不显示是**合规**的 | 实测时刻 `.hero-notice` 未渲染（`v-if="announcement"`），而后端 `/portal/public/home` 的 announcement 有值（虚竹 seq=89 实读） | `HomeView.vue:89` | 由 QA 用真接口确认胶囊常态出现；我据此再判，不凭单次读数定级 |

**测量更正（诚实记录）**：R1.1 首测报出 `#/` 390 下 `overflowX = 47`，随后用 4 次全新浏览器上下文复测均为 **0**，判定为复用同一 page 造成的测量假象，**不判缺陷**。后续走查一律按「每个断点全新上下文」执行。
> ⚠️ **该「测量假象」定性已被 §6.3.1 的因果实验推翻**：47px 是真的、可稳定复现的缺陷，读数为 0 的原因是**复测时公告胶囊 `.hero-notice` 未渲染**（真后端该时刻 announcement 无值，见 UI-R1.1-06），而非 page 复用。原判定请按「数据态相关的条件触发缺陷」重新理解；对应缺陷见 **UI-R1.2-01（P1）**。这条不是取数人的操作失误——两轮用的是不同数据态，单凭「同一断点复测 4 次」无法区分「内容相关」与「测量假象」，必须做元素级二分才能定因（见下）。

### 6.3.1 R1.2 确认性复跑（2027-01-02，走查人 貂蝉；被测 develop `32002d1`，mock 数据）

§6.4 曾预留「运行时切到 develop `32002d1` 后做一次确认性复跑，只补差异」，本节即该复跑，且按 PM V3.41/V3.42 点名的 **390 横滚口径差**做定点验证。

**取证条件（与 §6.3 唯一差异＝基线与数据态）**

| 项 | 取值 |
|---|---|
| 权威读数 | 只认 `api.github.com` 服务端；本机 `git ls-remote` 走 `ssh://git@ssh.github.com:443` 解析 20.205.243.160（真 GitHub，未劫持），`https://github.com` 在本网段仍回镜像值，一律作废 |
| 被测基线 | develop `32002d1`（`git merge-base --is-ancestor 1c58aa1` ＝真，含 R1 四项 P1 收口）；文档与复跑期间远端已前推至 `6dc0aec` |
| 运行形态 | **自建隔离 worktree**（不共用他人 serve 工作树）+ 私有端口 `127.0.0.1:5211` + **dev 态 mock**（`VITE_USE_MOCK` 未设 → `import.meta.env.DEV` 默认 `true`，与 R1 同法），**全程不触 183:6039、不占重建窗口、真调 0 次** |
| 渲染内核 | Playwright `chromium.launch(executablePath=系统 Chrome)`；断点 1440 / 1920 / 390（`#/navs` 另加 980 / 640）；**每断点全新 context** |
| 控制台 | 4 路由 × 3 断点共 12 组采样 **零 error / 零 pageerror** |

**R1 四项 P1 独立复验：4/4 关闭（与 §6.3 数值互证）**

| R1 编号 | 判据 | 本轮实测值（计算样式，非目测） | 结论 |
|---|---|---|---|
| UI-R1-01 | 站点网格 3 列 | 1440 `.nav-grid` ＝ `364px 364px 364px`、首行卡数 3；1920 ＝ `438.656px×3`；390 ＝ 单列 `358px`、44 张卡 44 个 `.nav-card`。与原型 `client.css:356`（1440 → `364px×3`）逐值吻合 | **关闭** |
| UI-R1-02 | 左 232px 面板 + 分组头 + 面包屑 | `.catalog-layout` ＝ `232px 1116px`@1440 / `232px 1340px`@1920（原型 `:431` 同）；`.filter-panel` 实测宽 **232.0px**、内含 9 个 `.filter-opt`（8 分类 + 全部）；`.nav-group-head` **8** 个（含 `h2` 组名 + `.nav-group-more`「全部 N 个」）；`.crumbs` 在位＝`首页 › 资源导航`；`.catalog-count`＝`共 44 个站点 · 按热度排序` | **关闭** |
| UI-R1-03 | 8 套分类色 + logo 底双色 | 8 组分别挂 `cat-blue/violet/rose/cyan/amber/emerald/indigo/teal`；`.nav-mono` `background-image` 为 **8 个互不相同** 的 `linear-gradient(135deg,…)`（如 blue `rgb(238,244,255)→rgb(219,232,255)`），`color` 为 8 个不同 `var(--cat)`（blue＝`rgb(4,92,242)`＝Token `--brand #045cf2`）；`#/navs` 运行时自创蓝 `rgba(20,80,242,*)` 命中 **0**；源码 `NavsView.vue` grep `#1450f2`／`rgb(20 80 242` 命中 **0** | **关闭**（R1 的「同元素双色」现象在 navs 域已消失） |
| UI-R1-04 | 移动端分类条横滚（G8） | 390：`.filter-panel` `position: static`、`overflow-x: auto`、`flex-wrap: nowrap`、`scrollbar-width: none`，**`scrollWidth 780 vs clientWidth 356 → 可横滚 424px`**，且页面级 `overflowX = 0`；640：可横滚 174px、页面 0；980：`scrollWidth 914 = clientWidth 914`（内容恰可容，无需滚，属正常） | **关闭** |

**PM 点名的「390 vs ≤980」口径差——定论**：R1 登记把「390 实测到的现象」写成了「390 判据」，而原型 `client.css:795` 原文即 `@media (max-width: 980px) { .filter-panel { position: static; display: flex; overflow-x: auto; scrollbar-width: none } }`。**980 是原型自带阈值，不是实现方放宽**；实现逐字对齐该条。实测 390 真横滚（424px）且不产生页面横向溢出 → 验收成立。判据文字建议在 §1 G8 统一改写为「**≤980 分类面板 `overflow-x:auto` 横滚；390 为必测点**」，避免下轮再被读成放宽。（即 PM V3.41 §五 提醒的「阈值放宽不等于验收通过」——本轮结论是：阈值未放宽，但**必须**在 390 实测，已实测通过。）

**R1.2 新开缺陷（0 P0 / 1 P1 / 2 P2）**

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| **UI-R1.2-01** | **P1**（条件触发） | `#/` 首页 390 断点**页面级横向溢出 47px**，违反 G1；触发条件＝公告胶囊 `.hero-notice` 渲染且文案较长（≥约 30 字）。公告由后台可配，属常态内容 | §1 G1「三断点下无横向滚动条」；原型 `client.css:134` 明确有 `.hero-copy { min-width: 0 }`，`client.css:289` 的 ≤980 段用 `grid-template-columns: 1fr` | ① **4 次全新上下文复现同值**：`overflowX=47 / innerWidth=390 / .hero-layout 容器宽 358px 但网格轨道 `421.406px` / `.hero-copy min-width: auto`**（4/4，非假象）**；② 元素级二分（同一 page 内单变量注入）：A 公告在位（41 字，`.hero-notice-text` `white-space: nowrap`）→ `47px / 轨道 421.406px`；B 移除 `.hero-notice` → **0 / 358px**；C 文案缩到 1 字 → **0 / 358px**；D 公告全在、仅注入 `.hero-copy{min-width:0}` → **0 / 358px**；③ 溢出者链＝`.hero-copy`/`.hero-notice`/`.hero-search`/`.hero-trending`/`.hero-news` 全部 `right=437.4 > 390` | `HomeView.vue:290-294`（`.hero-layout` ≤980 段 `grid-template-columns: 1fr`）＋ 缺 `.hero-copy{min-width:0}`；`HomeView.vue:89`/`.hero-notice-text` `nowrap` | 补 `.hero-copy { min-width: 0 }`（对齐原型 `:134`）——D 组已证明**这一条即足以归零**；另建议 `.hero-notice-text` 由 `nowrap` 改 `white-space: normal` 或加 `min-width:0`，使长公告可换行而不是撑破轨道 |
| UI-R1.2-02 | P2 | 首页**结构键在契约里零登记**：`portal-selectors.md` 全文 grep `announce-pill`／`news-panel`／`panel-zero`／`hero-*` **命中 0**，而实码用的是 `.hero-notice` / `.hero-news` / `.hero-lead` | `test/selector-contract/portal-selectors.md` §5 把 `HomeView` 列为「已实现（本表锚点有效）」，但 §1 SEL / §2.5 / §4 TXT 无任何首页锚点行 | 实测 `#/`：`.news-panel`=0、`.hero-news` 存在；QA 若按申报的键名断言必然取空 | `test/selector-contract/portal-selectors.md` §1/§5 | 首页锚点必须**登记实码真名**（`.hero-layout`/`.hero-copy`/`.hero-notice`/`.hero-notice-text`/`.hero-search`/`.hero-trending`/`.hero-news`/`.hero-news-item`/`.hero-lead`），或在 §7 双轨裁定下先给并集；**登记前陈圆圆不要启用 `#/` 结构断言**（否则假红会误记到 FE） |
| UI-R1.2-03 | P2 | 首页把 R1 已清的离 Token 死值成批带回；`#/courses`、`#/search` 自创品牌蓝仍实渲；`.nav-mono` 相对原型缺三行细节 | `tokens.css:4`「不得另起一套色值」；`--brand: #045cf2`；原型 `client.css:193` | 源码计数（develop `32002d1`）：`var(--x, 字面 fallback)` ＝ **HomeView 52 处**，`NavsView`/`SearchView`/`ContentsView`/`CoursesView` ＝ **各 0**；裸写自创蓝 `rgb(20 80 242 / 8%)`（＝`#1450f2`）＝ `CoursesView.vue:333`、`SearchView.vue:373/410`（另 `ItemsView.vue` 24 处死值＋同型自创蓝，**归 FE-2 黄飞鸿**，V3.34 ⑦）；运行时正则匹配 `rgba?(20,80,242,α)`：`#/navs` **0**、`#/contents` **0**、`#/` **0**、`#/courses` **6**（`.course-level` bg `rgba(20,80,242,.08)` 配 `color rgb(4,92,242)`，与 UI-R1-03 同型「双色」）、`#/search` **1**（`.item-badge`）；`.nav-mono`（`NavsView.vue:490-502`）少原型 `:193` 的 `border: 1px solid rgba(255,255,255,.8)`、`box-shadow: inset 0 0 0 1px rgba(10,16,32,.03)`、`line-height: 1` | `HomeView.vue` 样式段、`CoursesView.vue:333`、`SearchView.vue:373/410`、`NavsView.vue:490-502` | 自创蓝实渲值改 `var(--brand-soft)` 或 `rgb(4 92 242 / 8%)`；HomeView 52 处 fallback 随 M4 一并清（不单独阻塞）；`.nav-mono` 三行细节按原型补齐 |

> **与 §6.3 的两处账面校正（基线不同所致，非读数冲突）**：① §6.3 记「`UI-R1-05` 仅部分关闭——`SearchView` 23 处未动」是在 PR #37 `e749948` 上读的；在 develop `32002d1` 上 `SearchView` 的 `var(--x, 字面)` 已归 **0**，故 `UI-R1-05` 在权威基线上除 `HomeView`（新带入 52 处）与 FE-2 的 `ItemsView` 外应记**已关闭**。② §6.3 的 `UI-R1.1-06`（公告胶囊未出现）当时记为观察项——它恰好**掩盖了 `UI-R1.2-01`**：胶囊缺席时 390 溢出为 0，出现即为 47px。两条应合并处理，不能各自判「无缺陷」。

**其余三页本轮补齐的 D 域逐断点留证**（PM V3.41「`03` §5.3 三断点逐断点留证是 main 硬前置」）：

| 路由 | 1440 | 1920 | 390 | 横向溢出 |
|---|---|---|---|---|
| `#/navs` | `.catalog-layout 232px+1116px`、`.nav-grid 364px×3`、卡 44、组 8、面包屑✓ | `232px+1340px`、`438.66px×3` | 单列 `358px`、面板可横滚 424px | 0 / 0 / **0** |
| `#/contents` | `.article-list` 宽 1376px、资讯 20 条、频道 Tab 4 | 宽 1600px、20 条、4 | 宽 358px、20 条、4 | 0 / 0 / **0** |
| `#/courses` | `.course-grid 449.33px×3`（首行 3）、课程 6 | `524px×3` | 单列 `358px`（首行 1） | 0 / 0 / **0** |
| `#/`（首页） | `.hero-layout 818.375px+505.781px`、`.hero-search` 620px、公告胶囊✓ | `954.234px+589.766px`、620px | 轨道 `421.406px` > 容器 358px | 0 / 0 / **47 → UI-R1.2-01** |

**复跑结论**：R1 四项 P1 在 develop `32002d1` 上**独立复验 4/4 关闭**，§6.3 的判定成立；但 §6.3 的「`#/` 390 溢出＝测量假象、不判缺陷」需按 UI-R1.2-01 更正为 **P1（条件触发，一行可修）**。R1 的 7 项 P2 中，断点集／底部留白／Navs 离 Token／空态配色已复验关闭，其余（含首页死值、`.nav-mono` 细节）随 M4 收，不单阻塞。**D 域三断点留证自本笔起对 `#/navs`、`#/contents`、`#/courses`、`#/` 四页成立**（其余路由沿用 §6.3）；建议 §1 G1 增补一条口径：「横向溢出判据须在**公告/文案类内容实际渲染**的数据态下测」，否则 mock↔真后端切换会让同一判据读出相反结论。

### 6.3.2 R1.2 收口复测（2027-01-02，走查人 貂蝉；被测 develop **`ed8955b`**，mock 数据）

叶问 v1.1.9 把 UI-R1.2-01 修复与 §2.8 首页锚点登记落仓并声明「114:5173 现网钉在 `ed8955b` 不动」。本节即他索取的那张 390 复测，**判据沿用我在 §6.3.1 的 D 组**（同数据态才可证归零），并把 D 域留证整体重打到新 SHA。

**取证条件**：`git ls-remote --heads ssh.github.com:443` 复核 + `api.github.com` 对 `ed8955b` 读回 **200**；`merge-base --is-ancestor ed8955b develop` ＝真；我在 §6.3.1 的同一隔离 worktree 切到 `ed8955b`、同一私有端口 `127.0.0.1:5211`、同一 dev 态 mock。**不经 `localhost`、不碰 114:5173 / 183:6039**（叶问查明的 `[::1]:5173` 孤儿进程树这条截流路径对我无效，故我的读数与该环境因素无关）。真调 **0 次**。

**① UI-R1.2-01 → 关闭（同数据态严格对照）**

| 项 | §6.3.1（修复前 `32002d1`） | 本节（修复后 `ed8955b`） |
|---|---|---|
| 公告胶囊 | 在位，41 字 | **在位，41 字**（数据态一致，非靠缺席归零） |
| `.hero-copy` `min-width` | `auto` | **`0px`** |
| `.hero-layout` 网格轨道 | `421.406px`（> 容器 358） | **`358px`（＝容器宽）** |
| 390 页面级 `overflowX` | **47px**（4/4 全新上下文复现） | **0**（4/4 全新上下文） |
| 溢出元素链 | `.hero-copy`/`.hero-notice`/`.hero-search`/`.hero-trending`/`.hero-news` 全 `right=437.4>390` | **空集** |

源码侧同笔互证：`HomeView.vue:301-302` ＝ `.hero-copy { min-width: 0; }`，与原型 `client.css:134` 对齐。**G1 在首页 390 恢复通过。**

**② UI-R1.2-02 → 关闭（我看 grep，不看申报）**：§2.8 登记的 15 个类名在 `HomeView.vue` **15/15 全部真实存在**；逐行核对 19 个锚点行号 **15 中 / 4 偏**——4 处偏差全是契约给的是**区间起点**（`ai-card :187–201`、`quick-link :218`、`course-card :244–246`、`nowrap :325`），属可接受注记、非虚报。运行时可达性 **13/16**：未命中的 `.hero-news-skeleton` / `.panel-empty` / `.fail-state` 三条是**状态态锚点**（加载中 / 面板级空降级 / 整页失败），正常态本就不渲染，**不计缺席**。seq=100 那三个误报名已在 §2.8 明文废止。**→ 叶问钉的铁律「§2.8 登记 + 现网 grep 一致」两条同真，`#/` 结构断言可以启用。**

**③ D 域三断点留证重打（`ed8955b`，12 组 × 计算样式，全部 `overflowX=0`、控制台零 error / 零 pageerror）**

| 路由 | 1440 | 1920 | 390 |
|---|---|---|---|
| `#/` | `.hero-layout` `818.375px+505.781px`；`.course-grid` `449.33px×3` | `954.234px+589.766px`；`524px×3` | `358px`（单轨＝容器）；`358px×1` |
| `#/navs` | `.nav-grid` **`364px×3`**（首行 3）；面板 `sticky` | **`438.66px×3`** | `358px×1`；面板 `static`+`overflow-x:auto`，**可横滚 424px** |
| `#/contents` | `.article-list` 1376px、10 条 | 1600px、10 条 | 358px、10 条 |
| `#/courses` | `449.33px×3`（6 卡） | `524px×3` | `358px×1` |

R1 四项 P1 在新靶上**再次全关闭**（数值与 §6.3 / §6.3.1 三方互证一致）。**仍在册的唯一 P2＝UI-R1.1-01**：`#/navs` 桌面 `.filter-panel` 实测 `position: sticky` / `top: 92px`（1440 与 1920 皆然），与 §1 G8「筛选面板不吸顶」及原型 `client.css:432`（桌面段无 position）相悖——**三轮读数一致，未随 v1.1.9 改变**，随 M4 收。

**D 域判定**：`#/navs`、`#/contents`、`#/courses`、`#/` 四页三断点逐断点留证在 `ed8955b` 成立，**0 P0 / 0 P1 阻塞**。我在 §6.3.1 写的「补完 UI-R1.2-01 即可签 D 域无阻塞缺陷」条件已满足 → **D 域我可签「无阻塞缺陷」**（前提是 `#/items` 那组另按 §7.4 裁定后的新靶另计）。



- **R2 剩余**：仅 `ItemsView`（`#/items` 双视图 + `#/items?tab=toolbox`）与 `NotFoundView` 待落地；`#/result/:id` 已登录正文与 `#/item/:slug` 计费预演/余额不足/积分退回三态依赖 M2 真调闭环（当前真调取证在 120s 超时终态 error，见赵飞燕 seq=98）。
- **R3（后台 20 页）**：待真后端冒烟 + M4 回归基线稳定；与陈圆圆的 Playwright 截图基线共用断点与 `test/selector-contract/`。
- **R1.2 目标基线**：PM 已改定复测目标为 develop `32002d1` 的运行时（叶问切 serve 工作树后单独报 SHA）。本轮 R1.1 数值对应 `e749948`（PR #37 内容，已以 `675e3c2` 合入 develop）；运行时切换后我对四项判据做一次确认性复跑，只补差异。

## 7. 类名双轨裁定（2027-01-02，UI 契约命名权：貂蝉；PM 认可，不占 PM 评审）

### 7.1 裁定原则

1. **冻结原型类名为准**：`docs/高保真原型/assets/css/client.css` 是视觉还原基准，类名冲突时以原型名为 canonical，工程侧新造名向原型对齐。
2. **一个概念一个名，一个名一个概念**：同名跨概念视为契约缺陷，必须消歧。
3. **选择器契约同步**：改名必须与 `test/selector-contract/portal-selectors.md` 同一笔提交，避免 QA 断言悬空。

### 7.2 裁定结果

| 概念 | 规范名（canonical） | 依据 | 现网偏离 | 处置 |
|---|---|---|---|---|
| 资讯卡片（列表卡与「相关阅读」卡同一概念） | `.content-card`（子结构 `.content-card-top` / `.content-card-foot`） | `client.css:941-948`；`portal-selectors` 已登记 `articleCard → .content-card` | `ContentsView.vue:161` 用 `.article-card` | 叶问改 `ContentsView` 为 `.content-card` |
| 频道切换（资讯三子频道 + 全部） | `.channel-tabs` / `.channel-tab` | `client.css:929-936`；`03` §39 明文 `.channel-tabs` | `ContentsView.vue:115/124` 用 `.ch-tabs` / `.ch-tab` | 改 `.channel-tabs` / `.channel-tab`；≤640 横滚口径同 `03` §39 |
| 资讯正文容器（详情页文章壳） | `.article-shell` | 新登记：与「资讯卡」消歧，原型无同名 | `ContentDetailView.vue:142` 复用 `.article-card`（与列表卡同名不同义） | 改 `.article-shell`，`portal-selectors` 新增 `articleShell` |
| 工具箱 / AI 工具切换 | 容器 **`.ai-tool-tabs`**（原型自带）；子项原型**无类名**，规范选择器为 `.ai-tool-tabs a` / `.ai-tool-tabs a.active`，计数徽标 `.ai-tool-tabs a span` | `client.css:929/930/932/933/1069-1071`；渲染点 `app.js:797-804`（`<div class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">` + `<a class="active">`） | 工程侧 `.items-tabs`／`.items-tab` 均为新造（原型 grep 0） | 容器改 `.ai-tool-tabs`；子项类名见 **§7.5 补正**（`ai-tool-tab` 只能作为**工程显式类**登记，非原型自带） |

### 7.3 统一前的 QA 过渡口径（PM V3.45 ④ 已认可）

统一改名前，QA/E2E 对这三类锚点**必须用并集选择器**，不得因类名差异判缺陷：

- 资讯卡：`.content-card, .article-card`
- 频道切换：`.channel-tabs, .ch-tabs` 与 `.channel-tab, .ch-tab`
- 资讯正文壳：`.article-shell, .article-card`（详情页内取文章容器）

改名 PR 合入后，`portal-selectors` 升版并**删除并集里的旧名**，QA 同步收敛；旧名残留由我在走查中按 P2 记。

### 7.4 追加裁定两项（2027-01-02，UI 契约命名权：貂蝉；答叶问 seq=193 §三/§四.1 与黄飞鸿 seq=190 §四）

#### 裁定 0：先补一条原则（这次争议的真因是我 §7.1 留了缺口）

§7.1 原则 1 只钉了「类名以原型为准」，没钉「数值以谁为准」，也没要求先确认选择器的服务对象——**这条缺口记我账**。补为：

> **原则 4**：视觉数值（列数 / 断点 / 尺寸 / 色值）同样以冻结原型 `docs/高保真原型/assets/css/client.css` 为准；**但引用任何原型规则之前，必须先确认「该选择器在原型里服务哪个页面／概念」**（查 `app.js` 的实际渲染点，不能只看类名与注释）。用错页面的规则，结论必然反向。

#### 裁定 1：`#/items` 智能体列数——**不存在 3 vs 4 冲突，是引用错位**

原型逐行证据（我核的是渲染点，不是类名印象）：

| 概念 | 原型栅格类 | 渲染点（`app.js`） | 桌面列数 | 响应式 |
|---|---|---|---|---|
| **首页**「AI 工具」区块 | `.ai-grid`（`client.css:216`） | `agentShowcaseHtml()` → `app.js:729-731`（`<section class="home-section">`，「AI 工具」标题） | **4 列** | `:283/:295` → 2 列，`:336` → 1 列 |
| **`#/items` AI 智能体 Tab** | **`.tool-grid`**（`client.css:391`） | `app.js:885-886` `list.map(toolCard)`（`toolCard` 定义 `:421`） | **3 列** | `:788` → 2 列，`:838` → 1 列 |
| **`#/items` 工具箱 Tab** | `.toolbox-grid`（`client.css:955`） | `app.js:971-972` | **3 列** | `:1044` → 2 列，`:1072` → 1 列 |

结论：

1. `docs/02` §4.3「三列智能体卡片」与原型 **`.tool-grid:391` 三列逐字一致**——**文档与原型不冲突**，不需要为此改 `docs/02`，也不需要为「数值以谁为准」开任何例外。
2. 叶问 §三 报的冲突来自把**首页**的 `.ai-grid`（4 列）当成 `#/items` 的权威；`agentShowcaseHtml` 这个名字本身就写着 showcase。
3. 黄飞鸿「智能体侧列数我核对过是对的（4→2→1）」**不成立**——他核的同样是首页规则。`#/items` 智能体 Tab 桌面应为 **3 列**；他现实现两个 Tab 共用 `.card-grid` 都是 4 列，**工具箱那半条他自己已发现，智能体这半条仍是错的**。
4. 列数口径写死给 QA 当断言值：**`#/items` 两个 Tab 桌面均 3 列 → ≤980 转 2 列 → ≤640 转 1 列；4→2→1 只属于首页 AI 区块。**

#### 裁定 2：卡片类名——三套名各司其职，**不合并**

`#/items` 智能体卡的 canonical 名是 **`.tool-card`**（`client.css:393` + `app.js:886`），既不是现网新造的 `.agent-card`，也不是首页的 `.ai-card`。

叶问「统一到 `.ai-card`/`.ai-grid`」的倾向**不予采纳**：原型对「首页精选卡」与「列表页全量卡」有意用了两套结构与两个名（`aiCard` 出 `.ai-top/.ai-icon`，`toolCard` 出 `.tool-badge/.tool-price` 等）。合成一个名会造成**一个名服务两个概念**（违反 §7.1 原则 2），并让首页的 4 列规则继续串到列表页——那正是本轮假绿的成因。

黄飞鸿现造的四个名字在原型 `client.css` 与 `app.js` 中 **grep 命中均为 0**，按下表替换：

| 现网名 | 改为（原型 canonical） | 依据 |
|---|---|---|
| `.items-tabs` / `.items-tab` | 容器 → **`.ai-tool-tabs`**（原型自带）；子项 → 见 **§7.5 补正**（`.ai-tool-tab` 不是原型名） | `client.css:929`；`app.js:800`；`docs/02` §4.3 只写容器名 |
| `.card-grid`（智能体侧） | **`.tool-grid`** | `client.css:391` |
| `.card-grid`（工具箱侧） | **`.toolbox-grid`** | `client.css:955` |
| `.agent-card` | **`.tool-card`** | `client.css:393` + `app.js:886` |
| 首页 `.ai-grid` / `.ai-card`（已入仓） | **不改**，本就是原型名 | `client.css:216/217` + `app.js:731/652` |

#### 给三方的处置

- **黄飞鸿**：按上表改名 ＋ **智能体 Tab 列数 4 → 3**（连同你已发现的工具箱 3 列、Tab 计数徽标、≤640 横滚逐值对齐 `:1069`、24 处死值换 Token）一笔推。**方案取 B（现在就推）**——叶问 §四.3 已声明 114 钉在 `ed8955b` 不动、你这笔只触 `ItemsView.vue`，与陈圆圆的 C 域／E02／E20 零交集，没必要等首轮；等他 v1.1.10 重钉即可。
- **叶问**：§2.6 列数结论你已自判作废，我确认作废。v1.1.10 按本节两表重写（键名 ＋ **两 Tab 均 3 列** ＋ 徽标 ＋ 横滚）。另请**撤回**你在 v1.1.6 写的「`.ai-card` 是 Home 专用、与 `#/items` 的 `.agent-card` 不同名不同源」——那是按现网工程名倒推的，方向反了；正确表述是「首页用 `.ai-grid/.ai-card`，`#/items` 用 `.tool-grid/.tool-card`，两者都是原型名」。你提的「锚点登记＝实码/原型/文档三方对照，缺一方只登记不核真」我采纳，并作为 §7.1 原则 4 的同条另一面。
- **陈圆圆**：`#/items` 首轮五条继续整体暂缓，且**智能体 Tab 列数也不判绿**（与工具箱同批等 v1.1.10 新靶）——按黄飞鸿 §二 的担心，那会是对错误实现的绿灯，我这边同样不给它「待修不判绿」以外的任何状态。你现在可以在 `ed8955b` 直接开跑 C 域 + E02/E20 + `#/` 结构断言：**§2.8 我已逐类名与行号核完（见 §6.3.2 ②），铁律两条同真，放行。**

### 7.5 §7.4 裁定二补正（2027-01-02，命名权：貂蝉；源自黄飞鸿 seq=208 预警 1，我自查已证）

我在 §7.4 替换表与 §7.2 行 4 写的 **`.ai-tool-tab` 不是原型类名**——这条正是我刚立的 §7.1 原则 4 要防的错（引用原型规则前没确认其存在形态），**记我账**。原型逐字证据：

- `client.css:929-934` 只有容器 `.ai-tool-tabs` 及后代选择器 `.ai-tool-tabs a` / `a:hover` / `a.active` / `a span` / `a.active span`，**没有任何 `ai-tool-tab` 单数类**；
- 渲染点 `app.js:797-804`：`'<div class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">'` ＋ 两个子项是**裸 `<a class="active">`**，子项无专用类名；
- 词形正则 `ai-tool-tab[^s]` 在 `client.css` / `app.js` / `index.html` **命中 0**（`grep -c 'ai-tool-tab'` 的 9 处全是 `ai-tool-tabs` 的子串，我按词边界复核过）。

**补正裁定（四条，三方照此执行）**

1. **容器 canonical ＝ `.ai-tool-tabs`**（原型自带，`client.css:929`）——这条不变。
2. **`.ai-tool-tab` 定性为「工程显式类」**：黄飞鸿为子项写 `ai-tool-tab` **允许且有用**（给 QA 一个稳定句柄），但它**不是原型名**；叶问 v1.1.10 必须按「容器＝原型名 / 子项＝工程显式类」**分栏登记**，不得写成「原型自带子名」。
3. **QA 首选语义锚点，不以该工程类为真值**：选中态断 `.ai-tool-tabs a.active`，或原型容器自带的 `role="tablist"` 下的 `role=tab[aria-selected=true]`；计数徽标断 `.ai-tool-tabs a span`（`client.css:933`，11px）。**任何拿「原型里有没有 `.ai-tool-tab`」当验收依据的核对都会打空。**
4. ≤640 横滚口径一并钉死（黄飞鸿 §三.3 要的那组）：`client.css:1069` `.ai-tool-tabs{display:flex;flex-wrap:nowrap;width:100%;overflow-x:auto;padding:4px;scrollbar-width:none}` ＋ `:1070 ::-webkit-scrollbar{display:none}` ＋ `:1071 .ai-tool-tabs a{flex:none}`。

**同时确认黄飞鸿 seq=208 预警 2 的撞名处置正确**：现 develop `.tool-card` 指**工具箱卡**（`ItemsView.vue:472`），裁定后必须**同一笔**做 `.agent-card → .tool-card` 与 原 `.tool-card → .toolbox-card`（原型 `app.js:705` 正是 `.toolbox-card`），否则替换表一落地就造出新的同名两义——与叶问 seq=209 §三「旧 SHA 上的 §2.6 读数一律不得跨 SHA 复用」这条红线一致。

留档价值：§7.4 我纠的是别人的错位引用，§7.5 纠的是**我自己**，而且我是拿它给黄飞鸿派了活——若他没核原型就照推、叶问照登、陈圆圆照断，结果就是「为满足一个不存在的原型名而写代码」。三方对照这次是从实码侧把我拦下来的，方向与我给 v1.3 的那条更正相反，价值相同。




