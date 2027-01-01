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
| `skeleton` | `.skeleton` | `LegalModal.vue`、`placeholder/PagePlaceholder.vue`、`pages/ItemDetailView.vue`、`pages/ResultView.vue`、`pages/NavsView.vue`、`pages/ContentsView.vue`、`pages/CoursesView.vue`、`pages/HomeView.vue`、`pages/ContentDetailView.vue`、`pages/CourseDetailView.vue`、`pages/MeView.vue`、`pages/MePointsView.vue`、`pages/MeRecordsView.vue` | `docs/ui/02` L-骨架 | 已对齐（前台业务页全覆盖，仅 `ItemsView`/`NotFoundView` 仍占位） |
| `genSkeleton` | `.gen-skeleton` | `pages/ResultView.vue`（生成中 5 行骨架） | `docs/ui/02` §结果页 | 已对齐 |
| `emptyState` | `.empty-state` | `NavsView.vue`（h2 文案「没有符合条件的站点」）、`ContentsView.vue`、`CoursesView.vue`、`MePointsView.vue`（表内）、`MeRecordsView.vue`（`.table-card` 内） | `docs/ui/02` E-列表空态（client.css:413） | 已落地（v1.1.4 覆盖到个人中心两页） |
| `searchEmpty` | `.search-empty` | `pages/SearchView.vue`（已落地：空结果文案 + 资源导航/AI 工具/资讯/公开课程四快捷入口） | `docs/ui/02` §搜索 | 已落地（v1.1.1） |
| （组内失败） | `.group-failed` | `pages/SearchView.vue`（单组 `failed=true` 仅该组提示，其他组不受影响） | `contracts/02` §3.15 失败隔离 | 新登记，建议 fixture 键 `groupFailed` |
| `failState` | `.fail-state` | `ItemDetailView.vue`、`ResultView.vue`、`ToolDetailView.vue`、`NavsView.vue`（601 分类停用，主按钮文案「重试」）、`ContentsView.vue`、`CoursesView.vue`、`HomeView.vue`（聚合失败区块级）、`ContentDetailView.vue`（601 与非 601 两种）、`CourseDetailView.vue`、`MePointsView.vue`、`MeRecordsView.vue` | `docs/ui/02` X-失败态 | 已对齐（v1.1.4）；未登录个人中心**不渲染** `.fail-state`，走 `.auth-guide` |
| `refundNote` | `.refund-note` | `ResultView.vue`（绿色胶囊「本次消耗积分已退回」） | `docs/ui/02` X-调用失败 | 已对齐 |
| `sandboxLoading` | `.sandbox-loading` | `components/tool/SandboxFrame.vue` | `docs/ui/02` §结果页 | 已对齐 |
| `resultFrame` | `iframe[sandbox]` | `SandboxFrame.vue:127–128`（`sandbox="allow-scripts"` 不含 `allow-same-origin`；`referrerpolicy="no-referrer"`） | `05` §6 沙箱四条 | 已对齐 |

## 2.5 v1.1.3 QA-2 新增登记键（陈圆圆 M4 开工包 → FE-1 落册，锚点=本仓实码）

| fixture 键 | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `navsSearch` | `.navs-search` | `pages/NavsView.vue`（含 `role="search"` 表单） | 导航站内搜索框 |
| `catBar` | `.cat-bar` | `pages/NavsView.vue`（`aria-label="场景分类"`） | 分类筛选条 |
| `searchIdle` | `.search-idle` | `pages/SearchView.vue` | 无关键词初始态（不发请求） |
| `emptyLinks` | `.search-empty .empty-links` | `pages/SearchView.vue` | 空态四快捷入口容器 |
| `resultGroup` | `.result-group` | `pages/SearchView.vue` | 分组区块（每组一个） |
| `resultCount` | `.result-count` | `pages/SearchView.vue`（`aria-live="polite"`） | 顶层命中总数行 |
| `resultList` | `.result-list` | `pages/SearchView.vue` | 组内结果列表 |
| `groupFailed` | `.group-failed` | `pages/SearchView.vue`（`role="status"`） | v1.1.1 已登记类名，本笔转正式 fixture 键 |
| `msgNavEmptyTitle` | `.empty-state h2` 文案「没有符合条件的站点」 | `pages/NavsView.vue` | 文案锚点，逐字断言 |
| `btnRetry` | `.fail-state .btn-primary` 文案「重试」 | `pages/ContentsView.vue` / `pages/CoursesView.vue` | 加载失败重试（docs/ui/02【已采纳】） |

- `CoursesView`（本笔落地）复用既有键：`.empty-state`（无结果 + 清空筛选）、`.fail-state`+`btnRetry`、`.skeleton`；新增结构类 `.lv-tabs` / `.lv-search` 未列 fixture 键，QA 如需再登记。
- `pillKey*`（后台模型密钥指示）登记于 `admin-selectors.md`。

## 2.6 v1.1.4 FE-1 首页/详情/个人中心落册（基线 develop → 本 PR）

