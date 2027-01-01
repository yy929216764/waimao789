// M4 越权组取证（QA-1 赵飞燕）——必须用非超管账号出读数。
// 依据：PM V3.40 §四「超管跑通不能证明守卫存在」；乔峰 seq=128/133 提供两个仓库外取证账号。
// 账号纪律：
//   qa1low  仅 portal:invocation:list，零 system:config:*、非超管 → 越权面主测
//   qa1ops  带 portal:agent:*、无 system:config:*、非超管 → ADM-06 域内守卫复测
//   qa1int  带 super_admin → 只用于 E6 / 配置类，不得用于任何越权断言
// 凭据只从 183 仓库外文件注入环境变量，绝不进消息 / 仓库 / 报告。
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, skip, blocked } = require('../lib/testkit');

// 哨兵 id：门户域内确定不存在，用于复现「域外 id 静默成功」而绝不误删真实数据。
const OUT_OF_DOMAIN_ID = '1';

function cred(prefix) {
  const u = process.env[prefix + '_USER'];
  if (!u) return null;
  return {
    username: u,
    password: process.env[prefix + '_PASSWORD'] || '',
    clientId: process.env[prefix + '_CLIENT'] || '',
    tenantId: process.env[prefix + '_TENANT'] || '000000',
  };
}

// 客户端选错的坑：默认 pc 的 grantType 不含 password，会返回 500「认证权限类型错误」，
// 看起来像账号坏了。这里显式拒绝空 clientId，避免把配置问题记成产品缺陷。
async function session(prefix, label) {
  const c = cred(prefix);
  if (!c) skip(`未注入 ${label} 凭据（${prefix}_USER/PASSWORD/CLIENT）`);
  if (!c.clientId) blocked(`${label} 未提供 clientId：默认 pc 客户端的 grantType 不含 password，会误判为账号失效`);
  const s = await d.loginAs(c.username, c.password, c.clientId, c.tenantId);
  if (!s || !s.token) blocked(`${label} 登录未通：HTTP ${s && s.r && s.r.http} ${s && s.r && s.r.redacted ? String(s.r.redacted).slice(0, 60) : ''}`);
  return { token: s.token, clientId: c.clientId };
}

function isDenied(r) {
  return r.http === 401 || r.http === 403 || (r.r && (r.r.code === 401 || r.r.code === 403));
}

test('PRV-01', 'qa1low（仅 invocation:list）读后台参数域 → 必须拒绝', 'contracts/03 §1 鉴权面 · PM V3.40 §四', async () => {
  const s = await session('QA1_LOW', '只读低权');
  const r = await http.get('/system/config/list?pageNum=1&pageSize=5', { token: s.token, clientid: s.clientId });
  assert(isDenied(r), `越权未被拦截：HTTP ${r.http} ${JSON.stringify({ code: r.r && r.r.code, msg: r.r && String(r.r.msg).slice(0, 30) })}`);
  return `拒绝码 ${r.r ? r.r.code : r.http}`;
});

test('PRV-02', 'qa1low 读门户内容后台列表 → 必须拒绝', 'contracts/03 §4 · 最小权限', async () => {
  const s = await session('QA1_LOW', '只读低权');
  const r = await http.get('/portal/admin/agent/list?pageNum=1&pageSize=5', { token: s.token, clientid: s.clientId });
  assert(isDenied(r), `越权未被拦截：${r.redacted}`);
  return `拒绝码 ${r.r ? r.r.code : r.http}`;
});

test('PRV-03', 'qa1low 正向能力：其权限域内 portal/admin/invocation/list 必须可用', '最小权限不得过度收紧', async () => {
  const s = await session('QA1_LOW', '只读低权');
  const r = await http.get('/portal/admin/invocation/list?pageNum=1&pageSize=5', { token: s.token, clientid: s.clientId });
  assert(r.r && r.r.code === 200, `正向被误拦：HTTP ${r.http} ${r.redacted}`);
  return `total=${r.r.total !== undefined ? r.r.total : '-'}`;
});

