import type { RequestOptions } from './http'
import { showToast } from '../components/toast'

/**
 * Mock 适配层（仅 VITE_USE_MOCK=true 时生效）
 * 结构与 docs/contracts/03-api-admin.md 冻结契约一致；仅用于后端接口未就绪前的页面演示与构建验证。
 * 不包含任何真实账号、口令与密钥。
 */
export function isMockEnabled(): boolean {
  return String(import.meta.env.VITE_USE_MOCK ?? '').toLowerCase() === 'true'
}

export function mockDownload(filename: string): void {
  mockToast(`Mock 模式：已模拟导出 ${filename}`)
}

function mockToast(message: string): void {
  showToast(message, 'success')
}

let seq = 5000
const nid = () => ++seq
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ')
const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10)

const mockRouters = [
  '/dashboard',
  '/categories',
  '/navs',
  '/contents',
  '/courses',
  '/items',
  '/providers',
  '/models',
  '/mcp',
  '/users',
  '/rules',
  '/invocations',
  '/depts',
  '/roles',
  '/menus',
  '/tenants',
  '/dict',
  '/configs',
  '/loginlogs',
  '/logs',
].map((p) => ({ path: p, component: p.slice(1) }))

/* ---------- 内存数据 ---------- */
const categories = [
  { id: 1, categoryCode: 'market', categoryName: '市场洞察', icon: '◎', description: '国别市场、行业趋势与需求分析', sortOrder: 1, status: '0', siteCount: 6, createTime: now() },
  { id: 2, categoryCode: 'product', categoryName: '选品与商品', icon: '◇', description: '选品策略、竞品与商品分析', sortOrder: 2, status: '0', siteCount: 5, createTime: now() },
  { id: 3, categoryCode: 'marketing', categoryName: '营销与内容', icon: '✦', description: '海外营销、社媒与内容运营', sortOrder: 3, status: '0', siteCount: 5, createTime: now() },
  { id: 4, categoryCode: 'sales', categoryName: '客户开发', icon: '☏', description: '海外客户开发与询盘转化', sortOrder: 4, status: '0', siteCount: 5, createTime: now() },
  { id: 5, categoryCode: 'logistics', categoryName: '跨境物流', icon: '⛭', description: '物流方案、海外仓与运费', sortOrder: 5, status: '0', siteCount: 5, createTime: now() },
  { id: 6, categoryCode: 'compliance', categoryName: '合规与关务', icon: '⚖', description: '关税、认证与贸易合规', sortOrder: 6, status: '0', siteCount: 5, createTime: now() },
  { id: 7, categoryCode: 'store', categoryName: '店铺运营', icon: '▤', description: '平台店铺与独立站运营', sortOrder: 7, status: '0', siteCount: 6, createTime: now() },
  { id: 8, categoryCode: 'finance', categoryName: '财务与核算', icon: '¥', description: '收结汇、税务与利润核算', sortOrder: 8, status: '0', siteCount: 7, createTime: now() },
]
const catName = (code?: string) => categories.find((c) => c.categoryCode === code)

const navs = [
  { id: 1, siteName: '中国海关总署', siteUrl: 'https://www.customs.gov.cn', summary: '海关政策、统计月报与通关服务入口', tags: ['关务', '官方'], categoryId: 6, categoryCode: 'compliance', categoryName: '合规与关务', official: true, hot: false, visitCount: 1280, sortOrder: 1, status: '0', createTime: now() },
  { id: 2, siteName: 'Trade Map', siteUrl: 'https://www.trademap.org', summary: '国际贸易统计与市场分析工具', tags: ['市场', '数据'], categoryId: 1, categoryCode: 'market', categoryName: '市场洞察', official: true, hot: false, visitCount: 960, sortOrder: 2, status: '0', createTime: now() },
  { id: 3, siteName: 'TikTok Shop 卖家中心', siteUrl: 'https://seller-us.tiktok.com', summary: 'TikTok Shop 商家后台与政策中心', tags: ['平台', '运营'], categoryId: 7, categoryCode: 'store', categoryName: '店铺运营', official: true, hot: false, visitCount: 870, sortOrder: 3, status: '0', createTime: now() },
  { id: 4, siteName: 'DHL 运费查询', siteUrl: 'https://www.dhl.com', summary: '国际快递与专线运费时效查询', tags: ['物流'], categoryId: 5, categoryCode: 'logistics', categoryName: '跨境物流', official: true, hot: true, visitCount: 640, sortOrder: 4, status: '0', createTime: now() },
]

const channels = [
  { id: 1, channelCode: 'news', channelName: '资讯', sortOrder: 1, status: '0', articleCount: 5 },
  { id: 2, channelCode: 'policy', channelName: '政策', sortOrder: 2, status: '0', articleCount: 4 },
  { id: 3, channelCode: 'market', channelName: '全球市场', sortOrder: 3, status: '0', articleCount: 3 },
]
const articles = [
  { id: 1, channelId: 1, channelCode: 'news', channelName: '资讯', title: '2027 年跨境出海三大结构性机会', summary: '新兴市场消费升级、内容电商与本地化履约成为增长主线。', sourceName: '易运盈研究院', sourceUrl: 'https://example.com/news/1', publishDate: day(1), snapshotDate: day(1), region: '全球', industry: '跨境', tags: ['趋势'], top: false, isDraft: '0', status: '0', viewCount: 328, createTime: now(), updateTime: now(), content: '第一段正文。\n第二段正文。' },
  { id: 2, channelId: 2, channelCode: 'policy', channelName: '政策', title: '欧盟关税调整要点速览', summary: '梳理本轮关税调整涉及的品类与申报要点。', sourceName: '公开资料整理', sourceUrl: 'https://example.com/policy/1', publishDate: day(2), snapshotDate: day(2), region: '欧盟', industry: '关务', tags: ['关税'], top: true, isDraft: '0', status: '0', viewCount: 214, createTime: now(), updateTime: now(), content: '政策正文第一段。' },
]
const courses = [
  { id: 1, courseName: '跨境市场洞察入门', subTitle: '从 0 到 1 建立国别市场判断框架', lecturer: '林老师', orgName: '易运盈学院', cover: '', level: 'basic', lessonCount: 8, durationMinutes: 96, tags: ['市场洞察', '入门'], status: '0', sortOrder: 1, outlineCount: 3, createTime: now(), updateTime: now(), intro: '面向跨境新手的市场洞察基础课程。', outline: [{ sortOrder: 1, sectionTitle: '第一章 市场选择', content: '市场容量与增速评估' }, { sortOrder: 2, sectionTitle: '第二章 需求验证', content: '关键词与竞品调研' }, { sortOrder: 3, sectionTitle: '第三章 进入策略', content: '渠道与定价' }] },
  { id: 2, courseName: 'TikTok 内容增长实战', subTitle: '短视频选品、脚本与投放', lecturer: '周老师', orgName: '易运盈学院', cover: '', level: 'intermediate', lessonCount: 10, durationMinutes: 120, tags: ['营销', 'TikTok'], status: '1', sortOrder: 2, outlineCount: 2, createTime: now(), updateTime: now(), intro: '聚焦 TikTok 内容电商的增长方法。', outline: [{ sortOrder: 1, sectionTitle: '第一章 账号定位', content: '' }] },
]

