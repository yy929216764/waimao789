// QA-2 定点探针：判 TC-IT01(goBack) 与 TC-IT03(?q 空态) 两条红是产品缺陷还是我断言口径问题
const { chromium } = require('@playwright/test');

const BASES = ['http://192.168.31.114:5175', 'http://192.168.31.114:5173'];
const out = [];
const log = (s) => { out.push(s); console.log(s); };

(async () => {
  let base = null;
  for (const b of BASES) {
    try {
      const r = await fetch(b + '/');
      log(`probe ${b} / -> ${r.status}`);
      if (r.ok && !base) base = b;
    } catch (e) {
      log(`probe ${b} -> ERR ${String(e.message).slice(0, 60)}`);
    }
  }
  if (!base) { log('NO_BASE'); return; }
  log('USING_BASE=' + base);

  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  // ---- IT01 复现：history 语义 ----
  await page.goto(base + '/#/items');
  await page.waitForSelector('.ai-tool-tabs', { timeout: 20000 });
  const h1 = page.mainFrame().url();
  await page.getByRole('tab', { name: '工具箱' }).click();
  await page.waitForTimeout(800);
  const h2 = page.mainFrame().url();
  await page.goto(base + '/#/items?tab=toolbox');
  await page.waitForTimeout(800);
  const h3 = page.mainFrame().url();
  const sel3 = await page.locator('#items-tab-toolbox').getAttribute('aria-selected');
  await page.goBack();
  await page.waitForTimeout(2500);
  const h4 = page.mainFrame().url();
  const agents4 = await page.locator('#items-tab-agents').getAttribute('aria-selected');
  const panelL4 = await page.locator('[role="tabpanel"]').getAttribute('aria-labelledby');
  log(`IT01 steps: A=${h1}`);
  log(`           B(click)=${h2}`);
  log(`           C(goto same)=${h3} toolboxSelected=${sel3}`);
  log(`           D(after goBack)=${h4} agentsSelected=${agents4} panelLabel=${panelL4}`);
  log(`IT01 VERDICT: urlAfterBackHasToolbox=${/tab=toolbox/.test(h4)} -> ${/tab=toolbox/.test(h4) ? 'TEST_ARTIFACT(goto 同 URL 不入栈,goBack 回到同态)' : (agents4 === 'true' ? 'PASS_now' : 'PRODUCT_DESYNC(URL 已回 agents 但 aria 未同步)')}`);

  // 用「先进 toolbox 再点回 agents」的可控回退替代上一条
  await page.goto(base + '/#/items');
  await page.waitForSelector('.ai-tool-tabs');
  await page.getByRole('tab', { name: '工具箱' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('tab', { name: 'AI 智能体' }).click();
  await page.waitForTimeout(600);
  log('IT01b click-back url=' + page.mainFrame().url() + ' agentsSelected=' + (await page.locator('#items-tab-agents').getAttribute('aria-selected')));

  // ---- IT03 复现：?q= 直出 ----
  const reqs = [];
  page.on('request', (r) => { if (/portal\/public\/(agents|toolbox)/.test(r.url())) reqs.push(r.url()); });
  const respInfo = [];
  page.on('response', async (r) => {
    if (/portal\/public\/agents\?/.test(r.url())) {
      try { const j = await r.json(); respInfo.push({ url: r.url(), code: j.code, rows: (j.rows ?? j.data?.rows ?? []).length, total: j.total ?? j.data?.total }); } catch {}
    }
  });
  await page.goto(base + '/#/items?q=%E4%B8%8D%E5%AD%98%E5%9C%A8%E7%9A%84qa%E5%85%B3%E9%94%AE%E5%AD%97zzz');
  await page.waitForTimeout(4000);
  log('IT03 agents requests: ' + JSON.stringify(reqs, null, 0));
  log('IT03 resp info: ' + JSON.stringify(respInfo));
  const dom = await page.evaluate(() => {
    const pick = (sel) => document.querySelectorAll(sel).length;
    const panel = document.querySelector('[role="tabpanel"]');
    return {
      emptyState: pick('.empty-state'), skeleton: pick('.skeleton'), failState: pick('.fail-state'),
      toolGrid: pick('ul.tool-grid'), toolCards: pick('a.tool-card'),
      panelText: panel ? panel.innerText.replace(/\s+/g, ' ').slice(0, 160) : null,
      searchInputValue: document.querySelector('input[type="search"], .search-box input')?.value ?? null,
    };
  });
  log('IT03 dom=' + JSON.stringify(dom));
  const gridFirst = await page.locator('a.tool-card').first().getAttribute('href').catch(() => null);
  log('IT03 first card href=' + gridFirst + ' -> 若 ?q 生效则应为 0 卡 + .empty-state');
  log('IT03 VERDICT: ' + (dom.emptyState > 0 ? 'EMPTY_OK' : (dom.toolCards > 0 ? 'KEYWORD_NOT_APPLIED_ON_DIRECT_URL(直出 q 未生效,仍出全量 ' + dom.toolCards + ' 卡)' : 'RENDERED_NOTHING(既无卡也无空态)')));

  await browser.close();
})();
