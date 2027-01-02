/**
 * Mock 数据集：把冻结原型种子数据（catalog.json，数据fixture）适配为
 * docs/contracts/02-api-portal.md v1.0 的出参结构。仅用于后端未就绪期的前端自测，
 * 字段口径以契约为准；联调时通过 VITE_USE_MOCK=false 切换真实接口。
 */
import raw from './catalog.json'
import type {
  AgentCard,
  AgentDetail,
  ArticleCard,
  ArticleDetail,
  CourseCard,
  CourseDetail,
  FieldDef,
  LessonVo,
  MediaPolicyVo,
  NavCategory,
  NavSiteVo,
  NewsChannel,
  ToolboxCard,
  ToolboxDetail,
} from '../types'

/* ---- 原始种子形状（仅 mock 内部使用） ---- */

interface RawField {
  key: string
  label: string
  type: string
  required?: boolean
  placeholder?: string
  value?: string
  options?: string[]
  rows?: number
  min?: number
  max?: number
}

interface RawItem {
  id: string
  slug: string
  name: string
  subtitle: string
  desc: string
  highlights: string[]
  outputDesc: string
  categoryId: string
  renderType: string
  icon: string
  color: string
  price: number
  freeQuotaType: string
  freeQuotaCount: number
  status: string
  featured?: boolean
  popularity: number
  rating: number
  badge?: string
  tags: string[]
  form: RawField[]
}

interface RawNav {
  id: string
  name: string
  url: string
  mono: string
  desc: string
  categoryId: string
  tags: string[]
  popularity: number
  featured?: boolean
  status: string
}

interface RawContent {
  id: string
  channel: string
  title: string
  summary: string
  body: string[]
  source: string
  sourceUrl: string
  publishedAt: string
  snapshotAt: string
  tags: string[]
  region: string
  industry: string
  featured?: boolean
  status: string
}

interface RawCourse {
  id: string
  title: string
  subtitle: string
  teacher: string
  lessons: number
  duration: string
  tags: string[]
  level: string
  outline: string[]
  description: string
  status: string
  featured?: boolean
}

interface RawToolbox {
  code: string
  stage: string
  name: string
  role: string
  type: string
  input: string
  output: string
  check: string
  priority: string
}

interface RawCatalog {
  categories: { id: string; name: string; icon: string; sort: number; status: string }[]
  items: RawItem[]
  navs: RawNav[]
  contents: RawContent[]
  courses: RawCourse[]
  toolbox: RawToolbox[]
}

const catalog = raw as unknown as RawCatalog

/* ---- 字典映射（01-db-schema.md §6） ---- */

const FORM_CODE: Record<string, string> = {
  AI助手: 'ai_assistant',
  计算: 'calculator',
  模板: 'template',
  数据连接: 'data_connector',
  导航: 'navigation',
}

const CHANNEL_CODE: Record<string, string> = { news: 'news', policy: 'policy', market: 'global' }
const CHANNEL_NAME: Record<string, string> = { news: '资讯', policy: '政策', global: '全球市场' }
const LEVEL_CODE: Record<string, string> = { 入门: 'basic', 进阶: 'intermediate', 实战: 'advanced' }
const REGION_CODE: Record<string, string> = {
  欧盟: 'eu',
  美国: 'na',
  哈萨克斯坦: 'ca',
  沙特阿拉伯: 'me',
  越南: 'sea',
  中国: 'global',
}
const INDUSTRY_CODE: Record<string, string> = {
  跨境电商: 'cross_border',
  外贸: 'cross_border',
  物流: 'logistics',
}

export const STAGE_NAMES = [...new Set(catalog.toolbox.map((t) => t.stage))]
export const STAGE_CODE = new Map(STAGE_NAMES.map((name, i) => [name, `S${String(i + 1).padStart(2, '0')}`]))

const CATEGORY_COLOR: Record<string, string> = {
  market: 'blue',
  product: 'violet',
  marketing: 'rose',
  sales: 'cyan',
  logistics: 'amber',
  compliance: 'emerald',
  store: 'indigo',
  finance: 'teal',
}

/** 分类 code → .cat-* 配色类（docs/ui/01 §2） */
export function categoryColorClass(categoryCode: string): string {
  return `cat-${CATEGORY_COLOR[categoryCode] ?? 'blue'}`
}

function durationToMinutes(text: string): number {
  const h = /(\d+)\s*小时/.exec(text)
  const m = /(\d+)\s*分/.exec(text)
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
}

