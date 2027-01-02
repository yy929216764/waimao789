/**
 * 契约类型（docs/contracts/02-api-portal.md v1.0，冻结口径）
 * - ID 一律 string（Long → JSON 字符串）
 * - 0/1 标记出参为 boolean；状态/枚举码保持字符串码值（"0"/"1"…）
 * - tags 出参 string[]
 */

/* ---- 通用 ---- */

export interface PageResult<T> {
  rows: T[]
  total: number
}

/* ---- §3.1 首页聚合 ---- */

export interface Announcement {
  enabled: boolean
  text: string
}

export interface ArticleCard {
  id: string
  channelId: string
  channelCode: string
  channelName: string
  title: string
  summary: string
  cover: string
  sourceName: string
  sourceUrl: string
  publishDate: string
  snapshotDate: string
  region: string
  industry: string
  tags: string[]
  top: boolean
  viewCount: number
}

export interface NewsPanel {
  mode: 'featured' | 'recommend'
  items: ArticleCard[]
  total: number
}

export interface AgentCard {
  id: string
  slug: string
  agentName: string
  subtitle: string
  summary: string
  icon: string
  categoryCode: string
  categoryName: string
  outputFormat: '0' | '1'
  pointsPerCall: number
  quotaType: '0' | '1' | '2'
  quotaCount: number
  isFree: boolean
  homeFlag: boolean
  heatScore: number
  rating: number
  tags: string[]
}

export interface NavSiteVo {
  id: string
  categoryId: string
  categoryCode: string
  categoryName: string
  siteName: string
  siteUrl: string
  logo: string
  summary: string
  tags: string[]
  official: boolean
  hot: boolean
  visitCount: number
}

export interface CourseCard {
  id: string
  courseName: string
  subTitle: string
  lecturer: string
  orgName: string
  cover: string
  level: string
  lessonCount: number
  durationMinutes: number
  tags: string[]
}

export interface HomeVo {
  announcement: Announcement
  newsPanel: NewsPanel
  agents: AgentCard[]
  agentTotal: number
  sites: NavSiteVo[]
  siteTotal: number
  courses: CourseCard[]
  courseTotal: number
  hotKeywords: string[]
}

/* ---- §3.2–3.4 资源导航 ---- */

export interface NavCategory {
  id: string
  categoryName: string
  categoryCode: string
  icon: string
  sortOrder: number
  siteCount: number
}

export interface NavSitesResult {
  total: number
  items: NavSiteVo[]
}

/* ---- §3.5–3.7 资讯 ---- */

export interface NewsChannel {
  id: string
  channelName: string
  channelCode: string
  sortOrder: number
  articleCount: number
}

export interface ArticleDetail extends ArticleCard {
  content: string
  related: ArticleCard[]
}

/* ---- §3.8–3.9 课程 ---- */

export interface CourseOutlineSection {
  sortOrder: number
  sectionTitle: string
  content: string
}

/** v1.1 §9.2 课时（RO-01）；ID 字符串；contentType "0" 文档 / "1" 视频 */
export interface LessonVo {
  id: string
  lessonTitle: string
  contentType: '0' | '1'
  contentMd: string | null
  videoUrl: string | null
  cover: string | null
  durationSeconds: number | null
  sortOrder: number
}

export interface CourseDetail extends CourseCard {
  intro: string
  outline: CourseOutlineSection[]
  related: CourseCard[]
  /** v1.1 §9.2：无课时返回 []（存量接口未升级时可能缺省，按 [] 容错） */
  lessons?: LessonVo[]
}

/** v1.1 §9.4 媒体白名单与限额（零凭据） */
export interface MediaPolicyVo {
  image: { maxSizeMb: number; extensions: string[] }
  video: { maxSizeMb: number; extensions: string[] }
  ossHosts: string[]
  allowedImageHosts: string[]
}

/* ---- §3.10–3.12 工具箱 ---- */

export interface FacetOption {
  code: string
  name: string
  count: number
}

export interface ToolboxFacets {
  total: number
  stages: FacetOption[]
  forms: FacetOption[]
  priorities: FacetOption[]
}

export interface ToolboxCard {
  id: string
  itemCode: string
  itemName: string
  stageCode: string
  stageName: string
  formCode: string
  formName: string
  priority: string
  priorityName: string
  summary: string
  onlineFlag: boolean
  isP0: boolean
}

export interface ToolboxUsage {
  role: string
  input: string
  output: string
  check: string
}

export interface AgentSuggestion {
  agentId: string
  slug: string
  agentName: string
}

export interface ToolboxDetail extends ToolboxCard {
  usage: ToolboxUsage
  sourceName: string
  sourceUrl: string
  agentSuggestion: AgentSuggestion | null
}

