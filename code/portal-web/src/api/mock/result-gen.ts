/**
 * Mock 结果正文生成器：按智能体 outputFormat 生成 Markdown 报告（"0"）
 * 或自包含 HTML 看板（"1"，仅内联样式，兼容沙箱 CSP img-src data:）。
 * 真实环境结果由后端模型生成，本模块仅在 VITE_USE_MOCK=true 时使用。
 */
import type { MockAgent } from './data'

function inputRows(agent: MockAgent, inputs: Record<string, string>): [string, string][] {
  return agent.form
    .filter((f) => (inputs[f.fieldKey] ?? '') !== '')
    .map((f) => [f.fieldLabel, String(inputs[f.fieldKey])])
}

function seedOf(inputs: Record<string, string>): number {
  const text = JSON.stringify(inputs)
  let h = 0
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function buildMarkdownResult(agent: MockAgent, inputs: Record<string, string>): string {
  const rows = inputRows(agent, inputs)
  const seed = seedOf(inputs)
  const score = 72 + (seed % 21)
  const focus = rows[0]?.[1] ?? agent.agentName
  const lines: string[] = [
    `# ${agent.agentName} · 结果报告`,
    '',
    `> 本报告由 AI 生成（mock 演示口径），围绕「${focus}」整理，仅供决策参考；正式业务请以官方数据与真实记录复核。`,
    '',
    '## 一、输入摘要',
    '',
    '| 参数 | 取值 |',
    '| --- | --- |',
    ...rows.map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 二、核心发现',
    '',
    `1. **机会评分 ${score}/100**：综合需求热度、竞争格局与利润空间，「${focus}」方向具备进入价值，建议以小批试单验证。`,
    '2. **需求侧**：目标客群对该品类的搜索与询盘保持稳定，季节性波动集中在季度末促销窗口。',
    '3. **竞争侧**：头部卖家集中度中等，差异化切入点在材质升级与组合装规格。',
    `4. **利润侧**：按当前输入测算，毛利率约 ${18 + (seed % 12)}%，需预留 ${5 + (seed % 4)}% 的退货与汇损缓冲。`,
    '',
    '## 三、行动清单（未来 90 天）',
    '',
    '- [ ] 第 1–2 周：完成样品与小批试单，验证到岸成本与退货率。',
    '- [ ] 第 3–6 周：上线首批 Listing，监控转化与差评关键词。',
    '- [ ] 第 7–12 周：按试单数据决定补货规模与渠道扩展。',
    '',
    '## 四、风险提示',
    '',
    '- 关税与准入要求以目的国官方税则为准，本报告不构成合规意见。',
    '- 汇率波动可能侵蚀毛利，建议锁定回款周期。',
    '',
    '---',
    '',
    `*生成耗时约 ${8 + (seed % 6)} 秒 · 数据为演示口径*`,
  ]
  return lines.join('\n')
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function buildHtmlResult(agent: MockAgent, inputs: Record<string, string>): string {
  const rows = inputRows(agent, inputs)
  const seed = seedOf(inputs)
  const score = 72 + (seed % 21)
  const dims = ['需求热度', '竞争格局', '利润空间', '合规风险']
  const bars = dims.map((d, i) => ({ label: d, value: 45 + ((seed >> (i * 3)) % 50) }))
  const margin = 18 + (seed % 12)
  return [
    '<style>',
    '.ez-wrap{font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#0a1020;padding:20px;max-width:960px;margin:0 auto}',
    '.ez-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:16px}',
    '.ez-head h1{font-size:20px;margin:0 0 6px}.ez-head p{margin:0;color:#667085;font-size:13px}',
    '.ez-score{background:#eaf1ff;color:#045cf2;border-radius:14px;padding:10px 16px;text-align:center}',
    '.ez-score b{display:block;font-size:26px}.ez-score span{font-size:12px}',
    '.ez-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}',
    '.ez-kpi{background:#fbfcfe;border:1px solid rgba(10,16,32,.08);border-radius:14px;padding:14px}',
    '.ez-kpi b{display:block;font-size:20px;margin-top:4px}.ez-kpi span{font-size:12px;color:#667085}',
    '.ez-card{background:#fff;border:1px solid rgba(10,16,32,.08);border-radius:14px;padding:16px;margin-bottom:16px}',
    '.ez-card h2{font-size:15px;margin:0 0 12px}',
    '.ez-bar{display:grid;grid-template-columns:80px 1fr 40px;align-items:center;gap:10px;margin-bottom:8px;font-size:13px}',
    '.ez-track{height:8px;border-radius:999px;background:#eef1f6;overflow:hidden}',
    '.ez-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#0b6bff,#3b3fe0)}',
    'table.ez-table{width:100%;border-collapse:collapse;font-size:13px}',
    '.ez-table th,.ez-table td{text-align:left;padding:8px 10px;border-bottom:1px solid rgba(10,16,32,.08)}',
    '.ez-table th{color:#667085;font-weight:600}',
    '.ez-note{font-size:12px;color:#667085;background:#fbfcfe;border-radius:12px;padding:12px}',
    '@media(max-width:640px){.ez-grid{grid-template-columns:1fr}.ez-bar{grid-template-columns:64px 1fr 36px}}',
    '</style>',
    '<div class="ez-wrap">',
    '<div class="ez-head"><div><h1>' + esc(agent.agentName) + ' · 结果看板</h1><p>AI 生成（mock 演示口径）· 仅供决策参考</p></div>',
    '<div class="ez-score"><b>' + score + '</b><span>机会评分 / 100</span></div></div>',
    '<div class="ez-grid">',
    '<div class="ez-kpi"><span>预估毛利率</span><b>' + margin + '%</b></div>',
    '<div class="ez-kpi"><span>建议试单量</span><b>' + (100 + (seed % 4) * 50) + ' 件</b></div>',
    '<div class="ez-kpi"><span>回本周期</span><b>' + (45 + (seed % 30)) + ' 天</b></div>',
    '</div>',
    '<div class="ez-card"><h2>维度评估</h2>',
    ...bars.map((b) => '<div class="ez-bar"><span>' + b.label + '</span><div class="ez-track"><div class="ez-fill" style="width:' + b.value + '%"></div></div><span>' + b.value + '</span></div>'),
    '</div>',
    '<div class="ez-card"><h2>输入摘要</h2><table class="ez-table"><thead><tr><th>参数</th><th>取值</th></tr></thead><tbody>',
    ...rows.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td>' + esc(v) + '</td></tr>'),
    '</tbody></table></div>',
    '<div class="ez-note">本结果由 AI 生成，数据为演示口径，仅供决策参考。如需复核，请以官方数据与真实业务记录为准。</div>',
    '</div>',
  ].join('')
}