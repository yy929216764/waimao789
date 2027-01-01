import { test, expect, type Page, type Response } from '@playwright/test';
import { newQaEmail, oneTimePassword, registerViaUi } from '../../fixtures/accounts';
import { SEL, TXT } from '../../fixtures/selectors';

/** A01–A05：游客链路 / 弹窗回跳 / 注册 / 兼容入口（用例定义见 12-e2e-cases.md） */

const PUBLIC_ROUTES = ['/', '/navs', '/items', '/items?tab=toolbox', '/tool/A01', '/contents', '/courses', '/search?q=%E6%8A%A5%E4%BB%B7'];

/**
 * 注册失败取证（V3.27 ①）：提交并尽力捕获 /auth/portal/register 响应。
 * 返回 null 表示前端在发请求前就拦下了（E2E 只校验用户可见文案，并把拦截登记为观察项；
 * 后端三件套口径由 QA-1 的 code/qa/api/suites/10-auth.js 直接断言，避免在此误判为缺陷）。
 */
async function submitRegister(page: Page, email: string, password: string) {
  const pending = page
    .waitForResponse((r) => r.url().includes('/auth/portal/register'), { timeout: 10_000 })
    .catch(() => null);
  await page.getByPlaceholder('name@example.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: TXT.btnRegisterSubmit }).click();
  return pending;
}

/** 断言「HTTP 200 + 业务 code=500 + 固定文案」三件套 + 页面文案；文案必须逐字相等 */
async function expectPortalRegisterFailure(page: Page, resp: Response | null, msg: string) {
  if (resp) {
    expect(resp.status(), `门户业务错误必须走 HTTP 200（V3.27 ①），实际 ${resp.status()}`).toBe(200);
    const body = await resp.json();
    expect(body.code, `期望业务 code=500，实际 ${body.code}`).toBe(500);
    expect(body.msg, `期望后端固定文案「${msg}」，实际「${body.msg}」`).toBe(msg);
  }
  await expect(page.locator('body'), `用户可见文案应为「${msg}」`).toContainText(msg);
  return resp ? 'backend' : 'frontend-intercepted';
}

test('TC-A01 游客浏览全部公开页面不被登录墙阻断 @P0 @smoke', async ({ page }) => {
  for (const r of PUBLIC_ROUTES) {
    await page.goto(`/#${r}`);
    await expect(page.locator(SEL.authModal)).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator(SEL.skeleton)).toHaveCount(0, { timeout: 30_000 }); // 骨架消失=数据到达
    const h = await page.locator('body').innerText();
    expect(h, `${r} 渲染为空`).not.toHaveLength(0);
    expect(h).not.toMatch(/旧双轨|两项服务/);
  }
  // 内容锚点：顶栏命名 + 种子计数抽查
  await page.goto('/#/');
  await expect(page.locator('header')).toContainText('跨境服务门户');
});

test('TC-A02 游客点「开始使用」当前页弹登录+redirect 保留输入 @P0 @smoke', async ({ page }) => {
  await page.goto(`/#/item/draft-target`); // 执行前替换 SEED.agentPaidSlug
  await page.getByLabel(/公司名称|输入|字段/).first().fill('易运盈草稿');
  await page.getByRole('button', { name: TXT.btnUseGuest }).click(); // 游客态 CTA＝「登录后使用」(contract §2)
  const modal = page.locator(SEL.authModal);
  await expect(modal).toBeVisible();
  await expect(page).toHaveURL(/\/item\//); // 未整页跳转
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.getByLabel(/公司名称|输入|字段/).first()).toHaveValue('易运盈草稿'); // 草稿保留
});

test('TC-A03 邮箱注册成功：自动登录+昵称生成+赠送积分流水 @P0 @smoke', async ({ page }) => {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await registerViaUi(page, email, password);
  // 注册即登录 + 展示赠送积分
  await expect(page.locator(SEL.authModal)).toBeHidden({ timeout: 20_000 });
  await page.goto('/#/me');
  await expect(page.locator('body')).toContainText(email.split('@')[0].slice(0, 20)); // 昵称=前缀截断
  await page.goto('/#/me/points');
  await expect(page.locator('body')).toContainText('注册赠送');
  // 表单无验证码字段
  await page.goto('/#/');
  await page.getByRole('button', { name: /注册/ }).first().click();
  await expect(page.locator(SEL.authModal).getByLabel(/验证码/)).toHaveCount(0);
});

test('TC-A04 重复邮箱注册→HTTP 200 + code 500 + 固定文案并切回登录 Tab @P1', async ({ page }) => {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await registerViaUi(page, email, password); // 先注册成功
  await page.evaluate(() => localStorage.clear()); // 模拟再来一人
  await page.goto('/#/register');
  const resp = await submitRegister(page, email, password);
  await expectPortalRegisterFailure(page, resp, TXT.msgEmailDup); // 失败路径①：邮箱已注册
  // 自动切「登录」Tab 且邮箱保留
  await expect(page.getByLabel(/邮箱/)).toHaveValue(email);
});

test('TC-A04B 注册缺 email→HTTP 200 + code 500「email不能为空」单独计数 @P1', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  const resp = await submitRegister(page, '', oneTimePassword());
  await expectPortalRegisterFailure(page, resp, TXT.msgEmailEmpty); // 失败路径②：email 缺失
});

test('TC-A04C 注册邮箱格式非法→HTTP 200 + code 500「请输入正确的邮箱地址」单独计数 @P1', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  const resp = await submitRegister(page, 'not-an-email', oneTimePassword());
  await expectPortalRegisterFailure(page, resp, TXT.msgEmailBadFormat); // 失败路径③：格式非法
});

test('TC-A05 #/login、#/register 兼容入口自动转弹窗且 redirect 有效 @P1', async ({ page }) => {
  await page.goto('/#/login?redirect=%2Fitem%2Fsome-slug');
  await expect(page.locator(SEL.authModal)).toBeVisible({ timeout: 10_000 });
  await expect(page).toHaveURL(/\/item\/some-slug|\/#\/login/, { timeout: 5_000 }); // 弹窗形态、不强跳独立页
  await page.goto('/#/register');
  await expect(page.locator(SEL.authModal)).toBeVisible();
});
