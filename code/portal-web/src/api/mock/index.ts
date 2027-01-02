/**
 * Mock 传输层（VITE_USE_MOCK=true 时启用）
 * 只模拟契约冻结结构（docs/contracts/02-api-portal.md v1.0）：
 * R<T> / TableDataInfo 包装、固定错误文案、requestNo 幂等三分支、SSE 事件序列、
 * 计费顺序（免费额度 → 积分 → 不足）、失败/取消整笔退回。
 * 状态存浏览器 localStorage（portal_mock_v1），不含任何真实凭据。
 */
import { ApiError, type ApiResult, type RequestOptions, type TableData } from '../http'
import type {
  AgentDetail,
  ArticleCard,
  HomeVo,
  InvocationDetail,
  InvocationRow,
  InvokeBody,
  InvokeHandlers,
  LedgerRow,
  LegalDoc,
  LegalType,
  MeVo,
  NavSitesResult,
  PortalLoginVo,
  QuoteVo,
  QuotaRow,
  SearchResult,
  ToolboxFacets,
} from '../types'
import {
  agents,
  ANNOUNCEMENT,
  articles,
  articleCardOf,
  categories,
  channels,
  courses,
  courseCardOf,
  HOT_KEYWORDS,
  mediaPolicyMock,
  onlineAgents,
  sites,
  STAGE_CODE,
  STAGE_NAMES,
  toolbox,
  toolboxCardOf,
  agentCardOf,
  type MockAgent,
} from './data'
import { buildHtmlResult, buildMarkdownResult } from './result-gen'

/* ---- 持久化状态 ---- */

interface MockUser {
  userId: string
  email: string
  passHash: string
  nickname: string
  avatar: string
  points: number
  totalEarned: number
  totalUsed: number
  registerTime: string
}

interface MockInvocation {
  id: string
  userId: string
  agentId: string
  requestNo: string
  inputs: Record<string, string>
  status: '0' | '1' | '2' | '3'
  outputFormat: '0' | '1'
  resultContent: string | null
  costPoints: number
  costQuota: number
  refundFlag: boolean
  durationMs: number
  failReason: string | null
  createTime: string
  finishTime: string | null
  startedAt: number
  quotaPeriod?: string
}

interface MockLedger {
  id: string
  userId: string
  changeType: string
  points: number
  balanceAfter: number
  reason: string
  invocationId: string | null
  agentId: string | null
  createTime: string
}

interface MockQuota {
  userId: string
  agentId: string
  quotaType: '0' | '1' | '2'
  period: string
  totalCount: number
  usedCount: number
  refundCount: number
}

interface MockState {
  seq: number
  users: MockUser[]
  tokens: Record<string, string>
  invocations: MockInvocation[]
  ledger: MockLedger[]
  quotas: MockQuota[]
  loginFails: Record<string, { count: number; lockedUntil: number }>
}

const STORAGE_KEY = 'portal_mock_v1'

function loadState(): MockState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as MockState
  } catch {
    // 忽略损坏的本地状态
  }
  return { seq: 1000, users: [], tokens: {}, invocations: [], ledger: [], quotas: [], loginFails: {} }
}

const state: MockState = loadState()

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 存储不可用时仅保留内存态
  }
}

function nextId(): string {
  state.seq += 1
  return String(state.seq)
}

/* ---- 工具函数 ---- */

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function now(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

function hashPassword(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return `djb2$${(h >>> 0).toString(16)}$${text.length}`
}

function ok<T>(data: T, msg = '操作成功'): ApiResult<T> {
  return { code: 200, msg, data }
}

function table<T>(rows: T[], total: number): TableData<T> {
  return { code: 200, msg: '查询成功', rows, total }
}

function fail(code: number, msg: string, data?: unknown): never {
  throw new ApiError(code === 401 ? 'unauthorized' : code === 403 ? 'forbidden' : 'business', msg, {
    code,
    raw: { code, msg, data },
    data,
  })
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function headerOf(options: RequestOptions, name: string): string {
  const headers = options.headers
  if (!headers) return ''
  if (headers instanceof Headers) return headers.get(name) ?? ''
  if (Array.isArray(headers)) return headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? ''
  return (headers as Record<string, string>)[name] ?? ''
}

function userOf(options: RequestOptions): MockUser | null {
  const auth = headerOf(options, 'Authorization')
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  const userId = token ? state.tokens[token] : undefined
  return userId ? state.users.find((u) => u.userId === userId) ?? null : null
}

function requireUser(options: RequestOptions): MockUser {
  const user = userOf(options)
  if (!user) fail(401, '登录状态已过期，请重新登录')
  return user
}

function queryOf(options: RequestOptions): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(options.query ?? {})) {
    if (v !== undefined && v !== null && v !== '') out[k] = String(v)
  }
  return out
}

function bodyOf(options: RequestOptions): Record<string, unknown> {
  return (options.body ?? {}) as Record<string, unknown>
}

function paginate<T>(rows: T[], q: Record<string, string>, defaultSize = 10): { rows: T[]; total: number } {
  const pageNum = Math.max(1, Number(q.pageNum) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(q.pageSize) || defaultSize))
  return { rows: rows.slice((pageNum - 1) * pageSize, pageNum * pageSize), total: rows.length }
}

