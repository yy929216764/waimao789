/**
 * Markdown 白名单渲染器（WP-09，契约 §6 / docs/ui/03 §5）。
 * 零依赖；所有原始 HTML 一律转义，仅输出白名单标签：
 * h1–h6 / p / strong / em / del / code / pre / blockquote / ul / ol / li / table / thead / tbody / tr / th / td / hr / a / br。
 * 链接仅允许 http(s)，强制 target="_blank" rel="noopener noreferrer nofollow"；图片不渲染（防外链追踪）。
 */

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

/** 行内格式：先按 code / 链接切分，再对纯文本做强调与转义 */
function renderInline(raw: string): string {
  const tokens: string[] = []
  let rest = raw
  const pattern = /(`[^`]+`)|(\[[^\]]*\]\([^)\s]+\))/
  while (rest.length > 0) {
    const match = pattern.exec(rest)
    if (!match || match.index === undefined) {
      tokens.push(renderText(rest))
      break
    }
    tokens.push(renderText(rest.slice(0, match.index)))
    const token = match[0]
    if (token.startsWith('`')) {
      tokens.push(`<code>${escapeHtml(token.slice(1, -1))}</code>`)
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
    rest = rest.slice(match.index + token.length)
  }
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

    // 围栏代码块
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
      !/^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+\.)\s|\s*(-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[i])
    ) {
      buf.push(lines[i])
      i += 1
    }
    html.push(`<p>${renderInline(buf.join('\n')).replace(/\n/g, '<br>')}</p>`)
  }

  return html.join('\n')
}