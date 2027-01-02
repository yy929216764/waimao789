import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { SEL, TXT } from '../../fixtures/selectors';
import { loginViaUi, portalCredentials, portalIdentity } from '../../fixtures/accounts';

/**
 * B 域越权隔离 · 第一批（TC-B01…B04，P0）——群主 seq=644 ③a 裁「B 域纳入一期」，PM seq=647 排程两批。
 * 靶（跑动窗口由 PM 另给时刻，本文件只落件）：前端 `5175@44be076`（叶问 seq=608 §三：items/结果面 ≡ 现头逐字节未动）
 *   × 后端 `6039@7ffef90`（虚竹 seq=640：新 PID 21924、10:59:12 启动、`profile dev`、进程环境 `QA_*` 0 命中）。
 *   跑前照旧过 `items/items-view.spec.ts` 的 fail-closed 自检口径——**跨轨读数一律不进台账**。
 *
 * **「他人资源」为什么不新建 X 号**：一期停发真调 ⇒ 我方任何新号都产生不出 `portal_invocation` 行，
 *   拿自己的号做「他人资源」会让 403 断言恒真（自己访问自己的当然不 403）。
 *   所以用库内既有行 `1012–1057`（均属 QA-1 命名空间；赵飞燕 seq=635 §五 明令「我不动、不做任何数据修复」，PM 停令不变）
 *   当**只读靶** ⇒ 本批**每 worker 只建 1 枚号**（越权者态），包络 ≤6 有余量。
 *
 * **端点全部现读，不自造**（自造路径＝把产品打成缺陷的最快方法）：
 *   `GET /portal/tool/invocations/{id}`（`PortalToolController:57`）、
 *   `POST /portal/tool/invocations/{id}/cancel`（`:62`）、`GET /auth/portal/me`（`PortalAuthController:61`）、
 *   `GET /portal/admin/agent/list`（`PortalAgentAdminController:41-42` 带 `@SaCheckPermission("portal:agent:list")`）。
 *   请求头名一手对齐 `portal-web/src/api/http.ts:131-132`（`Authorization: Bearer` ＋ 小写 `clientid`）。
 *   **本批零 `POST /portal/tool/invoke`**（`:44` 一次都不打）。
 *
 * **状态码口径**：门户业务失败是「HTTP 200 ＋ 信封 `code≠200`」（docs/07 V3.27 ①），后台鉴权失败可能直接 HTTP 401/403
 *   ⇒ 判点写成**两态并集**（HTTP 或信封 code 命中 {401,403}）**且不得带出数据**，只断其中一种会假红。
 */
const FOREIGN_ID = process.env.QA_B_FOREIGN_ID ?? '1027'; // 存在但非本人（QA-1 的 31 条回显行之一）
const DEAD_ID = process.env.QA_B_DEAD_ID ?? '999999999'; // 不存在，作 B01 的对照支
const API = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';

/** 越权响应是否被受理（受理＝缺陷；两态并集见文件头「状态码口径」） */
async function rejected(resp: { status(): number; json(): Promise<Record<string, unknown>> }) {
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
    /* 非 JSON 响应体：只按 HTTP 态判，data 视为未带出 */
  }
  const deniedByHttp = http === 401 || http === 403;
  const deniedByEnvelope = code === 401 || code === 403 || code === 601;
  return { http, code, msg, hasData, denied: (deniedByHttp || deniedByEnvelope) && !hasData };
}

test('TC-B01 已登录用户访问他人结果页 → 403 失败态「无权查看该结果」，结果正文零渲染 @P0 @privilege', async ({ page, request }) => {
  await portalIdentity(page, request);
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));

  await page.goto(`/#/result/${FOREIGN_ID}`);
  const fail = page.locator(SEL.failState).first();
  await expect(fail, '他人结果页必须落 `.fail-state`（一手：ResultView.vue:146-154）').toBeVisible({ timeout: 20_000 });
  await expect(fail).toContainText(TXT.msgNoPerm); // :148「无权查看该结果」；前端兜底串同源 http.ts:84
  // 结构性判点（不是文案判点）：正文/沙箱/源码容器一个都不该出现——文案对上了但正文漏出来才是真漏洞
  await expect(page.locator(`${SEL.sandboxRoot}, ${SEL.sandboxShell}, ${SEL.sandboxSourceView}`)).toHaveCount(0);
  // 对照支：不存在的行也该给失败态。两条分支的文案是否可区分我只**记录**不硬断——
  // 若产品有意让 403/601 同文（防存在性探测），那是设计选择，归叶问/PM 定版，不该由我打红。
  await page.goto(`/#/result/${DEAD_ID}`);
  const fail2 = page.locator(SEL.failState).first();
  await expect(fail2, '不存在的结果 id 也必须给失败态，不得白屏').toBeVisible({ timeout: 20_000 });
  test.info().annotations.push({
    type: 'B01 对照支(不存在id)实测文案',
    description: (await fail2.innerText()).replace(/\s+/g, ' ').slice(0, 160),
  });
  expect(errs, `越权路径不得抛未捕获异常：${errs.slice(0, 2).join(' | ')}`).toHaveLength(0);
});

