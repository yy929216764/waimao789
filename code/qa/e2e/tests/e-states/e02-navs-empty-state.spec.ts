import { test, expect } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';
import { ensureServedAnchor } from '../../helpers/assertions';

/**
 * TC-E02 列表空态与自助退出（`#/navs`，靶已钉 develop=`ba8647c`，PM V3.47 ②）。
 * 依据：`test/selector-contract/portal-selectors.md` v1.1.6 §2.5（`catBar`/`msgNavEmptyTitle`）、`docs/ui/02` E-列表空态。
 * 真后端驱动，不用桩响应——同时覆盖种子数据与筛选链路；本文件零百炼真调。
 *
 * 两处「契约名 vs 现网实码」实测差（登记归叶问 v1.1.7，不静默改契约）：
 *  ① `catBar` 登记为 `nav[aria-label="场景分类"]`，实码是 `aside.filter-panel[aria-label="站点分类"]`（NavsView.vue:145）；
 *  ② 空态自助退出按钮 fixtures/契约文案记「清空筛选」，实码是「浏览全部站点」（NavsView.vue:190），
 *     「清空筛选」当前只在 ItemsView 成立（ItemsView.vue:375/466）。
 */

const navAnchorProbe = async (page: import('@playwright/test').Page) => {
  const stale = await ensureServedAnchor(page, 'NavsView', 'filter-panel');
  test.skip(Boolean(stale), `BLOCKED：${stale ?? ''}`);
};

test('TC-E02 导航筛选 0 条进空态，退出入口可回到完整列表 @P1', async ({ page }) => {
  await page.goto('/#/navs');
  await navAnchorProbe(page);
  await expect(page.locator(SEL.catBar).first()).toBeVisible({ timeout: 20_000 });

  // 用不可能命中的关键词触发筛选 0 条
  const input = page.locator(SEL.navsSearchInput);
  await expect(input).toBeVisible();
  await input.fill('zzz-qa-不存在的站点名-0000');
  await input.press('Enter');

  const empty = page.locator(SEL.emptyState).first();
  await expect(empty).toBeVisible({ timeout: 20_000 });
  await expect(empty, '空态标题须逐字命中契约文案').toContainText(TXT.msgNavEmptyTitle);
  // 关键词命中时空态提示要指向「换词/清空」，不得泛化为「运营整理中」
  await expect(empty).toContainText('换个关键词');

  // 自助退出入口：实码文案「浏览全部站点」（契约记「清空筛选」→ 两处都认，差异已登记）
  const exit = empty.getByRole('button', { name: /浏览全部站点|清空筛选/ });
  await expect(exit, '空态必须给出可自助退出的入口').toBeVisible();
  await expect(exit).toBeEnabled();
  await exit.click();
  await expect(page.locator(SEL.emptyState)).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('.nav-grid a, .nav-grid-wrap')).not.toHaveCount(0);
});

test('TC-E02b 无关键词时不得渲染空态（列表正常出数据） @P2', async ({ page }) => {
  await page.goto('/#/navs');
  await navAnchorProbe(page);
  await expect(page.locator(SEL.catBar).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SEL.emptyState)).toHaveCount(0);
  // R1-02 面包屑 + R1-01 三列栅格留证（计算样式，不用目测）
  await expect(page.locator(SEL.navsCrumbs).first(), 'NavsView 应保留面包屑导航（R1-02）').toBeVisible({ timeout: 15_000 });
  const cols = await page
    .locator('.nav-grid')
    .first()
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
    .catch(() => -1);
  test.info().annotations.push({ type: '站点网格列数', description: `${cols} 列（R1-01 要求 3 列）` });
});

// 601 停用分类由 TC-E03b 覆盖（e03-fail-states.spec.ts），此处不重复计例。
