# 前台选择器校准表（portal-web）

消费入口：`code/qa/e2e/fixtures/selectors.ts`（SEL / STORAGE / TXT）。本表逐键登记实码锚点，行号以基线 develop 为准。

## 1. SEL — 状态类名选择器

| SEL 键 | 选择器 | 实码位置（文件:行/标识） | 文档锚点 | 状态 |
|---|---|---|---|---|
| `modalBackdrop` | `.modal-backdrop` | `src/components/base/AppModal.vue`（backdrop + Teleport） | `docs/ui/02` §2 | 已对齐 |
| `authModal` | `.modal-backdrop .modal-panel[role="dialog"]` | `AppModal.vue:82–83`（`role="dialog"` + `aria-modal="true"`） | `docs/ui/03` 弹窗 | 已对齐 |
| （移动抽屉） | `.modal-panel.drawer-mobile` | `AppModal.vue:80`（`drawerOnMobile`）/ `:174` 样式 | `docs/ui/02` ≤980 收纳 | 已对齐 |
| `authTabs` | `.auth-tabs` | `src/components/auth/AuthModal.vue:158`（`role="tablist" aria-label="登录或注册"`，双 Tab 按钮「登录/注册」） | `docs/ui/03` AuthModal | 已对齐 |
| `authSubmit` | `.auth-submit` | `AuthModal.vue:143`（成功页「立即开始使用」）+ 表单提交按钮同键名 | `docs/ui/03` | 已对齐 |
| `toastStack` | `.toast-stack` | `src/components/base/AppToast.vue:10`（`aria-live="polite"`） | `docs/ui/03` Toast | 已对齐 |
| `toast` | `.toast`（`toast-{kind}` 变体，`role="status"`） | `AppToast.vue:12` | `docs/ui/03` | 已对齐 |
| `skeleton` | `.skeleton` | `LegalModal.vue`、`placeholder/PagePlaceholder.vue`、`pages/ItemDetailView.vue`、`pages/ResultView.vue` | `docs/ui/02` L-骨架 | 已对齐（覆盖页面为已实现集，占位页见 conflicts 1） |
| `genSkeleton` | `.gen-skeleton` | `pages/ResultView.vue`（生成中 5 行骨架） | `docs/ui/02` §结果页 | 已对齐 |
| `emptyState` | `.empty-state` | `pages/NavsView.vue`（v1.1.2 落地：筛选 0 条 + 清空筛选入口） | `docs/ui/02` E-列表空态（client.css:413） | 已落地（首个页面 #/navs；其余列表页滚动复核） |
| `searchEmpty` | `.search-empty` | `pages/SearchView.vue`（已落地：空结果文案 + 资源导航/AI 工具/资讯/公开课程四快捷入口） | `docs/ui/02` §搜索 | 已落地（v1.1.1） |
| （组内失败） | `.group-failed` | `pages/SearchView.vue`（单组 `failed=true` 仅该组提示，其他组不受影响） | `contracts/02` §3.15 失败隔离 | 新登记，建议 fixture 键 `groupFailed` |
| `failState` | `.fail-state` | `ItemDetailView.vue`、`ResultView.vue`、`ToolDetailView.vue` | `docs/ui/02` X-失败态 | 已对齐 |
| `refundNote` | `.refund-note` | `ResultView.vue`（绿色胶囊「本次消耗积分已退回」） | `docs/ui/02` X-调用失败 | 已对齐 |
| `sandboxLoading` | `.sandbox-loading` | `components/tool/SandboxFrame.vue` | `docs/ui/02` §结果页 | 已对齐 |
| `resultFrame` | `iframe[sandbox]` | `SandboxFrame.vue:127–128`（`sandbox="allow-scripts"` 不含 `allow-same-origin`；`referrerpolicy="no-referrer"`） | `05` §6 沙箱四条 | 已对齐 |

## 2.5 v1.1.3 QA-2 新增登记键（陈圆圆 M4 开工包 → FE-1 落册，锚点=本仓实码）