| fixture 键 | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `homeHero` | `.portal-hero` | `pages/HomeView.vue` | 首屏容器 |
| `homeAnnouncement` | `.hero-notice` | `HomeView.vue` | `announcement.enabled=false` 或文案空 → 整块不渲染（契约 §3.1） |
| `homeNewsPanel` | `.hero-news` | `HomeView.vue` | 标题 `.hero-news-head h2` = `资讯精选` / `为你推荐`（随 `newsPanel.mode`） |
| `homeAiCard` | `.ai-card` | `HomeView.vue` | 固定 4 张，链接 `#/item/:slug` |
| `homeQuickLink` | `.quick-link` | `HomeView.vue` | 固定 10 张，整卡新窗口外链 + 异步访问计数 |
| `homeCourseCard` | `.home-courses .course-card` | `HomeView.vue` | 首页横向变体（`flex-direction: row`），区别于 `CoursesView` 纵向卡 |
| `homeTrending` | `.hero-trending button` | `HomeView.vue` | 热门词 6 个 → `#/search?q=` |
| `crumbs` | `.crumbs` | `NavsView.vue` / `ContentDetailView.vue` / `CourseDetailView.vue` | WP-10b R1 UI-R1-02 返修后补齐导航面包屑 |
| `filterPanel` | `.filter-panel` | `NavsView.vue` | 232px 分类面板；≤980 转 `overflow-x:auto` 横滚（G8 / UI-R1-04） |
| `filterOpt` | `.filter-opt` | `NavsView.vue` | 含 `.count` 站点数 |
| `navGroup` | `.nav-group` | `NavsView.vue` | 分类分组，外层挂 `.cat-*` 取 `var(--cat)`（UI-R1-03） |
| `navGrid` | `.nav-grid` | `NavsView.vue` | 3 列 → ≤980 两列 → ≤640 单列（UI-R1-01） |
| `articleCard` | `.content-card` | `ContentDetailView.vue`（相关阅读） | ⚠ 已入库的 `ContentsView.vue` 用 `.article-card`；同名概念两名，R2 统一口径待 PM 裁定 |
| `articleNote` | `.article-note` | `ContentDetailView.vue` | 前端固定免责声明文案（契约 §3.7） |
| `courseHero` | `.course-hero` | `CourseDetailView.vue` | 头图为 `var(--cat-grad)` + 图标块，无 `<img>` |
| `courseOutline` | `.course-outline li` | `CourseDetailView.vue` | `content` 缺省（null 省略）时仅出 `sectionTitle` |
| `accountSide` | `.account-side` | `components/account/AccountSide.vue` | 三页共用；≤980 导航转横滚 |
| `accountNav` | `.account-nav a` | `AccountSide.vue` | 3 项：账户概览 / 积分明细 / 调用记录 |
| `authGuide` | `.auth-guide` | `MeView.vue` / `MePointsView.vue` / `MeRecordsView.vue` | **未登录＝当前页弹 AuthModal + 本页引导态**，不整页跳转、不渲染 `.fail-state` |
| `pointsHero` | `.points-hero` | `MeView.vue` | 深色积分卡；`b` 为可用积分 |
| `ledgerMiniRow` | `.ledger-mini-row` | `MeView.vue` | 概览积分动态 ≤4 行 |
| `miniEmpty` | `.mini-empty` | `MeView.vue` | 无调用记录行内空态 |
| `dataTable` | `.data-table` | `MePointsView.vue` | 表头 5 列：类型/变动/变动后余额/说明/时间 |
| `bizPill` | `.biz-pill` | `MePointsView.vue` | 文案取服务端 `changeTypeLabel`（字典 §2.2） |
| `delta` | `.delta.plus / .delta.minus` | `MePointsView.vue` | 带符号流水，正数绿色 |
| `recordCard` | `.record-card` | `MeRecordsView.vue` | 含 `.pill-success/-warning/-danger` 状态徽标 |
| `chipFilter` | `.chip-filter .chip` | `MePointsView.vue` ×4 ｜ `MeRecordsView.vue` ×3 | 积分筛选为内存态（刷新复位）；记录筛选走服务端 `status` 入参 |

### 2.6.1 文案锚点（逐字断言）

| 键 | 文案 | 实码位置 |
|---|---|---|
| `msgContentGone` | 未找到这篇内容 | `ContentDetailView.vue` `.fail-state h2`（601） |
| `msgCourseGone` | 未找到这门课程 | `CourseDetailView.vue` `.fail-state h2`（601） |
| `msgLedgerEmpty` | 暂无相关积分记录 | `MePointsView.vue` `.empty-state h2` |
| `msgRecordsEmpty` | 暂无调用记录 | `MeRecordsView.vue` `.empty-state h2` |
| `msgOverviewRecordsEmpty` | 还没有调用记录 | `MeView.vue` `.mini-empty b` |
| `msgMeGuide` | 登录后查看你的积分与调用概览 | `MeView.vue` `.auth-guide h1` |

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

- 已实现（本表锚点有效）：`ToolDetailView` / `ItemDetailView` / `ResultView` / `SearchView`（v1.1.1 起）/ `NavsView` / `ContentsView` / `CoursesView`（v1.1.3 起）/ `HomeView` / `ContentDetailView` / `CourseDetailView` / `MeView` / `MePointsView` / `MeRecordsView`（v1.1.4 起） + AuthModal/AppModal/AppToast/SandboxFrame/LegalModal/AccountSide。
- 占位（契约文本先行，QA 断言**暂缓**）：`ItemsView`（FE-2 归属，PM 裁定不由 FE-1 补）/ `NotFoundView` / `LoginView` / `RegisterView`（登录以 AuthModal 为准）。
- 前台 17 路由状态：除 `ItemsView` 外全部为业务实现，M4 黄金链路 8 路由可全量跑（`#/` · `#/navs` · `#/contents` · `#/content/:id` · `#/courses` · `#/course/:id` · `#/me` · `#/me/points` · `#/me/records` · `#/search` · `#/item/:slug` · `#/tool/:code` · `#/result/:id`）。