const providers = [
  { id: 1, providerName: '阿里云百炼', providerCode: 'bailian', providerIcon: '☁', providerDesc: '通义千问系列模型', apiHost: 'https://dashscope.aliyuncs.com', status: '0', sortOrder: 1, remark: '', modelCount: 4, agentCount: 3 },
  { id: 2, providerName: 'DeepSeek', providerCode: 'deepseek', providerIcon: '◆', providerDesc: 'DeepSeek 系列对话模型', apiHost: 'https://api.deepseek.com', status: '0', sortOrder: 2, remark: '', modelCount: 2, agentCount: 2 },
]
const models = [
  { id: 1, modelName: 'qwen-plus', modelDescribe: '通义千问 Plus', providerCode: 'bailian', category: 'chat', modelShow: 'Y', supportsVision: 'Y', modelDimension: null as number | null, apiHost: '', apiKeyConfigured: true, remark: '', sortOrder: 1, status: '0', maxOutput: 8192, agentCount: 2, createTime: now() },
  { id: 2, modelName: 'text-embedding-v3', modelDescribe: '文本向量', providerCode: 'bailian', category: 'embedding', modelShow: 'Y', supportsVision: 'N', modelDimension: 1024, apiHost: '', apiKeyConfigured: false, remark: '', sortOrder: 2, status: '0', maxOutput: 0, agentCount: 0, createTime: now() },
  { id: 3, modelName: 'deepseek-chat', modelDescribe: 'DeepSeek V3', providerCode: 'deepseek', category: 'chat', modelShow: 'Y', supportsVision: 'N', modelDimension: null as number | null, apiHost: '', apiKeyConfigured: true, remark: '', sortOrder: 3, status: '0', maxOutput: 8192, agentCount: 2, createTime: now() },
]
const mcpTools = [
  { id: 1, name: '汇率查询', description: '实时汇率与换算', type: 'REMOTE', status: 'ENABLED', configJson: '{"baseUrl":"https://mcp.example.com/fx","bearerKey":""}', createTime: now(), updateTime: now() },
  { id: 2, name: '利润测算内置工具', description: '平台内置利润计算', type: 'BUILTIN', status: 'ENABLED', configJson: '{}', createTime: now(), updateTime: now() },
]

const agents = [
  { id: 1, slug: 'market-insight', agentName: '海外市场洞察助手', subtitle: '一键生成国别市场分析报告', summary: '结合公开数据与行业框架输出市场洞察报告', icon: '◎', categoryCode: 'market', categoryName: '市场洞察', outputFormat: '0', pointsPerCall: 5, quotaType: '0', quotaCount: 2, homeFlag: true, homeSort: 1, publishStatus: '0', modelId: '1', modelName: 'qwen-plus', providerCode: 'bailian', providerName: '阿里云百炼', enableThinking: false, mcpToolIds: [] as string[], heatScore: 98, rating: 4.9, invocationCount: 321, sortOrder: 1, createTime: now(), updateTime: now(), description: '面向跨境卖家的市场洞察智能体。', highlights: ['结构化输出', '自动引用公开来源'], tags: ['市场', '报告'], systemPrompt: '', platformAppCode: 'market_insight', fields: [{ fieldKey: 'country', fieldLabel: '目标国家', fieldType: 'text', required: true, placeholder: '如：哈萨克斯坦', defaultValue: '', options: [] as string[], minValue: null as number | null, maxValue: null as number | null, sortOrder: 1 }], remark: '' },
  { id: 2, slug: 'profit-calc', agentName: '利润测算助手', subtitle: '按成本结构快速测算利润', summary: '输入售价、成本与物流费，输出利润与盈亏平衡点', icon: '¥', categoryCode: 'finance', categoryName: '财务与核算', outputFormat: '1', pointsPerCall: 3, quotaType: '0', quotaCount: 2, homeFlag: true, homeSort: 2, publishStatus: '0', modelId: '1', modelName: 'qwen-plus', providerCode: 'bailian', providerName: '阿里云百炼', enableThinking: false, mcpToolIds: ['2'], heatScore: 92, rating: 4.8, invocationCount: 210, sortOrder: 2, createTime: now(), updateTime: now(), description: '利润测算智能体。', highlights: ['HTML 看板'], tags: ['利润'], systemPrompt: '', platformAppCode: 'profit_calc', fields: [{ fieldKey: 'price', fieldLabel: '售价', fieldType: 'number', required: true, placeholder: '', defaultValue: '', options: [], minValue: 0, maxValue: null as number | null, sortOrder: 1 }], remark: '' },
  { id: 3, slug: 'draft-agent', agentName: '选品灵感草稿', subtitle: '草稿状态示例', summary: '尚未发布的智能体', icon: '◇', categoryCode: 'product', categoryName: '选品与商品', outputFormat: '0', pointsPerCall: 5, quotaType: '0', quotaCount: 2, homeFlag: false, homeSort: 0, publishStatus: '1', modelId: '3', modelName: 'deepseek-chat', providerCode: 'deepseek', providerName: 'DeepSeek', enableThinking: false, mcpToolIds: [], heatScore: 0, rating: 0, invocationCount: 0, sortOrder: 3, createTime: now(), updateTime: now(), description: '', highlights: [], tags: [], systemPrompt: '', platformAppCode: '', fields: [], remark: '' },
]

const portalUsers = [
  { userId: 101, email: 'demo-user@example.com', nickname: 'demo-user', avatar: '', status: '0', points: 120, totalEarned: 150, totalUsed: 30, freeQuotaSummary: { dailyRemaining: 1, totalRemaining: 3, unlimitedCount: 0 }, invocationCount: 6, registerTime: day(20), lastLoginTime: now(), lastLoginIp: '192.168.31.200' },
  { userId: 102, email: 'buyer@example.com', nickname: 'buyer', avatar: '', status: '0', points: 60, totalEarned: 80, totalUsed: 20, freeQuotaSummary: { dailyRemaining: 2, totalRemaining: 4, unlimitedCount: 0 }, invocationCount: 4, registerTime: day(12), lastLoginTime: day(1), lastLoginIp: '192.168.31.201' },
]
const creditRecords = [
  { id: 1, userId: 101, email: 'demo-user@example.com', nickname: 'demo-user', changeType: 'register_gift', changeTypeLabel: '注册赠送', changePoints: 50, points: 50, balanceAfter: 50, reason: '新用户注册赠送', operatorName: '', createTime: day(20) },
  { id: 2, userId: 101, email: 'demo-user@example.com', nickname: 'demo-user', changeType: 'consume', changeTypeLabel: '调用消耗', changePoints: -5, points: -5, balanceAfter: 45, reason: '调用海外市场洞察助手', operatorName: '', createTime: day(2) },
]
let rule = { registerGiftEnabled: true, registerGiftPoints: 50, dailyGiftEnabled: true, dailyGiftPoints: 5, announcementEnabled: true, announcementText: '平台公告示例：新用户注册即赠 50 积分。', updatedBy: '管理员', updatedTime: now() }
const invocations = [
  { id: 1, requestNo: 'REQ202701010001', userId: 101, userNickname: 'demo-user', userEmail: 'demo-user@example.com', agentId: 1, agentName: '海外市场洞察助手', outputFormat: '0', status: '1', statusLabel: '成功', costPoints: 5, costQuota: 0, refundFlag: false, durationMs: 3210, failReason: '', createTime: now(), finishTime: now(), inputValues: { country: '哈萨克斯坦' }, resultContent: '# 哈萨克斯坦市场洞察\n\n- 市场规模稳定增长\n- 重点品类：机电、日用消费品', contentOmitted: false, totalTokens: 1320, sessionId: 'sess-1', messageId: 'msg-1', clientIp: '192.168.31.200', records: [] },
  { id: 2, requestNo: 'REQ202701010002', userId: 102, userNickname: 'buyer', userEmail: 'buyer@example.com', agentId: 2, agentName: '利润测算助手', outputFormat: '1', status: '2', statusLabel: '失败', costPoints: 0, costQuota: 0, refundFlag: true, durationMs: 1200, failReason: '模型调用超时', createTime: now(), finishTime: now(), inputValues: { price: 29.9 }, resultContent: '', contentOmitted: true, totalTokens: 0, sessionId: '', messageId: '', clientIp: '192.168.31.201', records: [] },
]

