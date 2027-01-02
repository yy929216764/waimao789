/**
 * 契约/UI 派生选择器集中定义（docs/ui/02 状态类名 + docs/03 §5.1 文案锚点）。
 * 页面落地若类名有出入，只改本文件（对不上属缺陷，登记群内而非静默改）。
 * 2027-01-01 只读对齐校准：叶问 feature/WP-08-portal-web（AppModal/AuthModal/AppToast 实码）。
 * 2027-01-02 QA PR 校准 v2（陈圆圆）：以仓内 `test/selector-contract/` **v1.1.6**（`ba8647c`）为唯一口径，
 *   基线 develop=`7cb365e`（`git ls-remote` 服务端读数，详见 ../BASELINE.md）。只动测试资产，未改生产代码。
 *   本轮三处按 v1.1.6 校正 + 两处「契约名与现网实码不符」用并集选择器兜住并登记（见 conflicts 归属＝叶问 v1.1.7）：
 *   ① `emptyLinkItems` 契约值是 `> a` 而非 `.empty-link`；② `sandboxRoot` 契约值＝`iframe[sandbox]`，
 *   原 `.sandbox-root` 是 SandboxFrame.vue:104 的外壳 div，另存 `sandboxShell`；③ 首页三键
 *   （`announce-pill`/`news-panel`/`panel-zero`，v1.1.4 §5 注记）在 `e749948` 重写 HomeView 后实名为
 *   `.hero-notice`/`.hero-news`/`.panel-empty`，且该注记行已被 `41c0f09` 从契约删除 → 键名保留、选择器取并集。
 */
