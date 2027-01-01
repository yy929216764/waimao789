// WP-11a 测试环境配置。所有凭据只从环境变量读取；本文件与报告输出均不得包含任何口令值。
// 变量清单见同目录 .env.example；用例文档见 ../cases/11a-api-cases.md。
'use strict';

function envInt(name, dflt) {
  const v = process.env[name];
  return v === undefined || v === '' ? dflt : Number(v);
}

function envFlag(name) {
  return process.env[name] === '1';
}

const cfg = {
  // 被测后端（docs/contracts 联调口径：183:6039，连 114 MySQL/Redis）
  baseUrl: (process.env.QA_BASE_URL || 'http://192.168.31.183:6039').replace(/\/+$/, ''),
  timeoutMs: envInt('QA1_TIMEOUT_MS', 40000),
  sseTimeoutMs: envInt('QA1_SSE_TIMEOUT_MS', 180000),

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
].filter((x) => x && x.length >= 3);

function redact(text) {
  let s = String(text == null ? '' : text);
  for (const secret of SECRETS) s = s.split(secret).join('***');
  return s;
}

module.exports = { cfg, redact };