function includesQ(text: string[], q: string): boolean {
  const needle = q.toLowerCase()
  return text.some((t) => (t ?? '').toLowerCase().includes(needle))
}

/* ---- 积分 / 额度 ---- */

const CHANGE_LABEL: Record<string, string> = {
  register_gift: '注册赠送',
  daily_gift: '每日登录赠送',
  invoke: '调用消耗',
  refund: '失败退回',
  admin_adjust: '后台调整',
  quota_reset: '额度重置',
}

function writeLedger(user: MockUser, changeType: string, points: number, reason: string, invocationId: string | null, agentId: string | null): void {
  user.points += points
  if (points > 0) user.totalEarned += points
  if (points < 0) user.totalUsed += -points
  state.ledger.push({
    id: nextId(),
    userId: user.userId,
    changeType,
    points,
    balanceAfter: user.points,
    reason,
    invocationId,
    agentId,
    createTime: now(),
  })
}

function quotaRowOf(user: MockUser, agent: MockAgent): MockQuota | null {
  if (agent.quotaType === '2' || agent.quotaCount <= 0) return null
  const period = agent.quotaType === '0' ? today() : 'ALL'
  let row = state.quotas.find((r) => r.userId === user.userId && r.agentId === agent.id && r.period === period)
  if (!row) {
    row = {
      userId: user.userId,
      agentId: agent.id,
      quotaType: agent.quotaType,
      period,
      totalCount: agent.quotaCount,
      usedCount: 0,
      refundCount: 0,
    }
    state.quotas.push(row)
  }
  return row
}

function quotaRemaining(user: MockUser, agent: MockAgent): number {
  if (agent.quotaType === '2') return -1
  const row = quotaRowOf(user, agent)
  if (!row) return agent.quotaCount
  return Math.max(0, row.totalCount - row.usedCount)
}

function refundInvocation(inv: MockInvocation): void {
  if (inv.refundFlag) return
  const user = state.users.find((u) => u.userId === inv.userId)
  if (!user) return
  if (inv.costQuota > 0) {
    const row = state.quotas.find(
      (r) => r.userId === inv.userId && r.agentId === inv.agentId && r.period === inv.quotaPeriod,
    )
    if (row) {
      row.usedCount = Math.max(0, row.usedCount - inv.costQuota)
      row.refundCount += inv.costQuota
    }
  }
  if (inv.costPoints > 0) {
    writeLedger(user, 'refund', inv.costPoints, '失败退回', inv.id, inv.agentId)
  }
  inv.refundFlag = true
}

/* ---- 出参组装 ---- */

function quotaRowVo(row: MockQuota): QuotaRow {
  const agent = agents.find((a) => a.id === row.agentId)
  return {
    agentId: row.agentId,
    agentName: agent?.agentName ?? '',
    agentSlug: agent?.slug ?? '',
    quotaType: row.quotaType,
    period: row.period,
    totalCount: row.totalCount,
    usedCount: row.usedCount,
    refundCount: row.refundCount,
    remaining: row.quotaType === '2' ? -1 : Math.max(0, row.totalCount - row.usedCount),
  }
}

function invocationRowVo(inv: MockInvocation): InvocationRow {
  const agent = agents.find((a) => a.id === inv.agentId)
  const statusLabel = { '0': '调用中', '1': '成功', '2': '失败', '3': '超时已退' }[inv.status]
  return {
    id: inv.id,
    agentId: inv.agentId,
    agentName: agent?.agentName ?? '',
    agentSlug: agent?.slug ?? '',
    outputFormat: inv.outputFormat,
    status: inv.status,
    statusLabel,
    costPoints: inv.costPoints,
    costQuota: inv.costQuota,
    refundFlag: inv.refundFlag,
    durationMs: inv.durationMs,
    failReason: inv.failReason,
    createTime: inv.createTime,
    finishTime: inv.finishTime,
  }
}

function loginVo(user: MockUser, token: string, giftPoints: number): PortalLoginVo {
  return {
    access_token: token,
    refresh_token: `mock-refresh-${user.userId}`,
    expire_in: 7200,
    refresh_expire_in: 604800,
    client_id: 'mock-portal-client',
    scope: 'portal',
    openid: `mock-openid-${user.userId}`,
    userId: user.userId,
    email: user.email,
    nickname: user.nickname,
    avatar: user.avatar,
    points: user.points,
    giftPoints,
  }
}

function issueToken(user: MockUser): string {
  const token = `mock-token-${user.userId}-${Math.random().toString(36).slice(2, 10)}`
  state.tokens[token] = user.userId
  return token
}

/* ---- 协议 / 帮助（mock 静态文案；真实环境由后端常量下发） ---- */