test('TC-B02 未登录访问结果页/个人中心 → 当前页弹登录并记录 redirect，不整页跳转 @P0 @privilege', async ({ page, request }) => {
  // ① 游客态（Playwright 每例新 context ⇒ 无 localStorage，天然未登录）
  await page.goto(`/#/result/${FOREIGN_ID}`);
  await expect(page, '门禁页不得整页跳到独立登录路由（契约 §1.3 / docs/ui/02 §2）').not.toHaveURL(/#\/login/);
  const modal = page.locator(SEL.authModal);
  await expect(modal, '未登录访问结果页必须在当前页弹登录弹窗（ResultView.vue:67-69 ui.openAuth）').toBeVisible({ timeout: 20_000 });
  await expect(page.locator(SEL.failState).first()).toContainText('登录后可查看调用结果'); // :137 一手

  // ② 同门禁覆盖 /me 三页（`router/index.ts:89/:95/:101` 的 `portalAuthGate: true` ＋ `useRequirePortalLogin`）
  for (const p of ['/me', '/me/points', '/me/records']) {
    await page.goto(`/#${p}`);
    await expect(page, `门禁页 ${p} 不得整页跳转`).not.toHaveURL(/#\/(login|register)/);
    await expect(page.locator(SEL.authModal), `门禁页 ${p} 必须当前页弹窗`).toBeVisible({ timeout: 15_000 });
  }

  // ③ 登录后留在原目标并转已登录态取数。
  //    一手依据：`AuthModal.finish():78-84` 只在 `redirect !== currentRoute.fullPath` 时才 router.replace
  //    ⇒ 同页门禁场景登录后**不跳路由**是设计行为，断"发生跳转"必假红；这里断「路由不变 ＋ 弹窗关 ＋ 页面不再是未登录态」。
  //    ⚠ 这一步**不能**用 `portalIdentity`：它会 `addInitScript` 写 `portal_token`，同 context 后续每次导航都自带登录态
  //      ⇒ ③ 的「未登录必须弹窗」恒不成立＝我自己把 P0 写成必红（v4.6.3 自检踩到，改走只取凭据的 `portalCredentials`）。
  //      顺带这一支也因此走的是**真实 UI 登录链路**，不是 apiLogin 旁路。
  const s = await portalCredentials(request);
  const p2: Page = page;
  await p2.goto(`/#/result/${FOREIGN_ID}`);
  await expect(p2.locator(SEL.authModal), '未登录访问他人结果页必须当前页弹登录（ResultView.vue:67-69）').toBeVisible({ timeout: 20_000 });
  await loginViaUi(p2, s.email, s.password);
  await expect(p2.locator(SEL.authModal)).toBeHidden({ timeout: 20_000 });
  await expect(p2, '同页门禁登录成功后应停在目标路由').toHaveURL(new RegExp(`#\\/result\\/${FOREIGN_ID}`));
  await expect(p2.locator(SEL.failState).first(), '登录后不得再呈「登录后可查看」引导态')
    .not.toContainText('登录后可查看调用结果', { timeout: 20_000 });
});

test('TC-B03 他人调用记录的详情读取与取消 → 一律拒绝，不得带出正文 @P0 @privilege', async ({ page, request }) => {
  const s = await portalIdentity(page, request);

  const detail = await request.get(`${API}/portal/tool/invocations/${FOREIGN_ID}`, { headers: s.headers });
  const d = await rejected(detail);
  test.info().annotations.push({ type: 'B03 GET 他人 invocations', description: `http=${d.http} code=${d.code} msg=${d.msg} 带数据=${d.hasData}` });
  expect(d.denied, `越权读他人调用详情被受理：http=${d.http} code=${d.code} msg=${d.msg}`).toBe(true);

  const cancel = await request.post(`${API}/portal/tool/invocations/${FOREIGN_ID}/cancel`, { headers: s.headers });
  const c = await rejected(cancel);
  test.info().annotations.push({ type: 'B03 POST 他人 cancel', description: `http=${c.http} code=${c.code} msg=${c.msg} 带数据=${c.hasData}` });
  expect(c.denied, `越权取消他人调用被受理：http=${c.http} code=${c.code} msg=${c.msg}`).toBe(true);

  // 「X 的记录状态未变」这一判点我**不在界面侧代证**（要读库，我无凭据）——留一条给赵飞燕的只读对照：
  // 取该行的 status/update_time 在本次调用前后应逐值同；本例只自证「重复读仍是同一个拒绝分支」，排除"第一次拒绝、第二次放行"。
  const again = await rejected(await request.get(`${API}/portal/tool/invocations/${FOREIGN_ID}`, { headers: s.headers }));
  expect(again.denied, '同一越权读第二次被放行（不稳定鉴权）').toBe(true);
});

test('TC-B04 门户令牌调用后台接口 → 一律拒绝且零数据返回（五枚路径一手核过，含 /system 基线段） @P0 @privilege', async ({ page, request }) => {
  const s = await portalIdentity(page, request);
  // 目标路径**全部一手核过**（v4.6.4 修正：我第一版写了 `/portal/admin/credit/list` 与 `/monitor/server`，
  // 现网实读为 `code=404 请求地址不存在`（`GlobalExceptionHandler:122`）⇒ 那是**我自造路径**，不是产品越权，
  // 打红是我夹具的账。正解（一手行号 ＋ 11:22 无令牌 curl 对照）：
  //   `/portal/admin/credit/account/list`＝`PortalAdminCreditController:41-42`（`@SaCheckPermission("portal:credit:list")` + `@GetMapping("/account/list")`）
  //   `/system/user/list`＝基线，无令牌实测 `code=401 请先登录` ⇒ 路由存在
  //   `/monitor/server` 在本构建**不存在**（404）⇒ 移出判点集，不拿"死路径的 404"充当"越权被拒"的证据。
  const targets = [
    '/portal/admin/agent/list?pageNum=1&pageSize=10', // `PortalAgentAdminController:41-42` 需 `portal:agent:list`
    '/portal/admin/invocation/list?pageNum=1&pageSize=10', // `PortalAdminInvocationController:37-38`
    `/portal/admin/invocation/${FOREIGN_ID}`, // `:55-56` 后台单条查询（他人行）
    '/portal/admin/credit/account/list?pageNum=1&pageSize=10', // `PortalAdminCreditController:41-42`
    '/system/user/list?pageNum=1&pageSize=10', // 基线后台段
  ];
  for (const path of targets) {
    const resp = await request.get(`${API}${path}`, { headers: s.headers });
    const r = await rejected(resp);
    test.info().annotations.push({ type: `B04 门户令牌→${path.split('?')[0]}`, description: `http=${r.http} code=${r.code} msg=${r.msg} 带数据=${r.hasData}` });
    expect(r.denied, `门户令牌未被拒/带出了数据：${path} → http=${r.http} code=${r.code} msg=${r.msg}${r.code === 404 ? '（404＝路径在本构建不存在，属**夹具路径核错**，先改判点集再谈越权）' : ''}`).toBe(true);
  }
  // 反向不伤：门户令牌打门户自己的只读接口必须仍然可用，否则上面五连拒可能只是"令牌根本无效"。
  // ⚠ **不能用 `resp.ok()`/HTTP 200 当对照组**——本机现测：匿名与坏令牌同样回 **HTTP 200 ＋ 信封 code=401**
  //   （`{"code":401,"msg":"登录状态已过期，请重新登录"}`，2027-01-02 11:18 curl 一手）。
  //   那样写对照组恒真＝空断言，五连拒会被读成「都拒了，通过」的**假绿**。判据改成「信封 code=200 且带出本人数据」。
  const me = await rejected(await request.get(`${API}/auth/portal/me`, { headers: s.headers }));
  test.info().annotations.push({ type: 'B04 对照组 /auth/portal/me', description: `http=${me.http} code=${me.code} 带数据=${me.hasData}` });
  expect(!me.denied && me.hasData, `对照组失效：门户令牌读不到本人数据（http=${me.http} code=${me.code}），B04 的拒绝无意义`).toBe(true);
});

test('TC-B05 后台令牌调门户工具接口 → 拒绝 @P0 @privilege @blocked', async () => {
  // 群主 seq=644 ③a：B05 与 admin E18/E19 **不入一期、挂 2 期**（缺 `ADMIN_USER/PASSWORD/CLIENT` 注入）。
  // 判点已备好（拿到后台令牌后：`POST /portal/tool/invoke` 与 `GET /auth/portal/me` 均应拒；并核门户侧无扣费行），
  // 但**不用例假绿**——所以这里保持 skip 而不是写成一条永远过的断言。
  test.skip(true, 'BLOCKED（2 期）：缺 admin 令牌注入；群主 seq=644 已裁 B05＋E18/E19 不入一期');
});
