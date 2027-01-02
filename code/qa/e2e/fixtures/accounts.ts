import { expect, type Page, type APIRequestContext } from '@playwright/test';
import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { SEL, TXT } from './selectors';

/** 口令红线：种子账号凭据只从环境变量读；动态账号口令为一次性随机值仅存 worker 内存，不落日志/文件 */

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`缺少环境变量 ${name}（写入本机 .env.local，勿提交）`);
  return v;
}

/**
 * 命名空间与防碰撞（赵飞燕 seq=235 §七：`Date.now()` + 进程内 seq 是跨进程同毫秒碰撞，不是稳判据）。
 * 位段全部定长，local_part 恒 21 字符 ≤ 现网 `user_name` 的 24 字符截断窗口（`PortalAccountServiceImpl.generateUserName:368` 截 24；
 * 重名时 `:370-372` 追加随机后缀到 30 ⇒ `user_name` 只能做前缀 LIKE，不能做位置/长度法判式）。
 * → **归属一律读 `login_email`**（varchar(100)，门户注册 `:104 updateLoginEmail` 强制落值、未落即整体回滚 ⇒ 门户注册号恒非空）；
 *   **`sys_user.email` 门户链路根本不写**（注册只 set `user_name/nick_name`，`:87-93`）⇒ 按 `email` 列查门户注册号恒 0 命中，
 *   会把「查错列」读成「无越界」＝静默假绿（赵飞燕 seq=573 §Q1c-17 实测；此处比她定版更进一步：正解列是 `login_email`，不是 `user_name`）。
 *   归属谓词必须**两条并报且主谓词命中数 > 0**：`login_email LIKE 'qa2\_%'` 为主，`user_name LIKE 'qa2-%'` 兜底（覆盖无 `login_email` 的后台/历史号）。
 * ⚠ 前缀**不构成命名空间独占**：`QA_NS`（本件 :19）与 develop api harness 的 `QA1_PREFIX`（`code/qa/api/lib/config.js:60` 默认 `qa1_`）
 *   都是环境变量默认值 ⇒ 「`qa1_`＝某人」不成立（赵 seq=573 §三 那枚第三式号即 develop `domain.js:22` 的 `fx` 夹具形态）。独占靠台账，不靠前缀。
 */
const NS = process.env.QA_NS ?? 'qa2';
const c36 = (n: number, w: number) => n.toString(36).padStart(w, '0').slice(-w);
let seq = 0;

/**
 * 建号计数器（QA-2 v4.6，我在 seq=379 §五 对赵飞燕的承诺：RUNLOG 首行写「本轮建号=N（打点值）」）。
 * 口径：记的是**注册尝试**（不是注册成功）⇒ 只会高估不会低估，作为「包络上限」判据方向是安全的。
 * 落盘 `artifacts/created-accounts.log`（gitignored、只落邮箱与 pid，不落口令），
 * 因为 Playwright 是多进程，进程内计数跨 worker 不可加；一行一枚才能对上库里的 `qa2\-%` 行数。
 */
let createdAttempts = 0;
export function createdAccountAttempts() {
  return createdAttempts;
}
function noteCreatedAccount(email: string) {
  createdAttempts += 1;
  try {
    const dir = resolve(__dirname, '../artifacts');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    appendFileSync(resolve(dir, 'created-accounts.log'), `${new Date().toISOString()}\t${process.pid}\t${email}\n`);
  } catch {
    // 打点失败不改变任何测试结论；只在 RUNLOG 记「计数器不可用」，不得静默当成 0 枚。
  }
}

export function newQaEmail(): string {
  // 秒级 stamp(6) + pid(4) + 进程内 seq(2) + 随机段(4) → 定长 21
  const stamp = c36(Math.floor(Date.now() / 1000), 6);
  const pid = c36(process.pid ?? 0, 4);
  const rnd = c36(Math.floor(Math.random() * 36 ** 4), 4);
  return `${NS}-${stamp}${pid}-${c36(++seq, 2)}${rnd}@${env('QA_MAIL_DOMAIN')}`;
}

export function oneTimePassword(): string {
  // 12 位随机字母数字，保证含字母与数字（契约密码规则 8–32 位）
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let p = '';
  for (let i = 0; i < 12; i++) p += chars[Math.floor(Math.random() * chars.length)];
  return /[a-zA-Z]/.test(p) && /[0-9]/.test(p) ? p : p.slice(0, 10) + '7x';
}

