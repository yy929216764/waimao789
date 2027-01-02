// WP-11a 测试环境配置。所有凭据只从环境变量读取；本文件与报告输出均不得包含任何口令值。
// 变量清单见同目录 .env.example；用例文档见 ../cases/11a-api-cases.md。
'use strict';
const path = require('path');

function envInt(name, dflt) {
  const v = process.env[name];
  return v === undefined || v === '' ? dflt : Number(v);
}

function envFlag(name) {
  return process.env[name] === '1';
}

const cfg = {
  // 被测后端（docs/07 V3.27 ⑥ + V3.34 ⑥：唯一被测实例 192.168.31.183:6039，114 不得再起第二个后端）
  baseUrl: (process.env.QA_BASE_URL || 'http://192.168.31.183:6039').replace(/\/+$/, ''),
  timeoutMs: envInt('QA1_TIMEOUT_MS', 40000),
  sseTimeoutMs: envInt('QA1_SSE_TIMEOUT_MS', 180000),

  // 基线口径（V3.33 ①：以「执行时刻 develop 头」为基线并写明 SHA；派单 SHA 6f5730d 降为最低祖先要求）
  baseline: process.env.QA1_BASELINE || '6f5730d',
  developHead: process.env.QA1_DEVELOP_HEAD || '',
  runtimeHead: process.env.QA1_RUNTIME_HEAD || '',

  // 百炼真调护栏（口径同 code/qa/bailian-realcall-ledger.md）
  invokeChannel: (process.env.QA1_INVOKE_CHANNEL || 'stub').toLowerCase(),
  // 被测实例的 `portal.invoke.timeout`（秒，默认 120）。GATE-01 用它算桩 `slow` 的时长签名下限：
  // `PortalStubChannel:56-59` 睡 `timeoutMs+500` 才回超时，所以「时长 < timeout − 5 s」即判桩未接管。
  // 后端把这个值做成配置（`PortalConstants.CFG_INVOKE_TIMEOUT`），故必须可注入、不得写死。
  invokeTimeoutSeconds: envInt('QA1_INVOKE_TIMEOUT_S', 120),
  // 幂等重放靶（BE-2 seq=323 二 交付的库侧 `request_no`）：让 IDEM-01 能打在**真实成功样本**上，
  // 而不是只能复用同进程 INV-01 的产物。UUID 不是凭据（PM 已确认可入报告），故允许注入。
  replayInvocationId: process.env.QA1_REPLAY_INVOCATION_ID || '',
  replayRequestNo: process.env.QA1_REPLAY_REQUEST_NO || '',
  replayAgentId: process.env.QA1_REPLAY_AGENT_ID || '',

  liveInvokeBudget: envInt('QA1_LIVE_INVOKE_BUDGET', 100),
  liveStopAt: envInt('QA1_LIVE_STOP_AT', 90),
  liveInvokeUsedBase: envInt('QA1_INVOKE_USED_BASE', 10),
  // 全队累计下限（fail-safe）：取台账「对账定版」的总数（PM V3.65 一：13/100，1012–1018 五条为对账追记）。
  // 为什么要有这一行：base 靠人工注入、mine 靠本机账本文件，两者任一丢失（换会话 / 账本未入库被重置）
  // 都会把全队用量**少算**，而少算＝更容易越界——护栏反向失效。下限直接封住这个方向：
  // 本机计数怎么漂，harness 都不许认为全队少于台账定版数。台账每次追记必须同步这个数。
  liveInvokeTeamFloor: envInt('QA1_INVOKE_TEAM_FLOOR', 13),
  allowRealBurst: envFlag('QA1_ALLOW_REAL_BURST'),
  ledgerDir: path.join(__dirname, '..'),
  ledgerFile: process.env.QA1_INVOKE_LEDGER || path.join(__dirname, '..', '.invoke-ledger.json'),

  // V3.27 ③ 供应商/模型断言基准（值取自 V1.0.3 种子，非机密；DB 实读为准，网关换址用环境变量覆盖）
  customApiHost: process.env.QA1_CUSTOM_API_HOST
    || 'https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/compatible-mode/v1',
  providerCodesRequired: ['bailian', 'internal', 'custom_api'],

  // 183 集成库只读连接（凭据只走环境变量或仓库外文件，绝不入库 / 入消息 / 入日志）
  db: {
    host: process.env.QA1_DB_HOST || '127.0.0.1',
    port: envInt('QA1_DB_PORT', 3306),
    user: process.env.QA1_DB_USER || '',
    password: process.env.QA1_DB_PASSWORD || '',
    database: process.env.QA1_DB_NAME || 'waimao789',
  },


  // 测试数据隔离前缀（SOP：赵飞燕统一 qa1_）
  prefix: process.env.QA1_PREFIX || 'qa1_',

  // 门户测试主账号（预注册或种子；口令只进环境变量）
  portal: process.env.QA1_PORTAL_EMAIL
    ? { email: process.env.QA1_PORTAL_EMAIL, password: process.env.QA1_PORTAL_PASSWORD || '' }
    : null,
  portalSecond: process.env.QA1_PORTAL_EMAIL_B
    ? { email: process.env.QA1_PORTAL_EMAIL_B, password: process.env.QA1_PORTAL_PASSWORD_B || '' }
    : null,

  // 后台账号（基线 /auth/login；口令由 PM 线下注入，绝不入库/入消息）
  admin: process.env.QA1_ADMIN_USER
    ? { username: process.env.QA1_ADMIN_USER, password: process.env.QA1_ADMIN_PASSWORD || '', clientId: process.env.QA1_ADMIN_CLIENT || 'pc' }
    : null,

  // 高影响用例开关（默认关闭）
  run: {
    liveInvoke: envFlag('QA1_RUN_LIVE_INVOKE'), // 真实/SSE 调用链路
    concurrency: envFlag('QA1_RUN_CONCURRENCY'), // 20 并发扣减
    lockTest: envFlag('QA1_RUN_LOCK_TEST'),      // 登录失败锁（会锁住专用账号）
    demoReset: envFlag('QA1_RUN_DEMO_RESET'),    // 重置演示数据（整库级，需 PM 许可）
    perf: envFlag('QA1_RUN_PERF'),               // P95 性能采样
  },
  perfSamples: envInt('QA1_PERF_SAMPLES', 60),
  perfP95Ms: envInt('QA1_PERF_P95_MS', 300),
};

// 报告脱敏：任何对象里出现的口令值统一替换
const SECRETS = [
  cfg.portal && cfg.portal.password,
  cfg.portalSecond && cfg.portalSecond.password,
  cfg.admin && cfg.admin.password,
  cfg.db && cfg.db.password,
].filter((x) => x && x.length >= 3);

function redact(text) {
  let s = String(text == null ? '' : text);
  for (const secret of SECRETS) s = s.split(secret).join('***');
  return s;
}

module.exports = { cfg, redact };
