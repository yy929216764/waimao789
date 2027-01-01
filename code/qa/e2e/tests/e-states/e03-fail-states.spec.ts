import { test, expect } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';

/**
 * TC-E03 接口失败的区块级失败态与重试（基线 develop=`8094fe5`）。
 * 可启用依据：`NavsView`=`6d130bf`、`ContentsView`=`59fcdac`（PM 2027-01-02 指令：`#/navs` 601 `.fail-state`、
 * `#/contents` 失败重试态，基线 ≥`6d130bf`）。
 * 红线（契约 v1.1.2 §2 第 7 条 / V3.27 冲突 A）：门户错误是 **HTTP 200 + 业务 code + msg**，
 * 本文件一律断 `code`/文案，不断 HTTP 状态码。
 * 失败由 `page.route` 注入，不消耗百炼真调预算（本文件零真调）。
 */

const NAV_SITES_API = '**/portal/public/nav/sites**';
const ARTICLES_API = '**/portal/public/news/articles**';

test('TC-E03a 资讯列表失败 → `.fail-state` + 重试可恢复 @P1', async ({ page }) => {
  let hits = 0;
  await page.route(ARTICLES_API, (route) => {
    hits += 1;
    if (hits === 1) {
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ code: 500, msg: '服务暂时不可用', data: null }),
      });
    }
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, msg: '操作成功', rows: [], total: 0 }),
    });
  });

  await page.goto('/#/contents');
  const fail = page.locator(SEL.failState).first();
  await expect(fail).toBeVisible({ timeout: 20_000 });
  await expect(fail).toContainText(TXT.msgArticlesFailed);

  // 重试入口必须可用（第二次请求已成功，故不得再停在失败态）
  const retry = fail.getByRole('button', { name: TXT.btnRetry });
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(page.locator(SEL.failState)).toHaveCount(0);
  expect(hits).toBeGreaterThanOrEqual(2);
});

test('TC-E03b 停用分类（601）→ `.fail-state` 具体原因文案，不塌成空态 @P1', async ({ page }) => {
  await page.route(NAV_SITES_API, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 601, msg: TXT.msgNavCatFailed, data: null }),
    }),
  );
  await page.goto('/#/navs?cat=qa-disabled-cat');
  const fail = page.locator(SEL.failState).first();
  await expect(fail).toBeVisible({ timeout: 20_000 });
  await expect(fail).toContainText(TXT.msgNavCatFailed);
  // 601 属资源不可用，必须与「筛选 0 条」的空态区分开（两者不得互相冒充）
  await expect(page.locator(SEL.emptyState)).toHaveCount(0);
});