/** 弹窗内切换 Tab：AuthModal 的 Tab 是 `role="tab"`（不是 button），getByRole('button') 恒 0 命中 */
async function switchAuthTab(page: Page, tab: '登录' | '注册') {
  await page.locator(SEL.authTabs).getByRole('tab', { name: tab }).click();
  await expect(page.locator(SEL.authTabs).getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
}

/** 协议勾选：现网注册 Tab 有「我已阅读并同意」前置门禁（docs/02 §157 原型未定义，已提 PM 裁定）；存在则勾上，不因它判缺陷 */
async function acceptLegalIfPresent(page: Page) {
  const box = page.locator(`${SEL.authModal} input[type="checkbox"]`).first();
  if ((await box.count()) === 0) return false;
  if (!(await box.isChecked().catch(() => true))) await box.check({ force: true });
  return true;
}

/** UI 注册（2027-01-02 QA-2 真机校准：role=tab 切换 + 协议勾选 + 单密码框 + 成功页「立即开始使用」收口） */
export async function registerViaUi(page: Page, email: string, password: string) {
  await switchAuthTab(page, '注册');
  await page.getByPlaceholder('name@example.com').fill(email);
  await page.locator(`${SEL.authModal} input[type="password"]`).first().fill(password);
  await acceptLegalIfPresent(page);
  noteCreatedAccount(email);
  await page.getByRole('button', { name: TXT.btnRegisterSubmit }).click();
  // 成功态不会自动关闭，必须点「立即开始使用」（AuthModal.vue:143）
  await expect(page.getByRole('heading', { name: '注册成功' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: TXT.btnStartNow }).click();
  await expect(page.locator(SEL.authModal)).toBeHidden({ timeout: 15_000 });
}

/** UI 登录（当前页弹窗口径，docs/ui/02 §2.1）
 *  ⚠ 2027-01-02 B 域窗实测：`getByRole('button', { name: '登录' })` 在结果页门禁态**严格模式命中 3 枚**
 *    （顶栏「登录 / 注册」、失败态「立即登录」、弹窗内 `button.auth-submit`「登录」）⇒ 不加 `exact` 也不加作用域就是必红。
 *    收口口径：限定在 `SEL.authModal` 内 ＋ `exact: true`（实测唯一命中 `button[type=submit].auth-submit`）。
 *    这不是产品缺陷：三枚按钮各自语义正确，是我夹具的判据过宽。
 */
export async function loginViaUi(page: Page, email: string, password: string) {
  await switchAuthTab(page, '登录');
  await page.getByPlaceholder('name@example.com').fill(email);
  await page.locator(`${SEL.authModal} input[type="password"]`).first().fill(password);
  await page.locator(SEL.authModal).getByRole('button', { name: TXT.btnLoginSubmit, exact: true }).click();
}

/** 确保登录态：goto 首页弹窗注册新账号；返回凭据（内存对象，勿打印 password） */
export async function ensureLoggedUpAccount(page: Page) {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册|我的/ }).first().click();
  await registerViaUi(page, email, password);
  // 注册成功赠送页需点「立即开始使用」或自动关闭
  await page.getByRole('button', { name: TXT.btnStartNow }).click().catch(() => {});
  await expect(page.locator(SEL.authModal)).toBeHidden({ timeout: 20_000 });
  return { email, password };
}

/** 接口层直取门户令牌（仅 B 域伪造请求用；值不出现在断言消息） */
export async function portalTokenViaApi(request: APIRequestContext, email: string, password: string): Promise<string> {
  const base = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';
  const resp = await request.post(`${base}/auth/portal/login`, { data: { email, password } });
  const body = await resp.json();
  if (body.code !== 200) throw new Error(`门户登录失败 code=${body.code}`);
  return body.data.access_token as string;
}

/**
 * PM V3.47 授权的 **apiLogin 旁路**（`test/selector-contract/conflicts.md` §6 已允许 `portalTokenViaApi` 预置 `portal_token`）。
 * 边界（PM 钉死）：**只绕登录 UI，不绕任何被测渲染路径**——沙箱 iframe、状态机、页面数据仍走真实前端与真实后端读数。
 * 用法：接口注册（已存在则登录）→ 取 PortalLoginVo → `addInitScript` 写 localStorage（`stores/auth.ts:8–10` 三键）。
 * 报告必须写明「身份经 apiLogin 注入」，不得把它记成「注册链路已通过」。
 */
