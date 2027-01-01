import { test, expect, type Page } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';
import { ensureLoggedUpAccount } from '../../fixtures/accounts';

/**
 * C 域｜沙箱安全四态首版（PM V3.39 门禁③：main 前必须有可执行证据）。
 * 依据：`contracts/02-api-portal` §5.5、`docs/05` §6/§9、`test/selector-contract` 的 `resultFrame` 行
 *      （`SandboxFrame.vue:127–128`：`sandbox="allow-scripts"` 不含 `allow-same-origin`、`referrerpolicy="no-referrer"`）。
 * 关键设计：结果对象由 `page.route` 打桩，**零百炼真调、零扣费**，探针 HTML 由 QA 注入而非等业务生成；
 *          账号在同一 worker 内复用（赵飞燕纪律：每例建号会被 10 次/分钟注册限流打满）。
 */

const INV_ID = 'qa-sandbox-0001';
const INV_API = `**/portal/tool/invocations/${INV_ID}**`;

let cached: { email: string; password: string } | null = null;

async function openResult(page: Page, content: string, outputFormat = '1') {
  if (!cached) cached = await ensureLoggedUpAccount(page);
  await page.route(INV_API, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: '操作成功',
        data: {
          invocationId: INV_ID,
          agentSlug: 'qa-sandbox-agent',
          agentName: 'QA 沙箱用例',
          status: '1',
          phase: 'done',
          outputFormat,
          content,
          inputValues: { 关键词: 'qa' },
          costPoints: 0,
          costQuota: 1,
          refunded: false,
          replayed: false,
          durationMs: 1200,
          createTime: '2027-01-02 05:00:00',
          finishTime: '2027-01-02 05:00:02',
          errorMsg: '',
        },
      }),
    }),
  );
  await page.goto(`/#/result/${INV_ID}`);
}

test('TC-C01 沙箱 iframe 属性精确断言（allow-scripts 且不含 allow-same-origin） @P0 @security', async ({ page }) => {
  await openResult(page, '<h1>QA 看板</h1>');
  const frame = page.locator(SEL.resultFrame).first();
  await expect(frame).toBeVisible({ timeout: 20_000 });

  const attrs = await frame.evaluate((el) => ({
    sandbox: el.getAttribute('sandbox'),
    referrer: el.getAttribute('referrerpolicy'),
    title: el.getAttribute('title'),
    srcdocHead: (el.getAttribute('srcdoc') ?? '').slice(0, 400),
  }));

  expect(attrs.sandbox, 'sandbox 属性必须逐字等于 allow-scripts').toBe('allow-scripts');
  expect(attrs.sandbox ?? '', '不得放开 allow-same-origin（否则可读门户 Cookie）').not.toContain('allow-same-origin');
  expect(attrs.referrer).toBe('no-referrer');
  expect(attrs.title ?? '').toContain('沙箱');
  expect(attrs.srcdocHead, 'srcdoc 必须注入 CSP 头').toContain("default-src 'none'");
  expect(attrs.srcdocHead).toContain("script-src 'unsafe-inline'");
});

test('TC-C02 沙箱内读门户 Cookie / 令牌 / 访问父窗口 DOM 全部失败 @P0 @security', async ({ page }) => {
  const probe = `<script>(function(){
  var r = { cookieLen: 0, cookieErr: '', parentErr: '', lsErr: '', storageErr: '' };
  try { r.cookieLen = document.cookie.length; } catch (e) { r.cookieErr = String(e && e.name); }
  try { var d = window.parent.document; r.parentErr = d ? 'ACCESSIBLE' : 'NULL'; } catch (e) { r.parentErr = String(e && e.name); }
  try { var x = window.localStorage.length; r.lsErr = 'ACCESSIBLE(' + x + ')'; } catch (e) { r.lsErr = String(e && e.name); }
  try { var s = window.sessionStorage.length; r.storageErr = 'ACCESSIBLE(' + s + ')'; } catch (e) { r.storageErr = String(e && e.name); }
  parent.postMessage({ source: 'qa-probe', data: r }, '*');
})();<\/script>`;

  const collected: Array<Record<string, unknown>> = [];
  await page.addInitScript(() => {
    (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe = [];
    window.addEventListener('message', (ev: MessageEvent) => {
      const d = ev.data as { source?: string };
      if (d && d.source === 'qa-probe') (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe.push((d as { data: unknown }).data);
    });
  });

  await openResult(page, `<h1>探针</h1>${probe}`);
  await expect
    .poll(async () => {
      const arr = await page.evaluate(() => ((window as unknown as { __qaProbe?: Array<Record<string, unknown>> }).__qaProbe ?? []));
      return arr.length;
    }, { timeout: 20_000 })
    .toBeGreaterThan(0);

  const got = (await page.evaluate(() => ((window as unknown as { __qaProbe: Array<Record<string, unknown>> }).__qaProbe ?? [])[0])) as Record<string, string | number>;
  expect(got.cookieLen, '沙箱内不得读到门户 Cookie').toBe(0);
  expect(String(got.parentErr), '跨窗口访问父文档必须抛 SecurityError').toContain('SecurityError');
  expect(String(got.lsErr), '沙箱内 localStorage 必须不可访问').toContain('SecurityError');
  expect(String(got.storageErr), '沙箱内 sessionStorage 必须不可访问').toContain('SecurityError');
});

test('TC-C05 看板脚本异常降级 `.sandbox-fallback`，且源码可查看、可要求重新生成 @P1', async ({ page }) => {
  let regenerateClicked = false;
  await openResult(page, '<h1>会抛错</h1><script>undefinedFunctionCallForQA();<\/script>');
  const fallback = page.locator(SEL.sandboxFallback).first();
  await expect(fallback, '脚本错误必须走降级态而不是留白屏').toBeVisible({ timeout: 25_000 });
  await expect(fallback).toContainText('看板加载失败');

  const sourceBtn = fallback.getByRole('button', { name: '查看源码' });
  await expect(sourceBtn).toBeVisible();
  await sourceBtn.click();
  await expect(page.locator(SEL.sandboxSourceView)).toContainText('会抛错');

  const regen = fallback.getByRole('button', { name: '重新生成' });
  await expect(regen).toBeEnabled();
  await regen.click().then(() => { regenerateClicked = true; });
  expect(regenerateClicked).toBe(true);
});
