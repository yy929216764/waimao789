// [QA-2 v4.6 失效注记] 本探针属旧轨（R5 §三 已判不复跑）。其 `[role="tabpanel"] .search-box` 锚在现头命中恒 0
// ——搜索框自 765d4a2 起在 header > .page-head-row 内，是 tabpanel 的兄弟（黄飞鸿 seq=435 §一 / PM seq=448 §三）。
// 保留为历史仪器记录，不作在役判据；如需复跑，先把锚改成 .page-head-row .search-box 并量一次命中数。
const { chromium } = require('@playwright/test');
const BASE = 'http://192.168.31.114:5175';
const KW = '不存在的qa关键字zzz';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const reqs = [];
  page.on('request', (r) => { if (/portal\/public\/agents\?/.test(r.url())) reqs.push(r.url().split('/portal')[1]); });

  // 路径 P1：正常输入并提交（用户主路径）
  await page.goto(BASE + '/#/items');
  await page.waitForSelector('.ai-tool-tabs');
  reqs.length = 0;
  const box = page.locator('[role="tabpanel"] .search-box input').first();
  await box.fill(KW);
  await box.press('Enter');
  await page.waitForTimeout(3500);
  console.log('P1 url=' + page.mainFrame().url());
  console.log('P1 agents reqs=' + JSON.stringify(reqs));
  console.log('P1 dom=' + JSON.stringify(await page.evaluate(() => ({
    empty: document.querySelectorAll('.empty-state').length,
    cards: document.querySelectorAll('a.tool-card').length,
    clearBtn: [...document.querySelectorAll('button')].filter((b) => b.innerText.includes('清除全部筛选')).length,
    emptyText: document.querySelector('.empty-state')?.innerText.replace(/\s+/g, ' ').slice(0, 80) ?? null,
  }))));

  // 路径 P2：在 P1 结果上刷新（F5 语义）——分享/刷新是否保持同一结果
  reqs.length = 0;
  await page.reload();
  await page.waitForTimeout(3500);
  console.log('P2 after reload, url=' + page.mainFrame().url());
  console.log('P2 agents reqs=' + JSON.stringify(reqs));
  console.log('P2 dom=' + JSON.stringify(await page.evaluate(() => ({
    empty: document.querySelectorAll('.empty-state').length,
    cards: document.querySelectorAll('a.tool-card').length,
    inputVal: document.querySelector('[role="tabpanel"] .search-box input')?.value ?? null,
  }))));

  // 路径 P3：工具箱 Tab 的 q 直出是否同样丢参
  reqs.length = 0;
  await page.goto(BASE + '/#/items?tab=toolbox&q=' + encodeURIComponent(KW));
  await page.waitForTimeout(3500);
  console.log('P3 toolbox reqs=' + JSON.stringify(reqs.filter((r) => /toolbox/.test(r))));
  console.log('P3 dom=' + JSON.stringify(await page.evaluate(() => ({
    empty: document.querySelectorAll('.empty-state').length,
    cards: document.querySelectorAll('a.toolbox-card').length,
    inputVal: document.querySelectorAll('[role="tabpanel"] .search-box input')[1]?.value ?? document.querySelector('[role="tabpanel"] .search-box input')?.value ?? null,
  }))));
  await browser.close();
})();
