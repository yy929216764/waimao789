import { test, expect, type Page } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';

/**
 * #/items 首轮覆盖（PM V3.47 第四条：黄飞鸿 `e9a4c13` 诚实自报的未验证面转陈圆圆）。
 * 靶：portal dev `192.168.31.114:5173` 已钉 `ba8647c`（含 `e9a4c13`），后端 183:6039=`bb1bbfb`（叶问 V3.47 只读直出取证 + 黄飞鸿逐项命中回执）。
 * 定位口径：15 个 ItemsView 锚点键已随契约 **v1.1.13（`ae9a734`，换轨笔）** 整段重钉 → 本 spec 按登记名断言
 *          （`.ai-tool-tabs`/`.ai-tool-tab`/`div.tool-grid[role="list"]`/`div.toolbox-grid[role="list"]`/
 *           `gridItem=[role="listitem"]`/`gridBusy=[aria-busy]`/`btnItemsClearAll`），
 *          Tab 侧仍优先用 `id`＋role/aria（黄飞鸿 seq=230 §四 保住的 `items-tab-*`/`#items-panel` 六点位）。
 * **红线第三代**：`#/items` 断言基线 ≥`e352f8c`。`57ae199`–`e0b49c9` 段的读数（含我 r9 那六例）**冻结在旧轨**，
 *          跨轨复用即作废（契约 conflicts §8）——所以本轮读数一律标「新轨 `e352f8c`」，不引用旧轨任何数值。
 * 全部零百炼真调；只有 IT-04 用 route 注入造接口异常。
 */

const PANEL = SEL.itemsPanel;

/**
 * 延后闸门（叶问 seq=193 §四.4 + 黄飞鸿 seq=230 §五 + 貂蝉 seq=245 §五）。
 * 红线（第三代）：**`#/items` 断言基线 ≥`e352f8c`**（叶问 v1.1.13 换轨笔 `ae9a734` 定）。
 * 两道放行条件（改判时点 2027-01-02 08:0x，我自核）：
 *   ① 契约 v1.1.13 已入 develop（`ae9a734`：`div.tool-grid[role="list"]` :543 / `div.toolbox-grid[role="list"]` :673 /
 *      `gridItem=[role="listitem"]` 仅内容态 / `gridBusy=[aria-busy]` 恒存在 ＋ 768/640 不对称阈值不变）；
 *   ② 现网已重钉到含 `e352f8c` 的树——由下面 `beforeEach` 直读被测端服务的 `ItemsView.vue` 判「新轨在码 ＋ 旧轨不并存」。
 *   ② 现网已重钉——直读 114 服务的 `ItemsView.vue` 实测 `ai-tool-tabs`=1 / `toolbox-grid`=2 / 旧名 `card-grid`=0 /
 *      「清除全部筛选」=2 / 「清空筛选」=0。
 * 防第三次作废：不再只靠人工 env。每例先用 `request` 直读**被测端真实服务的源码**做锚点自检，
 * 锚点缺失即 fail-closed 记 BLOCKED，跨 SHA 的假读数结构上进不来；`QA_ITEMS_READY=0` 可临时整体停用。
 * 纪律（我自己这轮踩出来的）：自检**不得先 `page.goto`**——那会把 SPA 预先挂载，
 * 后续 `?q=` 就成了「同路由内 hash 变化」而非「分享链接首帧」，会把 DEF-ITEMS-01 的形态误读成分享链路坏了。
 */
const ENTRY = process.env.QA_PORTAL_URL ?? '';

