import { test, expect, type Page } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';

/**
 * #/items 首轮覆盖（PM V3.47 第四条：黄飞鸿 `e9a4c13` 诚实自报的未验证面转陈圆圆）。
 * 靶：portal dev `192.168.31.114:5173` 已钉 `ba8647c`（含 `e9a4c13`），后端 183:6039=`bb1bbfb`（叶问 V3.47 只读直出取证 + 黄飞鸿逐项命中回执）。
 * 定位口径：15 个 ItemsView 锚点键尚未进契约（归叶问 v1.1.7）→ 本 spec 优先用 role/aria 与固定文案，
 *          类名仅在 `.card-grid`/`.empty-state`/`.fail-state` 这类契约既有键上使用，避免绑未登记名。
 * 全部零百炼真调；只有 IT-04 用 route 注入造接口异常。
 */

const PANEL = SEL.itemsPanel;

/**
 * 延后闸门（叶问 seq=193 §四.4，覆盖黄飞鸿 seq=190 与我上一版「留证不判绿」写法）：
 * `#/items` 首轮五条**整体暂缓**，等他 v1.1.10 重写 §2.6 并重钉现网后一次到位出数，
 * 不留任何「待修不判绿」的注记式读数。原因两条都已核实：
 *  ① 工具箱栅格原型是 3 列（`client.css:955`），现实现与 v1.1.7 §2.6 登记都是 4 列 → 按现锚点跑必出假绿；
 *  ② 智能体列数另有「`docs/02:112` 写三列 vs `client.css:216` 是 4 列」的文档冲突，待貂蝉裁。
 * 置 `QA_ITEMS_READY=1` 即解除（叶问重钉信号到达当轮）。
 */
test.beforeEach(async ({}, testInfo) => {
  test.skip(process.env.QA_ITEMS_READY !== '1', 'BLOCKED：等叶问 v1.1.10 重写 §2.6 + 重钉现网（seq=193 §四.4），本轮不输出注记式读数');
  testInfo.setTimeout(testInfo.timeout + 30_000);
});

async function openItems(page: Page, query = '') {
  await page.goto(`/#/items${query}`);
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 20_000 });
}

test('TC-IT01 Tab 切换为 router push：URL 与 tabpanel 的 aria-labelledby 同步 @P1 @items', async ({ page }) => {
  await openItems(page);
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(2);

  // 默认 agents 态
  await expect(page.locator('#items-tab-agents')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator(PANEL)).toHaveAttribute('aria-labelledby', 'items-tab-agents');
  await expect(page).toHaveURL(/#\/items/);

  await page.getByRole('tab', { name: TXT.itemsTabToolbox }).click();
  await expect(page).toHaveURL(/tab=toolbox/); // 黄飞鸿事实①：Tab 是路由态，不是组件内 state
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#items-tab-agents')).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator(PANEL)).toHaveAttribute('aria-labelledby', 'items-tab-toolbox');

  // 直接改 URL 也应进 toolbox（可分享可回退）
  await page.goto('/#/items?tab=toolbox');
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });

  await page.goBack();
  await expect(page.locator('#items-tab-agents')).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
});

