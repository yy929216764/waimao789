import { expect, type Page, type APIRequestContext } from '@playwright/test';
import { SEL, TXT } from './selectors';

/** 口令红线：种子账号凭据只从环境变量读；动态账号口令为一次性随机值仅存 worker 内存，不落日志/文件 */

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`缺少环境变量 ${name}（写入本机 .env.local，勿提交）`);
  return v;
}

const RUN = `${Date.now()}`;
let seq = 0;

export function newQaEmail(): string {
  return `qa-e2e-${RUN}-${++seq}@${env('QA_MAIL_DOMAIN')}`;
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
  await page.getByRole('button', { name: TXT.btnRegisterSubmit }).click();
  // 成功态不会自动关闭，必须点「立即开始使用」（AuthModal.vue:143）
  await expect(page.getByRole('heading', { name: '注册成功' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: TXT.btnStartNow }).click();
  await expect(page.locator(SEL.authModal)).toBeHidden({ timeout: 15_000 });
}

/** UI 登录（当前页弹窗口径，docs/ui/02 §2.1） */
export async function loginViaUi(page: Page, email: string, password: string) {
  await switchAuthTab(page, '登录');
  await page.getByPlaceholder('name@example.com').fill(email);
  await page.locator(`${SEL.authModal} input[type="password"]`).first().fill(password);
  await page.getByRole('button', { name: TXT.btnLoginSubmit }).click();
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
