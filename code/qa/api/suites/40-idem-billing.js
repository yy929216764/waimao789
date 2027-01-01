// 套件 40：requestNo 幂等 + 并发扣减 + 账本一致（contracts/02 §5.4/§2.3/§7；docs/03 §5.4 幂等/并发/账本）
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

function needInvokeReady(ctx) {
  if (!cfg.run.liveInvoke) skip('QA1_RUN_LIVE_INVOKE=0（幂等组需真实 invoke 端点，随 INV-01 窗口执行）');
  if (!ctx.tokens.portal || !ctx.cache.freeAgent) blocked('前置登录/样本缺失（先跑 10/30 套件）');
}

test('IDEM-01', '成功后同 requestNo 重放：不再扣费，SSE 重放 meta→content→done 且 done.replayed=true', 'contracts/02 §5.4.2 成功分支 · docs/03 §5.4(幂等)', async (ctx) => {
  needInvokeReady(ctx);
  const inv = ctx.cache.invocationId; const requestNo = ctx.cache.requestNo1;
  if (!inv || !requestNo) blocked('无 INV-01 成功样本');
  const before = await d.me(ctx.tokens.portal);
  const s = await http.sse('/portal/tool/invoke', { agentId: ctx.cache.freeAgent.id, requestNo, inputs: ctx.cache.inputs1 || {} }, { token: ctx.tokens.portal });
  assert(s.kind === 'sse', `重放应为 SSE：${JSON.stringify(s).slice(0, 160)}`);
  const done = s.events[s.events.length - 1];
  assert(done.event === 'done' && done.data.replayed === true, `done.replayed 应为 true：${JSON.stringify(done)}`);
  assert(done.data.invocationId === inv, '重放应指向原记录');
  const after = await d.me(ctx.tokens.portal);
  assert(Number(after.r.data.points) === Number(before.r.data.points), '重放不得二次扣费');
  return `replayed inv=${inv}`;
});

test('IDEM-02', '处理中同 requestNo 并发重入 → 普通 JSON 500「该请求正在处理中，请稍候」+data.invocationId', 'contracts/02 §5.4.2 处理中', async (ctx) => {
  needInvokeReady(ctx);
  const agent = ctx.cache.freeAgent;
  const requestNo = d.uuid();
  const p1 = http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo, inputs: ctx.cache.inputs1 || {} }, { token: ctx.tokens.portal });
  await new Promise((r) => setTimeout(r, 300));
  const second = await http.post('/portal/tool/invoke', { agentId: agent.id, requestNo, inputs: ctx.cache.inputs1 || {} }, { token: ctx.tokens.portal });
  await p1;
  assert(second.r && second.r.code === 500 && second.r.msg === '该请求正在处理中，请稍候', `处理中分支：${second.redacted}`);
  assert(second.r.data && second.r.data.invocationId, '应带 invocationId');
  return second.r.msg;
});

test('IDEM-03', '终态(失败/超时)后同 requestNo → 500 JSON 带 failReason 文案与 status；重试须新号', 'contracts/02 §5.4.2 终态', async (ctx) => {
  needInvokeReady(ctx);
  const failed = ctx.cache.failedInvocation;
  if (!failed) skip('需 INV-05 失败样本（error 桩）');
  const r = await http.post('/portal/tool/invoke', { agentId: failed.agentId, requestNo: failed.requestNo, inputs: failed.inputs }, { token: ctx.tokens.portal });
  assert(r.r && r.r.code === 500 && r.r.data && ['2', '3'].includes(String(r.r.data.status)), `终态分支：${r.redacted}`);
  return `status=${r.r.data.status}`;
});

test('IDEM-04', '同 requestNo 不同 agentId/inputs → 500「请求号已被使用」', 'contracts/02 §5.4.2 尾条', async (ctx) => {
  needInvokeReady(ctx);
  const requestNo = ctx.cache.requestNo1;
  if (!requestNo) blocked('无首次调用样本');
  const r = await http.post('/portal/tool/invoke', { agentId: ctx.cache.freeAgent.id, requestNo, inputs: { qa1_different: 1 } }, { token: ctx.tokens.portal });
  assert(r.r && r.r.code === 500 && r.r.msg === '请求号已被使用', `${r.redacted}`);
  return r.r.msg;
});

