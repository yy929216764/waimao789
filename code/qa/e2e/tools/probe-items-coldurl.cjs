// [QA-2 v4.6 失效注记] 本探针属旧轨（R5 §三 已判不复跑）。其 `[role="tabpanel"] .search-box` 锚在现头命中恒 0
// ——搜索框自 765d4a2 起在 header > .page-head-row 内，是 tabpanel 的兄弟（黄飞鸿 seq=435 §一 / PM seq=448 §三）。
// 保留为历史仪器记录，不作在役判据；如需复跑，先把锚改成 .page-head-row .search-box 并量一次命中数。
const { chromium } = require('@playwright/test');
const BASE = 'http://192.168.31.114:5175';
const KW = '%E4%B8%8D%E5%AD%98%E5%9C%A8%E7%9A%84qa%E5%85%B3%E9%94%AE%E5%AD%97zzz';
const cases = [
  ['A 冷启动 /#/items?q=KW（无 tab）', '/#/items?q=' + KW],
  ['B 冷启动 /#/items?tab=agents&q=KW', '/#/items?tab=agents&q=' + KW],
  ['C 冷启动 /#/items?tab=toolbox&q=KW', '/#/items?tab=toolbox&q=' + KW],
  ['D 冷启动 /#/items?cost=points（另一筛选键）', '/#/items?cost=points'],
  ['E 冷启动 /#/items?cat=<码>（分类键）', '/#/items?cat=logistics'],
  ['F 冷启动 /#/items?q=KW&tab=toolbox 反序', '/#/items?q=' + KW + '&tab=toolbox'],
];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  for (const [name, path] of cases) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const reqs = [];
    page.on('request', (r) => { if (/portal\/public\/(agents|toolbox)\?/.test(r.url())) reqs.push(r.url().split('?')[1]); });
    await page.goto(BASE + path);
    await page.waitForTimeout(4000);
    const dom = await page.evaluate(() => ({
      agentCards: document.querySelectorAll('a.tool-card').length,
      toolCards: document.querySelectorAll('a.toolbox-card').length,
      empty: document.querySelectorAll('.empty-state').length,
      chipOn: [...document.querySelectorAll('.chip.on')].map((e) => e.innerText.trim()).join('|'),
      input: [...document.querySelectorAll('[role="tabpanel"] .search-box input')].map((i) => i.value).join('|'),
    }));
    const url = page.mainFrame().url().replace(BASE, '');
    console.log(name);
    console.log('   url=' + url);
    console.log('   reqs=' + JSON.stringify(reqs));
    console.log('   dom=' + JSON.stringify(dom));
    const expectQ = /q=/.test(path);
    const sentQ = reqs.some((r) => /(^|&)q=/.test(r));
    if (expectQ) console.log('   >>> ' + (sentQ ? 'q 已带上 ✓' : 'q 未带上 ✗'));
    const expCost = /cost=points/.test(path);
    if (expCost) console.log('   >>> cost 筛选 ' + (reqs.some((r) => /(^|&)cost=/.test(r)) ? '已带上 ✓' : '未带上 ✗') + ' / 选中态 chip=' + (dom.chipOn || '无'));
    const expCat = /cat=/.test(path);
    if (expCat) console.log('   >>> cat 筛选 ' + (reqs.some((r) => /(^|&)cat=/.test(r)) ? '已带上 ✓' : '未带上 ✗') + ' / 选中态 chip=' + (dom.chipOn || '无'));
    await ctx.close();
  }
  await browser.close();
})();
