import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { SEL, STORAGE } from '../../fixtures/selectors';
import { portalIdentity } from '../../fixtures/accounts';

/**
 * TC-C09（全量 HAR 取证）——群主 seq=644 ③a 把「C09 全量 HAR」并入一期，PM seq=647 排在我的第二批同窗。
 * 我此前只做过**局部取证**（若干请求的 URL 断言），本例补的是「整条登录态浏览链路的**全量**抓包」：
 *   `#/items` 列表 → 详情 → `#/me` / `#/me/records` / `#/me/points` 全部走同一个 context，一份 HAR 连续覆盖。
 *
 * 判点（契约一手依据）：`portal-web/src/stores/auth.ts:52` 原话「请求头口径：Authorization: Bearer <token> ＋ clientid
 *   （src/api/http.ts 注入，**绝不放 URL**）」⇒ 本例证的是**这条设计承诺在真实链路上没有漏点**，不是单点抽查。
 *
 * ⚠ **红线 C6（凭据不进消息/仓库）我在这儿就撞上了一次，写法必须记住**：
 *   `contextOptions.recordHar` 导出的 HAR **会把 `Authorization: Bearer <活令牌>` 与 Cookie 原样写进文件**
 *   （Playwright 只支持 `omitContent` 去掉响应体，**没有"去掉请求头"这个开关**）。
 *   ⇒ 处理口径：原始 HAR **只落本机 gitignored 的 `artifacts/`（随 testInfo.outputPath 归当轮结果目录），
 *     永不作为附件投递、不贴路径以外的任何内容**；对外只投递**脱敏汇总件**（下面 `writeSummary` 产出的 JSON：
 *     只含 method / 去掉 query 的 url / status / 命中位段名，**不含任何头值、不含 query 值**），并给出原件的字节数与条数以自证覆盖面。
 *   ⇒ 这条是我自己用例的前置风险，不是产品缺陷；登记给全队：**任何人跑 HAR 取证都得先想清楚令牌在头里**。
 */
const TOKENISH = [/portal_token/i, /access_token/i, /authtoken/i, /(^|[?&])token=/i, /clientid=/i, /api_key/i];

/** 汇总件脱敏：只留「哪条请求、命中了什么位段」，绝不留头值与 query 值 */
function redactedEntry(url: string, method: string, status: number) {
  const [base, query = ''] = url.split('?');
  const hits = TOKENISH.filter((re) => re.test(query) || re.test(url)).map((re) => String(re));
  return { method, url: base, hasQuery: query.length > 0, hit: hits };
}

