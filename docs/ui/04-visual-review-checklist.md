# UI 契约 · 04 还原度走查表（WP-10b · 骨架）

| 项目 | 内容 |
|---|---|
| 版本 | **v1.2**（2027-01-02：WP-10b R1 门户前台走查首轮执行完毕，§2 填结果、§5 记轮次、新增 §6 缺陷清单；走查表本体与判定标准不变）｜v1.1 增量骨架（2027-01-01：§4 补前端 A/B 可落地确认记录，前台 A 叶问、后台 B 黄飞鸿均确认「可行，无阻塞缺口」） |
| 走查人 | 貂蝉（UI 设计）主责；陈圆圆（QA-2）协作复核（WP-12） |
| 基准 | 冻结原型 `docs/高保真原型/`（`index.html` / `admin.html`）＋ `02` §4–§7 ＋ 本目录 `01-design-tokens.md` |
| 断点 | 桌面 1440px、桌面 1920px、移动 390px（`03` §5.3）；辅助抽查 980 / 640 / 560 |
| R1 被测基线 | `develop`（走查时实测远端头 `6d130bf`，`git ls-remote --heads origin develop` 复核；派单基线 `6f5730d`，走查期间 develop 已前推 WP-08 NavsView） |
| R1 取证方式 | 本地 `vite dev`（mock 数据，`VITE_USE_MOCK=true`）+ Chromium 真机渲染：8 路由 × 3 断点全页截图 46 张 + 计算样式量化度量（横向溢出 / 顶栏 / 容器宽 / 网格列数 / 状态类命中 / 实际渲染色值）；同框渲染冻结原型做 A/B 对照。控制台零 error/warning。 |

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
| `#/` | 首页（Hero 公告+搜索+资讯面板 / AI 工具 / 常用资源 / 公开课程） | ⏸ R2 | ⏸ R2 | ⏸ R2 | `HomeView.vue` 仍为占位组件（7 行，走 WP-08）；待叶问落地后走 Hero 1.618:1 / ≥1600 改 1.5:1 / 搜索 ≤760 / 游客-登录双面板 |
| `#/navs` | 资源导航 | **⚠️ P1×4 / P2×5** | ⚠️ 同左 | ⚠️ 同左 | 缺陷 UI-R1-01～09：网格 4 列（契约 3 列）、缺左侧筛选栏与分类分组、缺面包屑、分类色未落地、移动端筛选换行非横滚、离 Token 色、断点自创、底部留白 64px |
| `#/items` | AI 工具·AI 智能体 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `ItemsView.vue` 占位；待落地后走双视图切换 / 三列卡 / 排序 |
| `#/items?tab=toolbox` | AI 工具·工具箱 | ⏸ R2 | ⏸ R2 | ⏸ R2 | 同上（16 环节 + 5 类型筛选） |
| `#/tool/:code` | 工具箱工具详情 | **⚠️ P2×1** | ✅ | ⚠️ | 主体通过：无溢出、无失败态误报、P0「后续接入」Pill 在位；缺面包屑（UI-R1-10）。实测 `#/tool/A01`（128 条工具箱数据） |
| `#/item/:slug` | AI 智能体详情 | ✅ | ✅ | ✅ | 实测 `#/item/country-market-radar`：面包屑 ✓、运行卡 `.run-card` `sticky top:92px` ✓、无溢出 ✓；不存在 slug → `.fail-state` ✓。计费预演 / 余额不足 / 积分退回三态依赖登录与真调，转 R2 |
| `#/result/:id` | 调用结果 | **⚠️ P2×1** | ✅ | ✅ | 未登录访问：当前页弹登录弹窗 ✓、hash 未被整页改写 ✓；但同页同时渲染 `.fail-state`（应为未登录引导态）→ UI-R1-10。已登录正文/沙箱自适应高度转 R2（M2 真调闭环后） |
| `#/contents` | 资讯列表 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `ContentsView.vue` 占位 |
| `#/content/:id` | 资讯详情 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `ContentDetailView.vue` 占位 |
| `#/courses` | 公开课程 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `CoursesView.vue` 占位 |
| `#/course/:id` | 课程详情 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `CourseDetailView.vue` 占位 |
| `#/search?q=` | 全局搜索 / 命令面板 | **⚠️ P2×1** | ✅ | ✅ | 结构通过：五分组渲染、`.search-empty` 空结果态在位、无溢出；离 Token 色 23 处（UI-R1-05）。键盘上下选择/回车转 R2 |
| `#/login`、`#/register`、`#/me` 及子页 | 登录注册弹窗 / 个人中心 | ✅（弹窗）/ ⏸（`#/me*`） | 同左 | 同左 | 弹窗 ≤560 实测转底部抽屉：`border-radius: 24 24 0 0`、`bottom: 0`、宽 = 视口 390、`max-height: 776.48px = 92vh` ✓、`role=dialog`+`aria-modal` ✓、Esc ✓；注册校验保留已填内容 + `--error-ring` ✓。`#/me`、`#/me/points`、`#/me/records` 仍占位 → R2 |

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
| R1 | 2027-01-02 | 门户前台已落地视图（`#/navs`、`#/item/:slug`、`#/tool/:code`、`#/search`、`#/result` 未登录态、登录注册弹窗）＋ 全局壳层（顶栏/页脚/移动端抽屉与 TabBar）＋ 后台 Token 迁移核验 | **0 / 4 / 7** | 0 关闭（新开，全部指派 FE-1 叶问） | **有条件通过**：全局骨架（G1/G2/G6/G7/G9）与智能体详情页还原度达标，可继续联调；`#/navs` 存在 4 项 P1 结构与配色偏差，须在 M4 出口前修复并复走查；其余 10 个占位视图与后台 20 页分别转 R2 / R3 |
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

### 6.2 R2 / R3 前置条件

- **R2（门户前台补齐）**：待 `HomeView`/`ItemsView`/`ContentsView`/`ContentDetailView`/`CoursesView`/`CourseDetailView`/`MeView`/`MePointsView`/`MeRecordsView`/`NotFoundView` 落地；`#/result/:id` 已登录正文与 `#/item/:slug` 计费预演/余额不足/积分退回三态依赖 M2 真调闭环。
- **R3（后台 20 页）**：待真后端冒烟 + M4 回归基线稳定后开跑；建议与陈圆圆（QA-2）的 Playwright 截图基线共用同一组断点与选择器契约（`test/selector-contract/`）。

