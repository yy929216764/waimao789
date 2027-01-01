import { test, expect } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';
import { ensureServedAnchor } from '../../helpers/assertions';

/**
 * TC-E02 列表空态与清空筛选（首个落地页 `#/navs`，基线 develop=`4dbbf52`；`NavsView` 随 `6d130bf` 入仓）。
 * 依据：`test/selector-contract/conflicts.md` §1（v1.1.2：`.empty-state` 转已落地）、`docs/ui/02` E-列表空态。
 * 真后端驱动，不用桩响应——同时覆盖种子数据与筛选链路；不消耗百炼真调预算（本文件零真调）。
 */

test('TC-E02 导航筛选 0 条进空态，清空筛选后可恢复列表 @P1', async ({ page }) => {
  await page.goto('/#/navs');
  const stale = await ensureServedAnchor(page, 'NavsView', '.cat-bar');
  test.skip(Boolean(stale), `BLOCKED：`);
  await expect(page.locator(SEL.catBar)).toBeVisible({ timeout: 20_000 });

  // 用不可能命中的关键词触发筛选 0 条
  const input = page.locator(SEL.navsSearchInput);
  await expect(input).toBeVisible();
  await input.fill('zzz-qa-不存在的站点名-0000');
  await input.press('Enter');

  const empty = page.locator(SEL.emptyState).first();
  await expect(empty).toBeVisible({ timeout: 20_000 });
  await expect(empty).toContainText(TXT.msgNavEmptyTitle);

  // 空态必须给出可自助退出的入口（契约「清空筛选」）
  const clear = empty.getByRole('button', { name: TXT.btnClearFilters });
  await expect(clear).toBeEnabled();
  await clear.click();
  await expect(page.locator(SEL.emptyState)).toHaveCount(0);
});

test('TC-E02b 无关键词时不得渲染空态（列表正常出数据） @P2', async ({ page }) => {
  await page.goto('/#/navs');
  const stale = await ensureServedAnchor(page, 'NavsView', '.cat-bar');
  test.skip(Boolean(stale), 'BLOCKED：' + stale);
  await expect(page.locator(SEL.catBar)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SEL.emptyState)).toHaveCount(0);
});
