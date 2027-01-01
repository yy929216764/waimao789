import { test, expect } from '@playwright/test';
import { ensureLoggedUpAccount } from '../../fixtures/accounts';
import { captureInvoke } from '../../fixtures/net';
import { SEL, STORAGE, TXT } from '../../fixtures/selectors';
import { SEED } from '../../fixtures/seed';
import { assertLedgerSum } from '../../helpers/assertions';

/** A11–A15：失败退回 / 超时 / 取消 / 幂等重放 / 账目一致。
 *  A11–A13 依赖 WP-06 Stub 可控延迟与故障注入开关（PM 拍板 #3，开关名待虚竹回报后填入 QA_STUB_* 变量） */

const stubReady = () => Boolean(process.env.QA_STUB_DELAY_EP);

test('TC-A11 失败退回闭环：error 帧→退款提示→扣退双流水 @P0 @blocking-on-stub', async ({ page }) => {
  test.skip(!stubReady(), '阻塞：待 WP-06 Stub 故障注入开关（@blocking-on-stub）');
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentPaidSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'fail');
  await page.evaluate(() => sessionStorage.setItem('qa-stub-mode', 'fail-model')); // 触发方式待虚竹定稿
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const { frames } = await cap.collect();
  const err = frames[frames.length - 1];
  expect(err.event).toBe('error');
  expect((err.data as { msg: string }).msg).toBe(TXT.msgRefundModel);
  expect((err.data as { refunded: boolean }).refunded).toBe(true);
  await expect(page.locator(SEL.refundNote)).toBeVisible();
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('调用扣减');
  await expect(page.locator('body')).toContainText('失败退回');
  await page.goto('/#/me/records');
  await expect(page.locator('body')).toContainText('失败');
});

test('TC-A12 超时自动退：转「超时已退」且无挂起（timeout dev 调小 5000ms 口径） @P1 @blocking-on-stub', async ({ page }) => {
  test.skip(!stubReady(), '阻塞：待 WP-06 Stub 可控延迟开关');
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentPaidSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'slow');
  await page.evaluate(() => sessionStorage.setItem('qa-stub-mode', 'delay'));
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const { frames } = await cap.collect(60_000).catch(() => ({ frames: [] }));
  const last = frames[frames.length - 1];
  if (last?.event === 'error') expect((last.data as { msg: string }).msg).toContain('超时');
  // 补偿任务 ≤1 分钟兜底置终态
  await page.goto('/#/me/records');
  await expect(page.locator('body').getByText(/超时已退|失败/)).toBeVisible({ timeout: 90_000 });
  await expect(page.locator(SEL.genSkeleton)).toHaveCount(0);
});

test('TC-A13 生成中取消：置失败并退回，重复取消被拒 @P1 @blocking-on-stub', async ({ page, request }) => {
  test.skip(!stubReady(), '阻塞：待 WP-06 Stub 可控延迟开关');
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentPaidSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const cap = captureInvoke(page, 'slow2');
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const { frames } = await cap.collect(20_000).catch(() => ({ frames: [] as { event: string; data: unknown }[] }));
  const meta = frames[0]?.event === 'meta' ? (frames[0].data as { invocationId: string }) : undefined;
  test.skip(!meta, '未捕获 meta，改用结果页取消按钮路径（落地后二选一）');
  const token = await page.evaluate((k) => localStorage.getItem(k) ?? '', STORAGE.token);
  const base = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';
  const cancel1 = await request.post(`${base}/portal/tool/invocations/${meta!.invocationId}/cancel`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const b1 = await cancel1.json().catch(() => ({}));
  expect(b1.code ?? 200, '首次取消应成功').toBe(200);
  const cancel2 = await request.post(`${base}/portal/tool/invocations/${meta!.invocationId}/cancel`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const b2 = await cancel2.json().catch(() => ({}));
  expect(b2.code, '重复取消 500 当前状态不可取消').toBe(500);
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('失败退回');
});

test('TC-A14 同 requestNo 重放不重复扣费（done.replayed=true） @P0', async ({ page }) => {
  test.skip(!process.env.QA_E2E_ALLOW_REPLAY, '需叶问 UI 提供同号重试入口（P3 口径）后启用');
  await ensureLoggedUpAccount(page);
  await page.goto(`#/item/${SEED.agentMdSlug}`);
  await page.getByRole('button', { name: /开始使用/ }).click();
  const first = captureInvoke(page, 'r1');
  await page.getByRole('button', { name: /开始使用|提交|生成/ }).last().click();
  const r1 = await first.collect();
  const requestNo = (r1.frames[0].data as { requestNo: string }).requestNo;
  const second = captureInvoke(page, 'r2');
  await page.evaluate((rn) => sessionStorage.setItem('qa-replay-requestNo', rn), requestNo);
  await page.getByRole('button', { name: /重试/ }).click();
  const r2 = await second.collect();
  const done = r2.frames[r2.frames.length - 1]?.data as { replayed?: boolean } | undefined;
  expect(done?.replayed, '重放应带 replayed=true').toBe(true);
  await page.goto('/#/me/points');
  await expect(page.locator('body')).not.toContainText('请求号已被使用');
});

test('TC-A15 个人中心三页账目一致 @P0', async ({ page }) => {
  await ensureLoggedUpAccount(page);
  // 新账号：注册赠送唯一一条 → 余额=赠送值；/me/records 行内空态
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('注册赠送');
  const pointsText = await page.locator('body').innerText();
  const gift = Number(pointsText.match(/注册赠送[^\d]*\+?(\d+)/)?.[1] ?? NaN);
  await page.goto('/#/me');
  const me = await page.locator('body').innerText();
  const balance = Number(me.match(/积分[^\d]*?(\d+)/)?.[1] ?? NaN);
  test.info().annotations.push({ type: 'note', description: '余额字段选择器待页面落地校准；解析失败则跳过数值断言' });
  if (Number.isFinite(gift) && Number.isFinite(balance)) assertLedgerSum([{ points: gift }], balance);
  await page.goto('/#/me/records');
  const recordsText = await page.locator('body').innerText();
  expect(recordsText, 'records 页渲染为空').not.toHaveLength(0); // 页面可达性仍为硬断言
  // PENDING_PAGES: emptyState @ /#/me/records（MeView 系列未落地）→ 本页暂缓；该键已随 NavsView(v1.1.2) 启用，代码不删
  if (process.env.QA_ASSERT_PENDING_PAGES === '1') {
    await expect(page.locator(SEL.emptyState).first()).toBeVisible({ timeout: 15_000 });
  } else {
    test.info().annotations.push({
      type: 'pending-assert',
      description: 'emptyState @ /#/me/records 在 PENDING_PAGES 内，暂缓；MeView 落地删该行或置 QA_ASSERT_PENDING_PAGES=1 恢复',
    });
  }
});
