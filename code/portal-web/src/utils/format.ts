/** 展示格式化工具 */

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(1)} 秒`
}

export function formatDateTime(text: string | null | undefined): string {
  return text && text.length > 0 ? text : '—'
}

/** 仅放行 http/https 外链（契约 docs/05 §6） */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null
  } catch {
    return null
  }
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : String(points)
}

/**
 * 课时计数徽标（DEF-RO-COURSE-01 叶问侧，PM seq=236 §五.5）：
 * N>0 →「N 课时/节」；N=0 →「暂无课时」——与详情 lessons=[] 回退大纲同口径，避免「N 节→空白」误导。
 * 计数口径以后端真实有效课时行数为准（一致性守卫归乔峰）。
 */
export function lessonBadge(count: number | null | undefined, unit = '课时'): string {
  return (count ?? 0) > 0 ? `${count} ${unit}` : '暂无课时'
}