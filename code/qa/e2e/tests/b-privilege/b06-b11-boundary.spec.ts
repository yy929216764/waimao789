import { test, expect } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';
import { SEED } from '../../fixtures/seed';
import { portalIdentity } from '../../fixtures/accounts';

/**
 * B 域越权隔离 · 第二批（TC-B06…B11，P1/P2）＋ 一条前置 BLOCKED 说明（PM seq=647 排程的第二批）。
 * 与第一批同一靶口径（前端 `5175@44be076` × 后端 `6039@7ffef90`；跑窗由 PM 另给，跑前先过 items fail-closed 自检）。
 *
 * 本批**零 invoke**、**每 worker 只建 1 枚号**（复用第一批同款 worker 内缓存身份）。
 * ⚠ 唯一有副作用的一步在 TC-B09：它会用**错密码发 1 次门户登录**（`POST /auth/portal/login`）——
 *   这会在 `sys_logininfor` 落 1 条失败痕迹，且计入 `PortalLoginGuard` 的失败次数。
 *   ⇒ 我**只发 1 次**（不是循环），并在回报账面里单列这一条；若 PM 认为连 1 次失败登录都不要留痕，
 *     把 B09 改成只跑「未注册邮箱」支即可（存在性对照的另一半退化为申报值）。
 *
 * 「能绿才断」（我今天在 items 那格踩出来的账，v4.6.2 三条假红的同一根病）：
 *   凡文案我只在契约/实码一手读过的行上硬断，其余只断结构不变量并把实测串 annotate 出来给契约核对。
 *   本批已一手核过的文案锚点：`http.ts:82`（401「登录状态已过期，请重新登录」）、`http.ts:84`（403「无权查看该结果」）、
 *   `ResultView.vue:137/:148`、`AuthModal.finish():78-84`（同页 redirect 不跳路由）、`router/index.ts:89/:95/:101`（`portalAuthGate`）。
 */
const API = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';
const BAD_TOKEN = 'QA2-invalid-signature-token';

/** 拒绝态两态并集判定（门户＝HTTP200＋信封 code；基线后台＝可能直接 HTTP 401/403），同第一批口径 */
async function denied(resp: { status(): number; json(): Promise<Record<string, unknown>> }) {
  const http = resp.status();
  let code = 0;
  let msg = '';
  let hasData = false;
  try {
    const body = await resp.json();
    code = Number(body?.code ?? 0);
    msg = String(body?.msg ?? '');
    hasData = body?.data !== null && body?.data !== undefined && body?.data !== '';
  } catch {
    /* 非 JSON：只按 HTTP 态判 */
  }
  return { http, code, msg, hasData, isDenied: (http === 401 || http === 403 || code === 401 || code === 403) && !hasData };
}

test('TC-B06 无效/过期令牌 → 接口层拒绝、界面不清跳且给出重登引导 @P1 @privilege', async ({ page, request }) => {
  const s = await portalIdentity(page, request);
  // ① 接口层：坏签名令牌必须被拒（这条不依赖界面实现，是本例的硬判点）
  const bad = await denied(await request.get(`${API}/auth/portal/me`, { headers: { ...s.headers, Authorization: `Bearer ${BAD_TOKEN}` } }));
  test.info().annotations.push({ type: 'B06 无效令牌 /auth/portal/me', description: `http=${bad.http} code=${bad.code} msg=${bad.msg} 带数据=${bad.hasData}` });
  expect(bad.isDenied, `无效令牌未被拒：http=${bad.http} code=${bad.code}`).toBe(true);

  // ② 界面层：把无效令牌写进 localStorage 再进个人页 ⇒ 必须「当前页引导重登」，不得整页跳登录路由、不得白屏
  await page.addInitScript(() => {
    try {
      window.localStorage.setItem('portal_token', 'QA2-invalid-signature-token');
    } catch {
      /* 由下面的可见性断言兜住 */
    }
  });
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto('/#/me');
  await expect(page, '契约 §1.3：401 不整页跳转').not.toHaveURL(/#\/(login|register)/);
  const guide = page.locator(`${SEL.authModal}, ${SEL.toast}`);
  await expect(guide.first(), '无效令牌必须出现重登引导（弹窗或 toast，`http.ts:141` → auth.onUnauthorized）').toBeVisible({ timeout: 20_000 });
  const toastText = (await page.locator(SEL.toast).allInnerTexts()).join(' / ').replace(/\s+/g, ' ');
  test.info().annotations.push({ type: 'B06 toast 实测', description: toastText || '（无 toast，仅弹窗）' });
  expect(errs, `401 路径不得抛未捕获异常：${errs.slice(0, 2).join(' | ')}`).toHaveLength(0);
});

test('TC-B07 公开接口携带伪造 Bearer → 按游客处理、公开页正常渲染不报错 @P1 @privilege @security', async ({ page }) => {
  // 用 route 注入（`setExtraHTTPHeaders` 会被前端自己的头覆盖，注入不到＝假绿，所以走 fetch 转发）
  await page.route('**/portal/public/**', async (route) => {
    const resp = await route.fetch({ headers: { ...route.request().headers(), Authorization: `Bearer ${BAD_TOKEN}` } });
    await route.fulfill({ response: resp });
  });
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));

  await page.goto('/#/');
  await expect(page.locator(SEL.heroRoot), '带无效令牌的公开首页必须照常渲染').toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SEL.failState)).toHaveCount(0);
  await expect(page.locator(SEL.toast)).toHaveCount(0); // 契约 §1.2：无效/后台令牌按游客处理，不得报 401 文案

  await page.goto('/#/items');
  await expect(page.locator(SEL.itemsPanel)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SEL.failState)).toHaveCount(0);
  expect(errs, `公开链路带伪造令牌不得抛异常：${errs.slice(0, 2).join(' | ')}`).toHaveLength(0);
});