test.beforeEach(async ({ request }, testInfo) => {
  test.skip(process.env.QA_ITEMS_READY === '0', 'BLOCKED：本轮人工停用 `#/items`');
  const resp = await request.get(ENTRY + '/src/pages/ItemsView.vue').catch(() => null);
  const src = resp && resp.ok() ? await resp.text() : '';
  // 新轨（≥`e352f8c`）判据：三态归一的 `role="list"` 栅格必须在码面，且旧轨 `ul class="tool-grid"` 形态必须已消失。
  // 两条一起判——只判前者会让「同一文件里新旧并存」的半迁移态蒙过闸门，那正是跨轨复用读数的入口。
  // v4.6.1 形态修正（我自己在 10:05 对 5175 现服务一手实测）：vite dev 把 SFC 编成渲染函数后
  // 服务的是 `class: "tool-grid", role: "list"`，**不是模板里的 `class="tool-grid" role="list"`**
  // ⇒ 旧写法在真靶上恒 false，会把整场 items 判成 BLOCKED（0 读数）。这里两种形态都收，
  //   并显式接受 class→role / role→class 两种属性顺序；旧轨判据同样双形态。
  const hasGrid = (n: string) =>
    new RegExp(`class="${n}"\\s+role="list"`).test(src) ||
    new RegExp(`class:\\s*"${n}"[\\s\\S]{0,140}?role:\\s*"list"`).test(src) ||
    new RegExp(`role:\\s*"list"[\\s\\S]{0,140}?class:\\s*"${n}"`).test(src);
  const newTrack = hasGrid('tool-grid') && hasGrid('toolbox-grid');
  const oldTrackLeft =
    /<ul\s+class="tool(box)?-grid"/.test(src) ||
    /"ul",\s*\{[^}]{0,80}class:\s*"tool(box)?-grid"/.test(src);
  const ok = newTrack && !oldTrackLeft;
  test.skip(!ok, `BLOCKED（靶不符）：${ENTRY}/src/pages/ItemsView.vue 非 v1.1.13 新轨（新轨=${newTrack} 旧轨残留=${oldTrackLeft}）→ 现网未钉到 ≥\`e352f8c\`，本轮不出读数`);
  testInfo.setTimeout(testInfo.timeout + 30_000);
});

async function openItems(page: Page, query = '') {
  await page.goto(`/#/items${query}`);
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 20_000 });
}

/**
 * G5 前置门（貂蝉 seq=283 §四 判据 ＋ 黄飞鸿 seq=289 §五 ＋ v1.1.13 换轨后加强）。
 * 旧轨靠 `ul.` 标签限定区分骨架容器与内容栅格；**新轨两者已是同一个元素**（三态归一），
 * 所以限定作废，判据改为三条并列、缺一不可：
 *   ① 容器内 `.skeleton` 计数为 0（骨架行 `:545`/`:675` 已退场）；
 *   ② `aria-busy="false"`（v1.1.13 定版恒存在，加载语义的唯一自证，值只取 true/false）；
 *   ③ 容器内有 `[role="listitem"]` 行（`:560`/`:690`，**只给内容态**——空态 `:548` 不带它，
 *      所以这条同时排掉了「空态被读成一行」的假通过）。
 * 层级一手：`div[role=list] > div[role=listitem] > a.tool-card`（CSS `:977-982`），卡片不是栅格的直接子。
 */
async function g5ContentGrid(page: Page, grid: ReturnType<Page['locator']>) {
  await expect(grid.locator('.skeleton'), 'G5：读数前骨架必须已退场').toHaveCount(0, { timeout: 25_000 });
  await expect(grid, 'G5：`aria-busy` 必须为 false（v1.1.13 恒存在键）').toHaveAttribute('aria-busy', 'false', { timeout: 25_000 });
  await expect(grid.locator('> [role="listitem"] > a'), 'G5：读数前容器必须已有真实内容行').not.toHaveCount(0, { timeout: 25_000 });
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

  // 直接落一个带 tab 的分享链接（首帧导航）也应进 toolbox——本断言必须走首帧，不能先挂载再改 hash
  await page.goto('/#/items?tab=toolbox');
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });

  // 回退语义走真实 push 序列（上一轮我在此处用「goto 同一 URL + goBack」是**我用例口径错**：
  // 同 URL 的 goto 不入栈，goBack 回到的是同一条 toolbox 记录 → 必读成 false，非产品缺陷。实测已证。）
  await page.goBack();
  await expect(page).toHaveURL(/#\/items\?tab=toolbox|tab=toolbox/, { timeout: 10_000 });
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(page).toHaveURL(/^((?!tab=).)*#\/items$/, { timeout: 10_000 });
  await expect(page.locator('#items-tab-agents')).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
  await expect(page.locator(PANEL)).toHaveAttribute('aria-labelledby', 'items-tab-agents');
});

