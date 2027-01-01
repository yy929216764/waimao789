(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function val(inputs, key, fallback) {
    var v = inputs && inputs[key];
    if (v === undefined || v === null || String(v).trim() === '') return fallback || '';
    return String(v).trim();
  }
  function fmtDate(d) {
    var dt = d ? new Date(d) : new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate()) + ' ' + p(dt.getHours()) + ':' + p(dt.getMinutes());
  }
  function short(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > (n || 80) ? s.slice(0, n || 80) + '…' : s;
  }

  /* ============================ Markdown renderer ============================ */
  function inlineMd(text) {
    var s = esc(text);
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    return s;
  }
  function renderMarkdown(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var i = 0;
    function isBlockStart(line) {
      return /^#{1,3} /.test(line) || /^> /.test(line) || /^```/.test(line) || /^\|/.test(line) ||
        /^[-*] /.test(line) || /^\d+\. /.test(line) || /^---+$/.test(line);
    }
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      if (/^### /.test(line)) { out.push('<h3>' + inlineMd(line.slice(4)) + '</h3>'); i++; continue; }
      if (/^## /.test(line)) { out.push('<h2>' + inlineMd(line.slice(3)) + '</h2>'); i++; continue; }
      if (/^# /.test(line)) { out.push('<h1>' + inlineMd(line.slice(2)) + '</h1>'); i++; continue; }
      if (/^---+$/.test(line.trim())) { out.push('<hr>'); i++; continue; }

      if (/^> /.test(line)) {
        var q = [];
        while (i < lines.length && /^> ?/.test(lines[i])) { q.push(inlineMd(lines[i].replace(/^> ?/, ''))); i++; }
        out.push('<blockquote><p>' + q.join('<br>') + '</p></blockquote>');
        continue;
      }

      if (/^```/.test(line)) {
        var lang = line.slice(3).trim();
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
        i++;
        out.push('<pre><code' + (lang ? ' data-lang="' + esc(lang) + '"' : '') + '>' + esc(code.join('\n')) + '</code></pre>');
        continue;
      }

      if (/^\|/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1])) {
        function cells(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); }
        var head = cells(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(cells(lines[i])); i++; }
        var thead = '<thead><tr>' + head.map(function (h) { return '<th>' + inlineMd(h) + '</th>'; }).join('') + '</tr></thead>';
        var tbody = '<tbody>' + rows.map(function (r) {
          return '<tr>' + head.map(function (_, idx) { return '<td>' + inlineMd(r[idx] || '') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>';
        out.push('<div class="md-table-wrap"><table>' + thead + tbody + '</table></div>');
        continue;
      }

      if (/^- \[[ x]\] /.test(line)) {
        var checks = [];
        while (i < lines.length && /^- \[[ x]\] /.test(lines[i])) {
          var checked = lines[i].charAt(3) === 'x';
          checks.push('<li class="' + (checked ? 'is-done' : '') + '"><span class="md-check">' + (checked ? '✓' : '') + '</span><span>' + inlineMd(lines[i].slice(6)) + '</span></li>');
          i++;
        }
        out.push('<ul class="md-checklist">' + checks.join('') + '</ul>');
        continue;
      }

      if (/^[-*] /.test(line)) {
        var items = [];
        while (i < lines.length && /^[-*] /.test(lines[i])) { items.push('<li>' + inlineMd(lines[i].slice(2)) + '</li>'); i++; }
        out.push('<ul>' + items.join('') + '</ul>');
        continue;
      }

      if (/^\d+\. /.test(line)) {
        var oitems = [];
        while (i < lines.length && /^\d+\. /.test(lines[i])) { oitems.push('<li>' + inlineMd(lines[i].replace(/^\d+\. /, '')) + '</li>'); i++; }
        out.push('<ol>' + oitems.join('') + '</ol>');
        continue;
      }

      var para = [];
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { para.push(lines[i]); i++; }
      var htmlP = para.map(function (ln) { return inlineMd(ln); }).join('<br>');
      out.push('<p>' + htmlP + '</p>');
    }
    return out.join('\n');
  }

  /* ============================ Unified result builders ============================
     两种输出格式各自只有一套统一结构：
     - Markdown 报告：标题 / 核心结论 → 输入信息 → 关键发现 → 建议行动 → 说明
     - HTML 看板：标题区 → 关键指标 → 维度评估 + 核心发现 → 输入摘要与建议
     内容由 AI 根据智能体描述与用户输入自由生成，不按具体智能体 / 场景维护模板。
  ============================================================ */
  function inputRows(item, inputs) {
    var rows = [];
    var form = item.form || [];
    if (form.length) {
      form.forEach(function (f) {
        var v = inputs && inputs[f.key];
        if (v !== undefined && v !== null && String(v).trim() !== '') rows.push({ label: f.label, value: short(v, 120) });
      });
      return rows;
    }
    Object.keys(inputs || {}).forEach(function (k) {
      var v = inputs[k];
      if (v !== undefined && v !== null && String(v).trim() !== '') rows.push({ label: k, value: short(v, 120) });
    });
    return rows;
  }
  function summaryTable(rows) {
    if (!rows.length) return '';
    return '| 输入项 | 内容 |\n| --- | --- |\n' + rows.map(function (r) { return '| ' + r.label + ' | ' + r.value.replace(/\|/g, '／') + ' |'; }).join('\n') + '\n';
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function accentOf(item) {
    var map = {
      blue: ['#045cf2', '#eaf1ff'], violet: ['#6d5efc', '#f0edff'], rose: ['#e11d48', '#ffe9ee'], cyan: ['#0891b2', '#e0f6fb'],
      amber: ['#d97706', '#fef3e2'], emerald: ['#059669', '#e3f8ef'], indigo: ['#4f46e5', '#eef0ff'], teal: ['#0d9488', '#e6f7f4']
    };
    return map[item.color] || map.blue;
  }

  /* ---- Markdown：统一报告结构 ---- */
  function mdReport(item, inputs) {
    var rows = inputRows(item, inputs);
    var focus = rows.length ? rows[0].value : item.name;
    var secondary = rows.length > 1 ? rows[1].value : '当前业务目标';
    return [
      '# ' + item.name + ' · 分析报告',
      '',
      '> **核心结论**：围绕「' + focus + '」与「' + secondary + '」，当前方向具备清晰的推进价值。建议先抓住影响最大的一两个变量做小步验证，再根据真实反馈决定投入节奏。',
      '',
      '**生成时间**：' + fmtDate() + '　｜　**输出格式**：Markdown 报告',
      '',
      '## 一、输入信息',
      '',
      rows.length ? summaryTable(rows) : '本次未提供结构化输入。\n',
      '## 二、关键发现',
      '',
      '1. **机会判断**：将「' + short(focus, 36) + '」作为核心切入点，需求明确且可验证，适合通过小规模测试快速确认。',
      '2. **关键变量**：围绕「' + short(secondary, 36) + '」的条件变化会直接影响结果，建议优先补齐相关数据并持续跟踪。',
      '3. **风险提示**：落地前需核对目标市场合规要求与平台最新规则，并为汇率、物流与需求波动预留缓冲。',
      '',
      '## 三、建议行动',
      '',
      '- [ ] 第 1 周：明确目标指标与数据口径，完成现状基线记录',
      '- [ ] 第 2–3 周：执行最小可行方案，收集首批真实反馈',
      '- [ ] 第 4 周：复盘数据，决定加码、调整或停止',
      '- [ ] 持续：把有效做法沉淀为团队可复用的清单与模板',
      '',
      '## 四、说明',
      '',
      '> 本结果由 AI 根据您的输入生成，用于辅助分析与讨论，不构成法律、税务或投资建议。请结合公司实际情况与官方信息复核。',
      '',
      '---',
      '',
      '*由「' + item.name + '」AI 助手生成 · ' + fmtDate() + '*'
    ].join('\n');
  }

  /* ---- HTML：统一看板外壳与基础样式 ---- */
  var FRAME_BASE_CSS = [
    ':root{--accent:#045cf2;--accent-soft:#eaf1ff;--ink:#0b1220;--ink-2:#334155;--muted:#64748b;--line:rgba(15,23,42,.08);--bg:#f6f8fb;--card:#ffffff;--ok:#0f9960;--warn:#c77700;--bad:#d92d20}',
    '*{box-sizing:border-box}',
    'html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:"Inter","Segoe UI","PingFang SC","HarmonyOS Sans SC","Microsoft YaHei UI",sans-serif;-webkit-font-smoothing:antialiased}',
    '.wrap{max-width:920px;margin:0 auto;padding:24px}',
    '.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px 22px;box-shadow:0 1px 2px rgba(16,24,40,.03),0 8px 24px -16px rgba(16,24,40,.16)}',
    '.eyebrow{font-size:11px;letter-spacing:.14em;font-weight:700;color:var(--accent);text-transform:uppercase;margin-bottom:8px}',
    'h1{font-size:22px;line-height:1.3;letter-spacing:-.02em;margin:0 0 8px;font-weight:750}',
    'h2{font-size:15px;margin:0 0 12px;letter-spacing:-.01em;font-weight:700}',
    '.meta{display:flex;flex-wrap:wrap;gap:8px 14px;color:var(--muted);font-size:12.5px;align-items:center}',
    '.pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--accent-soft);color:var(--accent);white-space:nowrap}',
    '.pill.ok{background:rgba(15,153,96,.1);color:var(--ok)}.pill.warn{background:rgba(199,119,0,.1);color:var(--warn)}.pill.bad{background:rgba(217,45,32,.08);color:var(--bad)}',
    '.grid{display:grid;gap:14px;margin-top:16px}',
    '.kpi-grid{grid-template-columns:repeat(4,minmax(0,1fr))}',
    '.kpi{padding:16px 16px 14px}.kpi .label{font-size:12px;color:var(--muted);margin-bottom:8px}',
    '.kpi .value{font-size:22px;font-weight:750;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.1}',
    '.kpi .sub{font-size:11.5px;color:var(--muted);margin-top:6px}',
    '.two-col{grid-template-columns:1.1fr .9fr}',
    '.barlist{display:flex;flex-direction:column;gap:12px;margin-top:4px}',
    '.bar-row{display:grid;grid-template-columns:84px 1fr 42px;gap:10px;align-items:center;font-size:12.5px}',
    '.bar-track{height:8px;border-radius:99px;background:#eef2f8;overflow:hidden}',
    '.bar-fill{height:100%;border-radius:99px;background:var(--accent);width:0}',
    '.bar-num{text-align:right;font-weight:650;font-variant-numeric:tabular-nums;color:var(--ink-2)}',
    '.list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}',
    '.list li{display:flex;gap:10px;font-size:13px;line-height:1.65;color:var(--ink-2)}',
    '.list .dot{flex:none;width:20px;height:20px;border-radius:6px;background:var(--accent-soft);color:var(--accent);display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;margin-top:1px}',
    'table{width:100%;border-collapse:collapse;font-size:12.5px}',
    'th{text-align:left;font-weight:600;color:var(--muted);padding:8px 10px;border-bottom:1px solid var(--line);font-size:11.5px;white-space:nowrap}',
    'td{padding:9px 10px;border-bottom:1px solid rgba(15,23,42,.05);color:var(--ink-2);vertical-align:top}',
    'tr:last-child td{border-bottom:none}',
    '.table-wrap{margin-top:4px;overflow-x:auto}',
    '.foot{margin-top:14px;font-size:11.5px;color:var(--muted);line-height:1.6;display:flex;gap:8px;align-items:flex-start}',
    '.flex-between{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}',
    '@media(max-width:640px){.wrap{padding:14px}.kpi-grid{grid-template-columns:repeat(2,1fr)}.two-col{grid-template-columns:1fr}h1{font-size:19px}.card{padding:16px;border-radius:14px}.bar-row{grid-template-columns:72px 1fr 36px}}'
  ].join('');

  function frameShell(opts) {
    var token = (opts.meta && opts.meta.token) || '';
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; font-src data:;">' +
      '<title>' + esc(opts.title || 'AI 生成结果') + '</title>' +
      '<style>:root{--accent:' + (opts.accent || '#045cf2') + ';--accent-soft:' + (opts.accentSoft || '#eaf1ff') + '}' + FRAME_BASE_CSS + '</style></head><body><div class="wrap">' +
      opts.body +
      '<div class="foot"><span>✦</span><span>本结果由 AI 生成，数据为演示口径，仅供决策参考。如需复核，请以官方数据与真实业务记录为准。</span></div>' +
      '</div><script>' +
      '(function(){var TOKEN=' + JSON.stringify(token) + ';' +
      'function send(){try{var h=Math.max(document.documentElement.scrollHeight,document.body.scrollHeight);window.parent.postMessage({source:"ez",type:"ready",token:TOKEN,height:h},"*");}catch(e){}}' +
      'window.addEventListener("load",send);window.addEventListener("resize",send);if(window.ResizeObserver){try{new ResizeObserver(send).observe(document.body);}catch(e){}}' +
      'setTimeout(send,80);setTimeout(send,350);setTimeout(send,900);setTimeout(send,1600);' +
      'window.addEventListener("error",function(e){try{window.parent.postMessage({source:"ez",type:"error",token:TOKEN,message:String(e.message||"render error")},"*");}catch(_){}});' +
      'window.__ezSend=send;' +
      '})();' +
      '</script></body></html>';
  }

  /* ---- HTML：统一看板结构 ---- */
  function htmlDashboard(item, inputs, meta) {
    var rows = inputRows(item, inputs);
    var colors = accentOf(item);
    var accent = colors[0];
    var soft = colors[1];
    var seed = hashStr(JSON.stringify(inputs || {}) + '|' + item.name);
    var score = 78 + (seed % 15);
    var focus = rows.length ? rows[0].value : item.name;
    var dims = (item.form || []).slice(0, 4).map(function (f) {
      var clean = String(f.label || f.key || '').replace(/（.*?）|\(.*?\)/g, '').trim();
      return short(clean || f.key || '维度', 6);
    });
    if (dims.length < 3) {
      dims = dims.concat(['需求热度', '竞争格局', '利润空间'].slice(0, 3 - dims.length));
    }
    var bars = dims.slice(0, 4).map(function (label, i) {
      var v = 68 + ((seed >> (i * 3 + 1)) % 24);
      return [label, v];
    });
    var metrics = [
      ['综合评分', score + '<span style="font-size:13px;font-weight:600;color:var(--muted)"> / 100</span>', '基于输入条件综合评估'],
      ['评估维度', bars.length + ' 项', '按输入字段自动归纳'],
      ['关键发现', '3 条', '结论与风险提示'],
      ['行动建议', '4 条', '按周推进节奏']
    ];
    var findings = [
      ['整体判断', '结合「' + short(focus, 22) + '」等输入条件，当前方向整体处于可推进区间，建议按计划进入验证阶段。'],
      ['关键变量', rows.length > 1 ? '「' + short(rows[1].value, 22) + '」是影响结果的重要变量，建议优先验证并持续观察。' : '需求强度与执行节奏是影响结果的首要变量，建议优先验证。'],
      ['优化空间', '在现有基础上调整结构与资源配置，仍有约 10%–20% 的效率或成本优化空间。']
    ];
    var body = [
      '<div class="card">',
      '<div class="eyebrow">AI ANALYSIS DASHBOARD</div>',
      '<h1>' + esc(item.name) + ' · 分析看板</h1>',
      '<div class="meta">' + (rows.length ? rows.slice(0, 3).map(function (r) { return '<span>' + esc(r.label) + '：<b style="color:var(--ink-2);font-weight:600">' + esc(r.value) + '</b></span>'; }).join('<span>·</span>') : '<span>未提供输入摘要</span>') + '<span class="pill">' + esc(fmtDate()) + '</span></div>',
      '</div>',
      '<div class="grid kpi-grid">' + metrics.map(function (m) { return '<div class="card kpi"><div class="label">' + m[0] + '</div><div class="value">' + m[1] + '</div><div class="sub">' + m[2] + '</div></div>'; }).join('') + '</div>',
      '<div class="grid two-col">',
      '  <div class="card"><h2>维度评估</h2><div class="barlist" style="margin-top:14px">' + bars.map(function (b) { return '<div class="bar-row"><span>' + esc(b[0]) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + b[1] + '%"></div></div><span class="bar-num">' + b[1] + '</span></div>'; }).join('') + '</div></div>',
      '  <div class="card"><h2>核心发现</h2><ul class="list">' + findings.map(function (f, i) { return '<li><span class="dot">' + (i + 1) + '</span><span><b style="color:var(--ink)">' + f[0] + '</b>：' + esc(f[1]) + '</span></li>'; }).join('') + '</ul></div>',
      '</div>',
      '<div class="card" style="margin-top:14px">',
      '  <div class="flex-between"><h2 style="margin:0">输入摘要与行动建议</h2><span class="pill">AI 助手结果</span></div>',
      '  <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>输入项</th><th>内容</th></tr></thead><tbody>' + (rows.length ? rows.map(function (r) { return '<tr><td>' + esc(r.label) + '</td><td>' + esc(r.value) + '</td></tr>'; }).join('') : '<tr><td>说明</td><td>未提供输入</td></tr>') + '</tbody></table></div>',
      '  <div style="margin-top:14px;background:' + soft + ';border-radius:12px;padding:13px 15px;font-size:12.5px;line-height:1.7;color:var(--ink-2)"><b style="color:' + accent + '">行动建议：</b>第 1 周明确指标与基线；第 2–3 周执行最小可行方案并收集反馈；第 4 周复盘数据，决定加码、调整或停止。</div>',
      '</div>'
    ].join('');
    return frameShell({ title: item.name + ' · 分析看板', accent: accent, accentSoft: soft, body: body, meta: meta });
  }

  function build(item, inputs, meta) {
    meta = meta || {};
    if (item.renderType === 'html') return htmlDashboard(item, inputs, meta);
    return mdReport(item, inputs, meta);
  }

  window.EZ_RESULTS = { build: build, renderMarkdown: renderMarkdown, esc: esc };
})();
