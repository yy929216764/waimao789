import { test, expect } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';
import { ensureServedAnyAnchor } from '../../helpers/assertions';

/**
 * TC-E20 首页 `#/` 状态断言（契约 **v1.1.9 §2.8** 登记名 + 现网 grep 一致，两条同真才启用——叶问 seq=185 铁律）。
 * 靶：114 dev 钉 `ed8955b`（含 UI-R1.2-01 修复 `.hero-copy{min-width:0}`），后端 183:6039=`bb1bbfb` 之后的 develop 头。
 *
 * 我上一轮的判断与叶问 v1.1.9 一致并已收敛：seq=100 申报的 `.announce-pill`/`.news-panel`/`.panel-zero`
 * 是误报名（`8f24c41` 曾真实存在，`e749948` 重写首页后改名，且 `41c0f09` 把该行注记从契约删掉）；
 * 现按 §2.8 真名取数，旧键已从 fixtures 删除。
 * 只读用例，零百炼真调，不产生写侧数据。
 */

const homeProbe = async (page: import('@playwright/test').Page) => {
  const stale = await ensureServedAnyAnchor(page, 'HomeView', ['hero-news', 'hero-notice']);
  test.skip(Boolean(stale), `BLOCKED：${stale ?? ''}`);
};

test('TC-E20 首页资讯面板三态自洽（有数据不得落空态、不得静默失败） @P1', async ({ page }) => {
  await page.goto('/#/');
  await homeProbe(page);

  await expect(page.locator(SEL.heroRoot), '§2.8 heroRoot 锚点必须存在').toBeVisible({ timeout: 20_000 });
  const panel = page.locator(SEL.heroNewsPanel).first();
  await expect(panel, '§2.8 heroNewsPanel 三态同位（加载中/未加载/精选|推荐）').toBeVisible({ timeout: 20_000 });

  const label = await panel.getAttribute('aria-label');
  test.info().annotations.push({ type: '资讯面板 aria-label', description: String(label) });
  expect(['加载中', '资讯未加载', '资讯精选', '为你推荐'], `资讯面板态不在契约四态内：${label}`).toContain(label);

  if (label === '资讯精选' || label === '为你推荐') {
    // 有数据态不得同时出现面板级降级位，也不得出现整页失败态
    await expect(page.locator(SEL.panelEmpty)).toHaveCount(0);
    await expect(page.locator(SEL.homeFail)).toHaveCount(0);
  } else {
    test.info().annotations.push({ type: 'BLOCKED-读数', description: `资讯面板处于「${label}」，非有数据态` });
  }
});

test('TC-E20b 公告位缺席是 v-if 正常分支（缺席≠缺陷），渲染则必须有文案 @P2', async ({ page }) => {
  await page.goto('/#/');
  await homeProbe(page);

  const notice = page.locator(SEL.heroNotice);
  const n = await notice.count();
  test.info().annotations.push({ type: '公告位渲染数', description: `${n}（§2.8：enabled=false 整节点不渲染）` });
  expect(n, '公告位不得同时渲染多份').toBeLessThanOrEqual(1);
  if (n === 1) {
    const text = (await page.locator(SEL.heroNoticeText).first().innerText()).trim();
    expect(text, '渲染了公告就必须有可见文案').not.toHaveLength(0);
  }
});

test('TC-E20c 390 断点首页零横向溢出（UI-R1.2-01 修复复验，独立于貂蝉 D 组注入） @P1 @responsive', async ({ page }) => {
  await page.goto('/#/');
  await homeProbe(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(SEL.heroRoot)).toBeVisible({ timeout: 20_000 });

  const measure = await page.evaluate(() => {
    const de = document.documentElement;
    const copy = document.querySelector('.hero-copy');
    const gridTrack = (() => {
      const layout = document.querySelector('.hero-layout');
      return layout ? getComputedStyle(layout).gridTemplateColumns : '';
    })();
    return {
      pageOverflow: de.scrollWidth - de.clientWidth,
      gridTrack,
      heroCopyMinWidth: copy ? getComputedStyle(copy).minWidth : 'NO_NODE',
    };
  });
  test.info().annotations.push({ type: '390 实测', description: JSON.stringify(measure) });

  expect(measure.heroCopyMinWidth, '§2.8 注记：`.hero-copy{min-width:0}`（HomeView.vue:301）应在位').toBe('0px');
  expect(measure.pageOverflow, `390 页面级横向溢出 ${measure.pageOverflow}px（UI-R1.2-01 未修时应为 47）`).toBeLessThanOrEqual(0);
});