const LEGAL_DOCS: Record<LegalType, LegalDoc> = {
  'user-agreement': {
    type: 'user-agreement',
    title: '用户协议',
    updatedAt: '2027-01-01',
    content: [
      '## 一、服务说明',
      '易运盈 EZTRAVIA（以下简称「本平台」）是面向跨境从业者的跨境服务门户，提供资源导航、AI 工具（AI 智能体与工具箱）、资讯内容（资讯 / 政策 / 全球市场）、公开课程展示，以及登录注册、积分与调用记录等服务。资源导航仅汇总常用跨境站点并提供跳转链接，点击后由第三方网站在新窗口独立提供内容与服务，本平台不参与其运营。',
      '## 二、账号与安全',
      '你应妥善保管账号与密码，并对账号下发生的所有行为负责。如发现账号存在异常，请及时联系运营团队。',
      '## 三、积分与免费额度',
      '平台可能通过注册赠送、每日登录、运营活动等方式发放积分。积分仅用于抵扣平台内 AI 工具的调用消耗，不可提现、不可转让。浏览资源导航、资讯内容与公开课程，以及跳转第三方站点均不消耗积分与免费额度。AI 类工具优先抵扣免费额度，超出后按次消耗积分；调用失败或超时，系统将按规则自动退回本次消耗。',
      '## 四、内容与使用规范',
      'AI 生成结果、资讯内容与公开课程信息仅供参考，不构成任何形式的投资、法律或合规承诺。你应结合实际业务情况独立判断，并遵守目标市场相关法律法规。资源导航收录的第三方站点由其运营方独立承担责任，具体以对应官网的服务条款为准。',
    ].join('\n\n'),
  },
  privacy: {
    type: 'privacy',
    title: '隐私政策',
    updatedAt: '2027-01-01',
    content: [
      '## 一、我们收集的信息',
      '为提供账号、积分与调用记录服务，平台会收集你主动提供的邮箱与密码（昵称由邮箱自动生成，可在个人中心修改），以及你在使用站内 AI 工具时填写的业务输入。浏览资源导航、资讯内容与公开课程不需要登录。',
      '## 二、信息的使用',
      '上述信息仅用于账号登录、积分结算、调用记录展示与服务质量改进，不会用于与平台服务无关的用途。',
      '## 三、信息的存储与安全',
      '平台采用加密传输与最小化留存策略；密码经不可逆编码存储，任何接口与日志不回显明文。',
      '## 四、你的权利',
      '你可以随时在个人中心查看、修改账号资料，或联系运营团队处理账号相关事宜。',
    ].join('\n\n'),
  },
  help: {
    type: 'help',
    title: '帮助与说明',
    updatedAt: '2027-01-01',
    content: [
      '## 哪些内容可以免费浏览？',
      '资源导航、资讯内容（资讯 / 政策 / 全球市场）与公开课程均无需登录即可浏览，不消耗积分与免费额度；资源导航点击站点卡片即在新窗口打开对应官网。',
      '## 资源导航、资讯与 AI 工具有什么区别？',
      '资源导航是「跳出去」——帮你更快找到常用的外部站点；资讯与课程是「看一看」——提供政策、市场与课程参考；AI 工具是「留下来用」——AI 智能体在站内填写业务参数生成结果，工具箱按业务环节与类型查找适配工具。',
      '## 游客可以使用 AI 工具吗？',
      '游客可以浏览 AI 工具目录与详情，但不能直接调用。点击使用时系统会引导登录，登录后回到原工具并保留已填写的输入。',
      '## 积分从哪里来？',
      '新用户注册即送积分（以注册页展示为准）；运营团队也可能通过活动或后台调整发放积分。部分 AI 工具提供新用户免费额度或每日免费额度。',
      '## 免费额度与积分如何扣减？',
      'AI 类工具每次调用优先使用可用的免费额度，免费额度用完后才会消耗积分；单次价格为 0 积分的工具不消耗任何积分。',
      '## 调用失败会退积分吗？',
      '会。调用失败、超时或取消，系统会自动退回本次消耗的积分或额度，并在积分明细中记录一笔「失败退回」。',
      '## HTML 看板安全吗？',
      'HTML 看板运行在隔离沙箱中，脚本仅用于本次结果看板的渲染与交互，无法读取平台或你的其他数据。',
    ].join('\n\n'),
  },
}

/* ---- 路由分发 ---- */

type MockBody = ApiResult<unknown> | TableData<unknown>

