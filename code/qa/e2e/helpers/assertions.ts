import { expect, type FrameLocator, type Locator, type Page } from '@playwright/test';
import { TXT } from '../fixtures/selectors';

/** 契约断言库：全部可观测、可复核（陈圆圆 WP-12） */

/** 令牌不进任何请求 URL（02 契约 §5.2 鉴权说明 / C09） */
export function assertNoTokenInUrls(urls: string[], token: string | undefined) {
  const bad = urls.filter(
    (u) => /access_token|authorization|Bearer/i.test(decodeURIComponent(u)) || (token && u.includes(token)),
  );
  expect(bad, `发现令牌出现在 URL：${bad.map((b) => b.split('?')[0]).join(', ')}`).toHaveLength(0);
}

/** 失败态 + 固定文案（02 契约 §1.3） */
export async function expectFailState(page: Page, msg: RegExp | string) {
  const fail = page.locator('.fail-state, .refund-note').first();
  await expect(fail).toBeVisible();
  await expect(page.locator('body')).toContainText(msg);
}

/** SSE 帧序断言：meta → content(≥1) → done|error，之后无事件（02 契约 §5.2） */
export function assertSseSequence(frames: { event: string }[]) {
  const names = frames.map((f) => f.event);
  expect(names[0], '首帧应为 meta').toBe('meta');
  expect(names, '应有 content 帧').toContain('content');
  const tail = names[names.length - 1];
  expect(['done', 'error'], '终帧必须 done/error').toContain(tail);
  const idxEnd = names.length - 1;
  expect(names.slice(0, idxEnd).filter((n) => n === 'done' || n === 'error'), '终帧后不得再有终帧').toHaveLength(0);
}

/** 沙箱 iframe 属性精确断言（docs/05 §6 / C01） */
export async function assertSandboxAttrs(frame: Locator) {
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
  await expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer');
}

export function frameOf(page: Page): FrameLocator {
  return page.frameLocator('iframe[sandbox="allow-scripts"]');
}

/** R.code 断言（接口响应 JSON） */
export function assertRCode(body: { code: number; msg?: string }, code: number, msg?: RegExp | string) {
  expect(body.code).toBe(code);
  if (msg !== undefined) expect(body.msg ?? '').toMatch(msg instanceof RegExp ? msg : new RegExp(msg));
}

/** 积分明细求和 = 当前余额（A15；rows.points 带符号整数） */
export function assertLedgerSum(rows: { points: number }[], balance: number) {
  const sum = rows.reduce((a, r) => a + Number(r.points), 0);
  expect(sum, '流水求和应等于余额').toBe(balance);
}

/** 固定文案常量透出（spec 内引用保证单一来源） */
export const FIXED = TXT;
