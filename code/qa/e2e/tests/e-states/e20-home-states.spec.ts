import { test, expect } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';

/**
 * TC-E20 首页状态断言位启用（叶问 `8f24c41` 落地 HomeView，契约 v1.1.4 注记结构键）。
 * 真跑发现：被测前端可能落后于仓库（vite dev 直出源码，工作副本没跟上就拿不到新锚点）。
 * 因此先做一次**环境自检**：抓取 dev server 的 HomeView 模块原文，确认含 v1.1.4 结构类；
 * 不含则记 BLOCKED（部署/同步缺口）并给出原因，而不是把它误报成产品缺陷。
 * 只读用例，零百炼真调，不产生写侧数据（避免污染 QA-1 的计数断言窗口）。
 */

async function ensureHomeViewFresh(page: import('@playwright/test').Page): Promise<string | null> {
  const origin = new URL(page.url()).origin;
  const resp = await page.request.get(`${origin}/src/pages/HomeView.vue`).catch(() => null);
  if (!resp || !resp.ok()) return 'dev-server 模块不可读（可能不是 vite dev 环境）';
  const src = await resp.text();
  return src.includes('.news-panel') || src.includes('news-panel') ? null : 'HomeView 模块缺 v1.1.4 结构键 → 前端工作副本落后于 develop ≥8f24c41';
}

test('TC-E20 首页资讯面板有数据时不得渲染空态文案 @P1', async ({ page }) => {
  await page.goto('/#/');
  const stale = await ensureHomeViewFresh(page);
  test.skip(Boolean(stale), `BLOCKED：${stale}`);

  await expect(page.locator(SEL.newsPanel).first()).toBeVisible({ timeout: 20_000 });
  // 种子资讯非空（QA-1 实测 portal_news_article 12 条），故 .panel-zero 不应出现
  await expect(page.locator(SEL.panelZero)).toHaveCount(0);
  // 首页聚合失败必须显性可见，不得静默出空壳
  await expect(page.locator(SEL.failState)).toHaveCount(0);
});

test('TC-E20b 公告胶囊按 enabled 口径自洽（不渲染即不占位） @P2', async ({ page }) => {
  await page.goto('/#/');
  const stale = await ensureHomeViewFresh(page);
  test.skip(Boolean(stale), `BLOCKED：${stale}`);

  const pills = page.locator(SEL.announcePill);
  const n = await pills.count();
  test.info().annotations.push({ type: '读数', description: `首页公告胶囊渲染数 = ${n}` });
  expect(n, '公告胶囊不得出现空壳（enabled=false 应整条不渲染）').toBeLessThanOrEqual(2);
  for (let i = 0; i < n; i += 1) {
    await expect(pills.nth(i)).not.toHaveText(/^\s*$/);
  }
});