| fixture 键 | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `navsSearch` | `form[role="search"]`（class `.navs-search`，含 `input[aria-label="搜索导航站点"]`） | `pages/NavsView.vue`（v1.1.5 起位于 catalog-bar 右侧） | 导航站内搜索框 |
| `catBar` | `nav[aria-label="场景分类"]`（v1.1.5 R1-02 重构后＝左侧 `.filter-panel`，≤980 转横滚条；与 QA fixture 选择器一致） | `pages/NavsView.vue` | 分类筛选面板 |
| `searchIdle` | `.search-idle` | `pages/SearchView.vue` | 无关键词初始态（不发请求） |
| `emptyLinks` | `.search-empty .empty-links` | `pages/SearchView.vue` | 空态四快捷入口容器 |
| `resultGroup` | `.result-group` | `pages/SearchView.vue` | 分组区块（每组一个） |
| `resultCount` | `.result-count` | `pages/SearchView.vue`（`aria-live="polite"`） | 顶层命中总数行 |
| `resultList` | `.result-list` | `pages/SearchView.vue` | 组内结果列表 |
| `groupFailed` | `.group-failed` | `pages/SearchView.vue`（`role="status"`） | v1.1.1 已登记类名，本笔转正式 fixture 键 |
| `emptyLinkItems` | `.search-empty .empty-links > a` | `pages/SearchView.vue` | 空态快捷入口计数（容器为 `emptyLinks`） |
| `sandboxRoot` | `iframe[sandbox]`（即 SEL.resultFrame，`SandboxFrame.vue:127`） | `components/tool/SandboxFrame.vue` | 沙箱根：逐字 `allow-scripts`、无 `allow-same-origin`、`referrerpolicy="no-referrer"` |
| `sandboxFallback` | `.sandbox-fallback` | `components/tool/SandboxFrame.vue`（脚本异常/超时降级分支） | 文案「看板加载失败」级；查看源码 + 重新生成两按钮可点 |
| `sandboxSourceView` | `.fallback-actions` 内文案「查看源码/收起源码」按钮（无专用类名，按 role+文案定位） | `SandboxFrame.vue:111–112` | C 域 TC-C05 断言位；同排「重新生成」主按钮 |
| `msgNavEmptyTitle` | `.empty-state h2` 文案「没有符合条件的站点」 | `pages/NavsView.vue` | 文案锚点，逐字断言 |
| `btnRetry` | `.fail-state .btn-primary` 文案「重试」 | `pages/ContentsView.vue` / `pages/CoursesView.vue` | 加载失败重试（docs/ui/02【已采纳】） |

- `CoursesView`（本笔落地）复用既有键：`.empty-state`（无结果 + 清空筛选）、`.fail-state`+`btnRetry`、`.skeleton`；新增结构类 `.lv-tabs` / `.lv-search` 未列 fixture 键，QA 如需再登记。
- `pillKey*`（后台模型密钥指示）登记于 `admin-selectors.md`。

## 2.6 v1.1.7 `#/items` 锚点登记（来源＝黄飞鸿 FE-2 `e9a4c13`，PM V3.47 指派 FE-1 落册）

**基线红线：`#/items` 断言基线 ≥`e9a4c13`；此前 develop 上该页仍是 7 行 `PagePlaceholder`，一律记 BLOCKED、不得打红（PM V3.47 §四）。**