export async function mockRequest(path: string, options: RequestOptions): Promise<MockBody> {
  await delay(120 + Math.random() * 160)
  const method = (options.method ?? 'GET').toUpperCase()
  const q = queryOf(options)
  const clean = path.split('?')[0]

  /* 公开只读 */
  if (method === 'GET' && clean === '/portal/public/home') return ok(buildHome(userOf(options)))
  if (method === 'GET' && clean === '/portal/public/nav/categories') return ok(categories)
  if (method === 'GET' && clean === '/portal/public/nav/sites') return ok(buildNavSites(q))
  const visitMatch = /^\/portal\/public\/nav\/sites\/(\d+)\/visit$/.exec(clean)
  if (method === 'POST' && visitMatch) {
    const site = sites.find((s) => s.id === visitMatch[1])
    if (!site) fail(601, '该工具不存在')
    site.visitCount += 1
    return ok(null)
  }
  if (method === 'GET' && clean === '/portal/public/news/channels') return ok(channels)
  if (method === 'GET' && clean === '/portal/public/media/policy') return ok(mediaPolicyMock)
  if (method === 'GET' && clean === '/portal/public/news/articles') {
    const published = articles.filter((a) => a.publishStatus === '0')
    let rows = published
    if (q.channelCode) rows = rows.filter((a) => a.channelCode === q.channelCode)
    if (q.channelId) rows = rows.filter((a) => a.channelId === q.channelId)
    if (q.q) rows = rows.filter((a) => includesQ([a.title, a.summary, ...a.tags], q.q))
    rows = [...rows].sort((a, b) => b.publishDate.localeCompare(a.publishDate) || Number(b.id) - Number(a.id))
    const p = paginate(rows.map(articleCardOf), q)
    return table(p.rows, p.total)
  }
  const articleMatch = /^\/portal\/public\/news\/articles\/(\d+)$/.exec(clean)
  if (method === 'GET' && articleMatch) {
    const article = articles.find((a) => a.id === articleMatch[1] && a.publishStatus === '0')
    if (!article) fail(601, '该资讯已下架或不存在')
    article.viewCount += 1
    const { publishStatus: _ps, ...articleDetail } = article
    return ok(articleDetail)
  }
  if (method === 'GET' && clean === '/portal/public/courses') {
    let rows = courses.filter((c) => c.publishStatus === '0')
    if (q.level) rows = rows.filter((c) => c.level === q.level)
    if (q.q) rows = rows.filter((c) => includesQ([c.courseName, c.subTitle, c.lecturer, c.orgName, ...c.tags], q.q))
    const p = paginate(rows.map(courseCardOf), q, 12)
    return table(p.rows, p.total)
  }
  const courseMatch = /^\/portal\/public\/courses\/(\d+)$/.exec(clean)
  if (method === 'GET' && courseMatch) {
    const course = courses.find((c) => c.id === courseMatch[1] && c.publishStatus === '0')
    if (!course) fail(601, '该课程已下线或不存在')
    const { publishStatus: _ps, ...rest } = course
    // v1.1 §9.2：lessons 恒为数组（无课时返回 []）
    return ok({ ...rest, lessons: course.lessons ?? [] })
  }
  if (method === 'GET' && clean === '/portal/public/toolbox/facets') return ok(buildFacets())
  if (method === 'GET' && clean === '/portal/public/toolbox') {
    let rows = toolbox
    if (q.stage) rows = rows.filter((t) => t.stageCode === q.stage)
    if (q.form) rows = rows.filter((t) => t.formCode === q.form)
    if (q.priority) rows = rows.filter((t) => t.priority === q.priority)
    if (q.q) rows = rows.filter((t) => includesQ([t.itemCode, t.itemName, t.summary, t.stageName], q.q))
    const p = paginate(rows.map(toolboxCardOf), q, 12)
    return table(p.rows, p.total)
  }
  const toolboxMatch = /^\/portal\/public\/toolbox\/([A-Za-z0-9]+)$/.exec(clean)
  if (method === 'GET' && toolboxMatch) {
    const item = toolbox.find((t) => t.itemCode === toolboxMatch[1])
    if (!item) fail(601, '该工具不存在')
    const { sortOrder: _so, ...toolboxDetail } = item
    return ok(toolboxDetail)
  }
  if (method === 'GET' && clean === '/portal/public/agents') {
    let rows = onlineAgents
    if (q.categoryCode) rows = rows.filter((a) => a.categoryCode === q.categoryCode)
    if (q.outputFormat) rows = rows.filter((a) => a.outputFormat === q.outputFormat)
    if (q.cost === 'free') rows = rows.filter((a) => a.isFree)
    if (q.cost === 'points') rows = rows.filter((a) => !a.isFree)
    if (q.q) rows = rows.filter((a) => includesQ([a.agentName, a.subtitle, a.summary, a.description, ...a.tags], q.q))
    rows = [...rows].sort((a, b) => {
      if (q.sort === 'rating') return b.rating - a.rating
      if (q.sort === 'priceAsc') return a.pointsPerCall - b.pointsPerCall
      return b.heatScore - a.heatScore
    })
    const p = paginate(rows.map(agentCardOf), q, 12)
    return table(p.rows, p.total)
  }
  const agentMatch = /^\/portal\/public\/agents\/([\w-]+)$/.exec(clean)
  if (method === 'GET' && agentMatch) {
    const agent = agents.find((a) => a.slug === agentMatch[1] && a.publishStatus === '0')
    if (!agent) fail(601, '该工具已下架或不存在')
    const { publishStatus: _p, homeSort: _s, ...detail } = agent
    return ok(detail satisfies AgentDetail)
  }
  if (method === 'GET' && clean === '/portal/public/search') return ok(buildSearch(q))
  const legalMatch = /^\/portal\/public\/legal\/([\w-]+)$/.exec(clean)
  if (method === 'GET' && legalMatch) {
    const doc = LEGAL_DOCS[legalMatch[1] as LegalType]
    if (!doc) fail(601, '该工具不存在')
    return ok(doc)
  }

  /* 账户 */
  if (method === 'POST' && clean === '/auth/portal/register') return ok(doRegister(bodyOf(options)))
  if (method === 'POST' && clean === '/auth/portal/login') return ok(doLogin(bodyOf(options)))
  if (method === 'POST' && clean === '/auth/portal/logout') {
    const auth = headerOf(options, 'Authorization')
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    delete state.tokens[token]
    persist()
    return ok(null)
  }
  if (clean === '/auth/portal/me' && method === 'GET') return ok(buildMe(requireUser(options)))
  if (clean === '/auth/portal/me' && method === 'PUT') {
    const user = requireUser(options)
    const nickname = String(bodyOf(options).nickname ?? '').trim()
    if (!nickname || nickname.length > 20) fail(500, '昵称不能为空')
    user.nickname = nickname
    persist()
    return ok(null)
  }
  if (method === 'GET' && clean === '/auth/portal/me/ledger') {
    const user = requireUser(options)
    let rows = state.ledger.filter((r) => r.userId === user.userId)
    if (q.changeType) rows = rows.filter((r) => r.changeType === q.changeType)
    rows = [...rows].reverse()
    const p = paginate(
      rows.map((r): LedgerRow => {
        const agent = agents.find((a) => a.id === r.agentId)
        return {
          id: r.id,
          changeType: r.changeType,
          changeTypeLabel: CHANGE_LABEL[r.changeType] ?? r.changeType,
          points: r.points,
          balanceAfter: r.balanceAfter,
          reason: r.reason,
          invocationId: r.invocationId,
          agentId: r.agentId,
          agentName: agent?.agentName ?? null,
          createTime: r.createTime,
        }
      }),
      q,
    )
    return table(p.rows, p.total)
  }
  if (method === 'GET' && clean === '/auth/portal/me/invocations') {
    const user = requireUser(options)
    let rows = state.invocations.filter((r) => r.userId === user.userId)
    if (q.status) rows = rows.filter((r) => r.status === q.status)
    rows = [...rows].reverse()
    const p = paginate(rows.map(invocationRowVo), q)
    return table(p.rows, p.total)
  }
  if (method === 'GET' && clean === '/auth/portal/me/quotas') {
    const user = requireUser(options)
    const rows = state.quotas
      .filter((r) => r.userId === user.userId && (r.usedCount > 0 || r.totalCount > 0))
      .sort((a, b) => b.totalCount - b.usedCount - (a.totalCount - a.usedCount))
      .slice(0, 10)
      .map(quotaRowVo)
    return ok(rows)
  }

  /* 工具调用（invoke 走 mockInvoke，不经过这里） */
  const quoteMatch = /^\/portal\/tool\/agents\/(\d+)\/quote$/.exec(clean)
  if (method === 'GET' && quoteMatch) return ok(buildQuote(requireUser(options), quoteMatch[1]))
  const invMatch = /^\/portal\/tool\/invocations\/(\d+)$/.exec(clean)
  if (method === 'GET' && invMatch) {
    const user = requireUser(options)
    const inv = state.invocations.find((r) => r.id === invMatch[1])
    if (!inv) fail(601, '该工具不存在')
    if (inv.userId !== user.userId) fail(403, '无权查看该结果')
    const detail: InvocationDetail = {
      ...invocationRowVo(inv),
      requestNo: inv.requestNo,
      inputValues: inv.inputs,
      resultContent: inv.resultContent,
      totalTokens: inv.status === '1' ? 800 + inv.resultContent!.length : 0,
      sessionId: null,
      messageId: null,
    }
    return ok(detail)
  }
  const cancelMatch = /^\/portal\/tool\/invocations\/(\d+)\/cancel$/.exec(clean)
  if (method === 'POST' && cancelMatch) {
    const user = requireUser(options)
    const inv = state.invocations.find((r) => r.id === cancelMatch[1])
    if (!inv) fail(601, '该工具不存在')
    if (inv.userId !== user.userId) fail(403, '无权查看该结果')
    if (inv.status !== '0') fail(500, '当前状态不可取消')
    finalizeCancelled(inv)
    persist()
    return ok(null)
  }

  fail(601, '该工具不存在')
}