/* ---- §3.13–3.14 智能体 ---- */

export type FieldType = 'text' | 'textarea' | 'number' | 'select'

export interface FieldOption {
  label: string
  value: string
}

export interface FieldDef {
  fieldKey: string
  fieldLabel: string
  fieldType: FieldType
  required: boolean
  placeholder: string
  defaultValue: string
  options: FieldOption[]
  minValue: number | null
  maxValue: number | null
  sortOrder: number
}

export interface AgentDetail extends AgentCard {
  description: string
  highlights: string[]
  form: FieldDef[]
  invokeHint: string
}

/* ---- §3.15 全局搜索 ---- */

export type SearchGroupKey = 'sites' | 'agents' | 'toolbox' | 'articles' | 'courses'

export interface SearchGroupMap {
  sites: SearchGroup<NavSiteVo>
  agents: SearchGroup<AgentCard>
  toolbox: SearchGroup<ToolboxCard>
  articles: SearchGroup<ArticleCard>
  courses: SearchGroup<CourseCard>
}

export interface SearchGroup<T> {
  total: number
  items: T[]
  failed: boolean
}

export interface SearchResult {
  q: string
  total: number
  groups: Partial<SearchGroupMap>
}

/* ---- §3.16 协议 / 隐私 / 帮助 ---- */

export type LegalType = 'user-agreement' | 'privacy' | 'help'

export interface LegalDoc {
  type: LegalType
  title: string
  content: string
  updatedAt: string
}

/* ---- §4 账户 ---- */

export interface PortalLoginVo {
  access_token: string
  refresh_token: string
  expire_in: number
  refresh_expire_in: number
  client_id: string
  scope: string
  openid: string
  userId: string
  email: string
  nickname: string
  avatar: string
  points: number
  giftPoints: number
}

export interface QuotaRow {
  agentId: string
  agentName: string
  agentSlug: string
  quotaType: '0' | '1' | '2'
  period: string
  totalCount: number
  usedCount: number
  refundCount: number
  /** -1 表示不限 */
  remaining: number
}

export interface MeVo {
  userId: string
  email: string
  nickname: string
  avatar: string
  points: number
  totalEarned: number
  totalUsed: number
  invocationCount: number
  registerTime: string
  quotas: QuotaRow[]
}

export interface LedgerRow {
  id: string
  changeType: string
  changeTypeLabel: string
  points: number
  balanceAfter: number
  reason: string
  invocationId: string | null
  agentId: string | null
  agentName: string | null
  createTime: string
}

export type InvocationStatus = '0' | '1' | '2' | '3'

export interface InvocationRow {
  id: string
  agentId: string
  agentName: string
  agentSlug: string
  outputFormat: '0' | '1'
  status: InvocationStatus
  statusLabel: string
  costPoints: number
  costQuota: number
  refundFlag: boolean
  durationMs: number
  failReason: string | null
  createTime: string
  finishTime: string | null
}

export interface InvocationDetail extends InvocationRow {
  requestNo: string
  inputValues: Record<string, string>
  resultContent: string | null
  totalTokens: number
  sessionId: string | null
  messageId: string | null
}

/* ---- §5 工具调用 ---- */

export interface FreeQuotaInfo {
  period: string
  totalCount: number
  usedCount: number
  /** -1 表示不限 */
  remaining: number
}

export interface QuoteVo {
  agentId: string
  slug: string
  agentName: string
  pointsPerCall: number
  quotaType: '0' | '1' | '2'
  freeQuota: FreeQuotaInfo
  balance: number
  canInvoke: boolean
  shortagePoints: number
  costPreview: 'free' | 'points' | 'free_tool'
}

export interface InvokeBody {
  agentId: string
  requestNo: string
  inputs: Record<string, string>
}

export interface SseMetaEvent {
  invocationId: string
  requestNo: string
  status: '0'
  outputFormat: '0' | '1'
  createTime: string
}

export interface SseContentEvent {
  invocationId: string
  delta: string
}

export interface SseDoneEvent {
  invocationId: string
  status: '1'
  costPoints: number
  costQuota: number
  durationMs: number
  finishTime: string
  replayed: boolean
}

export interface SseErrorEvent {
  invocationId: string
  code: number
  msg: string
  refunded: boolean
  costPoints: number
  costQuota: number
}

export interface InvokeHandlers {
  onMeta?: (event: SseMetaEvent) => void
  onContent?: (event: SseContentEvent) => void
  onDone?: (event: SseDoneEvent) => void
  onError?: (event: SseErrorEvent) => void
}