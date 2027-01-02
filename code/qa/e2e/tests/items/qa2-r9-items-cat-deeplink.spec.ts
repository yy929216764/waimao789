import { test, expect, type Page } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';

/**
 * `#/items` 分类深链与面包屑回归锁（QA-2 第九笔，新增文件、不改既有 spec）。
 *
 * 依据（一手取证，测量时刻 2027-01-01T23:33:08Z / 23:35:16Z）：
 * - 叶问 PR #47（`591b4c6`，合并点 `d75d636`）把 `ItemDetailView.vue:45` 的分类级链接从
 *   `/items?category=<code>` 改成 `/items?cat=<code>`——错配点在 `ItemsView.vue:53` 读的是 `route.query.cat`，
 *   修复前深链**静默丢筛选**（貂蝉 v1.7 与叶问自查都未抓到，属新发现）。
 * - 我当时的双向实测：`/#/items` 12 张 → `?cat=market` **3 张**（chip 高亮「市场洞察」、foot「已加载 3 / 3」）、
 *   `?cat=compliance` 同样 12→3；而**旧键 `?category=market` 仍 12 张且 chip 停在「全部分类」**＝反证成立。
 * - 面包屑：四路由（contents/courses/search/navs）在 PR #47 树上 `nav[aria-label="面包屑"]`=1、`.crumbs`=1、
 *   单数 `.crumb`=0；items 两支的面包屑在黄飞鸿 PR #45（`e0b49c9`，合并点 `20fb8f5`）。两笔现已同进 develop 现头。
 *
 * 写法红线（PM V3.76 / V3.79 口径）：
 * - **不写死行数常量**——`DEF-PGB-01` 未修前资讯侧带宽可漂；这里全部用「过滤后 < 未过滤」的相对判据 + 文案形态。
 * - 面包屑只按单值锚 `.crumbs` 与 aria 口径（PM V3.79 ④.1 已放开单值类名锚）。
 *
 * **v4.5 换轨（叶问 v1.1.13 `ae9a734`，items 基线红线第三代 ≥`e352f8c`）**：本文件三处旧轨锚点已迁——
 * ① `.chip` → `.filter-group:first-of-type a.filter-opt`；② `.chip.on/.active` → `a.filter-opt.active`（且必须 scope 到组内）；
 * ③ 头部「chip 高亮」的取证叙述保留为**旧轨历史事实**（readmark 2027-01-01T23:33Z），不代表现头形态。
 * 现头一手：`ItemsView.vue:461-476`（场景组）/`:471`（`active` 绑定）/`:543`（`div.tool-grid[role="list"]`）/
 * `:961`（3 列）/`:1315`（≤980→2）/`:1320`（≤768→1）/`:1327`（≤640→1）。
 */

const CARDS = '.tool-card';

/**
 * 读数前置：等**数据到达**再计数。
 * 我第一版只等 `[role="tabpanel"]` 可见就取 `.tool-card`，实测把「未过滤」读成 **0**（面板先渲染、列表后到），
 * 于是一条正常的反证被判成「键名分叉」——属我自己的仪器缺陷（与 PM V3.79「断言点位须判可达路径」同族）。
 */
async function settle(page: Page) {
  await page.waitForTimeout(1_500);
  await expect(page.locator(SEL.skeleton), '列表骨架应先消失再取数').toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1_500);
}

/** 取一个真实存在的分类码：从当前页的筛选项里拿，不硬编码（种子改名不会把用例打红）。
 *  **v4.5 换轨**：叶问 v1.1.13 把筛选位从 `.chip` 改成原型同壳左栏 `a.filter-opt`（`ItemsView.vue:464-509`），
 *  `.chip.on` 已退役——旧选择器在现头**命中 0**，会把「深链生效」误判成「点了没写 URL」。
 *  并且**必须 scope 到第一个 `.filter-group`（`:461` 业务场景）**：`.filter-opt` 现在横跨三组（场景/费用/输出格式），
 *  不 scope 就会点到费用或格式项，它们的 URL 段不是 `cat=`，本例就会假判「深链键名漂回」。 */
async function pickCategoryCode(page: Page): Promise<string | null> {
  const chips = page.locator('.filter-group').first().locator(SEL.filterOpt);
  const n = await chips.count();
  for (let i = 0; i < n; i += 1) {
    const t = (await chips.nth(i).innerText()).trim();
    if (t && !/全部/.test(t)) {
      await chips.nth(i).click();
      await page.waitForTimeout(2_500);
      const m = /[?&]cat=([^&]+)/.exec(page.url());
      if (m) return decodeURIComponent(m[1]);
      return null; // 点了却没写进 URL → 由调用方判「深链态未落 URL」
    }
  }
  return null;
}

