import { test, expect, type Page, type Response } from '@playwright/test';
import { newQaEmail, oneTimePassword, registerViaUi } from '../../fixtures/accounts';
import { tableOf } from '../../fixtures/net';
import { SEL, TXT } from '../../fixtures/selectors';

/** A01–A05：游客链路 / 弹窗回跳 / 注册 / 兼容入口（用例定义见 12-e2e-cases.md） */

const PUBLIC_ROUTES = ['/', '/navs', '/items', '/items?tab=toolbox', '/tool/A01', '/contents', '/courses', '/search?q=%E6%8A%A5%E4%BB%B7'];
/* PLACEHOLDER_ROUTES 已按 PM docs/07 V3.46 ⑤.2 / V3.51 ⑤.2 删除：
   PR #37 已由 675e3c2 合入 develop（Home/Items/Contents/Courses/Me 系全部落地），
   「骨架消失=数据到达」对全部公开路由恢复硬断言，不再用豁免表吸收「页面未实现」。 */

/**
 * 两个「本应进 `fixtures/selectors.ts`」的键暂置本地（2027-01-02 QA-2 避让决定，报 PM）：
 * develop `b77ee12`（06:40:52 并行 v4 包）已把 selectors.ts 重写 +62/−14，我那两处 hunk 必冲突，
 * 故本轮不改共享文件，改为 spec 内常量；**待并入 selectors.ts 的两行我已单列在回报里**，
 * 由 PM 指定唯一口径/时机后我做一次集中收口（届时删掉这两个常量即可，用例不重写）。
 */
/** 智能体动态字段：同容器还有 `select.input`，宽口径 `[id^="field-"]` 会命中它 → `fill()` 报「not an input」（TC-A02 实测） */
const FIELD_INPUT = 'input[id^="field-"], textarea[id^="field-"]';
/** 个人中心未登录引导态（FE-1 seq=91 / portal-selectors v1.1.4；PM V3.46 ⑤.2：判它 + 弹窗，禁判 `.fail-state`） */
const AUTH_GUIDE = '.auth-guide';

/**
 * 注册失败取证（V3.27 ①）：切「注册」Tab → 填表 → 协议勾选（存在则勾）→ 提交，尽力捕获 /auth/portal/register 响应。
 * 返回 null = 前端发请求前拦截（2027-01-02 真机实测：空邮箱与非法邮箱均被前端拦下，未发请求）。
 * Tab 是 `role="tab"`，用 getByRole('button') 定位恒 0 命中（旧缺陷 D-QA2-01 已修）。
 */
async function submitRegister(page: Page, email: string, password: string) {
  const pending = page
    .waitForResponse((r) => r.url().includes('/auth/portal/register'), { timeout: 8_000 })
    .catch(() => null);
  await page.locator(SEL.authTabs).getByRole('tab', { name: '注册' }).click();
  await page.getByPlaceholder('name@example.com').fill(email);
  await page.locator(`${SEL.authModal} input[type="password"]`).first().fill(password);
  const box = page.locator(`${SEL.authModal} input[type="checkbox"]`).first();
  if ((await box.count()) > 0) await box.check({ force: true }).catch(() => {});
  await page.getByRole('button', { name: TXT.btnRegisterSubmit }).click();
  return pending;
}

/**
 * 请求若发生 → 必须「HTTP 200 + code 500 + 逐字文案」；
 * 请求未发生 → 前端必须给 `feFallback` 文案，返回 'frontend-intercepted' 供回报记观察项（后端三件套归 QA-1 api suite）。
 * 注意：`feFallback` 与 `msg` 不等时（例：空邮箱被前端报成「格式非法」），本例仍判通过但**必须记 P2 缺陷候选**——
 * 前端校验文案应与后端契约一致（docs/07 V3.41 ④），不得静默吸收。
 */
async function expectPortalRegisterFailure(page: Page, resp: Response | null, msg: string, feFallback: string) {
  if (resp) {
    expect(resp.status(), `门户业务错误必须走 HTTP 200（V3.27 ①），实际 ${resp.status()}`).toBe(200);
    const body = await resp.json();
    expect(body.code, `期望业务 code=500，实际 ${body.code}`).toBe(500);
    expect(body.msg, `期望后端固定文案「${msg}」，实际「${body.msg}」`).toBe(msg);
    await expect(page.locator('body'), `页面应展示「${msg}」`).toContainText(msg);
    return 'backend';
  }
  await expect(page.locator('body'), `前端拦截时应展示「${feFallback}」`).toContainText(feFallback);
  return 'frontend-intercepted';
}

