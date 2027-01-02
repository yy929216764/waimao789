/** 后台接口类型（以冻结契约 docs/contracts/03-api-admin.md 与基线 VO/BO 为准） */

export interface PageQuery {
  pageNum?: number
  pageSize?: number
}

export interface TableData<T = unknown> {
  code: number
  msg: string
  rows: T[]
  total: number
}

export interface R<T = unknown> {
  code: number
  msg: string
  data: T
}

export interface OptionItem {
  label: string
  value: string | number
  disabled?: boolean
  children?: OptionItem[]
}

export type Id = number | string

/** select 字段候选项：契约 02 §4.6 / 后端 PortalPublicVo.FieldOption = [{label,value}]，options_json 存对象数组 */
export interface FieldOption {
  label: string
  value: string
}

/* ---------- auth ---------- */
export interface LoginBody {
  clientId: string
  grantType: string
  username: string
  password: string
  tenantId?: string
  code?: string
  uuid?: string
}

export interface LoginVo {
  access_token: string
  refresh_token?: string
  expire_in?: number
  refresh_expire_in?: number
  client_id?: string
  scope?: string
  openid?: string
}

export interface SysUserVo {
  userId: number
  tenantId?: string
  userName: string
  nickName: string
  userType?: string
  email?: string
  phonenumber?: string
  sex?: string
  avatar?: string
  status?: string
  loginIp?: string
  loginDate?: string
  remark?: string
  createTime?: string
  deptId?: number
  deptName?: string
  roles?: Array<{ roleId: number; roleName: string; roleKey?: string }>
  roleIds?: number[]
}

export interface UserInfoVo {
  user: SysUserVo
  permissions: string[]
  roles: string[]
}

export interface RouterMenuVo {
  name?: string
  path: string
  component?: string
  hidden?: boolean
  redirect?: string
  meta?: { title?: string; icon?: string; link?: string; noCache?: boolean }
  children?: RouterMenuVo[]
}

/* ---------- dashboard ---------- */
export interface DashboardOverview {
  cards: {
    agentTotal: number
    agentOnline: number
    agentDraft: number
    agentOffline: number
    userTotal: number
    portalUserTotal: number
    siteTotal: number
    articleTotal: number
    courseTotal: number
    invocationTotal: number
    invocationSuccess: number
    invocationFailed: number
    invocationTimeout: number
    pointsIssued: number
    pointsConsumed: number
    pointsBalanceTotal: number
  }
  trend: { dates: string[]; invocations: number[]; newUsers: number[]; pointsConsumed: number[] }
  recentInvocations: Array<{
    id: number
    agentName: string
    userNickname: string
    status: string
    statusLabel: string
    costPoints: number
    createTime: string
  }>
  topAgents: Array<{ agentId: number; agentName: string; invocationCount: number; pointsConsumed: number }>
}

/* ---------- category ---------- */
export interface CategoryRow {
  id: number
  categoryCode: string
  categoryName: string
  icon?: string
  description?: string
  sortOrder?: number
  status?: string
  siteCount?: number
  createTime?: string
  remark?: string
}

export interface CategoryForm {
  id?: number
  categoryCode: string
  categoryName: string
  icon?: string
  description?: string
  sortOrder?: number
  status?: string
  remark?: string
}

/* ---------- nav ---------- */
export interface NavRow {
  id: number
  siteName: string
  siteUrl: string
  logo?: string
  summary?: string
  tags?: string[]
  categoryId?: number
  categoryCode?: string
  categoryName?: string
  official?: boolean | string
  hot?: boolean | string
  visitCount?: number
  sortOrder?: number
  status?: string
  createTime?: string
}

export interface NavForm {
  id?: number
  siteName: string
  siteUrl: string
  logo?: string
  summary?: string
  tags: string[]
  categoryId?: number
  official?: boolean
  hot?: boolean
  sortOrder?: number
  status?: string
}

/* ---------- news ---------- */
export interface ChannelRow {
  id: number
  channelCode: string
  channelName: string
  sortOrder?: number
  status?: string
  articleCount?: number
}