test('TC-B08 clientid 与令牌不匹配 → 门户侧不绑 clientid（契约 02 §1.2），但只能读到本人数据 @P2 @privilege', async ({ page, request }) => {
  const s = await portalIdentity(page, request);
  /**
   * **v4.6.6 改锚：我原来的红不成立，撤回自证**。
   * 上一版判点写成「clientid 不匹配必须按未授权处理」，锚的是**基线** `SaInterceptor` 的 clientid 强校验；
   * 一手实码否证：`PortalAuthController:37` 是**类级 `@SaIgnore`**，`:33-34` 注释逐字自述——
   *   「门户令牌由 `currentUserId()` 自行校验，避免基线 SaInterceptor 的 clientid 头强校验把门户请求判成后台请求
   *    （02 §1.2 只要求令牌体系隔离）」。
   * ⇒ 门户口径**有意不绑 clientid**，是设计选择不是缺陷；我拿基线口径打门户＝**假红**（第 3 枚夹具账，见回报 §三）。
   * 改锚后的可证形态（越权面才是这里该证的）：`clientid` 错值与**完全不带该头**都必须只回**本人**这一条，
   *   且不得 500／不得回他人 `userId`/`login_email`。后台侧仍强绑权限——B04 实测五枚全 403，两套口径不混用。
   */
  const base = await (await request.get(`${API}/auth/portal/me`, { headers: s.headers })).json();
  const b = (base?.data ?? {}) as Record<string, unknown>;
  const ctl = { code: Number(base?.code ?? 0), userId: String(b?.userId ?? ''), email: String(b?.email ?? '') };
  test.info().annotations.push({ type: 'B08 对照组（正确 clientid）', description: `code=${ctl.code} 回显 email===我建的号=${ctl.email === s.email}` });
  expect(ctl.code, '对照组失效：正确 clientid 读不到本人数据，下面两条判读无意义').toBe(200);
  expect(ctl.userId.length, '对照组未回 userId ⇒ 无法做归属比较，本例判据受阻').toBeGreaterThan(0);
  expect(ctl.email, '对照组的 login_email 不是我本轮建的号（夹具身份错位）').toBe(s.email);

  const variants: Array<[string, Record<string, string>]> = [
    ['错值 clientid', { ...s.headers, clientid: 'QA2-wrong-clientid' }],
    ['缺 clientid', { Authorization: `Bearer ${s.token}` }],
  ];
  for (const [label, headers] of variants) {
    const resp = await request.get(`${API}/auth/portal/me`, { headers });
    const body = await resp.json().catch(() => ({}) as Record<string, unknown>);
    const d = (body?.data ?? {}) as Record<string, unknown>;
    const code = Number(body?.code ?? 0);
    test.info().annotations.push({ type: `B08 ${label}`, description: `http=${resp.status()} code=${code} msg=${String(body?.msg ?? '')} 同属本人=${String(d?.userId ?? '') === ctl.userId && String(d?.email ?? '') === ctl.email}` });
    expect(code, `${label} 后门户口径异常（应仍按令牌自校验返回业务态）：code=${code} msg=${String(body?.msg ?? '')}`).toBe(200);
    expect(String(d?.userId ?? ''), `${label} 读到了非本人 userId ⇒ 越权`).toBe(ctl.userId);
    expect(String(d?.email ?? ''), `${label} 读到了非本人 login_email ⇒ 越权`).toBe(ctl.email);
  }
});

