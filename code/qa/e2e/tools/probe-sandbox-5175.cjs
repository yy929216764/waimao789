// 定位 C01/C02 在 5175 上 iframe hidden 的原因：是桩没打上，还是渲染分支不同
const { chromium } = require('@playwright/test');
const BASE = process.argv[2] || 'http://192.168.31.114:5175';
const API = 'http://192.168.31.183:6039';
const dom = (id, content) => ({
  code: 200,
  data: {
    id, status: '1', agentId: 1, agentName: 'QA 关税速查', modelName: 'qwen-plus',
    resultContent: content, outputFormat: 'html', inputJson: '{}', costPoints: 0, costQuota: 1,
    refundFlag: 0, failReason: null, requestNo: 'qa-' + id, totalTokens: 120, durationMs: 3000,
    createTime: '2027-01-02 06:00:00',
  },
});
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('portal_token', 'qa-fake-token-for-sandbox-route');
    localStorage.setItem('portal_clientid', 'qa-e2e');
    localStorage.setItem('portal_user', JSON.stringify({ userId: '1', userName: 'qa', nickName: 'qa' }));
  });
  const page = await ctx.newPage();
  const hits = [];
  await page.route('**/portal/public/invocations/**', (r) => {
    hits.push(r.request().url());
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dom('900001', '<!doctype html><html><body><h1 id="t">QA</h1></body></html>')) });
  });
  await page.goto(BASE + '/');
  await page.waitForTimeout(1200);
  await page.goto(BASE + '/#/result/900001');
  await page.waitForTimeout(6000);
  console.log('BASE=' + BASE);
  console.log('stub hits=' + JSON.stringify(hits));
  console.log('body snippet=' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 260));
  console.log('iframe audit=' + JSON.stringify(await page.evaluate(() => {
    const f = [...document.querySelectorAll('iframe')].map((i) => {
      const r = i.getBoundingClientRect();
      return { sandbox: i.getAttribute('sandbox'), referrer: i.getAttribute('referrerpolicy'), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(i).display, parentCls: i.parentElement?.className ?? null };
    });
    return { n: f.length, f, fallback: document.querySelectorAll('.sandbox-fallback').length, gen: document.querySelectorAll('.gen-skeleton').length, fail: document.querySelectorAll('.fail-state').length };
  })));
  await browser.close();
})();
