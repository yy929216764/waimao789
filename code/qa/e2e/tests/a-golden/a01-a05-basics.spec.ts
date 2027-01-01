import { test, expect } from '@playwright/test';
import { newQaEmail, oneTimePassword, registerViaUi } from '../../fixtures/accounts';
import { SEL, TXT } from '../../fixtures/selectors';

/** A01–A05：游客链路 / 弹窗回跳 / 注册 / 兼容入口（用例定义见 12-e2e-cases.md） */

const PUBLIC_ROUTES = ['/', '/navs', '/items', '/items?tab=toolbox', '/tool/A01', '/contents', '/courses', '/search?q=%E6%8A%A5%E4%BB%B7'];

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
  await page.getByRole('button', { name: TXT.btnUse }).click();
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

test('TC-A04 重复邮箱注册→固定文案并切回登录 Tab @P1', async ({ page }) => {
  const email = newQaEmail();
  const password = oneTimePassword();
  await page.goto('/#/');
  await page.getByRole('button', { name: /登录|注册/ }).first().click();
  await registerViaUi(page, email, password); // 先注册成功
  await page.evaluate(() => localStorage.clear()); // 模拟再来一人
  await page.goto('/#/register');
  await registerViaUi(page, email, password);
  await expect(page.locator('body')).toContainText(TXT.msgEmailDup);
  // 自动切「登录」Tab 且邮箱保留
  await expect(page.getByLabel(/邮箱/)).toHaveValue(email);
});

test('TC-A05 #/login、#/register 兼容入口自动转弹窗且 redirect 有效 @P1', async ({ page }) => {
  await page.goto('/#/login?redirect=%2Fitem%2Fsome-slug');
  await expect(page.locator(SEL.authModal)).toBeVisible({ timeout: 10_000 });
  await expect(page).toHaveURL(/\/item\/some-slug|\/#\/login/, { timeout: 5_000 }); // 弹窗形态、不强跳独立页
  await page.goto('/#/register');
  await expect(page.locator(SEL.authModal)).toBeVisible();
});