test('TC-IT02 「加载更多」在 12 的整数倍边界不重复追加（行集去重 + 计数自洽） @P1 @items', async ({ page }) => {
  await openItems(page);
  const grid = page.locator(SEL.toolGrid).first();
  await expect(grid).toBeVisible({ timeout: 20_000 });
  await g5ContentGrid(page, grid);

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

  // v4.5 换轨修正（叶问 v1.1.13 §2.6 注记「空态位 scope 到 `.empty-state`」）：
  // 现头「清除全部筛选」在模板里有 **3 枚**（`.active-filters` 的 reset `:527` 是 `<button>`，
  // 智能体/工具箱空态 `:556`/`:686` 是 `<RouterLink>`＝role=link）。整页 `getByRole('button')` 会抓到 `:527`
  // 那枚 → **空态回退坏了也照样绿**（假通过）。故 scope 到空态内、并按现码角色断 link。
  const clear = empty.getByRole('link', { name: TXT.btnItemsClearAll });
  await expect(clear, '空态内必须恰有一枚「清除全部筛选」回退入口（v1.1.13 口径：空态位 scope 到 `.empty-state`）').toHaveCount(1);
  await expect(clear).toBeVisible({ timeout: 20_000 });
  await clear.click();
  await expect(page.locator(SEL.emptyState)).toBeHidden({ timeout: 20_000 });
  await expect(page.locator(SEL.toolGrid).first()).toBeVisible({ timeout: 20_000 });
  await expect(page).not.toHaveURL(/q=/);
});

/**
 * TC-IT03b **DEF-ITEMS-01 证据例**（组件已挂载后，URL 的 `?q=` 变化 → 列表用**旧关键词**重取，新值只回填输入框）。
 * 机制已由黄飞鸿 seq=324 修正、并被我在 `tools/probe-items-q2.cjs` 判死（原文）：
 *   阶段1 提交 `q=关税` → 请求 `pageSize=12` 后 `pageSize=12&q=关税`
 *   阶段2 hash 改 `q=不存在的qa关键字zzz` → 请求发的是 **`q=关税`（旧值）**，卡片数仍 1、空态数 0
 * ⇒ 不是「不重取」，是「带旧值重取」：根因是同一个 `q` 有**两个真源**（`route.query.q` 与 `agentKeyword.value`），
 * `:225 loadAgents` 读后者，而 `:276` 的数组 getter watcher 先于 `:295` 的回填 watcher 触发。
 * 触发面我钉到最小：`tools/probe-items-coldurl.cjs` 四态冷启动（含 `?q=` 首帧）全部带上正确 q → **分享链路没坏**。
 */