const depts = [
  { deptId: 100, parentId: 0, ancestors: '0', deptName: '易运盈科技', deptCategory: '总公司', orderNum: 1, leader: '负责人', phone: '13800000000', email: 'hq@example.com', status: '0', createTime: now(), children: [
    { deptId: 101, parentId: 100, ancestors: '0,100', deptName: '产品研发部', deptCategory: '部门', orderNum: 1, leader: '研发负责人', phone: '13800000001', email: 'rd@example.com', status: '0', createTime: now(), children: [] },
    { deptId: 102, parentId: 100, ancestors: '0,100', deptName: '运营部', deptCategory: '部门', orderNum: 2, leader: '运营负责人', phone: '13800000002', email: 'ops@example.com', status: '0', createTime: now(), children: [] },
  ] },
]
let menuSeq = 3000
const menus = [
  { menuId: 1, menuName: '运营概览', parentId: 0, orderNum: 1, path: '/dashboard', component: 'dashboard', menuType: 'C', visible: '0', status: '0', perms: 'portal:dashboard:view', icon: 'dashboard', createTime: now(), children: [] },
  { menuId: 2, menuName: '门户内容', parentId: 0, orderNum: 2, path: '/portal', component: '', menuType: 'M', visible: '0', status: '0', perms: '', icon: 'tag', createTime: now(), children: [
    { menuId: 21, menuName: '分类管理', parentId: 2, orderNum: 1, path: '/categories', component: 'categories', menuType: 'C', visible: '0', status: '0', perms: 'portal:category:list', icon: 'tag', children: [] },
    { menuId: 22, menuName: '资源导航', parentId: 2, orderNum: 2, path: '/navs', component: 'navs', menuType: 'C', visible: '0', status: '0', perms: 'portal:nav:list', icon: 'compass', children: [] },
    { menuId: 23, menuName: '资讯内容', parentId: 2, orderNum: 3, path: '/contents', component: 'contents', menuType: 'C', visible: '0', status: '0', perms: 'portal:article:list', icon: 'megaphone', children: [] },
    { menuId: 24, menuName: '公开课程', parentId: 2, orderNum: 4, path: '/courses', component: 'courses', menuType: 'C', visible: '0', status: '0', perms: 'portal:course:list', icon: 'video', children: [] },
  ] },
]
let sysUsers = [
  { userId: 1, tenantId: '000000', userName: 'admin', nickName: '超级管理员', userType: 'sys_user', email: 'admin@example.com', phonenumber: '13800000000', sex: '0', avatar: '', status: '0', loginIp: '127.0.0.1', loginDate: now(), createTime: now(), deptId: 100, deptName: '易运盈科技', roles: [{ roleId: 1, roleName: '超级管理员', roleKey: 'superadmin' }], roleIds: [1], remark: '' },
  { userId: 2, tenantId: '000000', userName: 'operator', nickName: '运营专员', userType: 'sys_user', email: 'operator@example.com', phonenumber: '13800000003', sex: '1', avatar: '', status: '0', loginIp: '192.168.31.114', loginDate: now(), createTime: now(), deptId: 102, deptName: '运营部', roles: [{ roleId: 2, roleName: '运营管理员', roleKey: 'operator' }], roleIds: [2], remark: '' },
]
const roles = [
  { roleId: 1, roleName: '超级管理员', roleKey: 'superadmin', roleSort: 1, dataScope: '1', status: '0', createTime: now(), flag: true, remark: '内置角色' },
  { roleId: 2, roleName: '运营管理员', roleKey: 'operator', roleSort: 2, dataScope: '1', status: '0', createTime: now(), flag: false, remark: '' },
]
const tenants = [
  { id: 1, tenantId: '000000', companyName: '易运盈跨境科技（默认租户）', contactUserName: '管理员', contactPhone: '13800000000', packageId: 1, packageName: '标准套餐', expireTime: '', accountCount: -1, domain: 'default.example.com', status: '0', createTime: now(), remark: '' },
  { id: 2, tenantId: '123456', companyName: '演示企业租户', contactUserName: '企业管理员', contactPhone: '13800000009', packageId: 2, packageName: '基础套餐', expireTime: day(-365), accountCount: 10, domain: 'demo.example.com', status: '0', createTime: now(), remark: '' },
]
const packages = [
  { packageId: 1, packageName: '标准套餐', menuIds: [], remark: '功能完整', status: '0', createTime: now() },
  { packageId: 2, packageName: '基础套餐', menuIds: [1, 2, 21, 22], remark: '门户内容基础能力', status: '0', createTime: now() },
]
const dictTypes = [
  { dictId: 1, dictName: '资讯频道', dictType: 'portal_channel_type', remark: '资讯子频道编码', createTime: now() },
  { dictId: 2, dictName: '调用状态', dictType: 'portal_invocation_status', remark: '调用结果状态', createTime: now() },
]
let dictData = [
  { dictCode: 1, dictSort: 1, dictLabel: '资讯', dictValue: 'news', dictType: 'portal_channel_type', listClass: 'primary', isDefault: 'N', createTime: now() },
  { dictCode: 2, dictSort: 2, dictLabel: '政策', dictValue: 'policy', dictType: 'portal_channel_type', listClass: 'success', isDefault: 'N', createTime: now() },
  { dictCode: 3, dictSort: 3, dictLabel: '全球市场', dictValue: 'market', dictType: 'portal_channel_type', listClass: 'warning', isDefault: 'N', createTime: now() },
]
const configs = [
  { configId: 1, configName: '用户初始密码', configKey: 'sys.user.initPassword', configValue: '******', configType: 'Y', remark: '内置参数：新建后台账号初始密码', createTime: now(), updateTime: now() },
  { configId: 2, configName: '注册赠送积分', configKey: 'portal.register.giftPoints', configValue: '50', configType: 'N', remark: '门户注册赠送积分', createTime: now(), updateTime: now() },
  { configId: 3, configName: '每日登录赠送积分', configKey: 'portal.daily.giftPoints', configValue: '5', configType: 'N', remark: '门户每日登录赠送积分', createTime: now(), updateTime: now() },
]
const loginLogs = [
  { infoId: 1, tenantId: '000000', userName: 'admin', clientKey: 'pc', deviceType: 'Web', status: '0', ipaddr: '127.0.0.1', loginLocation: '内网', browser: 'Chrome', os: 'Windows', msg: '登录成功', loginTime: now() },
  { infoId: 2, tenantId: '000000', userName: 'operator', clientKey: 'pc', deviceType: 'Web', status: '0', ipaddr: '192.168.31.114', loginLocation: '内网', browser: 'Chrome', os: 'Windows', msg: '登录成功', loginTime: day(1) },
]
const operLogs = [
  { operId: 1, title: '门户内容', businessType: 2, requestMethod: 'POST', operatorType: 1, operName: 'admin', deptName: '易运盈科技', operUrl: '/portal/admin/nav', operIp: '127.0.0.1', operLocation: '内网', operParam: '{"siteName":"示例站点"}', jsonResult: '{"code":200}', status: 0, errorMsg: '', operTime: now(), costTime: 35 },
]

