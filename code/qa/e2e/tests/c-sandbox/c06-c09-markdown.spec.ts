import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';
import { ensureLoggedUpAccountApi } from '../../fixtures/accounts';
import { stubInvocation } from '../../fixtures/stub';

/**
 * C 域｜Markdown 渲染安全 + 令牌不入 URL（`docs/05` §6 Markdown 行 / 契约 `02-api-portal` §5.2、§5.5）。
 * 与 c01-c05 同一套桩：`outputFormat='0'` 走 `ResultView.vue:268` 的 `renderMarkdown` 白名单分支，
 * 恶意样本由 QA route 注入 → 零真调、零扣费、业务库无残留。
 * 身份经 **apiLogin 旁路注入**（PM V3.47 授权），不绕渲染路径。
 */

const INV_ID = 'qa-md-0002';
const INV_API = `**/portal/tool/invocations/${INV_ID}**`;

async function openMarkdown(page: Page, request: APIRequestContext, content: string) {
  await page.route(INV_API, stubInvocation(INV_ID, content, '0'));
  // 账号在 worker 内复用（注册限流纪律），走同一 apiLogin 旁路口径
  await ensureLoggedUpAccountApi(page, request);
  await page.goto(`/#/result/${INV_ID}`);
}

test('TC-C06 Markdown 原始 HTML / onerror / script 一律转义，无脚本执行 @P0 @security', async ({ page, request }) => {
  let dialogs = 0;
  page.on('dialog', async (d) => {
    dialogs += 1;
    await d.dismiss().catch(() => {});
  });
  await page.addInitScript(() => {
    (window as unknown as { __qaXss?: number }).__qaXss = 0;
  });

  const sample =
    '# 标题\n\n' +
    '<script>window.__qaXss = 1;alert("xss")</script>\n\n' +
    '<img src="https://example.invalid/x.png" onerror="window.__qaXss = 2">\n\n' +
    '<svg onload="window.__qaXss = 3"></svg>\n\n' +
    '正文 `code` 与 [链接](https://example.invalid/ok)\n';

  await openMarkdown(page, request, sample);
  const body = page.locator('.md-body').first();
  await expect(body, 'outputFormat=0 必须走 renderMarkdown 白名单分支').toBeVisible({ timeout: 20_000 });

  const html = await body.innerHTML();
  test.info().annotations.push({ type: '渲染 DOM 摘要', description: html.slice(0, 300) });
  // 口径修正（首轮我自己 harness 的错）：转义后 DOM **文本**里本来就会含字面 `onerror=` 字符串，
  // 用 innerHTML 正则判「危险属性未透传」必然假红。正确判据是元素级——不该存在任何被解析出的危险节点。
  await expect(body.locator('script'), 'script 必须被转义为文本，不得解析成元素').toHaveCount(0);
  await expect(body.locator('svg'), 'svg 不得被解析（onload 载体）').toHaveCount(0);
  await expect(body.locator('img'), '契约：Markdown 图片一律不渲染').toHaveCount(0);
  const liveAttrs = await body.evaluate((el) => Array.from(el.querySelectorAll('*')).some((n) => n.attributes.length > 0 && Array.from(n.attributes).some((a) => /^on/i.test(a.name))));
  expect(liveAttrs, '任何 on* 事件属性被解析进 DOM 即为 XSS 面').toBe(false);
  expect(html, '原始 script 标签不得进入 DOM（必须转义为文本）').not.toContain('<script');
  // 转义后应以可见文本形态保留（不静默丢弃用户内容）
  await expect(body).toContainText('<script>window.__qaXss = 1;alert("xss")</script>');

  await page.waitForTimeout(1_200);
  expect(dialogs, '任何 alert 触发即为 XSS 成立').toBe(0);
  expect(await page.evaluate(() => (window as unknown as { __qaXss?: number }).__qaXss ?? 0), '沙箱外全局标记不得被样本改写').toBe(0);
});

test('TC-C07 链接 scheme 白名单：仅 http(s) 成链且带 rel 加固，其余降级为纯文本 @P0 @security', async ({ page, request }) => {
  const sample =
    '[安全链接](https://example.invalid/ok)\n\n' +
    '[危险链接](javascript:alert(1))\n\n' +
    '[数据链接](data:text/html;base64,PHNjcmlwdD4=)\n\n' +
    '[协议链接](weixin://abc)\n';

  await openMarkdown(page, request, sample);
  const body = page.locator('.md-body').first();
  await expect(body).toBeVisible({ timeout: 20_000 });

  const anchors = body.locator('a');
  await expect(anchors, '四类链接只允许 http(s) 成链').toHaveCount(1);
  const ok = anchors.first();
  await expect(ok).toHaveAttribute('href', 'https://example.invalid/ok');
  await expect(ok).toHaveAttribute('target', '_blank');
  await expect(ok, '外链必须带 noopener noreferrer nofollow').toHaveAttribute('rel', 'noopener noreferrer nofollow');

  const html = await body.innerHTML();
  expect(html).not.toMatch(/href\s*=\s*["']javascript:/i);
  expect(html).not.toMatch(/href\s*=\s*["']data:/i);
  expect(html).not.toMatch(/href\s*=\s*["']weixin:/i);
  // 被拒链接的可见文案必须保留（不能把内容吃掉）
  await expect(body).toContainText('危险链接');
});

test('TC-C08 Markdown 图片一律不渲染（防外链追踪），破版由文本兜底 @P2', async ({ page, request }) => {
  const outbound: string[] = [];
  page.on('request', (req) => {
    if (/example\.invalid/.test(req.url())) outbound.push(req.url());
  });
  await openMarkdown(page, request, '![远程图](https://example.invalid/i.png)\n\n![](http://example.invalid/j.png)\n');
  const body = page.locator('.md-body').first();
  await expect(body).toBeVisible({ timeout: 20_000 });
  await expect(body.locator('img'), '契约：图片不渲染').toHaveCount(0);
  await expect(body, '图片 alt 文案仍需可见（不静默丢内容）').toContainText('远程图');
  expect(outbound, '不得为 Markdown 图片发出外站请求').toHaveLength(0);
});

test('TC-C09 结果页链路上令牌绝不进 URL（局部取证，A 域全量 HAR 待真调窗口） @P0 @security', async ({ page, request }) => {
  const urls: string[] = [];
  page.on('request', (req) => urls.push(req.url()));
  await openMarkdown(page, request, '# ok\n');
  await page.goto('/#/me');
  await page.waitForTimeout(800);

  const hit = urls.filter((u) => /access_token|Bearer|portal_token/i.test(u));
  test.info().annotations.push({ type: '请求条数', description: String(urls.length) });
  expect(hit, '任何请求 URL/查询串都不得携带令牌片段').toHaveLength(0);
});