export const SEL = {
  /** AuthModal 经 AppModal Teleport 渲染：backdrop + panel(role=dialog aria-modal)；移动端加 .drawer-mobile */
  modalBackdrop: '.modal-backdrop',
  authModal: '.modal-backdrop .modal-panel[role="dialog"]',
  authTabs: '.auth-tabs',
  authSubmit: '.auth-submit',
  toastStack: '.toast-stack',
  toast: '.toast',
  skeleton: '.skeleton',
  genSkeleton: '.gen-skeleton',
  /** v1.1.2 已落地（NavsView.vue:153 筛选 0 条 + 清空筛选入口）；其余列表页按 PENDING_PAGES 分页面暂缓 */
  emptyState: '.empty-state',
  /** v1.1.1 已落地：SearchView.vue:190（空结果文案 + 四快捷入口）→ 断言启用 */
  searchEmpty: '.search-empty',
  searchIdle: '.search-idle',
  emptyLinks: '.search-empty .empty-links',
  /** 契约 v1.1.6 登记值为 `> a`（原 `.empty-link` 类名实码不存在） */
  emptyLinkItems: '.search-empty .empty-links > a',
  /** 契约 v1.1.1 新登记：单组失败仅该组提示（SearchView.vue:209，role="status"） */
  groupFailed: '.group-failed',
  resultGroup: '.result-group',
  resultCount: '.result-count',
  resultList: '.result-list',
  /** NavsView（v1.1.2，NavsView.vue:112/119/123）站内搜索 + 分类栏 */
  navsSearch: '.navs-search, form[role="search"]',
  navsSearchInput: 'input[aria-label="搜索导航站点"]',
  /** 叶问 seq=218 裁定 1：契约 §2.5 旧行作废，唯一口径＝原型 `app.js:1047` 逐字的
   *  `aside.filter-panel[aria-label="站点分类"]`（实码 `NavsView.vue:145`）。
   *  旧并集里的 `nav[aria-label="场景分类"]` 分支永不命中（「场景分类」在 navs 域不存在，那是 601 文案），已删。 */
  catBar: 'aside.filter-panel[aria-label="站点分类"]',
  /** R1-02 面包屑（NavsView.vue:117 `nav.crumbs[aria-label="面包屑"]`） */
  navsCrumbs: 'nav.crumbs, nav[aria-label="面包屑"]',
  /** 智能体动态字段输入框（ItemDetailView 实码 `id="field-<code>"`，label 文案含单位与 * ） */
  fieldInput: '[id^="field-"]',
  /** 未登录引导态（TC-A01B 判点，`tests/a-golden/a01-a05-basics.spec.ts:222` 消费）。
   *  本键曾在我代推 QA-2 `v4.2`（`e85fc387…`）时被整块删掉 ⇒ develop 侧 `tsc --noEmit` 报
   *  `Property 'authGuide' does not exist`。QA-2 已在 seq=339 撤回 v4.2 并改出 v4.3（`90b77128…`），
   *  此处按 `63379b1` 的权威形态恢复；纪律见 `docs/07` V3.81：**代推前必须逐行看 `grep "^-"`，
   *  `git apply --check` 只证能落、不证不删**。 */
  authGuide: '.auth-guide',
  failState: '.fail-state',
  refundNote: '.refund-note',
  sandboxLoading: '.sandbox-loading',
  resultFrame: 'iframe[sandbox]',
  // HomeView 锚点：按契约 v1.1.9 §2.8 登记名（叶问 seq=100 申报的 announce-pill/news-panel/panel-zero 为误报名，已废弃）
  heroRoot: 'section.portal-hero',
  heroNotice: '.hero-notice',
  heroNoticeText: '.hero-notice-text',
  heroSearch: 'form.hero-search[role="search"]',
  heroTrending: '.hero-trending',
  heroNewsPanel: 'aside.hero-news',
  heroNewsItem: '.hero-news-item',
  panelEmpty: '.panel-empty',
  homeFail: '.fail-state',
  /** C 域沙箱（docs/05 §6/§9 + 契约 v1.1.6 §2.5）：SandboxFrame 实码锚点 */
  sandboxRoot: 'iframe[sandbox]',
  /** `.sandbox-root` 是组件外壳 div（SandboxFrame.vue:104），与契约 `sandboxRoot` 语义不同，另键保留 */
  sandboxShell: '.sandbox-root',
  sandboxFallback: '.sandbox-fallback',
  /** 源码容器实为 `<pre class="source-view">`（SandboxFrame.vue:116）；「查看源码」按钮无专用类名，走 role+文案 */
  sandboxSourceView: '.source-view',
  sandboxFallbackActions: '.fallback-actions',
  /** ItemsView：**基线红线第三代 ≥`e352f8c`**（叶问 v1.1.13 换轨笔 `ae9a734` 定；`57ae199`–`e0b49c9` 段读数
   *  结构上冻结在轨前，**跨轨复用即作废**，见契约 conflicts §8）。
   *  v4.5 换轨（我按现头 `e66d690` 一手逐行核过，不是照抄申报）：
   *  三态归一到同一个 `div.tool-grid[role="list"]`，骨架行与空态**都不带** `role="listitem"`，
   *  加载语义只由恒存在的 `aria-busy="true|false"` 承担（黄飞鸿 `765d4a2` 落码 ＋ 貂蝉 seq=327 §三 定版）。 */
  itemsPanel: '[role="tabpanel"]',
  /** 智能体侧内容栅格（`ItemsView.vue:543`；旧 `ul.tool-grid` 形态已在 `e352f8c` 退役，`ul.` 限定随之作废） */
  toolGrid: 'div.tool-grid[role="list"]',
  /** 内容态行容器（`:560`，**仅内容态**——骨架行 `:545` 与空态 `:548` 都不带它，G5 判定的结构依据） */
  gridItem: '[role="listitem"]',
  /** 加载态自证（`:543`/`:673` 恒存在，值只取 `"true"`/`"false"`；v1.1.13 新登的 canonical 键） */
  gridBusy: '[aria-busy]',
  toolCard: '.tool-card', // 层级：`div[role=list] > div[role=listitem] > a.tool-card`（CSS `:977-982` 逐字对齐）
  /** 工具箱侧（`ItemsView.vue:673`；列数收口断点与智能体侧**不同**：工具箱 640、智能体 768） */
  toolboxGrid: 'div.toolbox-grid[role="list"]',
  toolboxCard: '.toolbox-card',
  agentCostFree: '.tool-price .p-main.free', // 一手：模板 `:578` `class="p-main" :class="{free}"` ＋ 样式 `:1110`；旧值 `.tool-price.free` 在现头不存在
  toolPillP0: '.toolbox-meta .pill-violet', // 一手：`:698-701`；旧值 `.tool-meta …` 的父容器名已随 `e352f8c` 改为 `.toolbox-meta`
  /** `.chip.on` 随 v1.1.13 退役（筛选从 chip 改左栏 `a.filter-opt`＋`.active`，`ItemsView.vue:464-509` / 样式 `:854`） */
  filterOpt: 'a.filter-opt',
  filterOptActive: 'a.filter-opt.active',
  /** 工具箱侧无 `.active-filters` 回显、无 `.sort-select`（§3.11 无 sort，代码注释 `:653` 逐字说明） */
  sortSelect: 'select.sort-select',
  activeFilters: '.active-filters',
  /** v4.6 更正（旧注记误导）：`.search-box` 在 `header > .page-head-row`（ItemsView.vue:410/:441）内，
   *  是 `[role="tabpanel"]`（:454）的**兄弟不是后代** ⇒ 断言写成 tabpanel 后代时命中恒 0＝假红（我 v4.5 的 IT03b 正是这条）。
   *  跨页同名 ⇒ 作用域在**消费侧**显式写 `.page-head-row`；键值本身与契约 v1.1.20 §2.6（`:72`）同轨，不在 fixture 里加限定符，避免契约↔fixtures 分叉。 */
  itemsSearchBox: '.search-box',
  listFoot: '.list-foot',
  footCount: '.foot-count',
  /** ContentsView/ContentDetailView 契约 v1.1.8 §2.7 收口名（旧 `.article-card`/`.ch-tabs` 已不存在） */
  articleCard: '.content-card',
  channelTabs: '.channel-tabs[role="tablist"]',
  articleShell: 'article.article-shell',
} as const;