/* ---------- 工具 ---------- */
function r<T>(data: T, msg = '操作成功'): { code: number; msg: string; data: T } {
  return { code: 200, msg, data }
}
function table<T>(rows: T[], query: Record<string, unknown> = {}): { code: number; msg: string; rows: T[]; total: number } {
  const pageNum = Number(query.pageNum || 1)
  const pageSize = Number(query.pageSize || 10)
  const start = (pageNum - 1) * pageSize
  return { code: 200, msg: '查询成功', rows: rows.slice(start, start + pageSize), total: rows.length }
}
function like(v: unknown, kw: unknown): boolean {
  if (kw === undefined || kw === null || kw === '') return true
  return String(v ?? '').toLowerCase().includes(String(kw).toLowerCase())
}
function match(v: unknown, expected: unknown): boolean {
  if (expected === undefined || expected === null || expected === '' || expected === '全部') return true
  return String(v ?? '') === String(expected)
}
function flagBool(v: unknown): boolean {
  return v === true || v === '1' || v === 'Y' || v === 'true'
}
function flatten(list: Array<{ children?: unknown[]; [k: string]: unknown }>): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = []
  for (const item of list) {
    out.push(item as Record<string, unknown>)
    if (Array.isArray(item.children)) out.push(...flatten(item.children as Array<{ children?: unknown[]; [k: string]: unknown }>))
  }
  return out
}
function method(options: RequestOptions): string {
  return (options.method || 'GET').toUpperCase()
}
function bodyOf<T = Record<string, unknown>>(options: RequestOptions): T {
  return (options.body ?? {}) as T
}
function idsOf(path: string): string[] {
  return path.split('/').pop()!.split(',').filter(Boolean)
}

