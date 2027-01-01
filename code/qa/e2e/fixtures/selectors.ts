/**
 * 契约/UI 派生选择器集中定义（docs/ui/02 状态类名 + docs/03 §5.1 文案锚点）。
 * 页面落地若类名有出入，只改本文件（对不上属缺陷，登记群内而非静默改）。
 * 2027-01-01 只读对齐校准：叶问 feature/WP-08-portal-web（AppModal/AuthModal/AppToast 实码）。
 * 2027-01-02 QA PR 校准（陈圆圆）：以仓内 `test/selector-contract/` **v1.1.1**（`c62fdd5`）为唯一口径，
 *   基线 develop=`8c2ce1f`（`git ls-remote --heads github develop` 服务端读数，详见 ../BASELINE.md）。
 *   只动测试资产，未改生产代码。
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
  emptyLinkItems: '.search-empty .empty-links .empty-link',
  /** 契约 v1.1.1 新登记：单组失败仅该组提示（SearchView.vue:209，role="status"） */
  groupFailed: '.group-failed',
  resultGroup: '.result-group',
  resultCount: '.result-count',
  resultList: '.result-list',
  /** NavsView（v1.1.2，NavsView.vue:112/119/123）站内搜索 + 分类栏 */
  navsSearch: '.navs-search, form[role="search"]',
  navsSearchInput: 'input[aria-label="搜索导航站点"]',
  catBar: '.cat-bar, nav[aria-label="场景分类"]',
  /** 智能体动态字段输入框（ItemDetailView 实码 `id="field-<code>"`，label 含单位与 *）：只取可填写的 input/textarea，同容器还有 `select`，对它 `fill()` 会报「not an input」 */
  fieldInput: 'input[id^="field-"], textarea[id^="field-"]',
  failState: '.fail-state',
  refundNote: '.refund-note',
  sandboxLoading: '.sandbox-loading',
  resultFrame: 'iframe[sandbox]',
  /** 个人中心未登录引导态（FE-1 seq=91 / portal-selectors v1.1.4；PM V3.46 ⑤.2：未登录判它 + 弹窗，禁判 `.fail-state`） */
  authGuide: '.auth-guide',
  // HomeView v1.1.4 结构键（契约 portal-selectors §5 注记）
  announcePill: '.announce-pill',
  newsPanel: '.news-panel',
  panelZero: '.panel-zero',
  /** C 域沙箱（docs/05 §6/§9 + 契约 §5.5）：SandboxFrame 实码锚点 */
  sandboxRoot: '.sandbox-root',
  sandboxFallback: '.sandbox-fallback',
  sandboxSourceView: '.source-view',
} as const;

/**
 * 分页面暂缓断言表（contract conflicts.md §1 归属＝陈圆圆「分页面启停断言」）。
 * 键 = `SEL 名 @ 路由`，值 = 该页面未落地的原因。页面落地当轮从本表删该行即可启用（用例代码不删）；
 * 需要整轮强制启用时用 `QA_ASSERT_PENDING_PAGES=1`。
 * v1.1.2 已解除：`searchEmpty @ /#/search`（c62fdd5）、`emptyState @ /#/navs`（6d130bf）。
 */
export const PENDING_PAGES: Record<string, string> = {
  'emptyState @ /#/me/records': 'MeView 系列仍占位（契约 v1.1.2 未覆盖）',
};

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
  /** NavsView 空态（v1.1.2，NavsView.vue:154/156） */
  msgNavEmptyTitle: '没有符合条件的站点',
  btnClearFilters: '清空筛选',
  msgNavCatFailed: '该场景分类暂未开放',
  msgArticlesFailed: '资讯列表加载失败，可重试或返回首页。',
  btnRetry: '重试',
  /** 后台模型列表密钥指示（契约 03 v1.1 裁定，`8c2ce1f`） */
  pillKeyConfigured: '已配置',
  pillKeyPending: '待配置',
} as const;