test('PRV-04', 'qa1low 删除门户智能体 → 必须拒绝（不得因域外 id 空分支放行）', 'ADM-06 越权面 · PM V3.40 §四', async () => {
  const s = await session('QA1_LOW', '只读低权');
  const r = await http.del(`/portal/admin/agent/${OUT_OF_DOMAIN_ID}`, { token: s.token, clientid: s.clientId });
  assert(isDenied(r), `无删除权的账号拿到了非拒绝结果：HTTP ${r.http} ${JSON.stringify({ code: r.r && r.r.code, msg: r.r && String(r.r.msg).slice(0, 30) })}`);
  return `拒绝码 ${r.r ? r.r.code : r.http}`;
});

test('PRV-05', 'qa1low 触达基线监控域 /monitor/operlog/list → 必须拒绝', '03 §12.4 越权锚点', async () => {
  const s = await session('QA1_LOW', '只读低权');
  const r = await http.get('/monitor/operlog/list?pageNum=1&pageSize=5', { token: s.token, clientid: s.clientId });
  assert(isDenied(r), `基线域未被拦截：${r.redacted}`);
  return `拒绝码 ${r.r ? r.r.code : r.http}`;
});

test('PRV-06', 'qa1ops（有 portal:agent:remove、非超管）不得触达 system:config 域', '域间隔离 · 账号自证', async () => {
  const s = await session('QA1_OPS', '门户域账号');
  const r = await http.get('/system/config/list?pageNum=1&pageSize=5', { token: s.token, clientid: s.clientId });
  assert(isDenied(r), `门户域账号拿到了后台参数读权限（账号建权越界或鉴权失效）：${r.redacted}`);
  return `拒绝码 ${r.r ? r.r.code : r.http}`;
});

test('PRV-07', 'ADM-06 真机销项：qa1ops 删除门户域外 id 应显式报错，不得静默 200', 'edf127a 修复判据 · 需 ≥b62d630 进程', async () => {
  const s = await session('QA1_OPS', '门户域账号');
  const pre = await http.get(`/portal/admin/agent/${OUT_OF_DOMAIN_ID}`, { token: s.token, clientid: s.clientId });
  if (pre.r && pre.r.code === 200 && pre.r.data) {
    blocked(`哨兵 id ${OUT_OF_DOMAIN_ID} 在门户域内真实存在，为免误删业务数据跳过本例，请改用 reset 后纯净态复跑`);
  }
  const r = await http.del(`/portal/admin/agent/${OUT_OF_DOMAIN_ID}`, { token: s.token, clientid: s.clientId });
  assert(r.r, `无响应体：HTTP ${r.http}`);
  if (r.r.code === 200) {
    throw new Error(`ADM-06 未销项：域外 id 删除仍返回「${String(r.r.msg).slice(0, 30)}」（静默成功），应返回「智能体不存在或已删除」`);
  }
  assert(/不存在|已删除/.test(String(r.r.msg)), `已拒绝但文案不符契约口径：${String(r.r.msg).slice(0, 40)}`);
  return `code=${r.r.code} msg=${String(r.r.msg).slice(0, 40)}`;
});

test('PRV-08', 'DEF-ADM-01 真机销项：不带 tenantId 的基线形态登录不得 500', '633e8a4 修复判据 · 契约 02 §1.1', async () => {
  const c = cred('QA1_LOW');
  if (!c) skip('未注入 QA1_LOW_* 凭据');
  if (!c.clientId) blocked('未提供 clientId：默认 pc 客户端 grantType 不含 password，会误判');
  const r = await http.post('/auth/login', {
    username: c.username, password: c.password, clientId: c.clientId, grantType: 'password',
  }, { clientid: c.clientId });
  assert(r.r, `无响应体：HTTP ${r.http}`);
  if (r.r.code === 500 && /请求处理失败/.test(String(r.r.msg))) {
    throw new Error('DEF-ADM-01 未修：缺 tenantId 仍回 500「请求处理失败」（后端未按默认租户解析，且文案未落到参数校验口径）');
  }
  assert(r.r.code === 400 || r.r.code === 200, `期望 400「租户ID不能为空」或直接成功，实际 code=${r.r.code} msg=${String(r.r.msg).slice(0, 30)}`);
  return `code=${r.r.code} msg=${String(r.r.msg).slice(0, 40)}`;
});
