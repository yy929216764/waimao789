/** 后台展示格式化工具（标签、时间、积分、耗时） */

import type { FieldOption } from '../api/types'

export function fmtDateTime(value?: string | number | null): string {
  if (value === undefined || value === null || value === '') return '—'
  const text = String(value)
  return text.length > 19 ? text.slice(0, 19).replace('T', ' ') : text.replace('T', ' ')
}

export function fmtDate(value?: string | null): string {
  if (!value) return '—'
  return String(value).slice(0, 10)
}

export function fmtNumber(value?: number | string | null): string {
  if (value === undefined || value === null || value === '') return '0'
  const n = Number(value)
  return Number.isFinite(n) ? n.toLocaleString('zh-CN') : String(value)
}

export function fmtPoints(value?: number | string | null): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return '—'
  return `${n > 0 ? '+' : ''}${n}`
}

export function fmtDuration(ms?: number | null): string {
  if (ms === undefined || ms === null) return '—'
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)}s`
}

export function parseTags(value?: string[] | string | null): string[] {
  if (Array.isArray(value)) return value
  if (!value) return []
  return String(value)
    .split(/[,，]/)
    .map((x) => x.trim())
    .filter(Boolean)
}

/** select 候选项编辑器文本 → 契约 [{label,value}]（按 value 去重、保序） */
export function parseFieldOptions(value?: FieldOption[] | string[] | string | null): FieldOption[] {
  let texts: string[]
  if (Array.isArray(value)) {
    texts = value.map((x) => (typeof x === 'string' ? x : String((x as FieldOption)?.value ?? (x as FieldOption)?.label ?? '')))
  } else if (!value) {
    texts = []
  } else {
    texts = String(value).split(/[,，]/)
  }
  const seen = new Set<string>()
  const out: FieldOption[] = []
  for (const raw of texts) {
    const t = raw.trim()
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push({ label: t, value: t })
  }
  return out
}

/** 契约 [{label,value}] → 编辑器逗号文本（优先 value，缺省回落 label） */
export function fieldOptionsToText(options?: FieldOption[] | string[] | null): string {
  if (!Array.isArray(options)) return ''
  return options.map((o) => (typeof o === 'string' ? o : String(o?.value ?? o?.label ?? ''))).filter(Boolean).join('，')
}

/** 通用启用状态：0 正常 / 1 停用 */
export function statusText(value?: string | null, yes = '正常', no = '停用'): string {
  return value === '0' ? yes : value === '1' ? no : (value ?? '—')
}

export function statusTagType(value?: string | null): 'success' | 'info' | 'warning' | 'danger' {
  return value === '0' ? 'success' : value === '1' ? 'info' : 'warning'
}

/** 智能体发布状态：0 上架(在线) / 1 草稿 / 2 下架（portal_agent_ext.publish_status） */
export function publishStatusText(value?: string | number | null): string {
  const key = String(value ?? '')
  if (key === '0' || key === 'online') return '已上架'
  if (key === '1' || key === 'draft') return '草稿'
  if (key === '2' || key === 'offline') return '已下架'
  return key || '—'
}

export function publishStatusType(value?: string | number | null): 'success' | 'info' | 'warning' {
  const key = String(value ?? '')
  if (key === '0' || key === 'online') return 'success'
  if (key === '1' || key === 'draft') return 'warning'
  return 'info'
}

/** 输出格式：0 Markdown 报告 / 1 HTML 看板 */
export function outputFormatText(value?: string | null): string {
  if (value === undefined || value === null || value === '') return '—'
  const map: Record<string, string> = { '0': 'Markdown 报告', '1': 'HTML 看板', markdown: 'Markdown 报告', html: 'HTML 看板', json: 'JSON', text: '纯文本' }
  return map[String(value)] || String(value)
}

/** 调用状态：0 调用中 / 1 成功 / 2 失败 / 3 超时已退 */
export function invocationStatusText(status?: string | number | null, label?: string | null): string {
  if (label) return label
  const key = String(status ?? '')
  const map: Record<string, string> = { '0': '调用中', '1': '成功', '2': '失败', '3': '超时已退' }
  if (key === '') return '—'
  if (map[key]) return map[key]
  const legacy: Record<string, string> = { success: '成功', failed: '失败', timeout: '超时已退', running: '调用中', pending: '调用中' }
  return legacy[key] || key
}

export function invocationStatusType(status?: string | number | null): 'success' | 'danger' | 'warning' | 'info' {
  const key = String(status ?? '')
  if (key === '1' || key === 'success') return 'success'
  if (key === '2' || key === 'failed') return 'danger'
  if (key === '3' || key === 'timeout') return 'warning'
  return 'info'
}

export function changeTypeText(type?: string | null, label?: string | null): string {
  if (label) return label
  const map: Record<string, string> = {
    register_gift: '注册赠送',
    daily_gift: '每日登录赠送',
    consume: '调用消耗',
    refund: '调用失败退回',
    admin_adjust: '人工调整',
  }
  return type ? map[type] || type : '—'
}

export function menuTypeText(value?: string | null): string {
  return value === 'M' ? '目录' : value === 'C' ? '菜单' : value === 'F' ? '按钮' : (value ?? '—')
}

export function dataScopeText(value?: string | null): string {
  const map: Record<string, string> = { '1': '全部数据', '2': '自定数据', '3': '本部门数据', '4': '本部门及以下数据', '5': '仅本人数据' }
  return value ? map[value] || value : '—'
}

export function businessTypeText(value?: number | null): string {
  const map: Record<number, string> = { 0: '其他', 1: '新增', 2: '修改', 3: '删除', 4: '授权', 5: '导出', 6: '导入', 7: '强退', 8: '生成代码', 9: '清空数据' }
  return value === undefined || value === null ? '—' : map[value] || String(value)
}

/** 分类主题色映射（8 套固定色，docs/ui/01 §2） */
export const CATEGORY_CODES = [
  { value: 'market', label: '市场洞察' },
  { value: 'product', label: '选品与商品' },
  { value: 'marketing', label: '营销与内容' },
  { value: 'sales', label: '客户开发' },
  { value: 'logistics', label: '跨境物流' },
  { value: 'compliance', label: '合规与关务' },
  { value: 'store', label: '店铺运营' },
  { value: 'finance', label: '财务与核算' },
]

export const AGENT_CATEGORY_COLORS: Record<string, string> = {
  market: '#045cf2',
  product: '#6d5efc',
  marketing: '#dd3f7c',
  sales: '#0891b2',
  logistics: '#d97706',
  compliance: '#0f9960',
  store: '#4f46e5',
  finance: '#0d9488',
}

export const MODEL_CATEGORIES = [
  { value: 'chat', label: '对话' },
  { value: 'embedding', label: '向量' },
  { value: 'rerank', label: '重排序' },
  { value: 'image', label: '图像' },
  { value: 'video', label: '视频' },
  { value: 'tts', label: '语音' },
]

export function modelCategoryText(value?: string | null): string {
  return MODEL_CATEGORIES.find((x) => x.value === value)?.label || value || '—'
}

export function quotaTypeText(value?: string | null): string {
  const map: Record<string, string> = { '0': '每日额度', '1': '总量额度', '2': '不限', daily: '每日额度', total: '总量额度', none: '不限' }
  return value !== undefined && value !== null && value !== '' ? map[String(value)] || String(value) : '—'
}

export function levelText(value?: string | null): string {
  const map: Record<string, string> = { basic: '入门', intermediate: '进阶', advanced: '实战' }
  return value ? map[value] || value : '—'
}

/** 安全解析 MCP configJson */
export function safeJsonObject(text?: string | null): Record<string, unknown> {
  if (!text) return {}
  try {
    const obj = JSON.parse(text)
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? (obj as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** 0/1 标记字段兼容：出参可能为 boolean，入参/表单为 '0'/'1' 或布尔 */
export function flagTrue(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'Y'
}

/** 校验 http(s) URL */
export function isHttpUrl(value?: string | null): boolean {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