| fixture 键（建议） | 选择器 | 实码位置（`pages/ItemsView.vue`） | 备注 |
|---|---|---|---|
| `itemsTabs` | `.items-tabs[role="tablist"]` | :286（`aria-label="AI 工具分区"`） | 双 Tab 容器 |
| `itemsTabActive` | `.items-tab.active` | :291/:303 按钮 + :542 样式 | Tab id：`items-tab-agents` / `items-tab-toolbox`；`aria-selected` 随 URL `?tab=` |
| `itemsPanel` | `[role="tabpanel"]` | :314（`#items-panel`，`aria-labelledby` 指当前 Tab） | PM 转陈圆圆首轮：Tab 切换后 URL 与 tabpanel aria 一致 |
| `agentCard` | `.agent-card` | :381（RouterLink，附 `categoryColorClass` 分类色类） | 智能体卡 |
| `agentCostFree` | `.agent-cost.free` | :392（`:class="{ free: a.isFree }"`） | 免费态费用位 |
| `agentCat` | `.agent-cat` | :387 | 分类名胶囊 |
| `agentRate` | `.agent-rate` | :388（仅 `rating > 0` 渲染） | 评分位，缺值不渲染非缺陷 |
| `agentTag` | `.agent-tag` | :389（`tags.slice(0, 2)`） | 每组多 2 个即上限 2，勿按全量断言 |
| `toolCard` | `.tool-card` | :472（RouterLink） | 工具箱卡（一期仅目录，不发起调用） |
| `toolPillP0` | `.tool-meta .pill-violet` | :482 文案「P0 · 后续接入」（`.tool-meta` :479） | 逐字文案断言 |
| `chipOn` | `.chip.on` | :319/:324 等（分类/费用/排序/环节/形态/优先级共用） | 选中态；`.chip-quiet` 为次级组 |
| `itemsSearchBox` | `.search-box`（`form[role="search"]`） | :350（agents）/ :441（toolbox） | **非 #/items 独有**（ContentsView/CoursesView 同名）——断言须 scope 到当前 tabpanel 内 |
| `itemsCardGrid` | `.card-grid` | :379/:470 列表；:357/:448 骨架 | **跨页共用类**；栅格实测 :624 默认 4 列 → ≤1080 :806 2 列 → ≤640 :811 1 列，即 1280/768/390 = **4→2→1** ✓ |
| `listFoot` | `.list-foot` | :396/:489 | 列表底部条（加载更多/计数容器） |
| `footCount` | `.foot-count` | :397/:490（「已加载 X / Y」） | 12 整数倍边界不重复追加据此断言 |

- `emptyState` / `failState` 为既有键，本笔起覆盖范围扩展至 `#/items`（:371/:462 与 :361/:452；空态文案按「有无筛选」分叉、含「清空筛选」回退；单 Tab 失败不影响另一 Tab）。
- URL 参数口径：`?tab=` 默认 `agents` 不落 URL；`sort=popular` 为默认值不落 URL；关键词仅提交时入 URL。
- **类名轨道备注**：`docs/ui/04` §7.2 行 4 裁定工具箱/AI 工具切换 canonical 为 `.ai-tool-tabs`/`.ai-tool-tab`（`client.css:929/1069`），但 `ItemsView`（FE-2 黄飞鸿 `e9a4c13`）落地用的是 `.items-tabs`/`.items-tab`。文件所有权归 FE-2，本契约按现名登记；FE-2 对齐改名当笔本表同步升版，此前 QA 按 `.items-tabs` 断言**不因轨道差异判缺陷**。

## 2.7 v1.1.8 类名双轨收口（`docs/ui/04` §7.2 裁定 → FE-1 改名与契约同笔，§7.1 规则 3）

改名 PR 即本笔：`ContentsView` / `ContentDetailView` 生产类名已切 canonical，**§7.3 的并集过渡锚点自本笔起作废，QA 删除旧名**（`.article-card`/`.ch-tabs`/`.ch-tab` 在门户域不再存在）。

| fixture 键（建议） | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `articleCard` | `.content-card` | `pages/ContentsView.vue:161`（样式 :276/:287） | 资讯列表卡，同名两义已消歧（UI-R1.1-04 关闭） |
| `channelTabs` | `.channel-tabs[role="tablist"]` | `pages/ContentsView.vue:115` | 频道切换容器；≤640 单行横滚已补（:450–461，`03` §39） |
| `channelTab` / `channelTabActive` | `.channel-tab` / `.channel-tab.active` | `pages/ContentsView.vue:116/:124`（样式 :225/:237） | `aria-selected` 随 `?channel=` |
| `articleShell` | `article.article-shell` | `pages/ContentDetailView.vue:142`（样式 :249/:260/:555） | 正文壳，新登记键（§7.2 行 3） |