test('TC-B09 门户登录入口失败文案不泄漏账号存在性（两支必须逐字同串） @P1 @privilege @security', async ({ page, request }) => {
  const s = await portalIdentity(page, request);
  const unregistered = { email: `qa2-nonexist-${Date.now().toString(36)}@qa.example.com`, password: 'Abcd12345' };
  const a = await (await request.post(`${API}/auth/portal/login`, { data: unregistered })).json();
  // 只发 1 次错密码：循环打会撞 PortalLoginGuard 的失败计数，把「我自己的号」锁掉，属自伤（见文件头 ⚠）
  const b = await (await request.post(`${API}/auth/portal/login`, { data: { email: s.email, password: 'WrongPass123' } })).json();
  const ma = String(a?.msg ?? '');
  const mb = String(b?.msg ?? '');
  test.info().annotations.push({ type: 'B09 两支失败文案', description: `未注册=「${ma}」 已注册号错密码=「${mb}」` });
  expect(mb, `已注册号错密码文案非契约值：「${mb}」`).toBe(TXT.msgBadCred);
  expect(ma, `未注册邮箱文案非契约值：「${ma}」`).toBe(TXT.msgBadCred);
  expect(ma).toBe(mb); // 存在性不泄漏的**唯一可证形态**：两支完全同串
  expect(`${ma}|${mb}`.includes('禁用'), '失败文案不得出现「禁用」这类状态泄漏').toBe(false);
});