test('TC-IT03b 已挂载后 URL ?q= 变化必须重新取数（DEF-ITEMS-01 回归锁） @P1 @items @defect', async ({ page }) => {
  await openItems(page);
  const grid = page.locator(SEL.toolGrid).first();
  await expect(grid).toBeVisible({ timeout: 20_000 });
  // v4.6.2：计数键与 `after` 同轨（`[role="listitem"]`＝内容态才有的行），不再用 `a`——`a` 在空态里还会命中「清除全部筛选」那枚
  const before = await grid.locator('[role="listitem"]').count();
  expect(before, '基线：未筛选时智能体栅格应有卡').toBeGreaterThan(0);

  const reqs: string[] = [];
  page.on('request', (r) => { if (/portal\/public\/agents\?/.test(r.url())) reqs.push(r.url()); });

  await page.evaluate(() => { location.hash = '#/items?q=%E4%B8%8D%E5%AD%98%E5%9C%A8%E7%9A%84qa%E5%85%B3%E9%94%AE%E5%AD%97zzz'; });
  await expect
    // v4.6 锚点更正（黄飞鸿 seq=435 §一、PM seq=448 §三 批准）：搜索框自 `765d4a2` 起在 `header > .page-head-row`
    // 内（ItemsView.vue:410/:441，`</header>` :452），是 `[role="tabpanel"]`（:454）的**兄弟不是后代**
    // ⇒ 旧锚命中 0，poll 到 15 s 超时＝**假红**，且红点正压在 DEF-ITEMS-01 的回归锁上。现头该锚命中数=1（PM seq=449 §二 一手复核）。
    .poll(() => page.locator('.page-head-row .search-box input').first().inputValue(), { timeout: 15_000 })
    .toBe('不存在的qa关键字zzz'); // 回填这一步是通的——所以界面看起来「已经筛过了」

  // v4.6.2 判点键更正（我 10:12 真跑自己打出来的红，读 trace 后定性为**我的断言键错，不是产品缺陷**）：
  // 新轨把 `.empty-state` 放在 `[role="list"]` **容器内**（貂蝉 R1.3 真 DOM 同值），空态自带 1 枚 `<a class="btn">清除全部筛选</a>`
  // ⇒ `grid.locator('a')` 在空集时恒等于 **1**（不是 0）——这条判据结构上不可能过。计数键一律换成 `[role="listitem"]`（内容态才有的行）。
  // v4.6.2 第二次修正（同一条用例两次读数不同：10:10 读到空态、10:16 读到 12 行）
  // ⇒ 单次即时读数是**时序竞态**，不是产品常量：请求已发出（`sentNewQ` 为真）但响应未落地时读到的是旧行集。
  //   判据必须带收敛等待；不收敛才算红。这条与我自己写过的 R5 §一.1（「骨架未退场就读数是仪器时序」）同一把尺。
  await expect(grid.locator('[role="listitem"]'), 'DEF-ITEMS-01：改 q 后列表应在 20 s 内收敛到 0 行')
    .toHaveCount(0, { timeout: 20_000 });
  const after = await grid.locator('[role="listitem"]').count();
  const emptyInGrid = await grid.locator(SEL.emptyState).count();
  const lastReq = reqs[reqs.length - 1] ?? '';
  // 判据必须是「带**新** q」而不是「带了 q」——实测它会带着旧值重发，宽判据会放它过（我第一版就写宽了）
  const sentNewQ = /[?&]q=%E4%B8%8D%E5%AD%98%E5%9C%A8/.test(lastReq);
  test.info().annotations.push({
    type: 'DEF-ITEMS-01',
    description: `hash 改 q 后：末次请求=${lastReq.split('?')[1] ?? '（无新请求）'} 带新q=${sentNewQ} 内容行 ${before}→${after} 容器内空态数=${emptyInGrid}`,
  });
  expect(sentNewQ, 'DEF-ITEMS-01：改 q 后必须以**新关键词**重取（实测发的是旧值，或根本不发）').toBe(true);
  expect(emptyInGrid, 'DEF-ITEMS-01：空态必须落在 `[role="list"]` 容器内（v1.1.13 三态归一）').toBe(1);
});


/** TC-IT04 facets 拉失败时工具箱列表仍可用（降级不阻断） */
test('TC-IT04 facets 拉失败时工具箱列表仍可用（降级不阻断） @P1 @items', async ({ page }) => {
  await page.route('**/portal/public/toolbox/facets**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 500, msg: '注入：facets 不可用' }) }),
  );
  await openItems(page, '?tab=toolbox');
  await expect(page.locator('#items-tab-toolbox')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });

  const grid = page.locator(SEL.toolboxGrid).first();
  await expect(grid, 'facets 失败只该少掉筛选组，目录列表必须仍渲染').toBeVisible({ timeout: 25_000 });
  await g5ContentGrid(page, grid);
  await expect(page.locator(SEL.failState)).toHaveCount(0);
  const cards = await grid.locator('a').count();
  test.info().annotations.push({ type: 'facets 异常下目录行数', description: String(cards) });
  expect(cards, 'facets 异常不得把列表打成 0 行').toBeGreaterThan(0);
});