- 「相关阅读」卡（`ContentDetailView.vue:185`，子结构 `.content-card-top` :186 / `.content-card-foot` :192）本就同名同概念，维持不动。

## 2.8 v1.1.9 `#/` HomeView 锚点补登记（貂蝉 UI-R1.2-02 卡点收口 + UI-R1.2-01 修复同笔；UI-R1.1-03 回归口径见 §2.9）

**口径纠偏**：seq=100 申报的 `announce-pill`/`news-panel`/`panel-zero` 为**误报名**——实码不存在这些类，真名是下表 `hero-*`/`panel-empty` 体系；以本表为准，QA 勿再按旧名取数，**旧的 `#/` 结构断言在重锚前一律不得启用**（假红会误记 FE）。行号基线＝本笔（含 UI-R1.2-01 修复：`HomeView.vue:301` 补原型 `client.css:134` 的 `.hero-copy{min-width:0}`，390 页面级溢出归零，貂蝉 D 组注入已证；PR #40 去重后仍以 develop 那份为准）。

| fixture 键（建议） | 选择器 | 实码位置（`pages/HomeView.vue`） | 备注 |
|---|---|---|---|
| `heroRoot` | `section.portal-hero` | :85 | 首页 Hero 区根 |
| `heroLayout` | `.hero-layout`（失败态加 `.no-news`） | :87/:88（样式 :290/:296） | ≤980 单列（:915 块）；`min-width:0` 在 :301 |
| `heroNotice` / `heroNoticeText` | `.hero-notice` / `.hero-notice-text` | :89/:91（样式 :304/:325 `nowrap`） | **`announcement.enabled=false` 时整节点不渲染（`v-if`）——缺席≠缺陷**；胶囊在位即 UI-R1.2-01 的触发态，390 横滚判据必须在公告实际渲染的数据态下测（UI-R1.1-06 与 UI-R1.2-01 合并关闭口径） |
| `heroSearch` | `form.hero-search[role="search"]`（内含 `input.hero-input[aria-label="搜索全站内容"]`） | :94/:96–102（样式 :375） | 提交跳 `#/search?q=`；宽 **680px**，`@media(min-width:1600px)` 升 **760px**（`04` §2） |
| `heroTrending` | `.hero-trending`（仅 `hotKeywords.length` 渲染，词块为**无类名 `button`**，按子元素定位） | :105–107 | 热词按钮进搜索 |
| `heroNewsPanel` | `aside.hero-news`（三态同位：`.hero-news-skeleton` aria-label=加载中 :111 / aria-label=资讯未加载 :118 / aria-label=`资讯精选`\|`为你推荐` :125） | :111/:118/:125 | `mode==='recommend'`→「为你推荐」，否则「资讯精选」（:30） |
| `panelEmpty` | `.panel-empty` | :119/:131（样式 :443/:457） | 面板级空/降级，**不阻断整页**；非 `.empty-state` 体系，勿混用 |
| `heroLead` | `.hero-lead`（子结构 `-top` :138 / `-foot` :144 / `-go` :146） | :137 | 头条卡，挂 `categoryColorClass(channelCode)` 的 `.cat-*` 分类色 |
| `heroNewsItem` | `.hero-news-item`（`-dot`/-meta/-go 子位） | :153/:157/:160/:162 | 副列表条，`RouterLink` → `/content/:id` |
| `homeSection` | `section.home-section`（`.home-courses` :238） | :171/:181/:210/:238/:265 | 四块共用头 `.home-head`；`total` 链接文案「全部 N 个/门」 |
| `homeAiCard` | `.ai-grid > li > .ai-card`（`.ai-badge.free`/`.brand`、`.ai-price.free`） | :187–201 | 首页「AI 工具」精选卡。按 `docs/ui/04` §7.4 裁定 2 更正（v1.1.11）：首页用原型名 `.ai-grid`/`.ai-card`（`client.css:216/217`），`#/items` 智能体 Tab 用原型名 **`.tool-grid`/`.tool-card`**（`client.css:391/393`）；两者都是原型名、服务不同概念。现网 `#/items` 的 `.agent-card`（:57）是**新造名**，待黄飞鸿改名笔落地后由 v1.1.10 重钉，不作 canonical。 |
| `quickGrid` / `quickLink` | `.quick-grid` / a.quick-link（`.nav-mono` logo 位） | :216/:218/:226 | 站点快捷（390 断点样式 :892） |
| `courseCardHome` | `.course-grid > li > .course-card` | :244–246 | Home 课程卡（`LEVEL_CAT` 分类色 :245） |
| `homeFail` | `.fail-state`（h2「首页内容暂时加载不出来」:269） | :267–274 | 整页失败态 + 重试 |