test('TC-B10 不存在资源 → 各页失败态（结构不变量硬断 ＋ 文案逐条交契约核对） @P1 @privilege', async ({ page }) => {
  const cases: Array<[string, string]> = [
    [`/item/${encodeURIComponent('zzz-not-a-slug-zzz')}`, '智能体详情'],
    [`/tool/${encodeURIComponent('ZZZZ')}`, '工具箱详情（种子 A01 之外的码）'],
    ['/content/999999999', '资讯详情'],
    ['/course/999999999', '课程详情'],
    [`/navs?cat=${encodeURIComponent(SEED.badCategoryCode)}`, '停用分类'],
  ];
  for (const [path, label] of cases) {
    const errs: string[] = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`/#${path}`);
    // v4.6.7 修我自己的假读数：`/#/content/x` → `/#/course/y` 是**同文档 hash 变更**，不触发 reload，
    // 上一站的 `.fail-state` 在路由过渡里可能仍挂载 ⇒ 直接 `first()` 会把**前一页的文案**记到本页账上
    // （11:23 实测：course 那条读出了 content 的「未找到这篇内容 / 浏览资讯中心」，而 44be076 与 develop 现头
    //  两份 CourseDetailView.vue:103/106 都是「未找到这门课程 / 浏览公开课程」⇒ 那是我的**陈旧读数**，不是产品串页）。
    // 收口：先钉 URL 真到位，再等失败态**恰好一枚**，最后才取文案。
    await expect(page, `${label} 路由未真正到位（hash 变更被判读成同页）`).toHaveURL(new RegExp(`#${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    await expect(page.locator(SEL.failState), `${label} 失败态应为当前页的那一枚（不得残留上一站）`).toHaveCount(1, { timeout: 20_000 });
    const fail = page.locator(SEL.failState).first();
    await expect(fail, `${label}（${path}）失败态必须可见、不得白屏`).toBeVisible({ timeout: 20_000 });
    const text = (await fail.innerText()).replace(/\s+/g, ' ').trim();
    expect(text.length, `${label} 失败态文案为空壳（只有容器没有文案）`).toBeGreaterThan(0);
    test.info().annotations.push({ type: `B10 ${label} 实测文案`, description: `${page.url().split('#')[1]} :: ${text.slice(0, 120)}` });
    expect(errs, `${label} 失败路径抛未捕获异常：${errs.slice(0, 1).join('')}`).toHaveLength(0);
  }
  // 停用分类那条我已核过实码文案（`TXT.msgNavCatFailed`），单独硬断一次，防整例只测"有文案"
  if (!SEED.badCategoryCode.startsWith('TODO')) {
    await page.goto(`/#/navs?cat=${encodeURIComponent(SEED.badCategoryCode)}`);
    await expect(page.locator(SEL.failState).first()).toContainText(TXT.msgNavCatFailed);
  }
});

test('TC-B11 草稿/下架智能体不可达（详情落 601 失败态 ＋ 上架列表 0 枚） @P1 @privilege', async ({ page }) => {
  // 前置缺锚点就 BLOCKED，不打红也不假绿：`fixtures/seed.ts:9/:11` 的 draft/offline slug 至今是 `TODO-…` 占位。
  const draft = process.env.QA_SEED_AGENT_DRAFT_SLUG ?? SEED.agentDraftSlug;
  const offline = process.env.QA_SEED_AGENT_OFF_SLUG ?? SEED.agentOffSlug;
  test.skip(draft.startsWith('TODO') || offline.startsWith('TODO'), 'BLOCKED：缺草稿/下架智能体的现网 slug 锚点（需乔峰 WP-01 种子定稿或 PM 注入 QA_SEED_AGENT_*_SLUG）');

  for (const slug of [draft, offline]) {
    await page.goto(`/#/item/${encodeURIComponent(slug)}`);
    const fail = page.locator(SEL.failState).first();
    await expect(fail, `下架/草稿 agent ${slug} 不该可访问`).toBeVisible({ timeout: 20_000 });
    // h2 硬断＝601 msg 直透（`PortalPublicServiceImpl:41 MSG_AGENT_GONE` ↔ 契约 `TXT.msgAgentGone`，
    // 12:29 两枚 slug 一手同值）；**p 只 annotate 不硬断**——`ItemDetailView` 的 p 正挂在 UI-R1.3-08（P2，误导型文案）
    // 待改清单里，叶问 `a46ee69` 已落 develop 但 5175 仍钉 `ddd9cff`，写死就是把「未部署」当成产品结论。
    await expect(fail.locator('h2').first(), `${slug} 失败态 h2 非 601 契约串`).toContainText(TXT.msgAgentGone);
    test.info().annotations.push({
      type: `B11 详情侧 ${slug}`,
      description: `h2=「${(await fail.locator('h2').first().innerText()).trim()}」 p=「${(await fail.locator('p').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim()}」（p 候 UI-R1.3-08）`,
    });
  }
  // ★ v4.6.8 改判点（这条是我窗内自抓的**假绿**，不是产品问题）：
  //   上一版只等 `toolGrid` 可见就断「卡片 0 枚」——而 `div.tool-grid[role="list"]` **在骨架态就存在**，
  //   12:28 我用独立探针读到的是 `cards=0 / aria-busy="true"`（加载中的 0＝必然 0，判点等于没设）。
  //   正解＝items-view.spec.ts:73-75 那套 G5 收口：等 `aria-busy="false"` ＋ 已有真实内容行，才有资格断 0。
  await page.goto('/#/items');
  const grid = page.locator(SEL.toolGrid).first();
  await expect(grid, '列表栅格必须存在').toBeVisible({ timeout: 20_000 });
  await expect(grid, 'B11 读数前 `aria-busy` 必须已落 false（骨架态的 0 枚不算证据）').toHaveAttribute('aria-busy', 'false', { timeout: 25_000 });
  const cards = page.locator(`${SEL.toolGrid} ${SEL.gridItem} ${SEL.toolCard}`);
  await expect(cards.first(), 'B11 读数前栅格必须已有真实内容行（否则「0 枚」是空集假绿）').toBeVisible({ timeout: 25_000 });
  const cardCount = await cards.count();
  for (const slug of [draft, offline]) {
    const hits = await page.locator(`${SEL.toolCard}[href*="${slug}"]`).count();
    test.info().annotations.push({ type: `B11 列表侧 ${slug}`, description: `已加载卡片=${cardCount} 枚（首页口径，pageSize=12／在线 24） 命中=${hits}` });
    expect(hits, `草稿/下架 agent ${slug} 出现在上架列表里`).toBe(0);
  }
  const foot = (await page.locator(SEL.footCount).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  test.info().annotations.push({ type: 'B11 底部计数自证', description: foot.slice(0, 80) || '（无 .foot-count）' });
  // 首页只有 12 枚（底部自证「已加载 12 / 24」）⇒ 只断首页会把「首页没有」写成「列表没有」。
  // 这里再点一次「加载更多」把全量拉齐，对两枚 slug 复判一遍，闭掉分页残余风险。
  const more = page.getByRole('button', { name: TXT.btnLoadMore });
  if ((await more.count()) > 0 && (await more.isEnabled())) {
    await more.click();
    await expect.poll(async () => await cards.count(), { timeout: 25_000 }).toBeGreaterThan(cardCount);
  }
  const fullCount = await cards.count();
  for (const slug of [draft, offline]) {
    const hitsFull = await page.locator(`${SEL.toolCard}[href*="${slug}"]`).count();
    test.info().annotations.push({ type: `B11 列表侧(全量) ${slug}`, description: `已加载卡片=${fullCount} 枚 命中=${hitsFull}` });
    expect(hitsFull, `草稿/下架 agent ${slug} 出现在上架列表全量里`).toBe(0);
  }
});
