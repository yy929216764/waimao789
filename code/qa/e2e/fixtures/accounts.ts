import type { Page, APIRequestContext } from '@playwright/test';
import { SEL } from './selectors';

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

/** UI 注册（弹窗双 Tab；字段名以叶问落地为准，入口集中于此） */
export async function registerViaUi(page: Page, email: string, password: string) {
  await page.locator(SEL.authModal).getByRole('button', { name: /注册/ }).click();
  await page.getByLabel(/邮箱/).fill(email);
  await page.getByLabel(/密码/).fill(password);
  await page.getByRole('button', { name: /注册|完成注册|立即注册/ }).click();
}

/** UI 登录（当前页弹窗口径，docs/ui/02 §2.1） */
export async function loginViaUi(page: Page, email: string, password: string) {
  await page.getByLabel(/邮箱/).fill(email);
  await page.getByLabel(/密码/).fill(password);
  await page.getByRole('button', { name: /登录/ }).click();
}

/** 确保登录态：goto 首页，若出现弹窗则注册新账号；返回凭据（内存对象，勿打印 password） */
export async function ensureLoggedUpAccount(page: Page) {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册|我的/ }).first().click().catch(() => {});
  await registerViaUi(page, email, password);
  await page.waitForFunction(() => !document.querySelector('.auth-modal'), undefined, { timeout: 20_000 });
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