- 三断点留证归属：`#/` 的 1440/1920/390 逐断点截图与计算样式值由貂蝉 R1.2 包（`shared/ui-r12/`）与陈圆圆首轮共同覆盖；本表只钉锚点，不代出视觉结论。
## 2.9 v1.1.11 FE-1 PR #40 落地后的 §2.8 校正与 UI-R1.1-03 回归口径

编号避让：`v1.1.9` 已由 `ed8955b` 入库（先入库者保号）；**`v1.1.10` 留给 `docs/ui/04` §7.4 裁定的 `#/items` 重钉**（键名 `.tool-grid`/`.tool-card`/`.toolbox-grid`/`.ai-tool-tabs` + 两 Tab 桌面均 3 列 + 徽标 + ≤640 横滚），须等黄飞鸿 ItemsView 改名笔落地后与实码同笔登记，我不占这个号——本笔续 **v1.1.11**。

- **`heroNoticeText` 样式实形变更**：`.hero-notice-text` 按原型 `client.css:909` 改为 `min-width: 0` + `line-height: 1.5`，**去掉实现自创的 `max-width: 52ch`**（长公告改由 `.hero-notice` 的 `max-width:100%` + 省略号收敛）。胶囊仍可nowrap 截断，QA 若按 52ch 断宽度需改判据。
- **`heroSearch` 宽度按 `04` §2 补齐**：默认 `max-width: 620px` → **680px**（原型 `:138`），新增 `@media (min-width: 1600px)` 升档 `minmax(0,1.5fr) minmax(0,1fr)` + **760px**（原型 `:139-142`）→ UI-R1.1-05 关闭；1440/1920 档的留证读数需按新值重取。
- 上述改动都在 `<style>` 段，`pages/HomeView.vue` **模板行号未变**，§2.8 表中 `:85`–`:274` 的模板锚点仍有效；样式段行号整体后移，引用样式行号处按「类名 + 属性」定位，勿钉死行号。
- **UI-R1.1-03（P1）QA 回归口径（分两个断言口径，不要合并写）**：`App.vue` 的路由 watch 现与 drawer 同处理——
  - 非门禁路由（`meta.portalAuthGate` 为空）：任意导航后 `.modal-panel` 恒为 **0**，公开页不再被登录弹窗遮挡；
  - 门禁页 `#/me` / `#/me/points` / `#/me/records`：弹窗由目标页 `useRequirePortalLogin` 自身弹出，**不断言 0**；
  - 关闭只置 `open=false` → `authModal.redirect` 与已填邮箱保留，可断言「重开后邮箱草稿仍在 + 登录成功后回跳原 redirect」。
- **dev 态自证口径采纳貂蝉 seq=163 的更正**：模块响应字节数不是树指纹（`?v=`/`?t=` query 漂移），须归一化 query 后比 sha256，或直接给「测量时刻」的 `git rev-parse HEAD`。本 PR 的运行时自证以 `App.vue` 是否含 `portalAuthGate` 判定为准（见 PR 评论的行为指纹）。

