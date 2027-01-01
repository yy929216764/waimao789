import { defineConfig, devices } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 零依赖装载本机 .env.local（不入库；键值见 .env.example）
(() => {
  const p = resolve(__dirname, '.env.local');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
})();

/**
 * WP-12 E2E 配置（测试 B｜陈圆圆）— PM 拍板 2027-01-01：
 * - Playwright @playwright/test + TS；
 * - 浏览器复用 114 系统 Edge（channel: msedge），不可用时设 QA_CHANNEL=chrome 回退；
 *   不下载 Playwright 自带浏览器二进制。
 * - 产物全部落本机 artifacts/（.gitignore），关键截图按需放群共享目录。
 * - 凭据仅从环境变量 / .env.local 读取，任何口令不进代码与报告。
 */

const PORTAL = process.env.QA_PORTAL_URL ?? 'http://192.168.31.114:5173';
const ADMIN = process.env.QA_ADMIN_URL ?? 'http://192.168.31.114:5174';
const CHANNEL = process.env.QA_CHANNEL ?? 'msedge';

export default defineConfig({
  testDir: './tests',
  outputDir: './artifacts/test-results',
  timeout: 180_000, // 含 SSE 生成等待；超时用例另有 QA_STUB_TIMEOUT 口径
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: './artifacts/report', open: 'never' }],
    ['json', { outputFile: './artifacts/results.json' }],
  ],
  use: {
    channel: CHANNEL,
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 20_000,
    ignoreHTTPSErrors: false,
  },
  projects: [
    {
      name: 'portal',
      testMatch: /a-golden[\\/]/, // 第一批：A 域桌面链路；B/C/D/E 域 spec 落地后按需扩 match
      use: { ...devices['Desktop Chrome'], baseURL: PORTAL, channel: CHANNEL },
    },
    {
      name: 'portal-states',
      testMatch: /e-states[\\/]/, // E12/E13：SearchView 已落地（基线 ≥ c62fdd5），桩响应确定性判定
      use: { ...devices['Desktop Chrome'], baseURL: PORTAL, channel: CHANNEL },
    },
    {
      name: 'portal-sandbox',
      testMatch: /c-sandbox[\\/]/, // C 域沙箱四态（main 硬条目，PM V3.39）
      use: { ...devices['Desktop Chrome'], baseURL: PORTAL, channel: CHANNEL },
    },
    {
      name: 'portal-items',
      testMatch: /items[\\/]/, // #/items 首轮（PM V3.47 转陈圆圆覆盖，基线 ≥ e9a4c13，现网 ba8647c）
      use: { ...devices['Desktop Chrome'], baseURL: PORTAL, channel: CHANNEL },
    },
    {
      name: 'portal-mobile',
      testMatch: /mobile[\\/]/, // D14 移动黄金链路（第三批落地）
      use: { ...devices['Desktop Chrome'], baseURL: PORTAL, channel: CHANNEL, viewport: { width: 390, height: 844 } },
    },
    {
      name: 'admin',
      testMatch: /admin[\\/]/, // E15/B05 后台态（待 WP-07 登录页落地）
      use: { ...devices['Desktop Chrome'], baseURL: ADMIN, channel: CHANNEL },
    },
  ],
});
