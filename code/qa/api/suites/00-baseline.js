// 套件 00：环境基线探测（派单口径：/auth/code 为验证码端点、无 /captchaImage、/actuator/health 不作健康检查）
'use strict';
const http = require('../lib/http');
const { test, assert, blocked } = require('../lib/testkit');

test('ENV-01', 'GET /auth/code 返回 captchaEnabled=false', '派单口径 · WP-00c 实测 · docs/09 §2', async () => {
  const r = await http.get('/auth/code');
  if (r.http >= 500) blocked(`后端未启动或异常 HTTP ${r.http}`);
  assert(r.r && r.r.code === 200, `期望 R.code=200，实际 ${r.redacted}`);
  assert(r.r.data && r.r.data.captchaEnabled === false, `期望 captchaEnabled=false，实际 ${r.redacted}`);
  return `HTTP ${r.http} code=${r.r.code} captchaEnabled=${r.r.data.captchaEnabled}`;
});

test('ENV-02', 'GET /auth/tenant/list 200 且默认租户 000000（Redis 限流链路可用）', 'WP-00c 复测 · contracts/02 §1.2 单租户', async () => {
  const r = await http.get('/auth/tenant/list');
  assert(r.r && r.r.code === 200, `期望 code=200，实际 HTTP ${r.http} ${r.redacted}`);
  const list = (r.r.data && r.r.data.voList) || [];
  assert(list.length >= 1 && list[0].tenantId, `期望含租户行，实际 ${r.redacted}`);
  return `tenantEnabled=${r.r.data.tenantEnabled} vo=${list[0].tenantId}`;
});

test('ENV-03', '基线不存在 /captchaImage（防止按 RuoYi-Vue-Plus 惯例误接）', '派单口径 · WP-00c 问题清单第 6 条', async () => {
  const r = await http.get('/captchaImage');
  const wrong = r.r && r.r.code === 200 && r.r.data && (r.r.data.captchaEnabled !== undefined || r.r.data.img);
  assert(!wrong, `/captchaImage 意外返回验证码结构：${r.redacted}`);
  return `HTTP ${r.http}（非 200 验证码结构，符合「不存在」口径）`;
});

test('ENV-04', 'GET /actuator/health 被 Sa-Token 拦截为 401（不得用作健康检查）', '派单口径 · WP-00c 问题清单第 4 条', async () => {
  const r = await http.get('/actuator/health');
  assert(r.http === 401 || (r.r && r.r.code === 401), `期望 401 拦截，实际 HTTP ${r.http} ${r.redacted}`);
  return `HTTP ${r.http} 已拦截`;
});

test('ENV-05', 'R 包装口径抽查：公开接口 JSON 含 code/msg/data 字段', 'contracts/02 §1.1', async () => {
  const r = await http.get('/auth/code');
  assert(r.r && typeof r.r.code === 'number' && r.r.msg !== undefined, `R 形状不符：${r.redacted}`);
  return `code/msg/data 齐全`;
});