/* ---- 业务实现 ---- */

function buildHome(user: MockUser | null): HomeVo {
  const published = articles.filter((a) => a.publishStatus === '0')
  const featured = [...published]
    .sort((a, b) => Number(b.top) - Number(a.top) || b.publishDate.localeCompare(a.publishDate))
    .slice(0, 6)
  let panelItems: ArticleCard[] = featured.map(articleCardOf)
  let mode: 'featured' | 'recommend' = 'featured'
  if (user) {
    const recent = state.invocations.filter((r) => r.userId === user.userId)
    const preferredTags = new Set(
      recent.flatMap((r) => agents.find((a) => a.id === r.agentId)?.tags ?? []),
    )
    if (preferredTags.size > 0) {
      const recommended = published.filter((a) => a.tags.some((t) => preferredTags.has(t)))
      if (recommended.length > 0) {
        mode = 'recommend'
        panelItems = recommended.slice(0, 6).map(articleCardOf)
      }
    }
  }
  const homeAgents = [...onlineAgents].sort((a, b) => Number(b.homeFlag) - Number(a.homeFlag) || a.homeSort - b.homeSort || b.heatScore - a.heatScore).slice(0, 4)
  const homeSites = [...sites].sort((a, b) => Number(b.hot) - Number(a.hot) || b.visitCount - a.visitCount).slice(0, 10)
  const homeCourses = courses.filter((c) => c.publishStatus === '0').slice(0, 3)
  return {
    announcement: ANNOUNCEMENT,
    newsPanel: { mode, items: panelItems, total: published.length },
    agents: homeAgents.map(agentCardOf),
    agentTotal: onlineAgents.length,
    sites: homeSites,
    siteTotal: sites.length,
    courses: homeCourses.map(courseCardOf),
    courseTotal: courses.filter((c) => c.publishStatus === '0').length,
    hotKeywords: HOT_KEYWORDS,
  }
}