test('TC-IT02 「加载更多」在 12 的整数倍边界不重复追加（行集去重 + 计数自洽） @P1 @items', async ({ page }) => {
  await openItems(page);
  const grid = page.locator(SEL.itemsCardGrid).first();
  await expect(grid).toBeVisible({ timeout: 20_000 });

  const hrefs = async () => grid.locator('a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  const first = await hrefs();
  test.info().annotations.push({ type: '首屏行数', description: String(first.length) });
  expect(first.length, 'pageSize 应为 12（契约 §3.13）').toBeLessThanOrEqual(12);

  const more = page.getByRole('button', { name: TXT.btnLoadMore });
  const canSeeMore = (await more.count()) > 0;
  if (!canSeeMore) {
    // 库态不足 12 条（赵飞燕 reset 窗口前后都会出现）→ 记 BLOCKED，不打红
    test.skip(true, `BLOCKED：现网智能体首屏仅 ${first.length} 条，无「加载更多」入口，边界不可证（等 reset 后计数窗口复跑）`);
    return;
  }

  await more.click();
  await expect
    .poll(
      async () => {
        const now = await hrefs();
        return now.length;
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(first.length);

  const second = await hrefs();
  const dup = second.filter((h, i) => second.indexOf(h) !== i);
  expect(dup, `第 12 条边界追加出现重复卡片：${JSON.stringify(dup.slice(0, 3))}`).toHaveLength(0);
  expect(second.length % 12 === 0 || (await page.getByRole('button', { name: TXT.btnLoadMore }).count()) === 0, '未到尾时应按整页追加').toBe(true);

  const foot = page.locator(SEL.footCount).first();
  await expect(foot).toBeVisible();
  const footText = (await foot.innerText()).trim();
  const m = /已加载\s*(\d+)\s*\/\s*(\d+)/.exec(footText);
  test.info().annotations.push({ type: '底部计数原文', description: footText });
  expect(m, `底部计数文案形态异常：「${footText}」`).not.toBeNull();
  expect(Number(m?.[1]), '「已加载」必须等于实际卡片数（不重复、不吞行）').toBe(second.length);
  expect(Number(m?.[2])).toBeGreaterThanOrEqual(second.length);
});

test('TC-IT03 筛选无结果 → 空态 + 「清空筛选」可回退；默认值不落 URL @P1 @items', async ({ page }) => {
  await openItems(page, '?q=%E4%B8%8D%E5%AD%98%E5%9C%A8%E7%9A%84qa%E5%85%B3%E9%94%AE%E5%AD%97zzz'); // 不存在的qa关键字zzz
  const empty = page.locator(SEL.emptyState).first();
  await expect(empty, '0 结果必须走 .empty-state 而非空白列表').toBeVisible({ timeout: 20_000 });
  await expect(empty).toContainText(TXT.msgItemsAgentEmpty);

  // 黄飞鸿事实②：sort=popular 是默认值，不得写进 URL
  await expect(page).not.toHaveURL(/sort=popular/);

  const clear = page.getByRole('button', { name: TXT.btnClearFilters });
  if ((await clear.count()) === 0) {
    test.info().annotations.push({ type: '观察', description: '仅关键词无结果时未给「清空筛选」——按实现该按钮只在有筛选器命中时出现，此处记录不判红' });
  } else {
    await clear.click();
    await expect(page.locator(SEL.emptyState)).toBeHidden({ timeout: 20_000 });
    await expect(page.locator(SEL.itemsCardGrid).first()).toBeVisible({ timeout: 20_000 });
  }
});

test('TC-IT04 facets 拉失败时工具箱列表仍可用（降级不阻断） @P1 @items', async ({ page }) => {
  await page.route('**/portal/public/toolbox/facets**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 500, msg: '注入：facets 不可用' }) }),
  );
  await openItems(page, '?tab=toolbox');
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });

  const grid = page.locator(SEL.itemsCardGrid).first();
  await expect(grid, 'facets 失败只该少掉筛选组，目录列表必须仍渲染').toBeVisible({ timeout: 25_000 });
  await expect(page.locator(SEL.failState)).toHaveCount(0);
  const cards = await grid.locator('a').count();
  test.info().annotations.push({ type: 'facets 异常下目录行数', description: String(cards) });
  expect(cards, 'facets 异常不得把列表打成 0 行').toBeGreaterThan(0);
});

test('TC-IT05 三断点栅格列数 4 → 2 → 1（实测 computed style，不用目测） @P1 @items @responsive', async ({ page }) => {
  await openItems(page);
  const grid = page.locator(SEL.itemsCardGrid).first();
  await expect(grid).toBeVisible({ timeout: 20_000 });

  const colsAt = async (w: number) => {
    await page.setViewportSize({ width: w, height: 900 });
    await grid.evaluate((el) => el.getBoundingClientRect()); // 触发重排
    return grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  };

  const c1280 = await colsAt(1280);
  const c768 = await colsAt(768);
  const c390 = await colsAt(390);
  test.info().annotations.push({ type: '栅格实测', description: `1280=${c1280} 列 / 768=${c768} 列 / 390=c${c390} 列（实码断点阈值 1080、640）` });

  expect(c1280, '1280 智能体列数：client.css:216 是 4 列、docs/02:112 写三列，口径冲突待貂蝉裁（叶问 seq=193 §三）').toBe(4);
  expect(c768, '768 应为 2 列（≤1080）').toBe(2);
  expect(c390, '390 应为 1 列（≤640）').toBe(1);

  // 移动断点不得产生横向溢出（G8 同口径）
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `390 断点横向溢出 ${overflow}px`).toBeLessThanOrEqual(0);
});

/**
 * TC-IT05b 工具箱 Tab 桌面列数（按**原型口径**验收：3 → 2 → 1）。
 * 依据：`client.css:955/.955→:1044→:1072`（黄飞鸿 seq=190 自查 + 叶问 seq=193 §一 逐字复核）。
 * 现实现与他 v1.1.7 §2.6 登记的 4 列**不作验收锚点**（叶问已自纠：「§2.6 列数结论自本条起作废」）——
 * 所以本例在 v1.1.10 重钉后按 3 列判，跑绿才算收口；本轮整体由 `QA_ITEMS_READY` 闸门挡住。
 */
test('TC-IT05b 工具箱栅格按原型 3→2→1 验收（现网 4 列属待修） @P1 @items', async ({ page }) => {
  await openItems(page, '?tab=toolbox');
  const grid = page.locator(SEL.itemsCardGrid).first();
  await expect(grid, '工具箱目录栅格必须渲染').toBeVisible({ timeout: 20_000 });

  const colsAt = async (w: number) => {
    await page.setViewportSize({ width: w, height: 900 });
    return grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  };

  const c1280 = await colsAt(1280);
  const c980 = await colsAt(900);
  const c640 = await colsAt(600);
  test.info().annotations.push({ type: '工具箱栅格实测', description: `1280=${c1280} / 900=${c980} / 600=${c640}` });

  expect(c1280, '原型 `.toolbox-grid` 桌面为 3 列（client.css:955）').toBe(3);
  expect(c980, '≤980 应为 2 列（client.css:1044）').toBe(2);
  expect(c640, '≤640 应为 1 列（client.css:1072）').toBe(1);
});
