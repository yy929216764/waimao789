// 套件 00：环境基线探测（派单口径：/auth/code 为验证码端点、无 /captchaImage、/actuator/health 不作健康检查）
'use strict';
const http = require('../lib/http');
const { test, gate, assert, blocked } = require('../lib/testkit');

/**
 * GATE-00（PM seq=399 批准的整批第一条，零额度、纯只读）：
 * 现网事故形态是「进程活着、鉴权链正常，但**凡触库的请求全 500**」（6039@8d9b7b9，赵飞燕 seq=395 五，
 * readmark 2027-01-02T10:05:22Z–10:06:09Z 三次采样）。这种坏态下若照常开跑，81 例会在触库处成批
 * 拿到 500 —— 既不是 PASS 也不是可归因的 FAIL，只会被读成产品回归（`DEF-RO-RESET-01` 正是同一族：
 * 基线 `chat_model` 缺 `del_flag` 列而计数 SQL 带该谓词）。所以门禁必须排在**任何触库用例之前**，
 * 且落在套件 00（`run.js` 按文件名序装载 ⇒ 本条是全批第一条被执行的登记用例）。
 * 选靶：`GET /portal/public/agents` 是契约 §3.13 的公开只读列表，无鉴权、不落库写、不建号、不占额度，
 * 且它必须读 `portal_agent*` ⇒ 一次请求同时验「HTTP 层活着」与「数据源+门户表可用」。
 */
gate('GATE-00', '环境冒烟（整批第一条，零额度）：公开只读列表必须 200+code=200，否则判触库通路不可用、整批不启', 'contracts/02 §3.13 · PM seq=399 批准 · 6039 触库全 500 事故 seq=395 五', async () => {
  const r = await http.get('/portal/public/agents?pageSize=1');
  if (!r.r) blocked(`门户公开列表非 JSON/不可达：HTTP ${r.http}（环境门禁，非产品缺陷）`);
  if (r.r.code !== 200) {
    blocked(`触库通路不可用：GET /portal/public/agents → HTTP ${r.http} code=${r.r.code} msg=${r.r.msg}`
      + `｜**本条不判红**（按 PM 口径环境阻塞记 BLOCKED），但这枚 500 本身要报 PM 立案——`
      + `鉴权链正常（无 token 应回 401）而公开读回 500 ⇒ 数据源/表结构问题，非用例问题`);
  }
  const rows = (r.r.rows || (r.r.data && r.r.data.rows) || []);
  return `HTTP ${r.http} code=200 rows=${rows.length} total=${r.r.total != null ? r.r.total : '-'}`;
});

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
