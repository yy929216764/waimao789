/**
 * Markdown 白名单渲染器（WP-09，契约 §6 / docs/ui/03 §5；RO-C01 v1.1 §9.3 媒体扩展）。
 * 零依赖；所有原始 HTML 一律转义，仅输出白名单标签：
 * h1–h6 / p / strong / em / del / code / pre / blockquote / ul / ol / li / table / thead / tbody / tr / th / td / hr / a / br。
 * 链接仅允许 http(s)，强制 target="_blank" rel="noopener noreferrer nofollow"。
 * v1.1 媒体白名单（契约 02 §9.3）：
 * - img：Markdown `![alt](url)` 或 HTML 写法，仅 https + host ∈ ossHosts ∪ allowedImageHosts（utils/media）；
 *   允许属性仅 src / alt / title；非法来源降级为纯文本，不生成可加载节点。
 * - video：仅 https + 本站 OSS 域名 + 扩展名 ∈ video.extensions；强制 controls playsinline preload="metadata"，
 *   其余属性（autoplay/loop/on 事件/style 等）一律不接受（出现即剥离）；非法来源降级为纯文本。
 * - 围栏代码块内的 `<img>/<video>` 字样不渲染为媒体（按原文转义）。
 */
import { safeImageUrl, safeVideoUrl } from './media'

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch])
}

/** 外链 scheme 校验：仅 http/https（契约 §6） */
export function safeLinkUrl(raw: string): string | null {
  const url = raw.trim()
  if (!/^https?:\/\//i.test(url)) return null
  return url
}

/* ---- 媒体标签清洗（§9.3：仅白名单属性，src 按域名/扩展名校验） ---- */

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const re = /([A-Za-z][A-Za-z0-9-]*)\s*=\s*("([^"]*)"|'([^']*)')/g
  let m = re.exec(raw)
  while (m) {
    attrs[m[1].toLowerCase()] = m[3] ?? m[4] ?? ''
    m = re.exec(raw)
  }
  return attrs
}

/** `<img>` → 安全 html；不通过返回 null（调用方降级纯文本） */
function sanitizeImgTag(tag: string): string | null {
  const attrs = parseAttrs(tag)
  const src = safeImageUrl(attrs.src)
  if (!src) return null
  let html = `<img src="${escapeHtml(src)}" loading="lazy"`
  if (attrs.alt !== undefined) html += ` alt="${escapeHtml(attrs.alt)}"`
  if (attrs.title) html += ` title="${escapeHtml(attrs.title)}"`
  html += '>'
  return html
}

/** `<video>…</video>`（含 source 子标签）→ 安全 html；不通过返回 null */
function sanitizeVideoSegment(segment: string): string | null {
  const open = /<video\b([^>]*)>/i.exec(segment)
  if (!open) return null
  const attrs = parseAttrs(open[1])
  let src = attrs.src
  if (!src) {
    // 从 <source> 子标签取第一个合法 src
    const sourceRe = /<source\b([^>]*)>/gi
    let m = sourceRe.exec(segment)
    while (m) {
      const candidate = safeVideoUrl(parseAttrs(m[1]).src)
      if (candidate) {
        src = candidate
        break
      }
      m = sourceRe.exec(segment)
    }
  }
  const safeSrc = safeVideoUrl(src)
  if (!safeSrc) return null
  const poster = safeImageUrl(attrs.poster)
  let html = `<video controls playsinline preload="metadata" src="${escapeHtml(safeSrc)}"`
  if (poster) html += ` poster="${escapeHtml(poster)}"`
  html += '></video>'
  return html
}

/** 行内媒体标记：代码段优先保护，其后 ![..](..) / <img> / <video>…</video> / [..](..) */
const INLINE_TOKEN_RE =
  /(`[^`]+`)|(!\[[^\]]*\]\([^)\s]+\))|(<video\b[^>]*>(?:(?!<\/video>)[\s\S])*?<\/video>)|(<img\b[^>]*\/?>)|(\[[^\]]*\]\([^)\s]+\))/

/** 行内格式：先按 code / 图片 / 媒体 / 链接切分，再对纯文本做强调与转义 */
function renderInline(raw: string): string {
  const tokens: string[] = []
  let rest = raw
  const pattern = new RegExp(INLINE_TOKEN_RE.source)
  let match = pattern.exec(rest)
  while (match !== null) {
    const index = match.index ?? 0
    tokens.push(renderText(rest.slice(0, index)))
    const token = match[0]
    if (token.startsWith('`')) {
      tokens.push(`<code>${escapeHtml(token.slice(1, -1))}</code>`)
    } else if (token.startsWith('![')) {
      const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(token)
      const src = imgMatch ? safeImageUrl(imgMatch[2]) : null
      tokens.push(
        src
          ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(imgMatch![1])}" loading="lazy">`
          : renderText(imgMatch ? imgMatch[1] : token),
      )
    } else if (token.startsWith('<video')) {
      const html = sanitizeVideoSegment(token)
      tokens.push(html ?? renderText(token))
    } else if (token.startsWith('<img')) {
      const html = sanitizeImgTag(token)
      tokens.push(html ?? renderText(token))
    } else {
      const linkMatch = /^\[([^\]]*)\]\(([^)\s]+)\)$/.exec(token)
      const label = linkMatch ? linkMatch[1] : token
      const href = linkMatch ? safeLinkUrl(linkMatch[2]) : null
      if (href) {
        tokens.push(
          `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer nofollow">${renderText(label)}</a>`,
        )
      } else {
        tokens.push(renderText(label))
      }
    }
    rest = rest.slice(index + token.length)
    match = pattern.exec(rest)
  }
  tokens.push(renderText(rest))
  return tokens.join('')
}