export interface ArticleRow {
  id: number
  channelId?: number
  channelCode?: string
  channelName?: string
  title: string
  summary?: string
  cover?: string
  sourceName?: string
  sourceUrl?: string
  publishDate?: string
  snapshotDate?: string
  region?: string
  industry?: string
  tags?: string[]
  top?: boolean | string
  isDraft?: string
  status?: string
  viewCount?: number
  createTime?: string
  updateTime?: string
  content?: string
}

export interface ArticleForm {
  id?: number
  channelId?: number
  title: string
  cover?: string
  summary?: string
  content: string
  sourceName?: string
  sourceUrl?: string
  publishDate?: string
  snapshotDate?: string
  region?: string
  industry?: string
  tags: string[]
  top?: boolean
  isDraft?: string
  status?: string
}

/* ---------- course ---------- */
export interface CourseOutlineItem {
  sortOrder?: number
  sectionTitle: string
  content?: string
}

export interface CourseRow {
  id: number
  courseName: string
  subTitle?: string
  lecturer?: string
  orgName?: string
  cover?: string
  level?: string
  lessonCount?: number
  durationMinutes?: number
  tags?: string[]
  status?: string
  sortOrder?: number
  outlineCount?: number
  createTime?: string
  updateTime?: string
  intro?: string
  outline?: CourseOutlineItem[]
}

export interface CourseForm {
  id?: number
  courseName: string
  subTitle?: string
  lecturer?: string
  orgName?: string
  cover?: string
  level?: string
  lessonCount?: number
  durationMinutes?: number
  tags: string[]
  intro?: string
  status?: string
  sortOrder?: number
  outline: CourseOutlineItem[]
}

/* ---------- 媒体上传 / 课时（契约 v1.1 §13.2/§13.4） ---------- */
export type MediaBizType = 'course' | 'article'

export interface MediaUploadResult {
  url: string
  fileName: string
  /** 基线 sys_oss 主键，字符串输出 */
  ossId: string
  bizType: MediaBizType | string
  mediaType: 'image' | 'video' | string
  /** 字节数 */
  size: number
  ext: string
}

export interface MediaLimits {
  imageExts: string[]
  videoExts: string[]
  imageMaxBytes: number
  videoMaxBytes: number
}

export interface LessonAdminRow {
  /** Long ID 一律字符串 */
  id: string
  courseId: string
  lessonTitle: string
  /** '0' 文档 / '1' 视频 */
  contentType: string
  contentMd?: string | null
  videoUrl?: string | null
  videoOssId?: string | null
  cover?: string | null
  durationSeconds?: number | null
  sortOrder?: number
  createTime?: string
  updateTime?: string
}

export interface LessonSaveForm {
  id?: string
  lessonTitle: string
  contentType: string
  contentMd?: string | null
  videoUrl?: string | null
  videoOssId?: string | null
  cover?: string | null
  durationSeconds?: number | null
  sortOrder?: number | null
}

/* ---------- 基线 OSS 配置（契约 v1.1 §13.3，密钥只进不出） ---------- */
export interface SysOssConfigRow {
  ossConfigId: number | string
  configKey: string
  bucketName?: string
  prefix?: string
  endpoint?: string
  domain?: string
  /** 'Y' / 'N' */
  isHttps?: string
  accessPolicy?: string
  /** 基线最小扩展：出参仅掩码，如 'LTAI****'；空串表示未配置或隐藏 */
  accessKey?: string
  /** 掩码扩展后不回显；前端保存时留空 = 保留原值 */
  secretKey?: string
  region?: string
  status?: string
  remark?: string
  createTime?: string
}

/* ---------- agent（AI 工具管理） ---------- */
export interface AgentFieldDef {
  id?: number
  fieldKey: string
  fieldLabel: string
  fieldType: 'text' | 'textarea' | 'number' | 'select'
  required?: boolean | string
  placeholder?: string
  defaultValue?: string
  options?: FieldOption[]
  minValue?: number | null
  maxValue?: number | null
  sortOrder?: number
}