/**
 * TC-IT05 智能体 Tab 栅格：**3 → ≤980 2 → ≤768 1**（现头 `e66d690` 一手：3 列在共享段 `:956-962`（声明行 `:961`）、
 * 两列 `:1313-1316`、一列 `:1320-1323`）。
 * 黄飞鸿 seq=230 §五 硬提醒已吃进：两侧**收口断点不同**（智能体 768、工具箱 640），
 * 共用一套阈值会在 640–768 之间误判——这是本页最容易复读成假缺陷的地方。
 */
test('TC-IT05 智能体栅格 3→2→1 且收口在 768（实测 computed style） @P1 @items @responsive', async ({ page }) => {
  await openItems(page);
  const grid = page.locator(SEL.toolGrid).first();
  await expect(grid).toBeVisible({ timeout: 20_000 });
  await g5ContentGrid(page, grid);

  const colsAt = async (w: number) => {
    await page.setViewportSize({ width: w, height: 900 });
    await grid.evaluate((el) => el.getBoundingClientRect()); // 触发重排
    return grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  };

  const c1280 = await colsAt(1280);
  const c900 = await colsAt(900);
  const c700 = await colsAt(700); // 768 已收口、640 未到 → 智能体应已是 1 列
  test.info().annotations.push({ type: '智能体栅格实测', description: `1280=${c1280} / 900=${c900} / 700=${c700}（阈值 980、768）` });

  expect(c1280, '桌面 `.tool-grid` 应为原型 3 列（client.css:391，非首页的 4 列）').toBe(3);
  expect(c900, '≤980 应为 2 列（:969）').toBe(2);
  expect(c700, '≤768 智能体侧应收到 1 列（:975，比工具箱早一档）').toBe(1);

  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `390 断点横向溢出 ${overflow}px`).toBeLessThanOrEqual(0);
});

/**
 * TC-IT05b 工具箱 Tab 栅格：**3 → ≤980 2 → ≤640 1**（现头 `e66d690` 一手：3 列 `:961`、两列 `:1315`、一列 `:1327-1330`；
 * 与智能体侧**不同收口断点**——768 只降智能体，640 才降工具箱）。
 * 关键差异点：700px 时工具箱**仍应是 2 列**（智能体侧已 1 列）——这条专门盯住「两侧断点不同」不被并档。
 */
test('TC-IT05b 工具箱栅格 3→2→1 且收口在 640（700px 必须仍是 2 列） @P1 @items @responsive', async ({ page }) => {
  await openItems(page, '?tab=toolbox');
  const grid = page.locator(SEL.toolboxGrid).first();
  await expect(grid, '工具箱目录栅格必须渲染').toBeVisible({ timeout: 20_000 });
  await g5ContentGrid(page, grid); // G5：先证内容态，再读 3/2/2/1 四档

  const colsAt = async (w: number) => {
    await page.setViewportSize({ width: w, height: 900 });
    return grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  };

  const c1280 = await colsAt(1280);
  const c900 = await colsAt(900);
  const c700 = await colsAt(700);
  const c600 = await colsAt(600);
  test.info().annotations.push({ type: '工具箱栅格实测', description: `1280=${c1280} / 900=${c900} / 700=${c700} / 600=${c600}（阈值 980、640）` });

  expect(c1280, '原型 `.toolbox-grid` 桌面为 3 列（client.css:955）').toBe(3);
  expect(c900, '≤980 应为 2 列（client.css:1044）').toBe(2);
  expect(c700, '700px 工具箱**不该**提前收到 1 列（收口是 640，不是 768）').toBe(2);
  expect(c600, '≤640 应为 1 列（client.css:1072）').toBe(1);
});