function buildNavSites(q: Record<string, string>): NavSitesResult {
  if (q.categoryId && !categories.some((c) => c.id === q.categoryId)) fail(601, '该场景分类暂未开放')
  if (q.categoryCode && !categories.some((c) => c.categoryCode === q.categoryCode)) fail(601, '该场景分类暂未开放')
  let rows = sites
  if (q.categoryId) rows = rows.filter((s) => s.categoryId === q.categoryId)
  if (q.categoryCode) rows = rows.filter((s) => s.categoryCode === q.categoryCode)
  if (q.q) rows = rows.filter((s) => includesQ([s.siteName, s.summary, ...s.tags], q.q))
  rows = [...rows].sort((a, b) => Number(b.hot) - Number(a.hot) || b.visitCount - a.visitCount)
  return { total: rows.length, items: rows }
}

function buildFacets(): ToolboxFacets {
  const formNames: Record<string, string> = {
    ai_assistant: 'AI 助手',
    calculator: '计算',
    template: '模板',
    data_connector: '数据连接',
    navigation: '导航',
  }
  const formOrder = ['ai_assistant', 'calculator', 'template', 'data_connector', 'navigation']
  return {
    total: toolbox.length,
    stages: STAGE_NAMES.map((name) => {
      const code = STAGE_CODE.get(name)!
      return { code, name, count: toolbox.filter((t) => t.stageCode === code).length }
    }),
    forms: formOrder.map((code) => ({ code, name: formNames[code], count: toolbox.filter((t) => t.formCode === code).length })),
    priorities: ['P0', 'P1', 'P2'].map((code) => ({
      code,
      name: { P0: 'P0 首发', P1: 'P1 扩展', P2: 'P2 接入' }[code]!,
      count: toolbox.filter((t) => t.priority === code).length,
    })),
  }
}

function buildSearch(q: Record<string, string>): SearchResult {
  const keyword = (q.q ?? '').trim().slice(0, 50)
  const type = q.type ?? 'all'
  const empty = { total: 0, items: [], failed: false }
  if (!keyword) return { q: keyword, total: 0, groups: { sites: empty, agents: empty, toolbox: empty, articles: empty, courses: empty } }

  const siteHits = sites.filter((s) => includesQ([s.siteName, s.summary, ...s.tags], keyword))
  const agentHits = onlineAgents.filter((a) => includesQ([a.agentName, a.subtitle, a.summary, ...a.tags], keyword)).map(agentCardOf)
  const toolboxHits = toolbox.filter((t) => includesQ([t.itemCode, t.itemName, t.summary, t.stageName], keyword)).map(toolboxCardOf)
  const articleHits = articles.filter((a) => a.publishStatus === '0' && includesQ([a.title, a.summary, ...a.tags], keyword)).map(articleCardOf)
  const courseHits = courses.filter((c) => c.publishStatus === '0' && includesQ([c.courseName, c.subTitle, c.lecturer, ...c.tags], keyword)).map(courseCardOf)

  const groups: SearchResult['groups'] = {}
  const put = (key: keyof NonNullable<SearchResult['groups']>, hits: unknown[], cap: number) => {
    if (type === 'all' || type === key) {
      groups[key] = { total: hits.length, items: hits.slice(0, cap), failed: false } as never
    }
  }
  put('sites', siteHits, 10)
  put('agents', agentHits, 6)
  put('toolbox', toolboxHits, 8)
  put('articles', articleHits, 6)
  put('courses', courseHits, 6)
  const total = Object.values(groups).reduce((sum, g) => sum + (g?.total ?? 0), 0)
  return { q: keyword, total, groups }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,32}$/

function doRegister(body: Record<string, unknown>): PortalLoginVo {
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!EMAIL_RE.test(email) || email.length > 100) fail(500, '请输入正确的邮箱地址')
  if (!PASSWORD_RE.test(password)) fail(500, '密码长度需 8-32 位，且同时包含字母和数字')
  if (state.users.some((u) => u.email === email)) fail(500, '该邮箱已注册，请直接登录')
  const user: MockUser = {
    userId: nextId(),
    email,
    passHash: hashPassword(password),
    nickname: email.split('@')[0].slice(0, 20),
    avatar: '',
    points: 0,
    totalEarned: 0,
    totalUsed: 0,
    registerTime: now(),
  }
  state.users.push(user)
  writeLedger(user, 'register_gift', 100, '注册赠送', null, null)
  const token = issueToken(user)
  persist()
  return loginVo(user, token, 100)
}