/**
 * 分页面暂缓断言表（contract conflicts.md §1 归属＝陈圆圆「分页面启停断言」）。
 * 键 = `SEL 名 @ 路由`，值 = 该页面未落地的原因。页面落地当轮从本表删该行即可启用（用例代码不删）；
 * 需要整轮强制启用时用 `QA_ASSERT_PENDING_PAGES=1`。
 * v1.1.2 已解除：`searchEmpty @ /#/search`（c62fdd5）、`emptyState @ /#/navs`（6d130bf）。
 * v1.1.6 + `e9a4c13` 全部解除：`emptyState @ /#/me/records`（MeRecordsView.vue:160 已实码）、
 * `#/items`（ItemsView FE-2 落地，含 `.empty-state`/`.fail-state`）。本表清空即「门户域无暂缓断言」，
 * 后续新页面上线前先在此登记一行，避免打红。
 */
export const PENDING_PAGES: Record<string, string> = {};

/** 门户会话存储键（portal-web src/stores/auth.ts 实测，勿与后台混淆） */
export const STORAGE = {
  token: 'portal_token',
  clientid: 'portal_clientid',
  user: 'portal_user',
} as const;

export const TXT = {
  /**
   * @deprecated 过渡期合并别名（契约 v1.1 允许保留），新用例请直接用下方状态键。
   * 原 `/开始使用|立即使用/` 的「立即使用」实码不存在（conflicts §2，v1.1 已收口）。
   */
  btnUse: /开始使用|去使用|登录后使用/,
  /** 游客态 CTA：ItemDetailView.vue:249 未登录分支（契约 v1.1 登记值） */
  btnUseGuest: '登录后使用',
  /** 已登录态 CTA：ItemDetailView.vue:249 登录分支（契约 v1.1 登记值） */
  btnUseAuthed: '开始使用',
  /** 工具详情页 CTA：ToolDetailView.vue:121（契约 v1.1 新增登记键） */
  btnGoUse: '去使用',
  /** 提交中态 CTA：ItemDetailView.vue:249 submitting 分支 */
  btnGenerating: /生成中/,
  btnRegisterSubmit: '注册并领取积分', // AuthModal 注册 Tab 提交按钮（已对齐实码）
  btnLoginSubmit: '登录',
  btnStartNow: '立即开始使用', // 注册成功赠送页
  msgExpired: '登录状态已过期，请重新登录',
  // 注册三条失败路径（docs/07 V3.27 ① 裁定：HTTP 200 + 业务 code=500 + 固定文案，分开计数，禁止用 HTTP 状态码断言门户业务错误）
  msgEmailEmpty: 'email不能为空',
  msgEmailBadFormat: '请输入正确的邮箱地址',
  msgEmailDup: '该邮箱已注册，请直接登录',
  msgPwdRule: '密码长度需 8-32 位，且同时包含字母和数字',
  /** 注册前置协议同意门（2027-01-02 QA-2 真机实测；`docs/02` §157 原型未定义该门禁 → PM 裁定 A 保留并补文档，见 docs/07 V3.41 ①） */
  msgLegalConsent: '请先阅读并同意用户协议与隐私政策',
  msgBadCred: '邮箱或密码错误',
  msgNoPerm: '无权查看该结果',
  msgRefundModel: '模型调用失败，本次消耗已退回',
  msgRefundTimeout: '模型响应超时，本次消耗已退回',
  msgRefundEmpty: '模型返回为空，本次消耗已退回',
  msgRefundCancel: '已取消调用，本次消耗已退回',
  msgProcessing: '该请求正在处理中，请稍候',
  msgReqUsed: '请求号已被使用',
  msgAgentGone: '该工具已下架或不存在',
  /** ↓ 本轮新增，实码锚点 SearchView.vue（待叶问契约 v1.1.2 登记，登记前键名不改） */
  searchQuickLinks: ['资源导航', 'AI 工具', '资讯', '公开课程'] as const,
  msgSearchGroupFailed: /加载失败，其他结果不受影响/,
  msgSearchEmptyLead: '换个关键词试试',
  /** **v4.4 改锚（叶问 v1.1.16 §4 死锚改判）**：PR #47（`9c701d2`）已把 NavsView 空态标题改成原型逐字新文，
   *  实码一手读数 `NavsView.vue:187`（现头 `adee720`）＝`<h3>这个场景暂时还没有站点</h3>`（↔ 原型 `app.js:1061`）。
   *  旧值「没有符合条件的站点」在现头**已不存在**——不改这里，`e02-navs-empty-state.spec.ts:36` 会在下一轮打**假红**
   *  （文案已入仓对齐，不是产品缺陷）。层级同时由 h2 降 h3（貂蝉 seq=218 那条 P3，随 UI-R1.2-04 一并闭合）。 */
  msgNavEmptyTitle: '这个场景暂时还没有站点',
  /** 叶问 seq=218 裁定 2：NavsView 空态回退按钮＝「浏览全部站点」（`app.js:1061` ↔ 实码 `NavsView.vue:190`，现头逐字未变 ✓） */
  btnNavViewAll: '浏览全部站点',
  /** 契约 **v1.1.10 定版、v1.1.15 重锚现头**：三页三值不混用。ItemsView＝「清除全部筛选」
   *  （一手行号 `adee720`：`ItemsView.vue:420/:521`；叶问 v1.1.15 记的 TXT 段 `:418–421/:519–522` 逐字对上 ✓。
   *  **旧注 `:403/:504` 是 `57ae199` 行号，已随 v1.1.15 作废**——`403/504` 在现头是骨架 `div.v-for` 行。）
   *  断言限制：只在 `anyFilter` 分支断它（v1.1.12「防首刷假红」口径），无筛选零结果走 FE-2 自创句。 */
  btnItemsClearAll: '清除全部筛选',
  // `btnClearFilters` 已随 **v4.4 删净**：契约 **v1.1.12 废弃、v1.1.14 归零**（原型 grep「清空筛选」=0，登记实码偏离＝核对永真），
  // v1.1.16 §4 记为我 fixtures 的死键；PM V3.82 下令删净（貂蝉 seq=347 §三／叶问 seq=355 §三）。
  // Contents/Courses canonical 是 `btnContentsViewAll`「查看全部资讯」/`btnCoursesViewAll`「查看全部课程」（`app.js:1148/1236`，
  // 现码已由 PR #47 落齐：`ContentsView.vue:163`/`CoursesView.vue:148`）——**本文件暂不立这两键**：我方无消费方，
  // 立空键等于再造一枚「下一轮换名的种子」，随 Contents/Courses 空态用例落地同笔引入。
  msgNavCatFailed: '该场景分类暂未开放',
  msgArticlesFailed: '资讯列表加载失败，可重试或返回首页。',
  btnRetry: '重试',
  /** 后台模型列表密钥指示（契约 03 v1.1 裁定，`8c2ce1f`） */
  pillKeyConfigured: '已配置',
  pillKeyPending: '待配置',
  /** ↓ ItemsView 实码文案（FE-2 `e9a4c13`；15 锚点键归叶问 v1.1.7，此处按固定文案先行） */
  itemsTabAgents: 'AI 智能体',
  itemsTabToolbox: '工具箱',
  msgItemsAgentsFailed: 'AI 智能体列表加载失败，可重试或返回首页。',
  msgItemsToolsFailed: '工具箱目录加载失败，可重试或返回 AI 智能体。',
  /** 有筛选分支＝原型文（`app.js:887/973`，黄飞鸿 seq=230 §三 选「对齐原型文」） */
  msgItemsAgentEmpty: '没有找到匹配的 AI 工具',
  msgItemsToolEmpty: '没有找到匹配的工具',
  /** 无筛选且零结果分支＝FE-2 自创并保留（原型只建模「搜不到」一种态），已请叶问在 v1.1.10 注记 */
  msgItemsAgentZero: '暂未上线可展示的智能体',
  msgItemsToolZero: '工具箱暂未收录',
  btnLoadMore: '加载更多',
  pillP0Tool: 'P0 · 后续接入',
  txtFreeQuota: '免费额度',
} as const;