/* ---- 分类 / 频道 ---- */

export const categories: NavCategory[] = catalog.categories.map((c, i) => ({
  id: String(31 + i),
  categoryName: c.name,
  categoryCode: c.id,
  icon: c.icon,
  sortOrder: c.sort,
  siteCount: catalog.navs.filter((n) => n.categoryId === c.id && n.status === 'online').length,
}))

const categoryNameOf = (code: string): string =>
  categories.find((c) => c.categoryCode === code)?.categoryName ?? code
const categoryIdOf = (code: string): string => categories.find((c) => c.categoryCode === code)?.id ?? ''

export const channels: NewsChannel[] = (['news', 'policy', 'global'] as const).map((code, i) => ({
  id: String(11 + i),
  channelName: CHANNEL_NAME[code],
  channelCode: code,
  sortOrder: i + 1,
  articleCount: catalog.contents.filter(
    (c) => CHANNEL_CODE[c.channel] === code && c.status === 'published',
  ).length,
}))

/* ---- 智能体 ---- */

export interface MockAgent extends AgentDetail {
  publishStatus: '0' | '1' | '2'
  homeSort: number
}

function toFieldDef(f: RawField, index: number): FieldDef {
  return {
    fieldKey: f.key,
    fieldLabel: f.label,
    fieldType: f.type as FieldDef['fieldType'],
    required: !!f.required,
    placeholder: f.placeholder ?? '',
    defaultValue: f.value ?? '',
    options: (f.options ?? []).map((o) => ({ label: o, value: o })),
    minValue: f.min ?? null,
    maxValue: f.max ?? null,
    sortOrder: index + 1,
  }
}

function quotaTypeOf(item: RawItem): '0' | '1' | '2' {
  if (item.freeQuotaType === 'daily') return '0'
  return '1'
}

function invokeHintOf(item: RawItem): string {
  if (item.price === 0) return '免费工具 · 不消耗积分'
  if (item.freeQuotaType === 'daily' && item.freeQuotaCount > 0)
    return `本次 ${item.price} 积分 · 每日免费 ${item.freeQuotaCount} 次`
  if (item.freeQuotaType === 'first_n_total' && item.freeQuotaCount > 0)
    return `本次 ${item.price} 积分 · 免费额度 ${item.freeQuotaCount} 次`
  return `本次 ${item.price} 积分`
}

export const agents: MockAgent[] = catalog.items.map((item, i) => {
  const quotaCount = item.freeQuotaType === 'none' ? 0 : item.freeQuotaCount
  return {
    id: String(20001 + i),
    slug: item.slug,
    agentName: item.name,
    subtitle: item.subtitle,
    summary: item.subtitle,
    icon: item.icon,
    categoryCode: item.categoryId,
    categoryName: categoryNameOf(item.categoryId),
    outputFormat: item.renderType === 'html' ? '1' : '0',
    pointsPerCall: item.price,
    quotaType: quotaTypeOf(item),
    quotaCount,
    isFree: item.price === 0 || quotaCount > 0,
    homeFlag: !!item.featured,
    heatScore: item.popularity,
    rating: item.rating,
    tags: item.tags,
    description: item.desc,
    highlights: item.highlights,
    form: item.form.map(toFieldDef),
    invokeHint: invokeHintOf(item),
    publishStatus: item.status === 'online' ? '0' : item.status === 'draft' ? '1' : '2',
    homeSort: i + 1,
  }
})

export const onlineAgents = agents.filter((a) => a.publishStatus === '0')

export function agentCardOf(a: MockAgent): AgentCard {
  const { description: _d, highlights: _h, form: _f, invokeHint: _i, publishStatus: _p, homeSort: _s, ...card } = a
  return card
}

/* ---- 资源站点 ---- */

export const sites: NavSiteVo[] = catalog.navs
  .filter((n) => n.status === 'online')
  .map((n, i) => ({
    id: String(30001 + i),
    categoryId: categoryIdOf(n.categoryId),
    categoryCode: n.categoryId,
    categoryName: categoryNameOf(n.categoryId),
    siteName: n.name,
    siteUrl: n.url,
    logo: '',
    summary: n.desc,
    tags: n.tags,
    official: false,
    hot: !!n.featured,
    visitCount: n.popularity,
  }))

/* ---- 资讯 ---- */

export interface MockArticle extends ArticleDetail {
  publishStatus: '0' | '1'
}