export interface AgentAdminRow {
  id: number
  slug: string
  agentName: string
  subtitle?: string
  summary?: string
  icon?: string
  categoryCode?: string
  categoryName?: string
  outputFormat?: string
  pointsPerCall?: number
  quotaType?: string
  quotaCount?: number
  homeFlag?: boolean | string
  homeSort?: number
  publishStatus?: string
  modelId?: number | string | null
  modelName?: string
  providerCode?: string
  providerName?: string
  enableThinking?: boolean | string
  mcpToolIds?: Array<number | string>
  heatScore?: number
  rating?: number
  invocationCount?: number
  sortOrder?: number
  /** 契约 v1.1 §13.6：'0' 基线编排（A）/ '1' 百炼应用（B） */
  accessMode?: string
  /** 单智能体超时秒数 30–600，默认 120 */
  timeoutSeconds?: number
  createTime?: string
  updateTime?: string
}

export interface AgentAdminDetail extends AgentAdminRow {
  description?: string
  highlights?: string[]
  tags?: string[]
  systemPrompt?: string
  platformAppCode?: string
  fields?: AgentFieldDef[]
  remark?: string
}

export interface AgentSaveForm {
  id?: number
  slug?: string
  agentName: string
  subtitle?: string
  summary?: string
  icon?: string
  categoryCode?: string
  outputFormat?: string
  pointsPerCall?: number
  quotaType?: string
  quotaCount?: number
  homeFlag?: boolean | string
  homeSort?: number
  publishStatus?: string
  modelId?: number | string | null
  providerCode?: string
  enableThinking?: boolean | string
  mcpToolIds?: Array<number | string>
  sortOrder?: number
  description?: string
  highlights?: string[]
  tags?: string[]
  systemPrompt?: string
  platformAppCode?: string
  remark?: string
  fields?: AgentFieldDef[]
  /** 契约 v1.1 §13.6 追加 */
  accessMode?: string
  timeoutSeconds?: number
}

/* ---------- provider / model / mcp ---------- */
export interface ProviderRow {
  id: number
  providerName: string
  providerCode: string
  providerIcon?: string
  providerDesc?: string
  apiHost?: string
  status?: string
  sortOrder?: number
  remark?: string
  modelCount?: number
  agentCount?: number
}

export interface ProviderForm {
  id?: number
  providerName: string
  providerCode: string
  providerIcon?: string
  providerDesc?: string
  apiHost?: string
  status?: string
  sortOrder?: number
  remark?: string
}

export interface ModelRow {
  id: number
  modelName: string
  modelDescribe?: string
  providerCode?: string
  category?: string
  modelShow?: string
  supportsVision?: string
  modelDimension?: number
  apiHost?: string
  /** 契约 03 v1.1：`apiKey` 为 WRITE_ONLY，出参一律不回显（含掩码）；本类型不再声明 apiKey 读取字段 */
  /** 「是否已配置密钥」唯一判据（后端 `api_key IS NOT NULL AND api_key <> ''`，列表与详情同源） */
  apiKeyConfigured?: boolean
  remark?: string
  sortOrder?: number
  status?: string
  maxOutput?: number
  agentCount?: number
  createTime?: string
}

export interface ModelForm {
  id?: number
  modelName: string
  modelDescribe?: string
  providerCode?: string
  category?: string
  modelShow?: string
  supportsVision?: string
  modelDimension?: number | null
  apiHost?: string
  apiKey?: string
  remark?: string
  sortOrder?: number
  status?: string
  maxOutput?: number | null
}

export interface McpToolRow {
  id: number
  name: string
  description?: string
  type?: string
  status?: string
  configJson?: string
  createTime?: string
  updateTime?: string
}

export interface McpToolForm {
  id?: number
  name: string
  description?: string
  type: string
  status: string
  configJson: string
}

