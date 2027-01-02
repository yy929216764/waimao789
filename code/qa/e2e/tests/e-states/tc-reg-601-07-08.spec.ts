import { test, expect } from '@playwright/test';
import { SEL } from '../../fixtures/selectors';

/**
 * TC-REG-601-07-08 调用记录/详情页失败态文案回归（PM seq=823 ③ 立项；基线 develop=`f469050`）。
 * 钉住三笔已修项，防「换面即漂移」：
 *   DEF-RESULT-601-01（后端串域：调用记录域不得复用「该工具已下架或不存在」）
 *   UI-R1.3-07（`ResultView` 601 的 p 与 h2 不同域、不复述 h2）
 *   UI-R1.3-08 ＋ DEF-UI08-01（`ItemDetailView` 失败态 p 的二分**按「文案谁签发」判**：
 *     服务端信封签发串（business/forbidden/unauthorized）→ 业务句；本地归一串（http/parse/network/timeout）→ load 句）
 * 纪律：**零建号、零真调、零库写**。业务/网络两态一律 `page.route` 注入（真实后端 601 由 ④ 可选支复跑），
 * 因此本文件不因后端部署点变化而红；部署点绑定的端到端一手读数记在 RUNLOG（`21ad73a`＠PID 11668）。
 * 红线（契约 02 §2）：门户错误是 HTTP 200 ＋ 业务 `code` ＋ `msg` ⇒ 本文件只断文案，不断 HTTP 状态码。
 */

const AGENTS_API = '**/portal/public/agents/**';
const INVOCATION_API = '**/portal/tool/invocations/**';

/** 定版串：契约 03 §5.1 ＋ 貂蝉 seq=727 全域规则（改这些串须先改契约，不可只改实现） */
const COPY = {
  invH2: '调用记录不存在或已删除',
  invP: '记录可能已被清理，或链接已失效。',
  bizH2: '该工具已下架或不存在',
  bizP: '链接可能已失效，或该 AI 智能体已被移除。你可以先看看其他 AI 智能体。',
  loadP: '网络异常或服务暂时不可用，请稍后重试。',
};
/** p 里出现任一词＝把「基础设施故障」说成了「业务原因」＝ DEF-UI08-01 复发 */
const BIZ_CLAIM = /下架|已移除|不存在|未发布/;

const failTexts = async (page: import('@playwright/test').Page) => {
  const fail = page.locator(SEL.failState).first();
  await expect(fail, '失败态必须出现（不得塌成空态/骨架态）').toBeVisible({ timeout: 25_000 });
  const h2 = (await fail.locator('h2').first().innerText()).replace(/\s+/g, ' ').trim();
  const p = (await fail.locator('p').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  return { fail, h2, p };
};

test('TC-REG-601-07-08a 详情页网络故障 → p 只给动作、不断言业务原因 @P1', async ({ page }) => {
  await page.route(AGENTS_API, (route) => route.abort());
  await page.goto('/#/item/qa-reg-601-07-08');
  const { h2, p } = await failTexts(page);
  expect(p, `DEF-UI08-01 复发：网络态 p 出了业务句「${p}」`).toBe(COPY.loadP);
  expect(p).not.toMatch(BIZ_CLAIM);
  expect(h2, 'h2 应停在故障域（本地归一串），不得替后端宣布业务原因').not.toBe(COPY.bizH2);
});

test('TC-REG-601-07-08b 详情页业务 601 → p 落业务句（白名单未过收） @P1', async ({ page }) => {
  await page.route(AGENTS_API, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 601, msg: COPY.bizH2, data: null }),
    }),
  );
  await page.goto('/#/item/qa-reg-601-07-08');
  const { h2, p } = await failTexts(page);
  expect(h2, '业务域 msg 必须直透，不得改写成泛化句').toBe(COPY.bizH2);
  expect(p, `UI-R1.3-08 的 biz 支被过收进 load：「${p}」`).toBe(COPY.bizP);
});

test('TC-REG-601-07-08c 结果页 601 → h2 直透新串＋p 不复述 h2（DEF-RESULT-601-01／UI-R1.3-07） @P1', async ({ page }) => {
  // 结果页要出失败态必须先有登录态（`ResultView` 的 !isLoggedIn 支优先）；
  // 这里只做**前端渲染面**门禁：令牌是假值，取数由 route 桩给 601，不触真实后端、不建号。
  await page.addInitScript(() => {
    window.localStorage.setItem('portal_token', 'qa-reg-render-only');
    window.localStorage.setItem(
      'portal_user',
      JSON.stringify({ userId: '0', email: 'qa-reg@invalid', nickname: 'qa-reg', avatar: '', points: 0 }),
    );
  });
  let invocationRequests = 0;
  await page.route(INVOCATION_API, (route) => {
    invocationRequests += 1;
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 601, msg: COPY.invH2, data: null }),
    });
  });
  await page.goto('/#/result/999999999');
  const { fail, h2, p } = await failTexts(page);
  expect(h2, `DEF-RESULT-601-01 复发：调用记录域又用了工具域串「${h2}」`).toBe(COPY.invH2);
  expect(p, `UI-R1.3-07 复发：p 与 h2 同域/复述「${p}」`).toBe(COPY.invP);
  expect(p).not.toBe(h2);
  await expect(fail.getByRole('link', { name: /我的调用记录|返回首页/ }).first()).toBeVisible();
  expect(invocationRequests, '结果页根本没发出取数请求＝断言会退化成恒真，必须停在这儿').toBeGreaterThan(0);
});

/**
 * 可选支：真实后端面的业务 601（需要下架态种子 slug；未注入 env 则**跳过而不是判绿**）。
 * 注入方式见 RUNLOG：`QA_SEED_AGENT_OFF_SLUG=<status=0 的 slug>`，本支只读、不建号、不调用。
 * ⚠ 必须把 `test.skip` 写在**用例体内**：写在文件作用域会当成整文件跳过，把前三枚硬项静默吞掉（我在本窗实测踩到）。
 */
test('TC-REG-601-07-08d 下架 slug 真实后端 601 → 同 8b 口径（部署点相关） @P2', async ({ page }) => {
  const offSlug = process.env.QA_SEED_AGENT_OFF_SLUG ?? '';
  test.skip(!offSlug, '未注入 QA_SEED_AGENT_OFF_SLUG：真实后端 601 支不判（避免把「缺靶」读成「已修」）');
  await page.goto(`/#/item/${offSlug}`);
  const { h2, p } = await failTexts(page);
  expect(h2).toBe(COPY.bizH2);
  expect(p).toBe(COPY.bizP);
});