export const articles: MockArticle[] = catalog.contents.map((c, i) => {
  const channelCode = CHANNEL_CODE[c.channel] ?? 'news'
  return {
    id: String(10231 + i),
    channelId: channels.find((ch) => ch.channelCode === channelCode)?.id ?? '11',
    channelCode,
    channelName: CHANNEL_NAME[channelCode],
    title: c.title,
    summary: c.summary,
    cover: '',
    sourceName: c.source,
    sourceUrl: c.sourceUrl,
    publishDate: c.publishedAt,
    snapshotDate: c.snapshotAt || c.publishedAt,
    region: REGION_CODE[c.region] ?? 'global',
    industry: INDUSTRY_CODE[c.industry] ?? 'cross_border',
    tags: c.tags,
    top: !!c.featured,
    viewCount: 120 + ((i * 37) % 400),
    content: c.body.join('\n\n'),
    related: [],
    publishStatus: c.status === 'published' ? '0' : '1',
  }
})

for (const a of articles) {
  a.related = articles
    .filter((o) => o.id !== a.id && o.publishStatus === '0' && o.channelCode === a.channelCode)
    .slice(0, 3)
    .map(articleCardOf)
}

export function articleCardOf(a: MockArticle): ArticleCard {
  const { content: _c, related: _r, publishStatus: _p, ...card } = a
  return card
}

/* ---- 课程 ---- */

export interface MockCourse extends CourseDetail {
  publishStatus: '0' | '1'
  sortOrder: number
}

export const courses: MockCourse[] = catalog.courses.map((c, i) => ({
  id: String(40001 + i),
  courseName: c.title,
  subTitle: c.subtitle,
  lecturer: c.teacher,
  orgName: c.teacher,
  cover: '',
  level: LEVEL_CODE[c.level] ?? 'basic',
  lessonCount: c.lessons,
  durationMinutes: durationToMinutes(c.duration),
  tags: c.tags,
  intro: c.description,
  outline: c.outline.map((title, j) => ({ sortOrder: j + 1, sectionTitle: title, content: '' })),
  related: [],
  publishStatus: c.status === 'online' ? '0' : '1',
  sortOrder: i + 1,
}))

for (const c of courses) {
  c.related = courses
    .filter((o) => o.id !== c.id && o.publishStatus === '0')
    .slice(0, 3)
    .map(courseCardOf)
}

export function courseCardOf(c: MockCourse): CourseCard {
  const { intro: _i, outline: _o, related: _r, publishStatus: _p, sortOrder: _s, lessons: _l, ...card } = c
  return card
}

/* ---- v1.1 媒体（RO-C01 mock，契约 02 §9.2–§9.4；host 为虚构测试域，加载失败走占位回退） ---- */

export const MOCK_OSS_HOST = 'mock-bucket.oss-cn-beijing.aliyuncs.com'
const mockOssUrl = (name: string) => `https://${MOCK_OSS_HOST}/portal/2027-01-02/${name}`