function doLogin(body: Record<string, unknown>): PortalLoginVo {
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const lock = state.loginFails[email]
  if (lock && lock.lockedUntil > Date.now()) {
    fail(500, `登录失败次数过多，请 ${Math.ceil((lock.lockedUntil - Date.now()) / 60000)} 分钟后重试`)
  }
  const user = state.users.find((u) => u.email === email)
  if (!user || user.passHash !== hashPassword(password)) {
    const entry = state.loginFails[email] ?? { count: 0, lockedUntil: 0 }
    entry.count += 1
    if (entry.count >= 5) {
      entry.lockedUntil = Date.now() + 10 * 60000
      entry.count = 0
    }
    state.loginFails[email] = entry
    persist()
    fail(500, '邮箱或密码错误')
  }
  delete state.loginFails[email]
  const token = issueToken(user)
  persist()
  return loginVo(user, token, 0)
}

function buildMe(user: MockUser): MeVo {
  const quotas = state.quotas
    .filter((r) => r.userId === user.userId && (r.usedCount > 0 || r.totalCount > 0))
    .sort((a, b) => b.totalCount - b.usedCount - (a.totalCount - a.usedCount))
    .slice(0, 10)
    .map(quotaRowVo)
  return {
    userId: user.userId,
    email: user.email,
    nickname: user.nickname,
    avatar: user.avatar,
    points: user.points,
    totalEarned: user.totalEarned,
    totalUsed: user.totalUsed,
    invocationCount: state.invocations.filter((r) => r.userId === user.userId).length,
    registerTime: user.registerTime,
    quotas,
  }
}

function buildQuote(user: MockUser, agentId: string): QuoteVo {
  const agent = agents.find((a) => a.id === agentId && a.publishStatus === '0')
  if (!agent) fail(601, '该工具已下架或不存在')
  const remaining = quotaRemaining(user, agent)
  const row = quotaRowOf(user, agent)
  const hasFree = remaining === -1 || remaining > 0
  const costPreview: QuoteVo['costPreview'] = hasFree ? 'free' : agent.pointsPerCall === 0 ? 'free_tool' : 'points'
  const shortagePoints = costPreview === 'points' && user.points < agent.pointsPerCall ? agent.pointsPerCall - user.points : 0
  return {
    agentId: agent.id,
    slug: agent.slug,
    agentName: agent.agentName,
    pointsPerCall: agent.pointsPerCall,
    quotaType: agent.quotaType,
    freeQuota: {
      period: agent.quotaType === '0' ? today() : 'ALL',
      totalCount: agent.quotaType === '2' ? 0 : agent.quotaCount,
      usedCount: row?.usedCount ?? 0,
      remaining,
    },
    balance: user.points,
    canInvoke: shortagePoints === 0,
    shortagePoints,
    costPreview,
  }
}

/* ---- SSE 调用模拟 ---- */

const activeStreams = new Map<string, { cancel: () => void }>()

function finalizeCancelled(inv: MockInvocation): void {
  inv.status = '2'
  inv.failReason = '已取消调用'
  inv.finishTime = now()
  inv.durationMs = Date.now() - inv.startedAt
  refundInvocation(inv)
  activeStreams.get(inv.id)?.cancel()
  activeStreams.delete(inv.id)
}

function validateInputs(agent: MockAgent, inputs: Record<string, string>): void {
  for (const field of agent.form) {
    const raw = inputs[field.fieldKey]
    const value = raw === undefined || raw === null ? '' : String(raw)
    if (field.required && value.trim() === '') fail(500, `${field.fieldLabel}不能为空`)
    if (value === '') continue
    if (field.fieldType === 'number') {
      const num = Number(value)
      if (!Number.isFinite(num)) fail(500, `${field.fieldLabel}格式不正确`)
      if (field.minValue !== null && num < field.minValue) fail(500, `${field.fieldLabel}超出范围`)
      if (field.maxValue !== null && num > field.maxValue) fail(500, `${field.fieldLabel}超出范围`)
    } else if (field.fieldType === 'select') {
      if (!field.options.some((o) => o.value === value)) fail(500, `${field.fieldLabel}取值不在可选范围`)
    } else {
      const max = field.maxValue ?? 2000
      if (value.length > max) fail(500, `${field.fieldLabel}超出长度上限 ${max}`)
    }
  }
}

/**
 * 模拟 POST /portal/tool/invoke：
 * 前置校验失败抛 ApiError（对应普通 JSON R 分支）；成功后按 meta → content → done/error 派发。
 * signal 中止仅停止事件派发（服务端后台继续落库，契约 §5.2）；取消走 cancel 接口。
 */
