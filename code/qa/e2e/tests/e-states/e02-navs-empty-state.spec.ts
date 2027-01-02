import { test, expect } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';
import { ensureServedAnchor } from '../../helpers/assertions';

/**
 * TC-E02 列表空态与自助退出（`#/navs`，靶已钉 develop=`ba8647c`，PM V3.47 ②）。
 * 依据：`test/selector-contract/portal-selectors.md` v1.1.6 §2.5（`catBar`/`msgNavEmptyTitle`）、`docs/ui/02` E-列表空态。
 * 真后端驱动，不用桩响应——同时覆盖种子数据与筛选链路；本文件零百炼真调。
 *
 * 两处「契约名 vs 现网实码」不符已由叶问 seq=218 裁定（**均判契约错、实码逐字对齐原型**），fixtures 已按裁定收敛单值：
 *  ① `catBar` ＝ `aside.filter-panel[aria-label="站点分类"]`（`app.js:1047` ↔ `NavsView.vue:145`），
 *     旧契约行 `nav[aria-label="场景分类"]` 作废——那是当年 fixture 先写错、登记时又拿 fixture 当校准源的双重倒推；
 *  ② NavsView 空态回退按钮**独立成键** `btnNavViewAll`＝「浏览全部站点」（`app.js:1061` ↔ `:190`），
 *     ~~「清空筛选」归 ItemsView 专用键（且原型是「清除全部筛选」，待黄飞鸿对齐）~~
 *     **【v4.4 更正】ItemsView 侧现名＝`btnItemsClearAll`「清除全部筛选」（`57ae199` 已对齐，本文件不涉它）；
 *     `btnClearFilters`「清空筛选」是契约**已废弃**键（v1.1.12 废弃 / v1.1.14 归零 / v1.1.16 §4 死键），fixtures 已删净。**
 *  另 P3 一条注记：~~同一按钮在原型 `app.js:1061` 是 `h3`、实码是 `h2`（文案逐字同），归 FE-1 随 M4 死值批收~~
 *     **【v4.4 结案】PR #47（`9c701d2`）已收：`NavsView.vue:187` 现为 `<h3>这个场景暂时还没有站点</h3>`，
 *     文案与层级同时改齐原型 → `TXT.msgNavEmptyTitle` 已同步改锚为新文；不断层级（`toContainText` 与标签无关），
 *     所以本用例只随文案换值，判式不动。层级归貂蝉 R1.3 截图签面。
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
  // v4.6.2 撤销这条（我 10:12 真跑打出的红，读现服务后定性为**我的断言过规格**，不是产品缺陷）：
  // `GET /src/pages/NavsView.vue` 现读——「换个关键词」**0 命中**，navs 只有一枚空态变体
  // （`h3`「这个场景暂时还没有站点」+ `p`「运营团队正在整理中，先看看其他场景吧。」+ `button.btn-ghost`「浏览全部站点」）
  // ⇒ 契约从未为「关键词命中 0」注册第二套文案，我拿"应该指向换词"当判点＝把 UX 期望写成了断言。
  // 观察项转登记（不判缺陷）：**筛选 0 条与场景本身空共用同一文案**，用户得不到"换词/清空"指引 ⇒ 归 UI/FE 裁量。
  await expect(page.locator(SEL.emptyState).first()).toContainText('运营团队正在整理中');

  // 叶问 seq=218 裁定 2：NavsView 空态回退键名单独成立＝「浏览全部站点」（app.js:1061 ↔ 实码 :190）
  const exit = empty.getByRole('button', { name: TXT.btnNavViewAll });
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
  // G5 判据（貂蝉 seq=283 §四）：navs 的 loading 容器 `:176 div.nav-grid` 与内容态同类名**同标签**，
  // 黄飞鸿那套 `ul.` 限定在这里用不上 → 必须先自证"被测栅格不是骨架"再读列数，否则骨架态也能读出 3 列（假绿）。
  const navGrid = page.locator('.nav-grid').first();
  await expect(navGrid.locator('.skeleton'), 'G5：读数前骨架必须已退场').toHaveCount(0, { timeout: 20_000 });
  await expect(navGrid.locator('> *'), 'G5：读数前栅格必须已有真实行').not.toHaveCount(0, { timeout: 20_000 });
  const cols = await navGrid
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
    .catch(() => -1);
  test.info().annotations.push({ type: '站点网格列数', description: `${cols} 列（R1-01 要求 3 列；G5 已先证非骨架）` });
});

// 601 停用分类由 TC-E03b 覆盖（e03-fail-states.spec.ts），此处不重复计例。