/* ---------- portal user / credit / rule ---------- */
export interface FreeQuotaSummary {
  dailyRemaining?: number
  totalRemaining?: number
  unlimitedCount?: number
}

export interface PortalUserRow {
  userId: number
  email: string
  nickname?: string
  avatar?: string
  status?: string
  points?: number
  totalEarned?: number
  totalUsed?: number
  freeQuotaSummary?: FreeQuotaSummary
  invocationCount?: number
  registerTime?: string
  lastLoginTime?: string
  lastLoginIp?: string
}

export interface PortalUserDetail extends PortalUserRow {
  quotas?: Array<{
    agentId?: number
    agentName?: string
    period?: string
    totalCount?: number
    usedCount?: number
    remainingCount?: number
    unlimited?: boolean
    expireTime?: string
  }>
  recentRecords?: InvocationRow[]
}

export interface CreditAccountRow {
  userId: number
  email: string
  nickname?: string
  points: number
  totalEarned?: number
  totalUsed?: number
  lastChangeTime?: string
  version?: number
}

export interface CreditLedgerRow {
  id: number
  userId?: number
  email?: string
  nickname?: string
  changeType?: string
  changeTypeLabel?: string
  changePoints?: number
  points?: number
  balanceAfter?: number
  reason?: string
  invocationId?: number
  operatorName?: string
  createTime?: string
}

export interface ReconcileResult {
  checkedAt: string
  accountCount: number
  ok: boolean
  anomalies: Array<{
    userId: number
    email?: string
    points: number
    ledgerSum: number
    diff: number
    earnedMismatch?: boolean
    usedMismatch?: boolean
    quotaAnomalies?: Array<{
      agentId: number
      period: string
      usedCount: number
      refundCount: number
      expectedUsed: number
    }>
  }>
}

export interface RuleDetail {
  registerGiftEnabled: boolean
  registerGiftPoints: number
  dailyGiftEnabled: boolean
  dailyGiftPoints: number
  announcementEnabled: boolean
  announcementText: string
  updatedBy?: string
  updatedTime?: string
}

/* ---------- invocation ---------- */
export interface InvocationRow {
  id: number
  requestNo?: string
  userId?: number
  userNickname?: string
  userEmail?: string
  agentId?: number
  agentName?: string
  outputFormat?: string
  status?: string
  statusLabel?: string
  costPoints?: number
  costQuota?: number
  refundFlag?: boolean | string
  durationMs?: number
  failReason?: string
  createTime?: string
  finishTime?: string
}

export interface InvocationDetail extends InvocationRow {
  inputValues?: string | Record<string, unknown>
  resultContent?: string
  contentOmitted?: boolean
  totalTokens?: number
  sessionId?: string
  messageId?: string
  clientIp?: string
  records?: CreditLedgerRow[]
}

/* ---------- system: dept / role / menu / tenant / dict / config / logs ---------- */
export interface DeptRow {
  deptId: number
  parentId?: number
  parentName?: string
  ancestors?: string
  deptName: string
  deptCategory?: string
  orderNum?: number
  leader?: string
  phone?: string
  email?: string
  status?: string
  createTime?: string
  children?: DeptRow[]
}

export interface DeptForm {
  deptId?: number
  parentId?: number
  deptName: string
  deptCategory?: string
  orderNum?: number
  leader?: string
  phone?: string
  email?: string
  status?: string
}

export interface RoleRow {
  roleId: number
  roleName: string
  roleKey: string
  roleSort?: number
  dataScope?: string
  menuCheckStrictly?: boolean
  deptCheckStrictly?: boolean
  status?: string
  remark?: string
  createTime?: string
  flag?: boolean
  menuIds?: number[]
  userCount?: number
  menuCount?: number
}

export interface RoleForm {
  roleId?: number
  roleName: string
  roleKey: string
  roleSort?: number
  dataScope?: string
  menuCheckStrictly?: boolean
  deptCheckStrictly?: boolean
  status?: string
  remark?: string
  menuIds?: number[]
  deptIds?: number[]
}

