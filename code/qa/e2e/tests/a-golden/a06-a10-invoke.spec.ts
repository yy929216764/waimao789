import { test, expect } from '@playwright/test';
import { ensureLoggedUpAccount } from '../../fixtures/accounts';
import { captureInvoke, recordRequests } from '../../fixtures/net';
import { SEL } from '../../fixtures/selectors';
import { SEED } from '../../fixtures/seed';
import { assertSandboxAttrs, assertSseSequence, frameOf } from '../../helpers/assertions';

/** A06–A10：报价三态 / 计费顺序 / SSE 渲染 / 沙箱看板 / 断线兜底 */

test.beforeEach(async ({ page }) => {
  test.skip(!process.env.QA_MAIL_DOMAIN, '需 QA_MAIL_DOMAIN（本机 .env.local）');
});

/**
 * 真调预算门禁（2027-01-02 QA-2 自查缺陷 D-QA2-03）。
 * A07–A10 会打到 `custom_api` compatible-mode 真实网关，每笔消耗群主批准的 100 次额度（`docs/07` V3.28 ②、台账 `code/qa/bailian-realcall-ledger.md`）。
 * 本轮我用宽 grep（`TC-A0`）把它们一起拉起，实测三例均在发出 `POST /portal/tool/invoke` 之前/之时停住、**真调 0 次**——
 * 但「没烧到」是侥幸不是控制。此后必须显式 `QA2_RUN_LIVE_INVOKE=1` 且该轮已获 PM 逐轮批准方可执行；
 * A06 只读报价文案、不发 invoke，不受本门禁影响。
 */
function requireLiveInvokeBudget() {
  test.skip(process.env.QA2_RUN_LIVE_INVOKE !== '1', '真调受控窗口：需 QA2_RUN_LIVE_INVOKE=1（额度由 PM 逐轮批准并记台账）');
}

test('TC-A06 详情页报价 free|points|free_tool 三态 @P0', async ({ page }) => {
  await ensureLoggedUpAccount(page);
  for (const [slug, hint] of [
    [SEED.agentQuotaSlug, /免费额度/],
    [SEED.agentPaidSlug, /积分/],
    [SEED.agentFreeSlug, /免费/],
  ] as const) {
    await page.goto(`/#/item/${slug}`);
    await expect(page.locator('body')).toContainText(hint, { timeout: 15_000 });
  }
});

test('TC-A07 免费额度优先，用尽转扣积分（UI 可观测） @P0', async ({ page }) => {
  requireLiveInvokeBudget();
  await ensureLoggedUpAccount(page);
  await page.goto('/#/me');
  const pointsBefore = await page.locator('[class*="points"], .me-points').first().innerText();
  const invokeOnce = async () => {
    await page.goto(`#/item/${SEED.agentQuotaSlug}`);
    await page.getByRole('button', { name: /开始使用/ }).click();
    await expect(page).toHaveURL(/#\/result\//, { timeout: 150_000 });
  };
  await invokeOnce(); // 第 1 次：耗额度
  await page.goto('/#/me');
  await expect(page.locator('[class*="points"], .me-points').first()).toContainText(pointsBefore.trim());
  await invokeOnce(); // 第 2 次：扣积分
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('调用扣减');
});

test('TC-A08 Markdown 结果黄金链路 invoke→SSE→渲染→刷新一致 @P0 @smoke', async ({ page }) => {
  requireLiveInvokeBudget();
  const urls = recordRequests(page);
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentMdSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'md');
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const { request, frames } = await cap.collect();
  assertSseSequence(frames);
  const done = frames[frames.length - 1].data as { invocationId: string };
  // 请求头含 Bearer、令牌不在 URL
  expect(request.headers()['authorization'] ?? request.headers()['Authorization']).toMatch(/^Bearer /);
  expect(request.url()).not.toMatch(/access_token|Bearer/i);
  await expect(page).toHaveURL(new RegExp(`#\\/result\\/${done.invocationId}`));
  const html = await page.locator('.result-content, main').first().innerHTML();
  expect(html, 'Markdown 应渲染为白名单标签').toMatch(/<(h[1-6]|table|ul|ol|pre|blockquote|p)[\s>]/);
  // 刷新走 GET invocations/{id} 兜底，内容一致
  const before = await page.locator('.result-content, main').first().innerText();
  await page.reload();
  await expect(page.locator('.result-content, main').first()).toHaveText(before, { timeout: 30_000 });
});

test('TC-A09 HTML 看板：沙箱 iframe + 高度自适应 @P0', async ({ page }) => {
  requireLiveInvokeBudget();
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentHtmlSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'html');
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  await cap.collect();
  const frame = page.locator('iframe[sandbox]');
  await assertSandboxAttrs(frame);
  await expect(page.locator(SEL.sandboxLoading)).toHaveCount(0, { timeout: 60_000 }); // 握手完成消失
  // 高度自适应：iframe 高 ≈ 内容高，无双滚动条
  const fh = await frame.boundingBox().then((b) => b?.height ?? 0);
  const inner = await frameOf(page).locator('body').boundingBox().then((b) => b?.height ?? 0);
  expect(Math.abs(fh - inner), '沙箱高度应随内容握手调整').toBeLessThan(80);
});

test('TC-A10 SSE 断线后以 invocations/{id} 查询兜底，无重复扣费 @P1', async ({ page, context }) => {
  requireLiveInvokeBudget();
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentMdSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'x');
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const { frames } = await cap.collect();
  const done = frames.find((f) => f.event === 'done')?.data as { invocationId: string } | undefined;
  const meta = frames[0].data as { invocationId: string };
  const id = done?.invocationId ?? meta.invocationId;
  await context.setOffline(true);
  await page.goto(`#/result/${id}`);
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('body')).toContainText(done ? /内容|结果/ : /生成中/);
  await page.goto('/#/me/points');
  const invokeCount = await page.locator('text=调用扣减').count();
  expect(invokeCount, '断线重进不得新增扣减流水').toBeLessThanOrEqual(1);
});