function renderText(raw: string): string {
  let out = escapeHtml(raw)
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  return out
}

interface ListItem {
  indent: number
  ordered: boolean
  text: string
}

function renderList(items: ListItem[]): string {
  let html = ''
  const stack: { ordered: boolean; indent: number }[] = []
  for (const item of items) {
    while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
      html += stack.pop()!.ordered ? '</ol>' : '</ul>'
      html += '</li>'
    }
    const top = stack[stack.length - 1]
    if (!top || item.indent > top.indent) {
      stack.push({ ordered: item.ordered, indent: item.indent })
      html += item.ordered ? '<ol>' : '<ul>'
    } else if (top.ordered !== item.ordered) {
      html += top.ordered ? '</ol>' : '</ul>'
      stack.pop()
      stack.push({ ordered: item.ordered, indent: item.indent })
      html += item.ordered ? '<ol>' : '<ul>'
    } else {
      html += '</li>'
    }
    html += `<li>${renderInline(item.text)}`
  }
  while (stack.length > 0) {
    html += '</li>'
    html += stack.pop()!.ordered ? '</ol>' : '</ul>'
  }
  return html
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

/** 独立成行的媒体块：整行仅 <video>…</video>（可跨行）或 <img>；返回消费行数与 html，未命中返回 null */
function consumeMediaBlock(lines: string[], start: number): { html: string; consumed: number } | null {
  const first = lines[start].trim()
  if (/^<video\b/i.test(first)) {
    if (!/<\/video>/i.test(first)) {
      // 跨行收集直到 </video>（含该行）；未闭合则收集到文末
      let j = start
      let closed = false
      const buf: string[] = []
      while (j < lines.length) {
        buf.push(lines[j])
        if (/<\/video>/i.test(lines[j])) {
          closed = true
          break
        }
        j += 1
      }
      const segment = buf.join('\n')
      const html = sanitizeVideoSegment(segment)
      return {
        html: html ? `<div class="md-media">${html}</div>` : `<p>${escapeHtml(segment)}</p>`,
        consumed: closed ? j - start + 1 : lines.length - start,
      }
    }
    const html = sanitizeVideoSegment(first)
    return { html: html ? `<div class="md-media">${html}</div>` : `<p>${escapeHtml(first)}</p>`, consumed: 1 }
  }
  if (/^<img\b/i.test(first)) {
    const html = sanitizeImgTag(first)
    return { html: html ? `<div class="md-media">${html}</div>` : `<p>${escapeHtml(first)}</p>`, consumed: 1 }
  }
  return null
}

/** 块级起始判定（段落聚合与媒体块起点共用） */
const BLOCK_START_RE = /^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+\.)\s|\s*(-{3,}|\*{3,}|_{3,})\s*$)/

export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const html: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim() === '') {
      i += 1
      continue
    }

    // 围栏代码块（内部字样不解析为媒体/链接）
    const fence = /^```/.exec(line.trim())
    if (fence) {
      const buf: string[] = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        buf.push(lines[i])
        i += 1
      }
      i += 1
      html.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`)
      continue
    }

    // 整行媒体块（v1.1 §9.3：独立 <video>/<img> 行）
    const media = consumeMediaBlock(lines, i)
    if (media) {
      html.push(media.html)
      i += media.consumed
      continue
    }

    // 标题
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`)
      i += 1
      continue
    }

    // 分隔线
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      html.push('<hr>')
      i += 1
      continue
    }

    // 引用块
    if (/^\s*>/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`)
      continue
    }

    // 表格：表头 + 分隔行
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const header = splitRow(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      let table = '<div class="md-table-wrap"><table><thead><tr>'
      for (const cell of header) table += `<th>${renderInline(cell)}</th>`
      table += '</tr></thead><tbody>'
      for (const row of rows) {
        table += '<tr>'
        for (let c = 0; c < header.length; c += 1) table += `<td>${renderInline(row[c] ?? '')}</td>`
        table += '</tr>'
      }
      table += '</tbody></table></div>'
      html.push(table)
      continue
    }

    // 列表（含缩进嵌套）
    const listMatch = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(line)
    if (listMatch) {
      const items: ListItem[] = []
      while (i < lines.length) {
        const m = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i])
        if (!m) break
        items.push({ indent: m[1].replace(/\t/g, '  ').length, ordered: /\d/.test(m[2]), text: m[3] })
        i += 1
      }
      html.push(renderList(items))
      continue
    }

    // 段落：连续非空且非块级起始行合并
    const buf: string[] = [line]
    i += 1
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !BLOCK_START_RE.test(lines[i]) &&
      !/^\s*<(video|img)\b/i.test(lines[i])
    ) {
      buf.push(lines[i])
      i += 1
    }
    html.push(`<p>${renderInline(buf.join('\n')).replace(/\n/g, '<br>')}</p>`)
  }

  return html.join('\n')
}