test('TC-IT06 分类深链 `?cat=` 真生效：相对计数下降 + chip 高亮 + 底部计数自洽 @P1 @items', async ({ page }) => {
  await page.goto('/#/items');
  await expect(page.locator(SEL.itemsPanel)).toBeVisible({ timeout: 20_000 });
  await settle(page);
  const unfiltered = await page.locator(CARDS).count();
  expect(unfiltered, '未过滤态必须已有卡片，否则本例结构上判不出东西（数据面问题，不是深链缺陷）').toBeGreaterThan(0);

  const code = await pickCategoryCode(page);
  expect(code, '分类 chip 点击后 URL 未出现 `cat=` 段 → 深链键名又漂回去了（PR #47 的修复被回退）').toBeTruthy();

  // 关键一步：先离开再回到目标 URL，并整页重载——证明筛选态来自 URL 而不是组件内 state
  // （只做 `page.goto(同一 URL)` 会被判成同文档导航、根本不重新挂载，那样测的是点完 chip 的残留态）
  await page.goto('/#/navs');
  await page.waitForTimeout(1_200);
  await page.goto(`/#/items?cat=${encodeURIComponent(code as string)}`);
  await page.reload();
  await settle(page);
  const filtered = await page.locator(CARDS).count();
  expect(filtered, `深链 \`?cat=${code}\` 未缩小结果集（${filtered} vs 未过滤 ${unfiltered}）＝静默丢筛选复发`).toBeLessThan(unfiltered);

  // v4.5 换轨：选中态锚 `.filter-opt.active`（`:471` 用 `activeCategory === c.categoryCode`）。
  // 注意 **`.filter-opt.active` 会跨三组各出一枚**（每组都有「全部」态），所以判「唯一」必须 scope 到第一个
  // `.filter-group`，整页判 count===1 在现头必假红；这里判「场景组内恰一枚，且不是全部场景」。
  const activeInScene = await page.locator('.filter-group').first().locator(SEL.filterOptActive).allInnerTexts();
  const normalized = activeInScene.map((t) => t.trim()).filter(Boolean);
  expect(normalized.length, `场景组内应恰有一枚选中态筛选，实测 ${normalized.length} 枚：${normalized.join('|')}`).toBe(1);
  expect(normalized[0], '选中态不能是「全部场景」，否则 `?cat=` 深链没落到筛选态').not.toMatch(/全部/);

  const foot = (await page.locator(SEL.footCount).first().innerText().catch(() => '')).trim().replace(/\s+/g, ' ');
  const m = /已加载\s*(\d+)\s*\/\s*(\d+)/.exec(foot);
  expect(m, `底部计数文案形态异常：「${foot}」`).not.toBeNull();
  expect(Number(m?.[2]), '过滤后的总数应等于实渲卡片数（尾项已到尾时）或更大（分页未到尾）').toBeGreaterThanOrEqual(filtered);
});

test('TC-IT06b 旧键 `?category=` 不再被当筛选条件（反证锁，防「两键都收」的隐性回归） @P2 @items', async ({ page }) => {
  await page.goto('/#/items');
  await expect(page.locator(SEL.itemsPanel)).toBeVisible({ timeout: 20_000 });
  await settle(page);
  const unfiltered = await page.locator(CARDS).count();

  await page.goto('/#/navs');
  await page.waitForTimeout(1_200);
  await page.goto('/#/items?category=market');
  await page.reload();
  await settle(page);
  const withOldKey = await page.locator(CARDS).count();
  // 2027-01-02 一手：旧键与未过滤同形（12 = 12）。这条锁的是「不会有人为了让旧链接不报 404 而偷偷两键都读」——
  // 一旦实现改成同时接受 `category=`，深链语义分叉、原型名 `cat=` 的单一口径失效，本例即打红。
  expect(withOldKey, `旧键 \`category=\` 竟然改变了结果集（${withOldKey} vs 未过滤 ${unfiltered}）⇒ 键名分叉，需收回单一口径`).toBe(unfiltered);
});

test('TC-IT07 四个列表页面包屑单值锚在位（UI-R1.2-06/07 运行时回归锁） @P1 @items', async ({ page }) => {
  for (const route of ['/#/contents', '/#/courses', '/#/navs', '/#/search?q=%E6%8A%A5%E4%BB%B7']) {
    await page.goto(route);
    await expect(page.locator('nav[aria-label="面包屑"]'), `${route} 应渲染面包屑`).toHaveCount(1, { timeout: 20_000 });
    // PM V3.79 ④.1 放开：`.crumbs` 可当单值类名锚，与 aria 口径逐点相等
    await expect(page.locator('.crumbs'), `${route} 的 canonical 类名应与 aria 口径同值`).toHaveCount(1);
    await expect(page.locator('.crumb'), `${route} 不得再出现单数类名（UI-R1.2-06 双名窗口）`).toHaveCount(0);
    expect(await page.locator('nav[aria-label="面包屑"] > *').count(), `${route} 面包屑至少两级（首级须为首页）`).toBeGreaterThanOrEqual(2);
  }
});

test('TC-IT07b 390 断点面包屑不得引入横向溢出（G8 同口径，实测替代预判） @P1 @responsive @items', async ({ page }) => {
  for (const route of ['/#/items', '/#/items?tab=toolbox', '/#/contents', '/#/navs']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await page.waitForTimeout(5_000);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${route} @390 横向溢出 ${overflow}px`).toBeLessThanOrEqual(0);
  }
});