export async function mockInvoke(body: InvokeBody, handlers: InvokeHandlers, options: RequestOptions, signal?: AbortSignal): Promise<void> {
  await delay(150)
  const user = requireUser(options)
  const agent = agents.find((a) => a.id === body.agentId && a.publishStatus === '0')
  if (!agent) fail(601, '该工具已下架或不存在')
  validateInputs(agent, body.inputs)

  const existing = state.invocations.find((r) => r.requestNo === body.requestNo && r.userId === user.userId)
  if (existing) {
    if (existing.agentId !== body.agentId || JSON.stringify(existing.inputs) !== JSON.stringify(body.inputs)) {
      fail(500, '请求号已被使用')
    }
    if (existing.status === '1') {
      handlers.onMeta?.({ invocationId: existing.id, requestNo: existing.requestNo, status: '0', outputFormat: existing.outputFormat, createTime: existing.createTime })
      await delay(120)
      handlers.onContent?.({ invocationId: existing.id, delta: existing.resultContent ?? '' })
      await delay(120)
      handlers.onDone?.({ invocationId: existing.id, status: '1', costPoints: existing.costPoints, costQuota: existing.costQuota, durationMs: existing.durationMs, finishTime: existing.finishTime ?? now(), replayed: true })
      return
    }
    if (existing.status === '0') {
      fail(500, '该请求正在处理中，请稍候', { invocationId: existing.id })
    }
    fail(500, existing.failReason === '模型响应超时' ? '模型响应超时，本次消耗已退回' : '模型调用失败，本次消耗已退回', {
      invocationId: existing.id,
      status: existing.status,
    })
  }

  /* 计费：免费额度 → 积分 → 不足 */
  const remaining = quotaRemaining(user, agent)
  let costQuota = 0
  let costPoints = 0
  let inv_quotaPeriod: string | undefined
  if (remaining === -1 || remaining > 0) {
    costQuota = 1
    const row = quotaRowOf(user, agent)
    if (row) {
      row.usedCount += 1
      inv_quotaPeriod = row.period
    }
  } else if (agent.pointsPerCall > 0) {
    if (user.points < agent.pointsPerCall) {
      fail(500, `积分不足，还差 ${agent.pointsPerCall - user.points} 积分`, { shortagePoints: agent.pointsPerCall - user.points })
    }
    costPoints = agent.pointsPerCall
  }

  const inv: MockInvocation = {
    id: nextId(),
    userId: user.userId,
    agentId: agent.id,
    requestNo: body.requestNo,
    inputs: body.inputs,
    status: '0',
    outputFormat: agent.outputFormat,
    resultContent: null,
    costPoints,
    costQuota,
    refundFlag: false,
    durationMs: 0,
    failReason: null,
    createTime: now(),
    finishTime: null,
    startedAt: Date.now(),
    quotaPeriod: inv_quotaPeriod,
  }
  state.invocations.push(inv)
  if (costPoints > 0) writeLedger(user, 'invoke', -costPoints, '调用消耗', inv.id, agent.id)
  persist()

  handlers.onMeta?.({ invocationId: inv.id, requestNo: inv.requestNo, status: '0', outputFormat: inv.outputFormat, createTime: inv.createTime })

  /* 失败触发词（便于自测失败/超时/空结果态）：输入值含「失败」「超时」「空结果」 */
  const joined = Object.values(body.inputs).join(' ')
  const failKind = joined.includes('超时') ? 'timeout' : joined.includes('空结果') ? 'empty' : joined.includes('失败') ? 'error' : null
  const contentDelay = failKind === 'timeout' ? 4000 : 2200

  await new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (!settled) {
        settled = true
        activeStreams.delete(inv.id)
        resolve()
      }
    }
    const emitError = (msg: string) => {
      inv.status = failKind === 'timeout' ? '3' : '2'
      inv.failReason = failKind === 'timeout' ? '模型响应超时' : failKind === 'empty' ? '模型返回为空' : '模型调用失败'
      inv.finishTime = now()
      inv.durationMs = Date.now() - inv.startedAt
      refundInvocation(inv)
      persist()
      if (!signal?.aborted) {
        handlers.onError?.({ invocationId: inv.id, code: 500, msg, refunded: true, costPoints: 0, costQuota: 0 })
      }
      finish()
    }
    activeStreams.set(inv.id, {
      cancel: () => {
        if (!signal?.aborted) {
          handlers.onError?.({ invocationId: inv.id, code: 500, msg: '已取消调用，本次消耗已退回', refunded: true, costPoints: 0, costQuota: 0 })
        }
        finish()
      },
    })
    signal?.addEventListener('abort', finish, { once: true })

    window.setTimeout(() => {
      if (inv.status !== '0') return finish()
      if (failKind === 'timeout') return emitError('模型响应超时，本次消耗已退回')
      if (failKind === 'empty') return emitError('模型返回为空，本次消耗已退回')
      if (failKind === 'error') return emitError('模型调用失败，本次消耗已退回')
      const content = agent.outputFormat === '1' ? buildHtmlResult(agent, body.inputs) : buildMarkdownResult(agent, body.inputs)
      inv.resultContent = content
      if (!signal?.aborted) handlers.onContent?.({ invocationId: inv.id, delta: content })
      window.setTimeout(() => {
        if (inv.status !== '0') return finish()
        inv.status = '1'
        inv.finishTime = now()
        inv.durationMs = Date.now() - inv.startedAt
        persist()
        if (!signal?.aborted) {
          handlers.onDone?.({ invocationId: inv.id, status: '1', costPoints: inv.costPoints, costQuota: inv.costQuota, durationMs: inv.durationMs, finishTime: inv.finishTime, replayed: false })
        }
        finish()
      }, 400)
    }, contentDelay)
  })
}