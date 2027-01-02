// [QA-2 v4.6 失效注记] 本探针属旧轨（R5 §三 已判不复跑）。其 `[role="tabpanel"] .search-box` 锚在现头命中恒 0
// ——搜索框自 765d4a2 起在 header > .page-head-row 内，是 tabpanel 的兄弟（黄飞鸿 seq=435 §一 / PM seq=448 §三）。
// 保留为历史仪器记录，不作在役判据；如需复跑，先把锚改成 .page-head-row .search-box 并量一次命中数。
// 判别 DEF-ITEMS-01 机制：挂载后改 q 时，是"完全不重取"还是"带旧 q 重取"（黄飞鸿 seq=324 的第二种）
const { chromium } = require('@playwright/test');
const BASE = 'http://192.168.31.114:5175';
const enc = encodeURIComponent;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const seen = [];
  page.on('request', (r) => { if (/portal\/public\/agents\?/.test(r.url())) seen.push(r.url().split('?')[1]); });

  await page.goto(BASE + '/#/items');
  await page.waitForSelector('ul.tool-grid', { timeout: 20000 });

  // 先用正常提交路径把 q=A 写进 URL 与 keyword（这样"旧值"是非空的 A）
  const box = page.locator('[role="tabpanel"] .search-box input').first();
  await box.fill('关税');
  await box.press('Enter');
  await page.waitForTimeout(3000);
  console.log('阶段1（提交 q=关税）请求=', JSON.stringify(seen.splice(0)));

  // 再用 hash 改成 q=B：黄飞鸿预测会先发一条**带旧值 A** 的请求，随后 :295 才回填 B
  await page.evaluate((kw) => { location.hash = '#/items?q=' + encodeURIComponent(kw); }, '不存在的qa关键字zzz');
  await page.waitForTimeout(3500);
  console.log('阶段2（hash 改 q=B）请求=', JSON.stringify(seen.splice(0)));
  console.log('阶段2 URL=', page.mainFrame().url().split('#')[1]);
  console.log('阶段2 输入框=', await page.locator('[role="tabpanel"] .search-box input').first().inputValue());
  console.log('阶段2 卡片数=', await page.locator('ul.tool-grid > li > a.tool-card').count(),
    ' 空态数=', await page.locator('.empty-state').count());

  await browser.close();
})();