test('TC-C09b 登录态全链路 HAR：令牌/客户端标识不进任何请求 URL（全量，非抽查） @P1 @sandbox @security', async ({ browser, request }, testInfo) => {
  const harPath = testInfo.outputPath('c09-full.har');
  // `channel` 是 launch 期选项（由 config `use.channel` 生效），context 不接受——`browser` 夹具已按 114 系统 Edge 起好，
  // 这里只开 context，别再传一遍（tsc 抓到的真错：BrowserContextOptions 无 channel）
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    baseURL: process.env.QA_PORTAL_URL,
    // 真·全量：不设 urlfilter、不去响应体（响应体留在本机件里，不外投）
    recordHar: { path: harPath },
  });
  const page = await context.newPage();
  // 身份注入用 context.request ⇒ 与页面请求同一 context，HAR 才连续
  const s = await portalIdentity(page, context.request ?? request);
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));

  await page.goto('/#/items');
  await expect(page.locator(SEL.itemsPanel)).toBeVisible({ timeout: 20_000 });
  const firstCard = page.locator(`${SEL.toolGrid} ${SEL.toolCard}`).first();
  await expect(firstCard).toBeVisible({ timeout: 20_000 });
  await firstCard.click();
  await page.waitForURL(/#\/item\//, { timeout: 20_000 });
  await page.goto('/#/me');
  await expect(page.locator(SEL.authModal)).toHaveCount(0); // 已登录态不该被弹登录（会话被误清＝C09 的真缺陷形态）
  await page.goto('/#/me/records');
  await page.goto('/#/me/points');
  await page.waitForTimeout(1_200); // 让 ledger/quotas 的后续请求落地进 HAR
  await context.close(); // 关 context 才 flush HAR

  expect(existsSync(harPath), 'HAR 未生成（recordHar 未落盘），本例判点无从谈起').toBe(true);
  const harBuf = readFileSync(harPath);
  const raw = JSON.parse(harBuf.toString('utf8')) as { log?: { entries?: Array<{ request: { method: string; url: string; headers?: Array<{ name: string; value: string }> }; response?: { status?: number } }> } };
  const entries = raw?.log?.entries ?? [];
  expect(entries.length, 'HAR 条目为 0 ＝ 什么都没抓到，不得算"全量取证已过"').toBeGreaterThan(0);

  const portalApi = entries.filter((e) => /\/portal\/|\/auth\/portal\//.test(e.request.url));
  expect(portalApi.length, 'HAR 里没有任何门户接口请求 ⇒ 链路没被覆盖，不算全量').toBeGreaterThan(0);

  /**
   * 判点分两层——**键名撞上 ≠ 令牌泄漏**（v4.6.5 现网第一跑实测踩到的假红）：
   *   上一版把 `ws://192.168.31.114:5175/?token=…` 判成 offender，那是 **Vite HMR 自己的 websocket 协议令牌**
   *   （dev server 内部参数，与门户 `portal_token` 无关，值也不同）。所以：
   *   ① **键名正则只用于 HTTP(S) 请求**，`ws://`/`wss://` 单列计数并申报，不参与硬判（不参与＝不掩盖：真值匹配仍然覆盖它）；
   *   ② 全量层的硬判点改用**令牌真值子串匹配**（含 `client_id` 真值）——真值能命中任何形态的拼接，
   *      比键名猜测强，也不会被第三方同名参数误报。**真值只参与比较，绝不写进消息/注解/汇总件（红线 C6）**。
   */
  const isWs = (u: string) => /^wss?:\/\//i.test(u);
  const wsCount = entries.filter((e) => isWs(e.request.url)).length;
  const nameHits = entries
    .filter((e) => !isWs(e.request.url) && TOKENISH.some((re) => re.test(e.request.url)))
    .map((e) => ({ method: e.request.method, url: e.request.url.split('?')[0], hit: TOKENISH.filter((re) => re.test(e.request.url)).map(String) }));
  const valueHits = entries
    .filter((e) => (s.token && e.request.url.includes(s.token)) || (s.clientId && e.request.url.includes(s.clientId)))
    .map((e) => ({ method: e.request.method, url: e.request.url.split('?')[0] }));
  const summary = entries.map((e) => redactedEntry(e.request.url, e.request.method, Number(e.response?.status ?? 0)));
  // 令牌必须只在头里：请求头里存在 Authorization 且 URL 上零命中，才算这条承诺成立
  const withAuthHeader = entries.filter((e) => (e.request.headers ?? []).some((h) => h.name.toLowerCase() === 'authorization')).length;
  test.info().annotations.push({
    type: 'C09 全量 HAR 覆盖',
    description: `entries=${entries.length} 门户接口=${portalApi.length} 带 Authorization 头=${withAuthHeader} ws(HMR)=${wsCount} 键名命中(HTTP)=${nameHits.length} 真值命中(全量)=${valueHits.length} 原件=${harBuf.length} B`,
  });
  expect(valueHits, `门户令牌/client_id 真值出现在请求 URL 上：${JSON.stringify(valueHits.slice(0, 3))}`).toHaveLength(0);
  expect(nameHits, `HTTP 请求 URL 上出现令牌位段名（需逐条核值再定性）：${JSON.stringify(nameHits.slice(0, 3))}`).toHaveLength(0);
  expect(withAuthHeader, '门户接口请求头里一条 Authorization 都没有 ⇒ 注入没生效，本例是空跑').toBeGreaterThan(0);
  expect(errs, `链路抛未捕获异常：${errs.slice(0, 2).join(' | ')}`).toHaveLength(0);

  // 脱敏汇总件（可外投的那一枚）：不含头值、不含 query 值、不含令牌真值 —— 先写盘再 attach，顺序错了会抛「文件不存在」
  const summaryPath = testInfo.outputPath('c09-har-summary.json');
  writeFileSync(
    summaryPath,
    JSON.stringify(
      { generatedAt: new Date().toISOString(), storageKeys: Object.values(STORAGE), harBytes: harBuf.length, entries: entries.length, portalApiEntries: portalApi.length, withAuthHeader, wsEntries: wsCount, urlNameHits: nameHits, urlValueHits: valueHits, note: 'HAR 原件含 Authorization 头值，只留本机 gitignored artifacts/，不外投；本件为脱敏汇总（无头值/无 query 值/无令牌真值）', summary: summary.slice(0, 400) },
      null,
      2,
    ),
  );
  await testInfo.attach('c09-har-summary.json', { path: summaryPath, contentType: 'application/json' });
});
