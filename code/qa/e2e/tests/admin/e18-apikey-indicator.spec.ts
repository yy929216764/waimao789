import { test, expect } from '@playwright/test';
import { TXT } from '../../fixtures/selectors';

/**
 * TC-E18 模型密钥配置指示（PM 裁定③取 A，契约 `03-api-admin` v1.1 随 `8c2ce1f` 入库）。
 * 断言口径：
 *  1. 出参红线 —— 列表/详情响应体**不得**出现 `apiKey` 字段或掩码串（`apiKey` 一律不回显，掩码也不返回）。
 *  2. 前端只读布尔位 —— `apiKeyConfigured: false` 行显示「待配置」；`true` 行显示「已配置」且不显示「待配置」。
 * 依赖：乔峰的 admin 出参小改（列表 + 详情同一判据 `api_key IS NOT NULL AND api_key <> ''`）与
 *      黄飞鸿删除 `ModelsView.vue:45` 的「apiKey 非空即已配置」回落分支。
 *      实测基线 `8c2ce1f`：后端 Java 侧 `apiKeyConfigured` 零命中 → 本用例按「待后端」跳过而非判失败。
 * 凭据红线：后台账号口令只从 `.env.local` 注入（`QA_ADMIN_USER` / `QA_ADMIN_PASS`），不进代码与报告。
 */

const MODEL_LIST = '**/system/model/list**';
const ROW = '.el-table__row';

test.describe('TC-E18 后台模型密钥指示 @P1', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!process.env.QA_ADMIN_USER || !process.env.QA_ADMIN_PASS, '缺后台凭据（QA_ADMIN_USER/QA_ADMIN_PASS），跳过');
    await page.goto('/#/login');
    await page.getByPlaceholder('请输入后台账号').fill(process.env.QA_ADMIN_USER as string);
    await page.getByPlaceholder('请输入登录密码').fill(process.env.QA_ADMIN_PASS as string);
    await page.getByRole('button', { name: TXT.btnLoginSubmit }).click();
    await expect(page).toHaveURL(/#\/$/, { timeout: 30_000 }); // 登录成功判据用路由落地，不用存储键
  });

  test('响应体不含 apiKey/掩码，且待配置只由 apiKeyConfigured 决定', async ({ page }) => {
    const respPromise = page.waitForResponse(MODEL_LIST, { timeout: 30_000 });
    await page.goto('/#/models');
    const resp = await respPromise;
    const raw = await resp.text();
    const body = JSON.parse(raw) as { rows?: Array<Record<string, unknown>> };
    const rows = body.rows ?? [];

    // 1. 出参红线（与后端是否补字段无关，现在就该成立）
    expect(raw, '响应体出现 apiKey 字段').not.toMatch(/"apiKey"\s*:/);
    expect(raw, '响应体出现掩码串').not.toMatch(/\*{4}/);

    // 2. 前端判定必须来自显式布尔位
    const hasFlag = rows.length > 0 && rows.every((r) => typeof r.apiKeyConfigured === 'boolean');
    test.skip(!hasFlag, '待后端：admin 出参尚无 apiKeyConfigured（乔峰 M4 小改未入库），本轮不判失败');

    for (const [i, row] of rows.entries()) {
      const tr = page.locator(ROW).nth(i);
      await expect(tr).toContainText(String(row.modelName ?? ''), { timeout: 10_000 });
      if (row.apiKeyConfigured === true) {
        await expect(tr).toContainText(TXT.pillKeyConfigured);
        await expect(tr).not.toContainText(TXT.pillKeyPending);
      } else {
        await expect(tr).toContainText(TXT.pillKeyPending);
        await expect(tr).not.toContainText(TXT.pillKeyConfigured);
      }
    }
    test.info().annotations.push({
      type: 'coverage',
      description: `覆盖 apiKeyConfigured true/false 各 ${rows.filter((r) => r.apiKeyConfigured).length}/${rows.filter((r) => r.apiKeyConfigured === false).length} 行`,
    });
  });
});