/** Mock 路由分发：按契约路径返回冻结结构 */
export async function mockRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 120))
  const m = method(options)
  const q = (options.query ?? {}) as Record<string, unknown>
  const p = path.replace(/^\/+/, '').replace(/\?.*$/, '')
  const seg = p.split('/')
  const last = seg[seg.length - 1]
  const ok = <D>(data: D) => r(data) as unknown as T
  const tbl = <R>(rows: R[], query: Record<string, unknown> = {}) => table(rows, query) as unknown as T
  const fail = (msg: string, code = 500) => ({ code, msg, data: null }) as unknown as T

  /* 认证 */
  if (p === 'auth/login' && m === 'POST') {
    const b = bodyOf<{ username?: string; password?: string; clientId?: string }>(options)
    if (!b.username || !b.password) return fail('用户名或密码不能为空') as unknown as T
    return ok({ access_token: `mock-token-${Date.now()}`, refresh_token: 'mock-refresh', expire_in: 86400, client_id: b.clientId || 'mock-client' }) as unknown as T
  }
  if (p === 'auth/logout') return ok(null)
  if (p === 'system/user/getInfo') {
    return ok({
      user: sysUsers[0],
      permissions: ['*:*:*'],
      roles: ['superadmin'],
    })
  }
  if (p === 'system/menu/getRouters') return ok(mockRouters)

  /* 运营概览 */
  if (p === 'portal/admin/dashboard/overview') {
    const days = Math.min(30, Math.max(7, Number(q.days || 7)))
    const dates = Array.from({ length: days }, (_, i) => day(days - 1 - i).slice(5))
    return ok({
      cards: {
        agentTotal: agents.length, agentOnline: 2, agentDraft: 1, agentOffline: 0,
        userTotal: sysUsers.length + portalUsers.length, portalUserTotal: portalUsers.length,
        siteTotal: navs.length, articleTotal: articles.length, courseTotal: courses.length,
        invocationTotal: 12, invocationSuccess: 10, invocationFailed: 1, invocationTimeout: 1,
        pointsIssued: 230, pointsConsumed: 55, pointsBalanceTotal: 180,
      },
      trend: {
        dates,
        invocations: dates.map((_, i) => 2 + ((i * 3) % 5)),
        newUsers: dates.map((_, i) => (i % 3 === 0 ? 1 : 0)),
        pointsConsumed: dates.map((_, i) => 5 + ((i * 4) % 12)),
      },
      recentInvocations: invocations.slice(0, 5).map((x) => ({ id: x.id, agentName: x.agentName, userNickname: x.userNickname, status: x.status, statusLabel: x.statusLabel, costPoints: x.costPoints, createTime: x.createTime })),
      topAgents: agents.slice(0, 3).map((a) => ({ agentId: a.id, agentName: a.agentName, invocationCount: a.invocationCount, pointsConsumed: a.invocationCount * a.pointsPerCall })),
    })
  }

  /* 分类 */
  if (p === 'portal/admin/category/list') {
    const rows = categories.filter((x) => match(x.status, q.status) && like(x.categoryName, q.categoryName))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/category' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const category = { ...(b as (typeof categories)[number]), id: nid(), siteCount: 0, createTime: now() }
    categories.push(category)
    return ok(category)
  }
  if (p === 'portal/admin/category' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = categories.find((x) => x.id === Number(b.id))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'portal/admin/category/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = categories.find((x) => x.id === b.id)
    if (t) t.status = b.status
    return ok(null)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'category' && seg.length === 4) {
    const id = Number(seg[3])
    const t = categories.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') {
      const b = bodyOf<Record<string, unknown>>(options)
      if (t) Object.assign(t, b)
      return ok(t)
    }
    if (m === 'DELETE') {
      idsOf(p).forEach((sid) => { const i = categories.findIndex((x) => x.id === Number(sid)); if (i >= 0) categories.splice(i, 1) })
      return ok(null)
    }
  }

  /* 资源导航 */
  if (p === 'portal/admin/nav/list') {
    const rows = navs.filter((x) => match(x.status, q.status) && match(x.categoryId, q.categoryId) && like(x.siteName, q.siteName))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/nav' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const c = catName(String(b.categoryCode || ''))
    const row = { ...(b as (typeof navs)[number]), id: nid(), categoryName: c?.categoryName ?? '', official: flagBool(b.official), hot: flagBool(b.hot), visitCount: 0, createTime: now() }
    navs.push(row)
    return ok(row)
  }
  if (p === 'portal/admin/nav' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = navs.find((x) => x.id === Number(b.id))
    if (t) { const c = catName(String(b.categoryCode || '')); Object.assign(t, b, { categoryName: c?.categoryName ?? t.categoryName, official: b.official !== undefined ? flagBool(b.official) : t.official, hot: b.hot !== undefined ? flagBool(b.hot) : t.hot }) }
    return ok(t)
  }
  if (p === 'portal/admin/nav/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = navs.find((x) => x.id === b.id)
    if (t) t.status = b.status
    return ok(null)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'nav' && seg.length === 4) {
    const id = Number(seg[3])
    const t = navs.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = navs.findIndex((x) => x.id === Number(sid)); if (i >= 0) navs.splice(i, 1) }); return ok(null) }
  }

  /* 资讯 */
  if (p === 'portal/admin/news/channel/list') return ok(channels)
  if (p === 'portal/admin/news/channel/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = channels.find((x) => x.id === b.id)
    if (t) t.status = b.status
    return ok(null)
  }
  if (p === 'portal/admin/news/article/list') {
    const rows = articles.filter((x) => like(x.title, q.title) && match(x.channelId, q.channelId) && match(x.channelCode, q.channelCode) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/news/article' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const ch = channels.find((c) => c.id === Number(b.channelId))
    const row = { ...(b as (typeof articles)[number]), id: nid(), channelCode: ch?.channelCode ?? '', channelName: ch?.channelName ?? '', top: flagBool(b.top), viewCount: 0, createTime: now(), updateTime: now() }
    articles.push(row)
    return ok(row)
  }
  if (p === 'portal/admin/news/article' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = articles.find((x) => x.id === Number(b.id))
    if (t) { const ch = channels.find((c) => c.id === Number(b.channelId)); Object.assign(t, b, { channelCode: ch?.channelCode ?? t.channelCode, channelName: ch?.channelName ?? t.channelName, top: b.top !== undefined ? flagBool(b.top) : t.top, updateTime: now() }) }
    return ok(t)
  }
  if (p === 'portal/admin/news/article/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = articles.find((x) => x.id === b.id)
    if (t) { t.status = b.status; if (b.status === '0') t.isDraft = '0' }
    return ok(null)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'news' && seg[3] === 'article' && seg.length === 5) {
    const id = Number(seg[4])
    const t = articles.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b, { updateTime: now() }); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = articles.findIndex((x) => x.id === Number(sid)); if (i >= 0) articles.splice(i, 1) }); return ok(null) }
  }

  /* 课程 */
  if (p === 'portal/admin/course/list') {
    const rows = courses.filter((x) => like(x.courseName, q.courseName) && match(x.level, q.level) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/course' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const outline = (b.outline as Array<{ sectionTitle: string; content?: string; sortOrder?: number }> | undefined) || []
    const row = { ...(b as (typeof courses)[number]), id: nid(), outline, outlineCount: outline.length, createTime: now(), updateTime: now() } as unknown as (typeof courses)[number]
    courses.push(row)
    return ok(row)
  }
  if (p === 'portal/admin/course' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = courses.find((x) => x.id === Number(b.id))
    if (t) Object.assign(t, b, { outlineCount: ((b.outline as unknown[]) || []).length, updateTime: now() })
    return ok(t)
  }
  if (p === 'portal/admin/course/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = courses.find((x) => x.id === b.id)
    if (t) t.status = b.status
    return ok(null)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'course' && seg.length === 4) {
    const id = Number(seg[3])
    const t = courses.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b, { outlineCount: ((b.outline as unknown[]) || []).length, updateTime: now() }); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = courses.find((x) => x.id === Number(sid))
        if (t2 && t2.status === '0') return fail('已上架课程须先下架后再删除') as unknown as T
        const i = courses.findIndex((x) => x.id === Number(sid))
        if (i >= 0) courses.splice(i, 1)
      }
      return ok(null)
    }
  }

  /* AI 工具（智能体） */
  if (p === 'portal/admin/agent/list') {
    const rows = agents.filter((x) => like(x.agentName, q.agentName) && match(x.categoryCode, q.categoryCode) && match(x.providerCode, q.providerCode) && match(x.publishStatus, q.publishStatus))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/agent' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const c = catName(String(b.categoryCode || ''))
    const pv = providers.find((x) => x.providerCode === b.providerCode)
    const md = models.find((x) => x.id === Number(b.modelId))
    const row = { ...(b as (typeof agents)[number]), id: nid(), slug: b.slug || `agent-${Date.now()}`, categoryName: c?.categoryName ?? '', providerName: pv?.providerName ?? '', modelName: md?.modelName ?? '', homeFlag: flagBool(b.homeFlag), enableThinking: flagBool(b.enableThinking), heatScore: 0, rating: 0, invocationCount: 0, fields: b.fields || [], highlights: b.highlights || [], tags: b.tags || [], createTime: now(), updateTime: now() } as unknown as (typeof agents)[number]
    agents.push(row)
    return ok(row)
  }
  if (p === 'portal/admin/agent' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = agents.find((x) => x.id === Number(b.id))
    const c = catName(String(b.categoryCode || ''))
    const pv = providers.find((x) => x.providerCode === b.providerCode)
    const md = models.find((x) => x.id === Number(b.modelId))
    if (t) Object.assign(t, b, { categoryName: c?.categoryName ?? t.categoryName, providerName: pv?.providerName ?? t.providerName, modelName: md?.modelName ?? t.modelName, homeFlag: b.homeFlag !== undefined ? flagBool(b.homeFlag) : t.homeFlag, enableThinking: b.enableThinking !== undefined ? flagBool(b.enableThinking) : t.enableThinking, updateTime: now() })
    return ok(t)
  }
  if (p === 'portal/admin/agent/publishStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; publishStatus: string }>(options)
    const t = agents.find((x) => x.id === b.id)
    if (t) t.publishStatus = b.publishStatus
    return ok(null)
  }
  if (p === 'portal/admin/agent/home' && m === 'PUT') {
    const b = bodyOf<{ id: number; homeFlag: string | boolean; homeSort?: number }>(options)
    const t = agents.find((x) => x.id === b.id)
    if (t) { t.homeFlag = flagBool(b.homeFlag); t.homeSort = b.homeSort ?? t.homeSort }
    return ok(null)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'agent' && seg.length === 5 && seg[4] === 'fields') {
    const t = agents.find((x) => x.id === Number(seg[3]))
    if (m === 'GET') return ok(t?.fields ?? [])
    if (m === 'PUT') { if (t) t.fields = bodyOf<typeof t.fields>(options); return ok(t?.fields ?? []) }
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'agent' && seg.length === 4) {
    const id = Number(seg[3])
    const t = agents.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') {
      const b = bodyOf<Record<string, unknown>>(options)
      const c = catName(String(b.categoryCode || ''))
      if (t) Object.assign(t, b, { categoryName: c?.categoryName ?? t.categoryName, updateTime: now() })
      return ok(t)
    }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = agents.findIndex((x) => x.id === Number(sid)); if (i >= 0) agents.splice(i, 1) }); return ok(null) }
  }

  /* 模型供应商 / 模型 */
  if (p === 'system/provider/list') {
    const rows = providers.filter((x) => like(x.providerName, q.providerName) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'system/provider' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = providers.find((x) => x.id === Number(b.id))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/provider' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof providers)[number]), id: nid(), modelCount: 0, agentCount: 0 }
    providers.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'provider' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = providers.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = providers.find((x) => x.id === Number(sid))
        if (t2 && ((t2.modelCount || 0) > 0 || (t2.agentCount || 0) > 0)) return fail(`该供应商存在引用（模型 ${t2.modelCount} 个 / 智能体 ${t2.agentCount} 个），禁止删除`) as unknown as T
      }
      return ok(null)
    }
  }
  if (p === 'system/model/list') {
    const rows = models.filter((x) => like(x.modelName, q.modelName) && match(x.providerCode, q.providerCode) && match(x.category, q.category) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'system/model/modelList') {
    return ok(models.filter((x) => match(x.category, q.category) && match(x.providerCode, q.providerCode)).map((x) => ({ id: x.id, modelName: x.modelName, modelDescribe: x.modelDescribe, providerCode: x.providerCode, category: x.category, sortOrder: x.sortOrder })))
  }
  if (p === 'system/model/providerOptions') {
    return ok(providers.map((x) => ({ label: x.providerName, value: x.providerCode })))
  }
  if (p === 'system/model' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    // 契约 03 v1.1：apiKey 只进不出，出参以 apiKeyConfigured 表达是否已配置
    const { apiKey: _mk, ...rest } = b as Record<string, unknown>
    const row = { ...(rest as (typeof models)[number]), id: nid(), apiKeyConfigured: Boolean(_mk), agentCount: 0, createTime: now() }
    models.push(row)
    return ok(row)
  }
  if (p === 'system/model' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = models.find((x) => x.id === Number(b.id))
    if (t) {
      const { apiKey: _mk, ...rest } = b
      Object.assign(t, rest)
      if (_mk) t.apiKeyConfigured = true
    }
    return ok(t)
  }
  if (p === 'system/model/batchKeyByProvider') return ok(null)
  if (seg[0] === 'system' && seg[1] === 'model' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = models.find((x) => x.id === id)
    if (m === 'GET') {
      if (!t) return ok(null)
      // WRITE_ONLY：详情出参不含 apiKey，也不含掩码
      const copy: Record<string, unknown> = { ...t }
      delete copy.apiKey
      return ok(copy)
    }
    if (m === 'PUT') {
      const b = bodyOf<Record<string, unknown>>(options)
      if (t) {
        const { apiKey: _mk, ...rest } = b
        Object.assign(t, rest)
        if (_mk) t.apiKeyConfigured = true
      }
      return ok(t)
    }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = models.find((x) => x.id === Number(sid))
        if (t2 && (t2.agentCount || 0) > 0) return fail('该模型已被智能体绑定，禁止删除') as unknown as T
      }
      return ok(null)
    }
  }

  /* MCP 工具 */
  if (p === 'mcp/tool/list') {
    const rows = mcpTools.filter((x) => like(x.name, q.name) && match(x.status, q.status) && match(x.type, q.type))
    return tbl(rows, q)
  }
  if (p === 'mcp/tool/options') return ok(mcpTools.map((x) => ({ id: x.id, name: x.name, label: x.name, value: x.id, type: x.type, status: x.status })))
  if (p === 'mcp/tool/all') return ok(mcpTools)
  if (p === 'mcp/tool' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = mcpTools.find((x) => x.id === Number(b.id))
    if (t) Object.assign(t, b, { updateTime: now() })
    return ok(t)
  }
  if (p === 'mcp/tool' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof mcpTools)[number]), id: nid(), createTime: now(), updateTime: now() }
    mcpTools.push(row)
    return ok(row)
  }
  if (seg[0] === 'mcp' && seg[1] === 'tool' && seg.length === 4 && seg[3] === 'status' && m === 'PUT') {
    const t = mcpTools.find((x) => x.id === Number(seg[2]))
    if (t) t.status = String(q.status || 'ENABLED')
    return ok(null)
  }
  if (seg[0] === 'mcp' && seg[1] === 'tool' && seg.length === 4 && seg[3] === 'test' && m === 'POST') {
    return ok({ success: true, message: '连接测试成功（Mock）' })
  }
  if (seg[0] === 'mcp' && seg[1] === 'tool' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = mcpTools.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b, { updateTime: now() }); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = mcpTools.findIndex((x) => x.id === Number(sid)); if (i >= 0) mcpTools.splice(i, 1) }); return ok(null) }
  }

  /* 门户用户 / 积分 */
  if (p === 'portal/admin/user/portal/list') {
    const rows = portalUsers.filter((x) => like(x.email, q.email) && like(x.nickname, q.nickname) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'user' && seg[3] === 'portal' && seg.length >= 5) {
    const id = Number(seg[4])
    const t = portalUsers.find((x) => x.userId === id)
    if (seg.length === 5 && m === 'GET') return ok(t ? { ...t, quotas: [], recentRecords: invocations.slice(0, 2) } : null)
    if (seg[5] === 'status' && m === 'PUT') { const b = bodyOf<{ status: string }>(options); if (t) t.status = b.status; return ok(null) }
  }
  if (p === 'portal/admin/credit/account/list') {
    const rows = portalUsers.filter((x) => like(x.email, q.email) && like(x.nickname, q.nickname)).map((u) => ({ userId: u.userId, email: u.email, nickname: u.nickname, points: u.points, totalEarned: u.totalEarned, totalUsed: u.totalUsed, lastChangeTime: now(), version: 1 }))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/credit/adjust' && m === 'POST') {
    const b = bodyOf<{ userId: number; points: number; reason: string }>(options)
    if (!b.reason || b.reason.trim().length < 2) return fail('调账原因必填（2–100 字）') as unknown as T
    const u = portalUsers.find((x) => x.userId === b.userId)
    if (u) {
      u.points += b.points
      if (b.points > 0) u.totalEarned += b.points
      else u.totalUsed += -b.points
      creditRecords.unshift({ id: nid(), userId: u.userId, email: u.email, nickname: u.nickname, changeType: 'admin_adjust', changeTypeLabel: '人工调整', changePoints: b.points, points: b.points, balanceAfter: u.points, reason: b.reason, operatorName: '管理员', createTime: now() })
    }
    return ok({ userId: b.userId, points: u?.points ?? 0, recordId: creditRecords[0]?.id ?? 0 })
  }
  if (p === 'portal/admin/credit/record/list') {
    const rows = creditRecords.filter((x) => like(x.email, q.email) && match(x.userId, q.userId) && match(x.changeType, q.changeType))
    return tbl(rows, q)
  }
  if (p === 'portal/admin/credit/reconcile') {
    return ok({ checkedAt: now(), accountCount: portalUsers.length, ok: true, anomalies: [] })
  }

  /* 规则 */
  if (p === 'portal/admin/rule/detail') return ok(rule)
  if (p === 'portal/admin/rule' && m === 'PUT') {
    rule = { ...rule, ...bodyOf<typeof rule>(options), updatedBy: '管理员', updatedTime: now() }
    return ok(rule)
  }

  /* 调用记录 */
  if (p === 'portal/admin/invocation/list') {
    const rows = invocations.filter((x) => like(`${x.userNickname} ${x.userEmail} ${x.agentName} ${x.requestNo}`, q.keyword) && like(x.agentName, q.agentName) && match(x.status, q.status) && match(x.outputFormat, q.outputFormat))
    return tbl(rows.map(({ contentOmitted: _c, inputValues: _i, resultContent: _r, records: _rs, ...rest }) => rest), q)
  }
  if (p === 'portal/admin/invocation/reconcile/timeout' && m === 'POST') return ok({ scanned: invocations.length, failedCount: 1, timeoutCount: 1 })
  if (seg[0] === 'portal' && seg[1] === 'admin' && seg[2] === 'invocation' && seg.length === 4) {
    const id = Number(seg[3])
    const t = invocations.find((x) => x.id === id)
    return ok(t ?? null)
  }

  /* 系统用户 */
  if (p === 'system/user/list') {
    const rows = sysUsers.filter((x) => like(x.userName, q.userName) && like(x.nickName, q.nickName) && match(x.status, q.status) && (x.userType === 'sys_user'))
    return tbl(rows, q)
  }
  if (p === 'system/user/deptTree') {
    return ok(depts.map((d) => ({ id: d.deptId, label: d.deptName, children: (d.children || []).map((c) => ({ id: c.deptId, label: c.deptName, children: [] })) })))
  }
  if (p === 'system/user/optionselect') return ok(sysUsers)
  if (p === 'system/user' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = sysUsers.find((x) => x.userId === Number(b.userId || b.userId))
    const d = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>).find((x) => x.deptId === Number(b.deptId))
    if (t) Object.assign(t, b, { deptName: String(d?.deptName ?? t.deptName) })
    return ok(t)
  }
  if (p === 'system/user' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const d = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>).find((x) => x.deptId === Number(b.deptId))
    const row = { ...(b as (typeof sysUsers)[number]), userId: nid(), userType: 'sys_user', status: '0', createTime: now(), deptName: String(d?.deptName ?? ''), roles: [] as Array<{ roleId: number; roleName: string; roleKey: string }> }
    sysUsers.push(row)
    return ok(row)
  }
  if (p === 'system/user/resetPwd' && m === 'PUT') return ok(null)
  if (p === 'system/user/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ userId: number; status: string }>(options)
    const t = sysUsers.find((x) => x.userId === b.userId)
    if (t) t.status = b.status
    return ok(null)
  }
  if (p === 'system/user/authRole' && m === 'PUT') {
    const b = bodyOf<{ userId: number; roleIds: number[] }>(options)
    const t = sysUsers.find((x) => x.userId === b.userId)
    if (t) { t.roleIds = b.roleIds || []; t.roles = roles.filter((rr) => t.roleIds.includes(rr.roleId)).map((rr) => ({ roleId: rr.roleId, roleName: rr.roleName, roleKey: rr.roleKey })) }
    return ok(null)
  }
  if (seg[0] === 'system' && seg[1] === 'user' && seg[2] === 'authRole' && seg.length === 4 && m === 'GET') {
    const t = sysUsers.find((x) => x.userId === Number(seg[3]))
    return ok({ user: t, roles: roles.map((rr) => ({ ...rr, flag: t?.roleIds?.includes(rr.roleId) ?? false })) })
  }
  if (seg[0] === 'system' && seg[1] === 'user' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = sysUsers.find((x) => x.userId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const i = sysUsers.findIndex((x) => x.userId === Number(sid))
        if (i >= 0) sysUsers.splice(i, 1)
      }
      return ok(null)
    }
  }

  /* 部门 */
  if (p === 'system/dept/list') return ok(depts)
  if (p === 'system/dept/optionselect') return ok(depts)
  if (seg[0] === 'system' && seg[1] === 'dept' && seg[2] === 'list' && seg[3] === 'exclude' && seg.length === 5) {
    const id = Number(seg[4])
    const all = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>)
    return ok(all.filter((x) => x.deptId !== id && !String(x.ancestors ?? '').split(',').map((s) => s.trim()).includes(String(id))))
  }
  if (p === 'system/dept' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const all = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>)
    const t = all.find((x) => x.deptId === Number(b.deptId))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/dept' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof depts)[number]), deptId: nid(), createTime: now(), children: [] }
    if (Number(row.parentId) === 0) depts.push(row)
    else {
      const parent = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>).find((x) => x.deptId === Number(row.parentId))
      if (parent) (parent.children as unknown[] | undefined)?.push(row)
    }
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'dept' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const all = flatten(depts as Array<{ children?: unknown[]; [k: string]: unknown }>)
    const t = all.find((x) => x.deptId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') {
      if (id === 100 || id === 101) return fail('存在下级部门或已分配用户，不允许删除', 601) as unknown as T
      const remove = (list: Array<Record<string, unknown>>): Array<Record<string, unknown>> => list.filter((x) => x.deptId !== id).map((x) => ({ ...x, children: remove(((x.children || []) as Array<Record<string, unknown>>)) }))
      depts.splice(0, depts.length, ...(remove(depts as unknown as Array<Record<string, unknown>>) as unknown as typeof depts))
      return ok(null)
    }
  }

  /* 角色 */
  if (p === 'system/role/list') {
    const allMenus = flatten(menus as unknown as Array<{ children?: unknown[]; [k: string]: unknown }>)
    const rows = roles.filter((x) => like(x.roleName, q.roleName) && like(x.roleKey, q.roleKey) && match(x.status, q.status)).map((rr) => ({ ...rr, menuCount: rr.roleId === 1 ? allMenus.length : 4, userCount: sysUsers.filter((u) => u.roleIds?.includes(rr.roleId)).length }))
    return tbl(rows, q)
  }
  if (p === 'system/role/optionselect') return ok(roles)
  if (/^system\/role\/roleMenuTreeselect\/\d+$/.test(p)) return ok({ menus, checkedKeys: [1, 2, 21, 22] })
  if (/^system\/role\/deptTree\/\d+$/.test(p)) return ok({ depts: depts, checkedKeys: [] })
  if (p === 'system/role/authUser/allocatedList') return tbl(sysUsers.filter((u) => u.roleIds?.includes(Number(q.roleId))), q)
  if (p === 'system/role/authUser/unallocatedList') return tbl(sysUsers.filter((u) => !u.roleIds?.includes(Number(q.roleId))), q)
  if (p.startsWith('system/role/authUser/cancel')) return ok(null)
  if (p === 'system/role/authUser/selectAll') return ok(null)
  if (p === 'system/role/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ roleId: number; status: string }>(options)
    const t = roles.find((x) => x.roleId === b.roleId)
    if (t) t.status = b.status
    return ok(null)
  }
  if (p === 'system/role/dataScope' && m === 'PUT') return ok(null)
  if (p === 'system/role' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = roles.find((x) => x.roleId === Number(b.roleId))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/role' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof roles)[number]), roleId: nid(), createTime: now(), flag: false }
    roles.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'role' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = roles.find((x) => x.roleId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = roles.find((x) => x.roleId === Number(sid))
        if (t2?.flag) return fail('内置角色不允许删除') as unknown as T
        if (t2 && sysUsers.some((u) => u.roleIds?.includes(t2.roleId))) return fail('该角色已分配用户，不允许删除') as unknown as T
      }
      return ok(null)
    }
  }

  /* 菜单 */
  if (p === 'system/menu/list') return ok(menus)
  if (p === 'system/menu/treeselect') {
    const toNode = (list: Array<Record<string, unknown>>): Array<Record<string, unknown>> => list.map((m) => ({ id: m.menuId, label: m.menuName, children: toNode(((m.children as Array<Record<string, unknown>>) || [])) }))
    return ok(toNode(flatten(menus as unknown as Array<{ children?: unknown[]; [k: string]: unknown }>).filter((m) => Number(m.parentId) === 0)))
  }
  if (/^system\/menu\/roleMenuTreeselect\/\d+$/.test(p)) {
    const roleId = Number(seg[seg.length - 1])
    const allMenus = flatten(menus as unknown as Array<{ children?: unknown[]; [k: string]: unknown }>)
    return ok({ menus, checkedKeys: roleId === 1 ? allMenus.map((m) => m.menuId) : [1, 2, 21, 22] })
  }
  if (/^system\/menu\/tenantPackageMenuTreeselect\/\d+$/.test(p)) {
    const pid = Number(seg[seg.length - 1])
    const pkg = packages.find((x) => x.packageId === pid)
    const ids = Array.isArray(pkg?.menuIds) ? pkg.menuIds : pid === 1 ? flatten(menus as unknown as Array<{ children?: unknown[]; [k: string]: unknown }>).map((m) => m.menuId) : [1, 2, 21, 22]
    return ok({ menus, checkedKeys: ids })
  }
  if (p === 'system/menu' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const all = flatten(menus as unknown as Array<{ children?: unknown[]; [k: string]: unknown }>)
    const t = all.find((x) => x.menuId === Number(b.menuId))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/menu' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof menus)[number]), menuId: ++menuSeq, createTime: now(), children: [] }
    if (Number(row.parentId) === 0) menus.push(row)
    else {
      const parent = flatten(menus as Array<{ children?: unknown[]; [k: string]: unknown }>).find((x) => x.menuId === Number(row.parentId))
      if (parent) (parent.children as unknown[] | undefined)?.push(row)
    }
    return ok(row)
  }
  if (p.startsWith('system/menu/cascade/')) return ok(null)
  if (seg[0] === 'system' && seg[1] === 'menu' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const all = flatten(menus as Array<{ children?: unknown[]; [k: string]: unknown }>)
    const t = all.find((x) => x.menuId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { if (t) Object.assign(t, bodyOf<Record<string, unknown>>(options)); return ok(t) }
    if (m === 'DELETE') {
      const remove = (list: Array<Record<string, unknown>>): Array<Record<string, unknown>> => list.filter((x) => x.menuId !== id).map((x) => ({ ...x, children: remove((x.children as Array<Record<string, unknown>>) || []) }))
      menus.splice(0, menus.length, ...(remove(menus as unknown as Array<Record<string, unknown>>) as unknown as typeof menus))
      return ok(null)
    }
  }

  /* 企业租户与套餐 */
  if (p === 'system/tenant/list') {
    const rows = tenants.filter((x) => like(x.companyName, q.companyName) && like(x.tenantId, q.tenantId))
    return tbl(rows, q)
  }
  if (p === 'system/tenant/package/list') {
    const rows = packages.filter((x) => like(x.packageName, q.packageName) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'system/tenant/package/selectList') return ok(packages)
  if (p === 'system/tenant/package/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ packageId: number; status: string }>(options)
    const t = packages.find((x) => x.packageId === Number(b.packageId))
    if (t) t.status = b.status
    return ok(null)
  }
  if (p === 'system/tenant/package' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = packages.find((x) => x.packageId === Number(b.packageId))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/tenant/package' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof packages)[number]), packageId: nid(), createTime: now() }
    packages.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'tenant' && seg[2] === 'package' && seg.length === 4 && /^\d+$/.test(seg[3])) {
    const id = Number(seg[3])
    const t = packages.find((x) => x.packageId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = packages.findIndex((x) => x.packageId === Number(sid)); if (i >= 0) packages.splice(i, 1) }); return ok(null) }
  }
  if (p === 'system/tenant/changeStatus' && m === 'PUT') {
    const b = bodyOf<{ id: number; status: string }>(options)
    const t = tenants.find((x) => x.id === b.id)
    if (t) t.status = b.status
    return ok(null)
  }
  if (p === 'system/tenant' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = tenants.find((x) => x.id === Number(b.id))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/tenant' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof tenants)[number]), id: nid(), createTime: now() }
    tenants.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'tenant' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = tenants.find((x) => x.id === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = tenants.find((x) => x.id === Number(sid))
        if (t2?.tenantId === '000000') return fail('默认租户不允许删除') as unknown as T
      }
      return ok(null)
    }
  }

  /* 字典 */
  if (p === 'system/dict/type/list') {
    const rows = dictTypes.filter((x) => like(x.dictName, q.dictName) && like(x.dictType, q.dictType))
    return tbl(rows, q)
  }
  if (p === 'system/dict/type/refreshCache' && m === 'DELETE') return ok(null)
  if (p === 'system/dict/type/optionselect') return ok(dictTypes)
  if (p === 'system/dict/type' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = dictTypes.find((x) => x.dictId === Number(b.dictId))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/dict/type' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof dictTypes)[number]), dictId: nid(), createTime: now() }
    dictTypes.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'dict' && seg[2] === 'type' && seg.length === 4 && /^\d+$/.test(seg[3])) {
    const id = Number(seg[3])
    const t = dictTypes.find((x) => x.dictId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = dictTypes.findIndex((x) => x.dictId === Number(sid)); if (i >= 0) dictTypes.splice(i, 1) }); return ok(null) }
  }
  if (p === 'system/dict/data/list') {
    const rows = dictData.filter((x) => match(x.dictType, q.dictType) && like(x.dictLabel, q.dictLabel))
    return tbl(rows, q)
  }
  if (p === 'system/dict/data' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = dictData.find((x) => x.dictCode === Number(b.dictCode))
    if (t) Object.assign(t, b)
    return ok(t)
  }
  if (p === 'system/dict/data' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof dictData)[number]), dictCode: nid(), createTime: now() }
    dictData.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'dict' && seg[2] === 'data' && seg.length === 4 && /^\d+$/.test(seg[3])) {
    const id = Number(seg[3])
    const t = dictData.find((x) => x.dictCode === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b); return ok(t) }
    if (m === 'DELETE') { idsOf(p).forEach((sid) => { const i = dictData.findIndex((x) => x.dictCode === Number(sid)); if (i >= 0) dictData.splice(i, 1) }); return ok(null) }
  }

  /* 参数 */
  if (p === 'system/config/list') {
    const rows = configs.filter((x) => like(x.configName, q.configName) && like(x.configKey, q.configKey))
    return tbl(rows, q)
  }
  if (p.startsWith('system/config/configKey/')) {
    const key = decodeURIComponent(p.slice('system/config/configKey/'.length))
    const t = configs.find((x) => x.configKey === key)
    return ok(t?.configValue ?? '')
  }
  if (p === 'system/config/refreshCache' && m === 'DELETE') return ok(null)
  if (p === 'system/config' && m === 'PUT') {
    const b = bodyOf<Record<string, unknown>>(options)
    const t = configs.find((x) => x.configId === Number(b.configId))
    if (t) Object.assign(t, b, { updateTime: now() })
    return ok(t)
  }
  if (p === 'system/config' && m === 'POST') {
    const b = bodyOf<Record<string, unknown>>(options)
    const row = { ...(b as (typeof configs)[number]), configId: nid(), configType: 'N', createTime: now(), updateTime: now() }
    configs.push(row)
    return ok(row)
  }
  if (seg[0] === 'system' && seg[1] === 'config' && seg.length === 3 && /^\d+$/.test(seg[2])) {
    const id = Number(seg[2])
    const t = configs.find((x) => x.configId === id)
    if (m === 'GET') return ok(t ?? null)
    if (m === 'PUT') { const b = bodyOf<Record<string, unknown>>(options); if (t) Object.assign(t, b, { updateTime: now() }); return ok(t) }
    if (m === 'DELETE') {
      for (const sid of idsOf(p)) {
        const t2 = configs.find((x) => x.configId === Number(sid))
        if (t2 && (t2.configType === 'Y' || t2.configKey.startsWith('portal.'))) return fail('内置参数不允许删除') as unknown as T
      }
      return ok(null)
    }
  }

  /* 日志 */
  if (p === 'monitor/logininfor/list') {
    const rows = loginLogs.filter((x) => like(x.userName, q.userName) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'monitor/logininfor/clean' && m === 'DELETE') { loginLogs.splice(0, loginLogs.length); return ok(null) }
  if (p.startsWith('monitor/logininfor/unlock/')) return ok(null)
  if (seg[0] === 'monitor' && seg[1] === 'logininfor' && seg.length === 3 && m === 'DELETE') {
    idsOf(p).forEach((sid) => { const i = loginLogs.findIndex((x) => x.infoId === Number(sid)); if (i >= 0) loginLogs.splice(i, 1) })
    return ok(null)
  }
  if (p === 'monitor/operlog/list') {
    const rows = operLogs.filter((x) => like(x.title, q.title) && like(x.operName, q.operName) && match(x.status, q.status))
    return tbl(rows, q)
  }
  if (p === 'monitor/operlog/clean' && m === 'DELETE') { operLogs.splice(0, operLogs.length); return ok(null) }
  if (seg[0] === 'monitor' && seg[1] === 'operlog' && seg.length === 3 && m === 'DELETE') {
    idsOf(p).forEach((sid) => { const i = operLogs.findIndex((x) => x.operId === Number(sid)); if (i >= 0) operLogs.splice(i, 1) })
    return ok(null)
  }

  /* 演示数据重置 */
  if (p === 'portal/admin/demo/reset' && m === 'POST') {
    return ok({ resetAt: now(), counts: { categories: 8, agents: 26, sites: 44, articles: 12, courses: 6, toolbox: 128, users: 5, depts: 9, roles: 6, menus: 81, tenants: 3, packages: 3, providers: 3, models: 8, mcpTools: 4 } })
  }

  /* 导出类统一成功 */
  if (last === 'export' && m === 'POST') return ok(null)

  return fail(`Mock 未覆盖接口：${m} /${p}`) as unknown as T
}