test('TC-A01 游客浏览全部公开页面不被登录墙阻断 @P0 @smoke', async ({ page }) => {
  for (const r of PUBLIC_ROUTES) {
    await page.goto(`/#${r}`);
    await expect(page.locator(SEL.authModal), `${r} 游客态不应弹登录墙`).toHaveCount(0, { timeout: 10_000 });
    const h = await page.locator('body').innerText();
    expect(h, `${r} 渲染为空`).not.toHaveLength(0);
    expect(h, `${r} 出现旧口径表述`).not.toMatch(/旧双轨|两项服务/);
    await expect(page.locator(SEL.skeleton), `${r} 骨架未消失（数据未到达）`).toHaveCount(0, { timeout: 30_000 });
  }
  // 内容锚点：顶栏命名 + 种子计数抽查
  await page.goto('/#/');
  await expect(page.locator('header')).toContainText('跨境服务门户');
  // 貂蝉 UI-R1.1-06 观察项收口：后端 announcement.enabled=true 时首页公告胶囊必须常态渲染
  const home0 = await fetch(`${process.env.QA_API_BASE ?? 'http://192.168.31.183:6039'}/portal/public/home`).then((r) => r.json());
  if (home0?.data?.announcement?.enabled) {
    await expect(page.locator('.hero-notice'), 'announcement.enabled=true，首页应出现公告胶囊').toHaveCount(1);
  }
});

test('TC-A01B 列表接口出参按顶层 rows/total 读数（V3.34 ⑤.2 读数口径回归锁） @P1', async ({ request }) => {
  const base = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039'; // 6041 已关闭（PM docs/07 现头裁定：唯一被测后端 = 183:6039）
  const body = await request.get(`${base}/portal/public/agents?pageNum=1&pageSize=50`).then((r) => r.json());
  const t = tableOf(body);
  expect(t.rows.length, `TableDataInfo 的 rows 在响应顶层，tableOf() 应取到非空；实际顶层键=${Object.keys(body).join(',')}`).toBeGreaterThan(0);
  expect(t.total, `total 应等于在线智能体数（契约 02 §3.2），实际 ${t.total}`).toBeGreaterThanOrEqual(t.rows.length);
  // 反证：手搓 data.rows 恒空——这正是首轮 agents「rows=0」误判的根因，留此断言防止复发
  expect((body as Record<string, unknown>).data ?? null, '列表接口不应把 rows 塞进 data').toBeNull();
});

test('TC-A02 游客点「开始使用」当前页弹登录+redirect 保留输入 @P0 @smoke', async ({ page, request }) => {
  const base = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';
  const home = await request.get(`${base}/portal/public/home`).then((r) => r.json());
  const slug = home?.data?.agents?.[0]?.slug ?? home?.data?.[0]?.slug; // 真库取数，不用假 slug（旧缺陷 D-QA2-02 已修）
  expect(slug, `/portal/public/home 未返回可用智能体 slug（code=${home?.code}）`).toBeTruthy();
  await page.goto(`/#/item/${slug}`);
  await page.locator(FIELD_INPUT).first().fill('39.9'); // 动态字段 id="field-<code>"，label 含单位与 *
  await page.getByRole('button', { name: TXT.btnUseGuest }).click(); // 游客态 CTA＝「登录后使用」(contract v1.1 已拆三态)
  const modal = page.locator(SEL.authModal);
  await expect(modal).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/item/${slug}`)); // 未整页跳转
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.locator(FIELD_INPUT).first()).toHaveValue('39.9'); // 草稿保留
});

test('TC-A03 邮箱注册成功：自动登录+昵称生成+赠送积分流水 @P0 @smoke', async ({ page }) => {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  // 注册态字段口径（须在登录态成立前验，登录后顶栏不再出现「登录 / 注册」入口）
  await page.locator(SEL.authTabs).getByRole('tab', { name: '注册' }).click();
  await expect(page.locator(SEL.authModal).getByLabel(/验证码/), '注册表单不应出现验证码字段').toHaveCount(0);
  await expect(page.locator(SEL.authModal).getByPlaceholder('name@example.com'), '注册仅邮箱+密码').toHaveCount(1);
  await registerViaUi(page, email, password);
  // 注册即登录态已生效（fixture 已收口成功页「立即开始使用」）
  await page.goto('/#/me');
  await expect(page.locator('body')).toContainText(email.split('@')[0].slice(0, 20)); // 昵称=前缀截断
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('注册赠送');
});

test('TC-A04 重复邮箱注册→HTTP 200 + code 500 + 固定文案并切回登录 Tab @P1', async ({ page }) => {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await registerViaUi(page, email, password); // 先注册成功
  // 模拟「另一个访客」：清凭据 + 整页重载到首页，再从顶栏入口开弹窗（`/#/register` 重载后不保证弹窗，真机实测）
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto('/#/');
  await page.reload();
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await expect(page.locator(SEL.authModal)).toBeVisible({ timeout: 15_000 });
  const resp = await submitRegister(page, email, password);
  await expectPortalRegisterFailure(page, resp, TXT.msgEmailDup, TXT.msgEmailDup); // 失败路径①：邮箱已注册（后端必回，前端不拦）
  // 自动切「登录」Tab 且邮箱保留
  await expect(page.getByLabel(/邮箱/)).toHaveValue(email);
});