## 3. STORAGE / 请求头 —— 门户会话

| 键 | 值 | 实码位置 | 备注 |
|---|---|---|---|
| token | `portal_token` | `src/stores/auth.ts:8` | 与后台 `admin-web.token` 严格隔离 |
| clientid | `portal_clientid` | `stores/auth.ts:9` | 注入 `clientid` 请求头 |
| 用户快照 | `portal_user` | `stores/auth.ts:10` | 仅展示缓存，不作登录判据 |
| 请求头 | `Authorization: Bearer <token>` + `clientid` | `src/api/http.ts`（store 注入） | **token 绝不入 URL**（安全红线） |
| 401 行为 | `onUnauthorized` → 当前页弹 AuthModal + 记录 `redirect` 回跳，**不整页跳转** | `api/http.ts` + `docs/ui/02` §2 | 契约文案「登录状态已过期，请重新登录」 |

## 4. TXT — 文案锚点（与契约逐字一致）

| TXT 键 | 文案 | 契约出处（`docs/contracts/02-api-portal.md`） |
|---|---|---|
| `msgExpired` | 登录状态已过期，请重新登录 | :43（401） |
| `msgNoPerm` | 无权查看该结果 | :44（403） |
| `msgEmailDup` | 该邮箱已注册，请直接登录 | :45（**500**，弹窗切「登录」Tab 保留邮箱；勿与 D-2 的 400 混淆，见 conflicts 5） |
| `msgAgentGone` | 该工具已下架或不存在 | :50（601） |
| `msgProcessing` | 该请求正在处理中，请稍候 | :59（幂等重放在途，500+`data.invocationId`） |
| `msgBadCred` | 邮箱或密码错误 | 契约 400 统一文案 |
| `msgReqUsed` | 请求号已被使用 | 契约幂等节 |
| `msgRefundModel/Timeout/Empty/Cancel` | 模型调用失败/响应超时/返回为空/已取消调用，本次消耗已退回 | 契约退款节 + `docs/ui/02` X-调用失败 |
| `btnRegisterSubmit` | 注册并领取积分 | AuthModal 注册 Tab 实码（已校准） |
| `btnLoginSubmit` | 登录 | AuthModal 登录 Tab 实码 |
| `btnStartNow` | 立即开始使用 | `AuthModal.vue:143` |
| `btnUse`（**v1.1 已拆分**） | `btnUseGuest`=登录后使用 · `btnUseAuthed`=开始使用 · `btnGenerating`=生成中… | `ItemDetailView.vue:249` 实码三态；工具详情页 CTA 另有「去使用」（`ToolDetailView.vue:121`，登记为 `btnGoUse`）。fixtures 替换键名走 QA PR |

## 5. 已实现 / 占位页面快照（校准范围声明）

- 已实现（本表锚点有效）：`HomeView` / `NavsView` / `ContentsView` / `CoursesView` / `SearchView` / `ToolDetailView` / `ItemDetailView` / `ResultView` / `ContentDetailView` / `CourseDetailView` / `MeView` / `MePointsView` / `MeRecordsView`（v1.1.6 起，详情与 Me 三页自 在途分支移植并双绿复验） / `ItemsView`（v1.1.7 起，FE-2 黄飞鸿 `e9a4c13` 落地，锚点见 §2.6） + AuthModal/AppModal/AppToast/SandboxFrame/LegalModal + AccountSide/useRequirePortalLogin（登录守卫组合式，未登录访问 Me 域走弹窗引导非 fail-state）。
- 占位（QA 断言暂缓）：`LoginView` / `RegisterView`（登录以 AuthModal 为准，路由为兜底重定向页）。门户七页至此全部落地，「占位清零」自 `e9a4c13` 起成立（`41c0f09` 提交信息口径纠偏见 `conflicts.md` v1.1.7 轮）。
