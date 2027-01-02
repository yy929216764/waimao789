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

/**
 * 被测入口必须显式声明（PM docs/07 V3.57 ④ 待办②，2027-01-02 裁定）。
 * 现网并存三个门户实例且可信级不同：5173（SHA 不可证 → 读数一律不入账）、5175（develop 对照）、
 * 5176（PR 修复侧）。靠隐式默认值跑，等于把 M4 读数挂在一个没人自证过的端口上，
 * 也会造出「别人跑到的端口和我的读数不同源」。所以缺 `QA_PORTAL_URL` 一律**启动即报错**；
 * 按 PM 口径**不改共享默认值的语义**，下面那个字面量只作文档参考值保留，不再隐式生效。
 */
if (!process.env.QA_PORTAL_URL) {
  throw new Error(
    'QA_PORTAL_URL 未显式设置：请指定可自证的被测入口并在回报首行写「端口 + 测量时刻运行时 SHA + PID」。' +
      '例：QA_PORTAL_URL=http://192.168.31.114:5175（develop 对照）或 :5176（修复侧）。' +
      '本机可写进 gitignored 的 .env.local；默认端口 5173 自 V3.57 起不再隐式生效。',
  );
}

const PORTAL = process.env.QA_PORTAL_URL ?? 'http://192.168.31.114:5173';
const ADMIN = process.env.QA_ADMIN_URL ?? 'http://192.168.31.114:5174';
const CHANNEL = process.env.QA_CHANNEL ?? 'msedge';

/**
 * 真调预算门禁的配置层兜底（PM docs/07 V3.57 ④ 把 D-QA2-03 升为全员规则）。
 * `a06-a10-invoke.spec.ts` 与 `a11-a15-settle.spec.ts` 会打到 `custom_api` compatible-mode 真实网关，
 * 每笔消耗群主批准的额度（`code/qa/bailian-realcall-ledger.md`）。spec 内的 `requireLiveInvokeBudget()`
 * 只覆盖 A07–A10；**宽 grep（如 `TC-A0` / `@smoke`）仍可能把 a11–a15 一起拉起**，所以这里从配置层整批 `testIgnore`：
 * 未显式 `QA2_RUN_LIVE_INVOKE=1` 时，真调 spec 根本不会被收集——「列不出来」比「跑起来再 skip」更硬。
 * 放在配置层还有一层用意：这两个 spec 由并行会话同时在改，改配置不需要碰它们的文件，避免半截 hunk 覆盖。
 */
const LIVE_INVOKE = process.env.QA2_RUN_LIVE_INVOKE === '1';
const LIVE_INVOKE_IGNORE = /a-golden[\\/](a06-a10-invoke|a11-a15-settle)\.spec\.ts$/;

export default defineConfig({
  testDir: './tests',
  outputDir: './artifacts/test-results',
  timeout: 180_000, // 含 SSE 生成等待；超时用例另有 QA_STUB_TIMEOUT 口径
  expect: { timeout: 15_000 },
  fullyParallel: true,
  /**
   * 并发上限（QA-2 v4.6，PM seq=423 §五 / 赵飞燕 seq=411 §六 包络定版：`--workers≤6`）。
   * 我自己在 seq=379 §二 算出的结构上界：`workerIndex` 26 枚 × 每 worker 一枚号 ⇒ 一场全量跑 ≈26 次注册，
   * 而 `portal:rate:register:<ip>` 桶是**硬编码 10 次/分钟、不读 sys_config**（赵飞燕 seq=372 §二），
   * 75 秒内单角色即可自饱和——症状是 500「操作过于频繁」，会被误读成产品缺陷或别人的写入。
   * 写在配置层而非只靠命令行：命令行参数会被下一次手滑忘掉，配置不会。
   */
  workers: Number(process.env.QA2_MAX_WORKERS ?? 6),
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
      testIgnore: LIVE_INVOKE ? undefined : LIVE_INVOKE_IGNORE, // 真调批次默认不入库收集，见上方门禁注释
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
      name: 'portal-privilege',
      /**
       * B 域越权隔离（TC-B01…B11）——群主 seq=644 ③a 裁「B 域纳入一期」，PM seq=647 排两批：
       * 第一批 `b01-b04-cross-owner.spec.ts`（P0 四枚）、第二批 `b06-b11-boundary.spec.ts`（P1/P2）。
       * 此前**没有 B 域 project**（我 seq=630 §四 的自证：`playwright.config.ts:87-108` 六项里无越权位）
       * ⇒ 这条 project 声明本身就是「B 域从没被收集过、更没跑过」的账面对齐。
       * 零 invoke：两个文件都不打 `POST /portal/tool/invoke`；「他人资源」用库内既有行（见 spec 头）。
       */
      testMatch: /b-privilege[\\/]/,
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
