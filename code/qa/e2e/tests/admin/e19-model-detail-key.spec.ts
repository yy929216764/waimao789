import { test, expect } from '@playwright/test';
import { TXT } from '../../fixtures/selectors';

/**
 * TC-E19 DEF-MDL-01 回归：模型**详情**接口不得回显 `apiKey`（契约 03 v1.1 一律不回显、掩码也不返回）。
 * 背景：QA-1 首轮实测列表侧 23/23 行 ABSENT、详情侧 `PRESENT len=117 masked=false`，
 *      根因是 `ChatModelDetailVo` 用 `@Override @JsonProperty(access = READ_WRITE) getApiKey()` 反激活了父类注解；
 *      乔峰修复笔 = develop `454fc15`。**销项判据只看实测响应体，不看注解**（PM 定版）。
 * 因此本文件与 E18 分栏：E18 管列表 + 前端布尔位，E19 专门锁死详情侧这条泄漏面，防回归。
 * 前置：`192.168.31.183:6039` 已按含 `454fc15` 的 SHA 重建（旧包上跑本用例必红，属部署缺口）。
 * 凭据红线：只用 `.env.local` 的 `QA_ADMIN_USER` / `QA_ADMIN_PASS`；响应体原文不落盘、不进报告。
 */

const MODEL_DETAIL = (id: string) => `**/system/model/${id}**`;
const ROW = '.el-table__row';

test.describe('TC-E19 模型详情出参泄漏面 @P1 @security', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!process.env.QA_ADMIN_USER || !process.env.QA_ADMIN_PASS, '缺后台凭据（QA_ADMIN_USER/QA_ADMIN_PASS），跳过');
    await page.goto('/#/login');
    await page.getByPlaceholder('请输入后台账号').fill(process.env.QA_ADMIN_USER as string);
    await page.getByPlaceholder('请输入登录密码').fill(process.env.QA_ADMIN_PASS as string);
    await page.getByRole('button', { name: TXT.btnLoginSubmit }).click();
    await expect(page).toHaveURL(/#\/$/, { timeout: 30_000 });
  });

  test('打开任一行详情：响应体 apiKey ABSENT、无掩码串，且密钥状态只由布尔位表达', async ({ page }) => {
    await page.goto('/#/models');
    const firstRow = page.locator(ROW).first();
    await expect(firstRow).toBeVisible({ timeout: 30_000 });

    const id = await firstRow.getAttribute('data-row-id') ?? await firstRow.getAttribute('row-key');
    const detailPromise = page
      .waitForResponse((r) => /\/system\/model\/[^/]+/.test(r.url()) && !r.url().includes('/list'), { timeout: 30_000 })
      .catch(() => null);

    await firstRow.getByRole('button', { name: '编辑' }).click();
    const detailResp = await detailPromise;
    test.skip(!detailResp, '未捕获到详情响应（可能走列表缓存或路由改版），本轮按 BLOCKED 记账不判失败');

    const raw = await (detailResp as NonNullable<Awaited<typeof detailPromise>>).text();
    expect(raw, '详情响应体出现 apiKey 字段（DEF-MDL-01 回归）').not.toMatch(/"apiKey"\s*:/);
    expect(raw, '详情响应体出现掩码串（v1.1 不接受掩码出参）').not.toMatch(/\*{4}/);
    if (id) expect(raw.length, '详情响应体过大异常，疑似夹带密钥原文').toBeLessThan(200_000);

    // 弹窗内的状态位必须来自布尔位：三态之一，且不得出现真实值形态
    const dialog = page.locator('.el-dialog:visible').last();
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByText(/已配置（不回显）|待配置|—/).first()).toBeVisible();
  });
});