export interface MenuRow {
  menuId: number
  menuName: string
  parentId?: number
  orderNum?: number
  path?: string
  component?: string
  queryParam?: string
  isFrame?: string
  isCache?: string
  menuType?: string
  visible?: string
  status?: string
  perms?: string
  icon?: string
  remark?: string
  createTime?: string
  children?: MenuRow[]
}

export interface MenuForm {
  menuId?: number
  parentId: number
  menuName: string
  orderNum?: number
  path?: string
  component?: string
  queryParam?: string
  isFrame?: string
  isCache?: string
  menuType: string
  visible?: string
  status?: string
  perms?: string
  icon?: string
  remark?: string
}

export interface TenantRow {
  id: number
  tenantId: string
  contactUserName?: string
  contactPhone?: string
  companyName?: string
  licenseNumber?: string
  address?: string
  domain?: string
  intro?: string
  remark?: string
  packageId?: number
  packageName?: string
  expireTime?: string
  accountCount?: number
  status?: string
  createTime?: string
}

export interface TenantForm {
  id?: number
  tenantId?: string
  contactUserName?: string
  contactPhone?: string
  companyName?: string
  username?: string
  password?: string
  licenseNumber?: string
  address?: string
  domain?: string
  intro?: string
  remark?: string
  packageId?: number
  expireTime?: string
  accountCount?: number | null
  status?: string
}

export interface TenantPackageRow {
  packageId: number
  packageName: string
  menuIds?: number[] | string
  remark?: string
  menuCheckStrictly?: boolean
  status?: string
  createTime?: string
}

export interface TenantPackageForm {
  packageId?: number
  packageName: string
  menuIds: number[]
  remark?: string
  menuCheckStrictly?: boolean
  status?: string
}

export interface DictTypeRow {
  dictId: number
  dictName: string
  dictType: string
  remark?: string
  createTime?: string
}

export interface DictTypeForm {
  dictId?: number
  dictName: string
  dictType: string
  remark?: string
  status?: string
}

export interface DictDataRow {
  dictCode: number
  dictSort?: number
  dictLabel: string
  dictValue: string
  dictType?: string
  cssClass?: string
  listClass?: string
  isDefault?: string
  remark?: string
  createTime?: string
}

export interface DictDataForm {
  dictCode?: number
  dictSort?: number
  dictLabel: string
  dictValue: string
  dictType?: string
  cssClass?: string
  listClass?: string
  isDefault?: string
  remark?: string
}

export interface ConfigRow {
  configId: number
  configName: string
  configKey: string
  configValue: string
  configType?: string
  remark?: string
  createTime?: string
  updateTime?: string
}

export interface ConfigForm {
  configId?: number
  configName: string
  configKey: string
  configValue: string
  configType?: string
  remark?: string
}

export interface LoginLogRow {
  infoId: number
  tenantId?: string
  userName?: string
  clientKey?: string
  deviceType?: string
  status?: string
  ipaddr?: string
  loginLocation?: string
  browser?: string
  os?: string
  msg?: string
  loginTime?: string
}

export interface OperLogRow {
  operId: number
  tenantId?: string
  title?: string
  businessType?: number
  businessTypes?: number[]
  method?: string
  requestMethod?: string
  operatorType?: number
  operName?: string
  deptName?: string
  operUrl?: string
  operIp?: string
  operLocation?: string
  operParam?: string
  jsonResult?: string
  status?: number
  errorMsg?: string
  operTime?: string
  costTime?: number
}

export interface DemoResetResult {
  resetAt: string
  counts: { categories: number; sites: number; agents: number; articles: number; courses: number; toolbox: number; accounts: number; depts: number; roles: number; menus: number; tenants: number; packages: number; providers: number; models: number; mcpTools: number; dictTypes: number; configs: number; invocations: number; loginLogs: number; operLogs: number }
}

export interface LogOptionRow {
  dictLabel?: string
  dictValue?: string
  listClass?: string
  cssClass?: string
  isDefault?: string
  dictSort?: number
}