export const mediaPolicyMock: MediaPolicyVo = {
  image: { maxSizeMb: 5, extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
  video: { maxSizeMb: 200, extensions: ['mp4', 'webm'] },
  ossHosts: [MOCK_OSS_HOST],
  allowedImageHosts: [],
}

const docLesson1: LessonVo = {
  id: '41001',
  lessonTitle: '课程导学（文档课时示例）',
  contentType: '0',
  contentMd: [
    '## 导学说明',
    '',
    '本课时演示**文档课时**的 Markdown 白名单渲染：标题、列表、表格、引用、代码与白名单图片均可正常呈现。',
    '',
    '- 询价前准备：客户背景、目的港、贸易条款',
    '- 报价三要素：运费、时效、附加费',
    '',
    '![询价流程图](https://mock-bucket.oss-cn-beijing.aliyuncs.com/portal/2027-01-02/lesson-flow.png)',
    '',
    '非法来源将被拦截为纯文本：',
    '',
    "![evil](javascript:alert(1)) <img src=\"http://insecure.example.com/x.png\"> <script>alert(1)</script>",
  ].join('\n'),
  videoUrl: null,
  cover: null,
  durationSeconds: null,
  sortOrder: 1,
}

const videoLesson1: LessonVo = {
  id: '41002',
  lessonTitle: '发起询价与跟进报价操作教程（英语）',
  contentType: '1',
  contentMd: null,
  videoUrl: mockOssUrl('lesson-12-inquiry.mp4'),
  cover: mockOssUrl('lesson-12-poster.jpg'),
  durationSeconds: 482,
  sortOrder: 2,
}

const docLesson2: LessonVo = {
  id: '41011',
  lessonTitle: '订舱与单证要点（文档课时示例）',
  contentType: '0',
  contentMd: '## 订舱要点\n\n- 舱位确认时效\n- SI/VGM 截止时间\n\n<video controls autoplay src="https://mock-bucket.oss-cn-beijing.aliyuncs.com/portal/2027-01-02/booking-intro.webm"></video>',
  videoUrl: null,
  cover: null,
  durationSeconds: null,
  sortOrder: 1,
}

// 课程 40001：文档＋视频课时；40002：文档课时（含 video 标签写法）；其余保持 lessons=[] 走 outline 回退
if (courses[0]) {
  courses[0].lessons = [docLesson1, videoLesson1]
  courses[0].cover = mockOssUrl('course-cover-101.jpg')
}
if (courses[1]) {
  courses[1].lessons = [docLesson2]
}

const articleMediaExtra = [
  '',
  '### 现场图集',
  '',
  '![口岸作业现场](https://mock-bucket.oss-cn-beijing.aliyuncs.com/portal/2027-01-02/news-port.jpg)',
  '',
  '### 操作演示',
  '',
  '<video controls playsinline preload="metadata" src="https://mock-bucket.oss-cn-beijing.aliyuncs.com/portal/2027-01-02/news-demo.mp4" poster="https://mock-bucket.oss-cn-beijing.aliyuncs.com/portal/2027-01-02/news-demo-poster.jpg" autoplay></video>',
  '',
  '被拦截的示例（降级为文本）：`<img src="data:image/png;base64,AAAA">` 与 ![x](ftp://nope/a.png)。',
].join('\n')

const publishedArticles = articles.filter((a) => a.publishStatus === '0')
if (publishedArticles[0]) {
  publishedArticles[0].cover = mockOssUrl('news-cover-hub.jpg')
  publishedArticles[0].content = `${publishedArticles[0].content}\n\n${articleMediaExtra}`
}
if (publishedArticles[1]) {
  publishedArticles[1].cover = mockOssUrl('news-cover-policy.jpg')
}

/* ---- 工具箱 ---- */

export interface MockToolbox extends ToolboxDetail {
  sortOrder: number
}

export const toolbox: MockToolbox[] = catalog.toolbox.map((t, i) => {
  const stageCode = STAGE_CODE.get(t.stage) ?? 'S01'
  const formCode = FORM_CODE[t.type] ?? 'navigation'
  const priority = t.priority.slice(0, 2)
  return {
    id: String(50001 + i),
    itemCode: t.code,
    itemName: t.name,
    stageCode,
    stageName: t.stage,
    formCode,
    formName: t.type,
    priority,
    priorityName: t.priority,
    summary: t.output,
    onlineFlag: false,
    isP0: priority === 'P0',
    usage: { role: t.role, input: t.input, output: t.output, check: t.check },
    sourceName: '',
    sourceUrl: '',
    agentSuggestion: null,
    sortOrder: i + 1,
  }
})

/** 为部分工具箱项挂接在线智能体建议（契约 §3.12 agentSuggestion） */
const SUGGESTION_PAIRS: Record<string, string> = {
  A02: 'country-market-radar',
  B01: 'competitor-weekly',
  H01: 'pricing-strategy',
}
for (const t of toolbox) {
  const slug = SUGGESTION_PAIRS[t.itemCode]
  const agent = slug ? onlineAgents.find((a) => a.slug === slug) : undefined
  if (agent) {
    t.agentSuggestion = { agentId: agent.id, slug: agent.slug, agentName: agent.agentName }
  }
}

export function toolboxCardOf(t: MockToolbox): ToolboxCard {
  const { usage: _u, sourceName: _sn, sourceUrl: _su, agentSuggestion: _as, sortOrder: _s, ...card } = t
  return card
}

/* ---- 首页常量（契约 §3.1，评审结论 1） ---- */

export const HOT_KEYWORDS = ['海外经销商', '报价', '关税', '哈萨克斯坦', 'TikTok', '利润测算']

export const ANNOUNCEMENT = {
  enabled: true,
  text: '易运盈门户一期上线：AI 工具注册即送 100 积分，调用失败自动退回，欢迎体验。',
}