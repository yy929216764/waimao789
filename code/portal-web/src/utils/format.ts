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