export async function portalSessionViaApi(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<Record<string, unknown>> {
  const base = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';
  noteCreatedAccount(email);
  const reg = await (await request.post(`${base}/auth/portal/register`, { data: { email, password } })).json();
  let body = reg;
  if (reg?.code !== 200) {
    // 只有「邮箱已存在」这一种注册失败才允许退化到登录；限流/校验类失败必须原样抛出——
    // 否则账号根本没建成，兜底登录必返「邮箱或密码错误」，会把**环境限流**误读成**凭据缺陷**（2027-01-02 07:15 实测踩到）。
    const exists = reg?.code === 500 && /已注册|已存在/.test(String(reg?.msg ?? ''));
    if (!exists) {
      throw new Error(
        `BLOCKED（夹具身份注入受阻）：注册未成 code=${reg?.code} msg=${reg?.msg ?? ''} ` +
          '——非「已注册」分支，不退化登录，避免误判成凭据缺陷',
      );
    }
    body = await (await request.post(`${base}/auth/portal/login`, { data: { email, password } })).json();
  }
  if (body?.code !== 200) throw new Error(`apiLogin 失败 code=${body.code} msg=${body.msg ?? ''}`); // 不含凭据
  return body.data as Record<string, unknown>;
}

let apiSession: Record<string, unknown> | null = null;
let apiEmail = '';
let apiPwd = ''; // 一次性口令仅存 worker 内存

/**
 * worker 内唯一一枚 apiLogin 旁路号（注册限流 10 次/分钟 ⇒ 只建一次、全程复用；**本件不做第二次建号**）。
 * 关键设计：**这里只产凭据，不做任何页面侧副作用**——是否把令牌写进 localStorage 由调用方决定。
 * 原因（v4.6.3 自检踩到的自伤）：`applyPortalStorage` 走 `addInitScript`，一旦调用，**同一 context 后续所有
 * goto 都自带登录态**（localStorage 按 origin 共享，不只是那一次导航）。TC-B02 要断的是「未登录必须当前页弹窗」，
 * 若先注入再进页面，弹窗恒不出现＝**我自己把 P0 用例写成必红**。
 * 返回的 `email` 取**我生成的那一枚**而非 VO 回显：门户 VO 若不回 `email`，按 VO 读会得到空串，
 * 拿空串去 B02 登录 / B09 错密码支会打出「email不能为空」，把**夹具取值失败**误读成**凭据缺陷**（假红）。
 */
async function workerSession(request: APIRequestContext) {
  if (!apiSession) {
    apiEmail = newQaEmail();
    apiPwd = oneTimePassword();
    apiSession = await portalSessionViaApi(request, apiEmail, apiPwd);
  }
  const vo = apiSession;
  return { vo, email: apiEmail || String(vo.email ?? ''), password: apiPwd };
}

/** 把门户身份写进被测端 localStorage（`stores/auth.ts:8-10` 三键；B 域与 A 域共用同一条注入路径，避免两套口径） */
async function applyPortalStorage(page: Page, vo: Record<string, unknown>) {
  await page.addInitScript((data) => {
    try {
      window.localStorage.setItem('portal_token', String(data.access_token ?? ''));
      if (data.client_id) window.localStorage.setItem('portal_clientid', String(data.client_id));
      window.localStorage.setItem(
        'portal_user',
        JSON.stringify({
          userId: String(data.userId ?? ''),
          email: String(data.email ?? ''),
          nickname: String(data.nickname ?? ''),
          avatar: String(data.avatar ?? ''),
          points: Number(data.points) || 0,
        }),
      );
    } catch {
      /* 隐私模式下内存态兜底，由用例自检判 BLOCKED */
    }
  }, vo);
}

/** apiLogin 旁路的「确保登录态」：worker 内复用同一账号（注册限流 10 次/分钟，纪律同赵飞燕） */
export async function ensureLoggedUpAccountApi(page: Page, request: APIRequestContext) {
  const s = await workerSession(request);
  await applyPortalStorage(page, s.vo);
  return { email: s.email, password: s.password, apiInjected: true };
}

/**
 * **只取凭据、绝不写 localStorage** 的身份出口（TC-B02 ③ 那类「必须从未登录态出发走真实 UI 登录」的用例）。
 * 与 `portalIdentity` 共用同一枚 worker 缓存号 ⇒ 不额外建号；口令仅内存。
 */
export async function portalCredentials(request: APIRequestContext): Promise<{ email: string; password: string }> {
  const s = await workerSession(request);
  return { email: s.email, password: s.password };
}

/**
 * B 域（越权隔离）用的身份：同一枚 worker 内复用号，但**同时给出两种消费形态**——
 * ① UI 态（localStorage 注入，走真实前端渲染）②接口态请求头（越权直取只需要令牌，不需要界面）。
 * 请求头名一手对齐 `portal-web/src/api/http.ts:131-132`（`Authorization: Bearer` ＋ 小写 `clientid`），
 * 自造头名会把 401 判成缺陷（假红）。口令只在内存，返回值不含 token 之外的敏感项，且**任何断言消息不得打印 token**。
 */
export async function portalIdentity(page: Page, request: APIRequestContext) {
  const s = await workerSession(request);
  const token = String(s.vo.access_token ?? '');
  if (!token) {
    // fail-closed：没有令牌，越权批的 401/403 断言会全部退化成「未授权也能读到」的假绿，必须停在这儿
    throw new Error('BLOCKED（夹具身份注入受阻）：门户注册未回签发令牌（access_token 缺失），B 域批不判定');
  }
  await applyPortalStorage(page, s.vo);
  return {
    email: s.email,
    password: s.password,
    userId: String(s.vo.userId ?? ''),
    token,
    clientId: String(s.vo.client_id ?? ''),
    headers: { Authorization: `Bearer ${token}`, clientid: String(s.vo.client_id ?? '') } as Record<string, string>,
  };
}

/** 门户接口基址（与 `portalTokenViaApi` 同源，避免两处默认值漂移） */
export const PORTAL_API = process.env.QA_API_BASE ?? 'http://192.168.31.183:6039';

