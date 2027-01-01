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
  /** R1-02 面包屑（NavsView.vue:117 `nav.crumbs[aria-label="面包屑"]`）。
   *  PM V3.70 ④.1 裁定：**收口期内只钉 aria 口径、不钉 `.crumbs`**——UI-R1.2-06（叶问）修好前现网存在
   *  「`nav.crumbs` 有 / `.crumb` 子项无」的双名窗口，并集会吸收掉本该暴露的形态偏差。
   *  一手依据（QA-2 测量时刻 2027-01-01T23:09:13Z / 5175）：`/#/navs` `nav[aria-label="面包屑"]`=1、
   *  `nav.crumbs`=1、`.crumb`=0；`/#/items`·`/#/items?tab=toolbox`·`/#/contents` aria 口径均 =0（＝UI-R1.2-07 覆盖面）。 */
  navsCrumbs: 'nav[aria-label="面包屑"]',
  /** 智能体动态字段输入框（ItemDetailView 实码 `id="field-<code>"`，label 含单位与 *）：只取可填写的 input/textarea，同容器还有 `select`，对它 `fill()` 会报「not an input」（QA-2 第四轮修正，PM V3.57 ⑧） */
  fieldInput: 'input[id^="field-"], textarea[id^="field-"]',
  failState: '.fail-state',
  refundNote: '.refund-note',
  sandboxLoading: '.sandbox-loading',
  resultFrame: 'iframe[sandbox]',
  /** 个人中心未登录引导态（FE-1 seq=91 / portal-selectors v1.1.4；PM V3.46 ⑤.2：未登录判它 + 弹窗，禁判 `.fail-state`） */
  authGuide: '.auth-guide',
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
  /** ItemsView（契约 v1.1.7 §2.6 登记，基线 ≥`e9a4c13`；`docs/ui/04` §7.2 轨道偏差按现名断言不判缺陷）。
   *  QA-2 r8 退役三键 `itemsTabs` / `itemsTabActive` / `agentCard`（PM V3.73 ③ 授权的「核完消费方再删」下一笔）：
   *  一手 DOM 实测（测量时刻 2027-01-01T23:09:13Z，靶 5175 现头）四路由命中全 0——`#/items` 的 Tab 实渲只有
   *  `[role="tablist"]`=1（用例走 `getByRole('tab')` 与 `#items-tab-agents|toolbox`，develop `tests/items/items-view.spec.ts` 即此口径），
   *  `.items-tabs`/`.items-tab` 与 `.agent-card` 均无在码名（后者由叶问 §7.4 判「新造名、不作 canonical」）。
   *  消费方清点（基线 blob `471fadc6e419c9439a753f95277d398f3e899cb0`，develop `fa7b01eb`）：`fixtures/` 5 + `helpers/` 1
   *  + `tests/` 12 份逐字覆盖，含我本地缺的 `e-states/e20-home-states.spec.ts`（`9787cfd8`）与 `c-sandbox/` 两份
   *  （`c4152c2e` 用 sandbox 五键、`9e5b9867` 用 `.md-body` 字面量）——三键零引用，故删键不削任何断言能力。 */
  itemsPanel: '[role="tabpanel"]',
  agentCostFree: '.agent-cost.free',
  toolCard: '.tool-card',
  toolPillP0: '.tool-meta .pill-violet',
  chipOn: '.chip.on',
  /** 契约注记：`.search-box` 跨页同名，断言必须 scope 到当前 tabpanel 内 */
  itemsSearchBox: '.search-box',
  /** 智能体/工具箱列表栅格。**不再用 `.card-grid`**：一手 DOM 读数（QA-2 测量时刻 2027-01-01T23:09:13Z，
   *  靶 5175 = 含 PR #42 的 develop 现头）四路由 `.card-grid` 命中 **0**，实渲名是原型名
   *  `/#/items` → `.tool-grid`=1（`.tool-card`=12）、`/#/items?tab=toolbox` → `.toolbox-grid`=1。
   *  该键有在役消费方（`tests/items/items-view.spec.ts` IT-02/03/04/05/05b 共 5 处，由 `QA_ITEMS_READY` 闸门延后），
   *  所以按「删死名 + 取两 Tab 实名的并集」改锚而不是删键——删键会在解除闸门时把五条例打成假 FAIL。
   *  正式名待叶问契约 v1.1.10 重写 §2.6 后收敛为单口径。 */
  itemsCardGrid: '.tool-grid, .toolbox-grid',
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
  /** NavsView 空态 h2（v1.1.2，NavsView.vue:187） */
  msgNavEmptyTitle: '没有符合条件的站点',
  /** 叶问 seq=218 裁定 2 落两个键：NavsView 空态回退按钮＝「浏览全部站点」（app.js:1061 ↔ 实码 :190） */
  btnNavViewAll: '浏览全部站点',
  /** ItemsView 专用「清空筛选」（ItemsView.vue:375/466）；原型 `app.js:887/973` 是「清除全部筛选」，待黄飞鸿对齐后二选一 */
  btnClearFilters: '清空筛选',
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
  msgItemsAgentEmpty: '没有符合条件的 AI 工具',
  msgItemsToolEmpty: '没有符合条件的工具',
  btnLoadMore: '加载更多',
  pillP0Tool: 'P0 · 后续接入',
  txtFreeQuota: '免费额度',
} as const;
