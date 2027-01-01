/**
 * 契约/UI 派生选择器集中定义（docs/ui/02 状态类名 + docs/03 §5.1 文案锚点）。
 * 页面落地若类名有出入，只改本文件（对不上属缺陷，登记群内而非静默改）。
 * 2027-01-01 只读对齐校准：叶问 feature/WP-08-portal-web（AppModal/AuthModal/AppToast 实码）。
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
  emptyState: '.empty-state',
  searchEmpty: '.search-empty',
  failState: '.fail-state',
  refundNote: '.refund-note',
  sandboxLoading: '.sandbox-loading',
  resultFrame: 'iframe[sandbox]',
} as const;

/** 门户会话存储键（portal-web src/stores/auth.ts 实测，勿与后台混淆） */
export const STORAGE = {
  token: 'portal_token',
  clientid: 'portal_clientid',
  user: 'portal_user',
} as const;

export const TXT = {
  btnUse: /开始使用|立即使用/,
  btnRegisterSubmit: '注册并领取积分', // AuthModal 注册 Tab 提交按钮（已对齐实码）
  btnLoginSubmit: '登录',
  btnStartNow: '立即开始使用', // 注册成功赠送页
  msgExpired: '登录状态已过期，请重新登录',
  // 注册三条失败路径（docs/07 V3.27 ① 裁定：HTTP 200 + 业务 code=500 + 固定文案，分开计数，禁止用 HTTP 状态码断言门户业务错误）
  msgEmailEmpty: 'email不能为空',
  msgEmailBadFormat: '请输入正确的邮箱地址',
  msgEmailDup: '该邮箱已注册，请直接登录',
  msgPwdRule: '密码长度需 8-32 位，且同时包含字母和数字',
  msgBadCred: '邮箱或密码错误',
  msgNoPerm: '无权查看该结果',
  msgRefundModel: '模型调用失败，本次消耗已退回',
  msgRefundTimeout: '模型响应超时，本次消耗已退回',
  msgRefundEmpty: '模型返回为空，本次消耗已退回',
  msgRefundCancel: '已取消调用，本次消耗已退回',
  msgProcessing: '该请求正在处理中，请稍候',
  msgReqUsed: '请求号已被使用',
  msgAgentGone: '该工具已下架或不存在',
} as const;