test('TC-A04B 注册缺 email→后端「email不能为空」或前端等价拦截，单独计数 @P1', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  const resp = await submitRegister(page, '', oneTimePassword());
  const via = await expectPortalRegisterFailure(page, resp, TXT.msgEmailEmpty, TXT.msgEmailBadFormat); // 失败路径②：email 缺失
  test.info().annotations.push({
    type: via === 'frontend-intercepted' ? 'observation' : 'contract',
    description: via === 'frontend-intercepted'
      ? '前端已拦截空邮箱、未发请求：后端 `email不能为空` 分支 E2E 层不可达，须由 QA-1 api suite（AUTH 缺 email 例）覆盖；' +
        '若前端文案为「请输入正确的邮箱地址」而非「email不能为空」→ 记 P2 缺陷候选（前后端文案应一致，docs/07 V3.41 ④）'
      : '请求已达后端，按 V3.27 ① 三件套通过',
  });
});

test('TC-A04C 注册邮箱格式非法→「请输入正确的邮箱地址」单独计数 @P1', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  const resp = await submitRegister(page, 'not-an-email', oneTimePassword());
  await expectPortalRegisterFailure(page, resp, TXT.msgEmailBadFormat, TXT.msgEmailBadFormat); // 失败路径③：格式非法（前后端同文案）
});

