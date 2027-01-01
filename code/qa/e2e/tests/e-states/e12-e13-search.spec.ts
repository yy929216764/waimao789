import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';

/**
 * E12 / E13：搜索页状态断言。基线 develop=`0fcdcc0`（`SearchView` 随 `c62fdd5` 落地后解除暂缓）。
 * 依据：`test/selector-contract/conflicts.md` §1（v1.1.1 部分收口）、`contracts/02` §3.15、`docs/ui/02` §搜索。
 * 取数用 `page.route` 桩响应，不依赖后端故障注入开关，保证判定确定性。
 */

const SEARCH_API = '**/portal/public/search**';
const GROUP_KEYS = ['sites', 'agents', 'toolbox', 'articles', 'courses'] as const;

const emptyGroup = () => ({ total: 0, items: [] as unknown[], failed: false });

async function mockSearch(page: Page, groups: Record<string, unknown>, total: number) {
  await page.route(SEARCH_API, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, msg: '操作成功', data: { q: 'qa桩关键词', total, groups } }),
    }),
  );
}

test('TC-E13 搜索全组 0 命中渲染空态与四快捷入口 @P1 @smoke', async ({ page }) => {
  await mockSearch(page, Object.fromEntries(GROUP_KEYS.map((k) => [k, emptyGroup()])), 0);
  await page.goto('/#/search?q=qa桩关键词');

  await expect(page.locator(SEL.searchEmpty)).toBeVisible();
  await expect(page.locator(SEL.searchEmpty)).toContainText(TXT.msgSearchEmptyLead);
  await expect(page.locator(SEL.resultCount)).toHaveCount(0); // 空态下不渲染结果计数

  await expect(page.locator(SEL.emptyLinks)).toHaveCount(1); // 契约 v1.1.3 容器键
  const links = page.locator(SEL.emptyLinkItems);
  await expect(links).toHaveCount(TXT.searchQuickLinks.length);
  for (const label of TXT.searchQuickLinks) {
    await expect(links.filter({ hasText: label })).toHaveCount(1);
  }
});

test('TC-E12 单组 failed 仅该组提示，其余组与整体渲染不受影响 @P1', async ({ page }) => {
  const groups: Record<string, unknown> = {
    ...Object.fromEntries(GROUP_KEYS.map((k) => [k, emptyGroup()])),
    sites: { total: 1, items: [{ siteName: 'QA 隔离站点', title: 'QA 隔离站点', siteUrl: 'https://example.com' }], failed: true },
    agents: { total: 1, items: [{ id: '900001', name: 'QA 工具', title: 'QA 工具' }], failed: false },
  };
  await mockSearch(page, groups, 2);
  await page.goto('/#/search?q=qa桩关键词');

  await expect(page.locator(SEL.searchEmpty)).toHaveCount(0); // 有命中即不得进空态
  await expect(page.locator(SEL.resultCount)).toContainText('共 2 条结果');
  await expect(page.locator(SEL.resultGroup)).toHaveCount(5); // 契约 §3.15 实测口径：五组恒渲染（空组也出区块），只 mock 两组数据不影响组数
  await expect(page.locator(SEL.groupFailed)).toHaveCount(1);
  await expect(page.locator(SEL.groupFailed)).toContainText(TXT.msgSearchGroupFailed);
  // 失败组自身不出列表，正常组照常出列表（阻塞面隔离）
  await expect(page.locator(`${SEL.resultGroup}:has(${SEL.groupFailed}) ${SEL.resultList}`)).toHaveCount(0);
  await expect(page.locator(`${SEL.resultGroup}:not(:has(${SEL.groupFailed})) ${SEL.resultList}`)).toHaveCount(1);
});

test('TC-E13b 无关键词不发请求、只渲染输入提示 @P2', async ({ page }) => {
  const seen: string[] = [];
  await page.route(SEARCH_API, (route) => {
    seen.push(route.request().url());
    return route.abort();
  });
  await page.goto('/#/search');
  await expect(page.locator(SEL.searchIdle)).toBeVisible();
  expect(seen, '无 q 时不应发起 search 请求').toHaveLength(0);
});
