import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';
import { ensureLoggedUpAccountApi } from '../../fixtures/accounts';
import { stubInvocation } from '../../fixtures/stub';

/**
 * C 域｜沙箱安全（PM V3.47 门禁：`03` §5.4 一期安全硬条目，main 前必须有可执行证据）。
 * 依据：`contracts/02-api-portal` §5.5、`docs/05` §6/§9、`test/selector-contract/portal-selectors.md` **v1.1.6**
 *      （`sandboxRoot`＝`iframe[sandbox]`，`SandboxFrame.vue:104–133`：逐字 `allow-scripts`、
 *        无 `allow-same-origin`、`referrerpolicy="no-referrer"`；降级态 `.sandbox-fallback` 于 `:106`）。
 *
 * 取证边界（必须写进报告）：
 *  - 身份经 **apiLogin 旁路注入**（PM V3.47 授权，conflicts §6）：只绕注册 UI，不绕沙箱本身。
 *    iframe 属性、CSP、postMessage 握手、SecurityError 探针、`.sandbox-fallback` 全部走真实渲染路径。
 *  - 结果对象由 `page.route` 打桩 → **零百炼真调、零扣费**；恶意样本 HTML 由 QA 注入，业务库里不存在该调用。
 *  - 账号在同一 worker 内复用（赵飞燕纪律：逐例建号会被注册限流 10 次/分钟打满）。
 */

const INV_ID = 'qa-sandbox-0001';
const INV_API = `**/portal/tool/invocations/${INV_ID}**`;

async function openResult(page: Page, request: APIRequestContext, content: string, outputFormat: '0' | '1' = '1') {
  await ensureLoggedUpAccountApi(page, request);
  await page.route(INV_API, stubInvocation(INV_ID, content, outputFormat));
  await page.goto(`/#/result/${INV_ID}`);
}

test('TC-C01 沙箱 iframe 属性精确断言（allow-scripts 且不含 allow-same-origin） @P0 @security', async ({ page, request }) => {
  await openResult(page, request, '<h1>QA 看板</h1>');
  const frame = page.locator(SEL.sandboxRoot).first();
  await expect(frame, '契约 v1.1.6：沙箱根即 iframe[sandbox]').toBeVisible({ timeout: 20_000 });

  const attrs = await frame.evaluate((el) => ({
    sandbox: el.getAttribute('sandbox'),
    referrer: el.getAttribute('referrerpolicy'),
    title: el.getAttribute('title'),
    src: el.getAttribute('src'),
    srcdocHead: (el.getAttribute('srcdoc') ?? '').slice(0, 600),
  }));

  expect(attrs.sandbox, 'sandbox 属性必须逐字等于 allow-scripts').toBe('allow-scripts');
  expect(attrs.sandbox ?? '', '不得放开 allow-same-origin（否则可读门户 Cookie）').not.toContain('allow-same-origin');
  expect(attrs.sandbox ?? '', '不得放开 allow-top-navigation').not.toContain('allow-top-navigation');
  expect(attrs.sandbox ?? '', '不得放开 allow-forms / allow-popups').not.toMatch(/allow-(forms|popups)/);
  expect(attrs.referrer, 'referrerpolicy 必须为 no-referrer').toBe('no-referrer');
  expect(attrs.title ?? '', '沙箱需可访问标题').toContain('沙箱');
  expect(attrs.src, '内容只走 srcdoc，不得挂真实 src 同源地址').toBeNull();
  expect(attrs.srcdocHead, 'srcdoc 必须注入 CSP 元指令').toContain("default-src 'none'");
  expect(attrs.srcdocHead).toContain("script-src 'unsafe-inline'");
  // 外壳容器（SandboxFrame.vue:104）与沙箱根是两个东西，逐字留证
  await expect(page.locator(SEL.sandboxShell)).toHaveCount(1);
});