test('TC-A05 #/login、#/register 兼容入口自动转弹窗且 redirect 有效 @P1', async ({ page }) => {
  await page.goto('/#/login?redirect=%2Fitem%2Fsome-slug');
  await expect(page.locator(SEL.authModal)).toBeVisible({ timeout: 10_000 });
  await expect(page).toHaveURL(/\/item\/some-slug|\/#\/login/, { timeout: 5_000 }); // 弹窗形态、不强跳独立页
  await page.goto('/#/register');
  await expect(page.locator(SEL.authModal)).toBeVisible();
});

/**
 * UI-R1.1-03（PM V3.51 ④.1 由 P2 升 **P1**，计入 M4 必修）：
 * 未登录弹窗不随路由清理 → 公开页被登录弹窗挡住，违反冻结口径「未登录不阻断游客浏览」。
 * **分口径写法（叶问 seq=156 三 的要求，我按 PR #40 的实现性质拆成两条锁）**：
 * - 本条只管**非门禁路由**：从门禁页导航到公开页后 `.modal-panel` 必须为 0；**不写成「任意导航后弹窗数恒 0」**，
 *   因为 `#/me`·`#/me/points`·`#/me/records` 是 `meta.portalAuthGate` 门禁页，按设计要由目标页自身重弹（见 TC-A05C）。
 * - 另锁两条：公开页数据必须可达（不被残留弹窗遮）、重开时草稿/redirect 保留。
 * 修复落点：App.vue 原来只清 `drawerOpen`，需同法清 AuthModal（叶问 FE-1，PR #40）。
 */
test('TC-A05B 非门禁路由导航后弹窗清理＋草稿保留（UI-R1.1-03 P1 回归锁） @P1', async ({ page }) => {
  await page.goto('/#/me');
  await expect(page.locator(SEL.authModal), '#/me 游客态应弹 AuthModal').toBeVisible({ timeout: 15_000 });
  await page.locator(SEL.authTabs).getByRole('tab', { name: '注册' }).click();
  const draft = newQaEmail();
  await page.getByPlaceholder('name@example.com').fill(draft);

  await page.goto('/#/contents'); // 导航到非门禁的公开路由
  await expect(page.locator('.modal-panel'), '路由变更后登录弹窗必须关闭（与 drawer 同处理）').toHaveCount(0, { timeout: 5_000 });
  await expect(page.locator(SEL.skeleton), '公开页不得被残留弹窗挡住，数据应到达').toHaveCount(0, { timeout: 30_000 });

  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await page.locator(SEL.authTabs).getByRole('tab', { name: '注册' }).click();
  await expect(page.getByPlaceholder('name@example.com'), '导航后重开弹窗应保留已填邮箱草稿').toHaveValue(draft);
});

/**
 * UI-R1.1-03 修复的**两条副作用守卫**（叶问 PR #40 自己点出的风险面，跑在 5175 与 5176 两侧都该 PASS）：
 * ① 门禁页不被无条件关成 0（否则 `useRequirePortalLogin` 的 onMounted 与路由 watch 抢时序会闪）；
 * ② 公开页主动点「登录」CTA 不能被路由 watcher 秒关（watcher getter 只跟 `route.fullPath`）。
 */
test('TC-A05C 门禁页自身重弹＋公开页主动点 CTA 不被秒关（修复副作用守卫） @P1', async ({ page }) => {
  // ① 门禁页：从公开页导航进 #/me/points，弹窗必须由目标页自身重新弹出
  await page.goto('/#/contents');
  await expect(page.locator('.modal-panel'), '公开页初始不应有弹窗').toHaveCount(0, { timeout: 10_000 });
  await page.goto('/#/me/points');
  await expect(page.locator(SEL.authModal), '门禁页 #/me/points 应由目标自身重弹登录门').toBeVisible({ timeout: 15_000 });

  // ② 非门禁页：主动点 CTA 打开弹窗后，不得被路由 watcher 自己关掉
  await page.goto('/#/navs');
  // 前置归一（2027-01-02 5175 实测）：develop 上 UI-R1.1-03 的残留弹窗 backdrop 会**拦掉公开页顶栏 CTA 的点击**
  // （`locator.click` 20 s 不可动作）——这本身就是该 P1 的第二条症状。为让本条只测「CTA 打开后不被秒关」这一
  // 修复副作用、不与 A05B 重复计账，这里先用 Escape 主动归一状态，再断言。
  await page.keyboard.press('Escape');
  await expect(page.locator(SEL.authModal), 'Escape 应能关掉残留弹窗（归一前置）').toBeHidden({ timeout: 10_000 });
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await expect(page.locator(SEL.authModal), '公开页点登录 CTA 应打开弹窗').toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1_200); // 跨一次路由/渲染节拍，专抓「秒关」
  await expect(page.locator(SEL.authModal), 'CTA 打开的弹窗不得被路由 watcher 秒关').toBeVisible();
});

test('TC-A06G 个人中心未登录＝当前页弹窗 + `.auth-guide`，不整页跳、不渲染 `.fail-state` @P1', async ({ page }) => {
  for (const r of ['/me', '/me/points', '/me/records']) {
    await page.goto(`/#${r}`);
    await expect(page.locator(SEL.authModal), `${r} 未登录应弹 AuthModal`).toBeVisible({ timeout: 15_000 });
    await expect(page, `${r} 不应整页跳转到独立登录页`).toHaveURL(new RegExp(`#/${r.replace('/', '')}`));
    await page.keyboard.press('Escape');
    await expect(page.locator(AUTH_GUIDE), `${r} 应展示 .auth-guide 引导态`).toHaveCount(1);
    await expect(page.locator(SEL.failState), `${r} 未登录不得渲染 .fail-state`).toHaveCount(0);
    // 叶问 seq=185 二：`#/me/records` 的 `meta.portalAuthGate` 在 `0a5c5a0` 上**漏标**（router 只命中 2 处），
    // 该路由退化成「watch 先 closeAuth、页面 onMounted 再 ensure」的时序赌注 → 本条对 records 的读数**条件成立**，
    // 待 PR #42（`d4d0412`，`router/index.ts:101` 补一行）合入后才算稳定销项。/me 与 /me/points 不受影响。
    if (r === '/me/records') {
      test.info().annotations.push({
        type: 'conditional',
        description: '#/me/records 缺 meta.portalAuthGate（PR #42 未合入前该路由的弹窗重弹依赖 Vue flush 次序）→ 本条读数只在「已合入 #42」的运行时上作销项依据',
      });
    }
  }
});