test('IDEM-05', 'uk_biz 唯一性：同一调用 invoke/refund 流水各至多 1 条', 'contracts/02 §5.4.3 · docs/06 §4.4 uk_biz', async (ctx) => {
  if (!ctx.tokens.portal) skip('无登录态');
  const ledger = await d.fullLedger(ctx.tokens.portal);
  const byInv = {};
  for (const row of ledger) {
    if (!row.invocationId) continue;
    byInv[row.invocationId] = byInv[row.invocationId] || {};
    byInv[row.invocationId][row.changeType] = (byInv[row.invocationId][row.changeType] || 0) + 1;
  }
  for (const [id, m] of Object.entries(byInv)) {
    assert((m.invoke || 0) <= 1, `inv=${id} 扣费流水 ${m.invoke} 条 >1`);
    assert((m.refund || 0) <= 1, `inv=${id} 退回流水 ${m.refund} 条 >1`);
    assert(!m.refund || m.invoke === 1, `inv=${id} 退回未配对扣费`);
  }
  return `扫描 ${Object.keys(byInv).length} 条调用配对，无重复`;
});

test('BILL-01', '同用户 20 并发（积分近边界）：无超扣、无负余额、记录终态一致', 'contracts/02 §7 并发行 · docs/03 §5.4(并发20路) · 06 §4.3 CHECK', async (ctx) => {
  if (!cfg.run.concurrency) skip('QA1_RUN_CONCURRENCY=0（高负载专项，M4 执行）');
  if (!ctx.tokens.portal) skip('无登录态');
  const t = ctx.tokens.portal;
  const me = await d.me(t);
  const balance = Number(me.r.data.points);
  const agent = ctx.cache.pointsAgent;
  if (!agent) skip('需要 pointsPerCall>0 且无额度的样本（pickAgent points）');
  const n = 20;
  const reqs = Array.from({ length: n }, () => http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo: d.uuid(), inputs: ctx.cache.pointsInputs || {} }, { token: t }));
  const results = await Promise.all(reqs);
  const after = await d.me(t);
  const newBalance = Number(after.r.data.points);
  assert(newBalance >= 0, `出现负余额 ${newBalance}`);
  const ledger = await d.fullLedger(t);
  const s = d.sum(ledger);
  assert(newBalance === s, `并发后 Σ流水(${s}) ≠ 余额(${newBalance})，疑似超扣/漏记`);
  const refunds = ledger.filter((x) => x.changeType === 'refund' && x.invocationId).length;
  const deducts = ledger.filter((x) => x.changeType === 'invoke').length;
  assert(deducts <= n, `扣费流水 ${deducts} 超过请求数 ${n}`);
  for (const res of results) {
    if (res.kind === 'sse') { const last = res.events[res.events.length - 1]; assert(['done', 'error'].includes(last.event), '并发下出现非终态流'); }
  }
  return `start=${balance} end=${newBalance} deduct=${deducts} refund=${refunds} n=${n}`;
});

test('BILL-02', '账本一致：points == Σ流水；totalEarned/totalUsed 与流水分向累计一致', 'contracts/02 §4.4/§7 账本行 · docs/03 §5.4(账本一致)', async (ctx) => {
  if (!ctx.tokens.portal) skip('无登录态');
  const me = await d.me(ctx.tokens.portal);
  const ledger = await d.fullLedger(ctx.tokens.portal);
  if (ledger.length === 0) skip('无流水（INV/AUTH 套件跑过后复核）');
  const s = d.sum(ledger);
  assert(Number(me.r.data.points) === s, `余额 ${me.r.data.points} ≠ Σ流水 ${s}`);
  const earned = ledger.filter((x) => Number(x.points) > 0).reduce((a, x) => a + Number(x.points), 0);
  const used = ledger.filter((x) => Number(x.points) < 0).reduce((a, x) => a - Number(x.points), 0);
  assert(Number(me.r.data.totalEarned) === earned, `totalEarned=${me.r.data.totalEarned} vs ${earned}`);
  assert(Number(me.r.data.totalUsed) === used, `totalUsed=${me.r.data.totalUsed} vs ${used}`);
  return `points=${s} earned=${earned} used=${used}`;
});

test('BILL-03', '每日额度惰性重置：period=yyyyMMdd 跨日后旧行过期、新行按配置发放、写 quota_reset 流水', 'contracts/02 §4.8/§2.3 · docs/05 §7.4 · 06 §4.5', async () => {
  skip('需后台改 quota 配置 + 时间推进配合（period 造数或次日回归），M4 窗口执行）');
});

test('BILL-04', '后台对账 /portal/admin/credit/reconcile：正常库 ok=true anomalies=[]；脏数据可检出', '03-api-admin §6.3 · docs/03 §5.4(对账导出)', async (ctx) => {
  if (!ctx.tokens.admin) skip('依赖后台令牌（ADM-01，等 WP-05/07 接口）');
  const r = await http.get('/portal/admin/credit/reconcile', { token: ctx.tokens.admin });
  if (http.endpointMissing(r)) blocked('对账接口未实现');
  assert(r.r && r.r.code === 200 && r.r.data.ok === true && Array.isArray(r.r.data.anomalies), `对账结果：${r.redacted}`);
  return `accounts=${r.r.data.accountCount} anomalies=${r.r.data.anomalies.length}`;
});