test('TC-C02 沙箱内读门户 Cookie / 存储 / 父窗口 DOM 全部失败 @P0 @security', async ({ page, request }) => {
  const probe = `<script>(function(){
  var r = { cookieLen: -1, cookieErr: '', parentErr: '', lsErr: '', storageErr: '', topErr: '' };
  try { r.cookieLen = document.cookie.length; } catch (e) { r.cookieErr = String(e && e.name); }
  try { var d = window.parent.document; r.parentErr = d ? 'ACCESSIBLE' : 'NULL'; } catch (e) { r.parentErr = String(e && e.name); }
  try { var x = window.localStorage.length; r.lsErr = 'ACCESSIBLE(' + x + ')'; } catch (e) { r.lsErr = String(e && e.name); }
  try { var s = window.sessionStorage.length; r.storageErr = 'ACCESSIBLE(' + s + ')'; } catch (e) { r.storageErr = String(e && e.name); }
  try { r.topErr = window.top === window ? 'SAME' : 'CROSS'; } catch (e) { r.topErr = String(e && e.name); }
  parent.postMessage({ source: 'qa-probe', data: r }, '*');
})();<\/script>`;

  await page.addInitScript(() => {
    (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe = [];
    window.addEventListener('message', (ev: MessageEvent) => {
      const d = ev.data as { source?: string };
      if (d && d.source === 'qa-probe') (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe.push((d as { data: unknown }).data);
    });
  });

  await openResult(page, request, `<h1>探针</h1>${probe}`);
  await expect
    .poll(
      async () => {
        const arr = await page.evaluate(() => ((window as unknown as { __qaProbe?: Array<Record<string, unknown>> }).__qaProbe ?? []));
        return arr.length;
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);

  const got = (await page.evaluate(() => ((window as unknown as { __qaProbe: Array<Record<string, unknown>> }).__qaProbe ?? [])[0])) as Record<string, string | number>;
  test.info().annotations.push({ type: '探针原文', description: JSON.stringify(got) });
  // 口径修正（首轮我自己 harness 的错）：不透明源下 `document.cookie` 有两种合规表现——
  // 读到空串（len=0）或直接抛 SecurityError（len 停在初始 -1）。两者都算隔离成立，只认「读到非空」。
  const cookieBlocked = Number(got.cookieLen) === 0 || String(got.cookieErr).includes('SecurityError');
  expect(cookieBlocked, `门户 Cookie 读取未被隔离：${JSON.stringify(got)}`).toBe(true);
  expect(String(got.parentErr), '跨窗口访问父文档必须抛 SecurityError').toContain('SecurityError');
  expect(String(got.lsErr), '沙箱内 localStorage 必须不可访问').toContain('SecurityError');
  expect(String(got.storageErr), '沙箱内 sessionStorage 必须不可访问').toContain('SecurityError');
  // 门户侧功能不受影响：沙箱就绪后仍在正常渲染路径上
  await expect(page.locator(SEL.sandboxRoot).first()).toBeVisible();
});

test('TC-C03 srcdoc CSP 逐字断言 + 远程图 / 外链脚本被拦（内联仍可用） @P1 @security', async ({ page, request }) => {
  const outbound: string[] = [];
  page.on('request', (req) => {
    if (/example\.invalid/.test(req.url())) outbound.push(req.url());
  });

  const sample =
    '<h1>CSP 探针</h1>' +
    '<img src="https://example.invalid/qa-remote.png" alt="远程图" onerror="window.__imgBlocked=1">' +
    '<script src="https://example.invalid/qa-evil.js"><\/script>' +
    '<script>window.__inlineOk = 1;' +
    'setTimeout(function(){parent.postMessage({source:"qa-probe",data:{inline:window.__inlineOk||0,img:window.__imgBlocked||0}},"*");},300);<\/script>';

  await page.addInitScript(() => {
    (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe = [];
    window.addEventListener('message', (ev: MessageEvent) => {
      const d = ev.data as { source?: string };
      if (d && d.source === 'qa-probe') (window as unknown as { __qaProbe: Array<unknown> }).__qaProbe.push((d as { data: unknown }).data);
    });
  });

  await openResult(page, request, sample);
  const frame = page.locator(SEL.sandboxRoot).first();
  await expect(frame).toBeVisible({ timeout: 20_000 });

  const srcdoc = await frame.evaluate((el) => el.getAttribute('srcdoc') ?? '');
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(srcdoc)?.[1] ?? '';
  test.info().annotations.push({ type: 'CSP 实测', description: csp });
  // 契约 §5.5 / docs/05 §6 逐字口径
  expect(csp).toContain("default-src 'none'");
  expect(csp).toContain("style-src 'unsafe-inline'");
  expect(csp).toContain("script-src 'unsafe-inline'");
  expect(csp).toContain('img-src data:');
  expect(csp).toContain('font-src data:');
  expect(csp, '不得出现 allow-list 外的远程图放行').not.toMatch(/img-src[^;]*https:/);

  // 内联脚本按契约仍可运行（证明「拦的是远程，不是把沙箱跑死」）
  await expect
    .poll(
      async () => {
        const arr = await page.evaluate(() => ((window as unknown as { __qaProbe?: Array<Record<string, number>> }).__qaProbe ?? []));
        return Number(arr[0]?.inline ?? 0);
      },
      { timeout: 15_000 },
    )
    .toBe(1);
  expect(outbound, '远程图 / 远程脚本不得发出真实网络请求（CSP img-src/script-src 拦截）').toHaveLength(0);
  const probe = (await page.evaluate(() => ((window as unknown as { __qaProbe: Array<Record<string, number>> }).__qaProbe ?? [])[0])) as Record<string, number>;
  test.info().annotations.push({ type: 'CSP 探针', description: JSON.stringify(probe) });
  expect(Number(probe.img), '远程图应走到 onerror（被拦且破版由 alt 兜底）').toBe(1);
});

test('TC-C04 伪造 postMessage（错 token / 错 source）被忽略，不触发降级也不改高度 @P0 @security', async ({ page, request }) => {
  const forged = `<script>(function(){
  parent.postMessage({ source: 'ez', token: 'tk_forged', type: 'error', message: '伪造错误' }, '*');
  parent.postMessage({ source: 'ez', token: 'tk_forged', type: 'ready', height: 99999 }, '*');
  parent.postMessage({ source: 'evil', type: 'ready', height: 99999 }, '*');
})();<\/script>`;

  await openResult(page, request, `<h1>伪造握手</h1>${forged}`);
  const frame = page.locator(SEL.sandboxRoot).first();
  await expect(frame).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1_500); // 给伪造消息生效的机会

  await expect(page.locator(SEL.sandboxFallback), '伪造 error 不得把看板打成降级态').toHaveCount(0);
  const h = await frame.evaluate((el) => el.style.height);
  test.info().annotations.push({ type: 'iframe 高度', description: h });
  expect(h, '伪造 ready.height=99999 不得被采纳（合法握手按内容实测高）').not.toBe('20000px');
  expect(parseInt(h || '0', 10) || 0, '高度必须落在契约 clamp [360, 20000] 的低段').toBeLessThan(3000);
});

test('TC-C05 看板脚本异常降级 `.sandbox-fallback`，源码可查看、可要求重新生成 @P1', async ({ page, request }) => {
  await openResult(page, request, '<h1>会抛错</h1><script>undefinedFunctionCallForQA();<\/script>');
  const fallback = page.locator(SEL.sandboxFallback).first();
  await expect(fallback, '脚本错误必须走降级态而不是留白屏').toBeVisible({ timeout: 25_000 });
  await expect(fallback).toContainText('看板加载失败');
  await expect(fallback).toContainText('可查看源码或重新生成');

  // 契约 v1.1.6：源码按钮无专用类名，按 role+文案定位（SandboxFrame.vue:110–115）
  const actions = fallback.locator(SEL.sandboxFallbackActions);
  await expect(actions.getByRole('button', { name: '查看源码' })).toBeVisible();
  await actions.getByRole('button', { name: '查看源码' }).click();
  await expect(page.locator(SEL.sandboxSourceView), '源码容器 = <pre class="source-view">（:116）').toContainText('会抛错');
  await actions.getByRole('button', { name: '收起源码' }).click();
  await expect(page.locator(SEL.sandboxSourceView)).toHaveCount(0);

  const regen = actions.getByRole('button', { name: '重新生成' });
  await expect(regen, '降级态必须给出可点的重新生成出口').toBeEnabled();
});
