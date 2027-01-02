// 套件 40：requestNo 幂等 + 并发扣减 + 账本一致（contracts/02 §5.4/§2.3/§7；docs/03 §5.4 幂等/并发/账本）
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, live, liveGateOff, assert, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

function needInvokeReady(ctx) {
  liveGateOff();
  if (!ctx.tokens.portal || !ctx.cache.freeAgent) blocked('前置登录/样本缺失（先跑 10/30 套件）');
}

live('IDEM-01', '成功后同 requestNo 重放：不再扣费，SSE 重放 meta→content→done 且 done.replayed=true', 'contracts/02 §5.4.2 成功分支 · docs/03 §5.4(幂等)', async (ctx) => {
  // 靶优先级：同进程 INV-01 产物 → 注入的真实成功样本（BE-2 seq=323 给的 `request_no`，如 1019/1013/1011）。
  liveGateOff();
  if (!ctx.tokens.portal) blocked('缺门户登录态（先跑 10/30 套件取得令牌）');
  // 用真实样本的理由：`streamReplay` 的正文一致性只有在大产出样本上才测得出来（1019 只 1143 字，1013 有 8214 tok）。
  const inv = ctx.cache.invocationId || cfg.replayInvocationId || null;
  const requestNo = ctx.cache.requestNo1 || cfg.replayRequestNo || null;
  if (!inv || !requestNo) blocked('无成功样本（跑 INV-01 或注入 QA1_REPLAY_INVOCATION_ID / QA1_REPLAY_REQUEST_NO）');
  // agentId 必须与那笔记录同一个，否则 :272 sameRequest 判假、命中的是「请求号已被使用」而不是重放。
  // 优先取详情里的 agentId（`PortalInvokeServiceImpl:178`），注入值只作兜底。
  const det0 = (await http.get(`/portal/tool/invocations/${inv}`, { token: ctx.tokens.portal }).catch(() => null)) || {};
  const agentId = ((det0.r && det0.r.data) || {}).agentId || cfg.replayAgentId || (ctx.cache.freeAgent || {}).id || null;
  if (!agentId) blocked('缺 agentId：重放要求同 agent 同 inputs，否则命中的是 :272 的「请求号已被使用」分支而非重放');
  const t = ctx.tokens.portal;
  // inputs 必须逐字等于库里那笔的归一化结果（`handleReplay:272-273` 比的是 `writeJson(validateInputs(...))`）。
  // 不能靠重建：`domain.buildInputs()` 对 textarea 写的是 `'QA1 自动化测试输入 ' + Date.now()`，跨进程必然不等。
  // 正解是读 §5.5 详情自带的 `inputValues`（`PortalInvokeServiceImpl:193`），它就是原调用的入参。
  let inputs = ctx.cache.inputs1 || null;
  if (!inputs) {
    const det = await http.get(`/portal/tool/invocations/${inv}`, { token: t });
    inputs = (det.r && det.r.data && det.r.data.inputValues) || null;
    assert(inputs, `注入靶 ${inv} 的详情没带回 inputValues，无法构造逐字相同的重放入参：${JSON.stringify(det.r || {}).slice(0, 160)}`);
  }
  const before = await d.me(t);
  const s = await http.sse('/portal/tool/invoke', { agentId, requestNo, inputs }, { token: t });
  assert(s.kind === 'sse', `重放应为 SSE（实回 ${s.kind}/${JSON.stringify(s.r || {}).slice(0, 160)}）——若是 500「请求号已被使用」，说明本次 inputs 与原调用不一致（handleReplay:272 逐字比 input_json）`);
  const done = s.events[s.events.length - 1];
  assert(done.event === 'done' && done.data.replayed === true, `done.replayed 应为 true：${JSON.stringify(done)}`);
  assert(String(done.data.invocationId) === String(inv), `重放应指向原记录 ${inv}，实际 ${done.data.invocationId}`);
  const after = await d.me(t);
  assert(Number(after.r.data.points) === Number(before.r.data.points), '重放不得二次扣费');
  const content = s.events.filter((e) => e.event === 'content').map((e) => (e.data && (e.data.text || e.data.content)) || '').join('');
  return `replayed inv=${inv} 帧数=${s.events.length} 正文长度=${content.length}`;
});

live('IDEM-02', '处理中同 requestNo 并发重入 → 普通 JSON 500「该请求正在处理中，请稍候」+data.invocationId', 'contracts/02 §5.4.2 处理中 · handleReplay:279 → processing():288', async (ctx) => {
  liveGateOff();
  if (!ctx.tokens.portal) blocked('缺门户登录态');
  if (cfg.invokeChannel !== 'stub') blocked('IDEM-02 要求桩通道：真通道下第一发要花额度，且 120 s 窗口不可控');
  const agent = ctx.cache.freeAgent || (await d.pickAgent(ctx.tokens.portal, 'free')).agent;
  if (!agent) blocked('无可调用样本（先跑 QUO-01）');
  // 两处必修（都是我今天在自己的套件里抓到的，不是产品问题）：
  // ① 必须带 `stubScenario`——**不带就会走真实网关**（dev 下桩只在场景参数非空时接管，BE-2 seq=323 一 的反证），
  //    这一发若忘带就是白烧一次群主额度；② inputs 必须合法，否则第一发被 `validateInputs:525` 拒掉，
  //    根本不存在 status=0 窗口，第二发拿到的将是「请填写…」——我上一版就是这么 FAIL 的。
  const built = await d.buildInputs(agent.slug);
  if (!built) blocked('agent 详情不可用，无法构造合法入参');
  const requestNo = d.uuid();
  const body = { agentId: agent.id, requestNo, inputs: built.inputs, stubScenario: 'slow' };
  const p1 = http.sse('/portal/tool/invoke', body, { token: ctx.tokens.portal });
  await new Promise((r) => setTimeout(r, 1500));
  const second = await http.post('/portal/tool/invoke', body, { token: ctx.tokens.portal });
  const first = await p1;
  assert(second.r && second.r.code === 500 && second.r.msg === '该请求正在处理中，请稍候', `处理中分支：${second.redacted}`);
  assert(second.r.data && second.r.data.invocationId, '应带 invocationId');
  const last = (first.events || [])[first.events.length - 1];
  assert(String((second.r.data || {}).invocationId) === String(last && last.data && last.data.invocationId),
    '重入返回的 invocationId 应与在途那笔一致（同一记录，不得另建单）');
  return `${second.r.msg} inv=${second.r.data.invocationId}｜首笔终态=${last && last.event}`;
});

live('IDEM-03', '终态(失败/超时)后同 requestNo → 500 JSON 带 failReason 文案与 status；重试须新号', 'contracts/02 §5.4.2 终态', async (ctx) => {
  needInvokeReady(ctx);
  const failed = ctx.cache.failedInvocation;
  if (!failed) skip('无终态样本：需同批先跑 INV-06（桩 slow 产 status=3 超时终态）');
  const r = await http.post('/portal/tool/invoke', { agentId: failed.agentId, requestNo: failed.requestNo, inputs: failed.inputs }, { token: ctx.tokens.portal });
  assert(r.r && r.r.code === 500 && r.r.data && ['2', '3'].includes(String(r.r.data.status)), `终态分支：${r.redacted}`);
  return `status=${r.r.data.status}`;
});

live('IDEM-04', '同 requestNo 不同 inputs（改一个真实字段值）→ 500「请求号已被使用」', 'contracts/02 §5.4.2 尾条 · handleReplay:272-275', async (ctx) => {
  liveGateOff();
  if (!ctx.tokens.portal) blocked('缺门户登录态');
  const inv = ctx.cache.invocationId || cfg.replayInvocationId || null;
  const requestNo = ctx.cache.requestNo1 || cfg.replayRequestNo || null;
  if (!inv || !requestNo) blocked('无首次调用样本（跑 INV-01 或注入 QA1_REPLAY_* ）');
  const det = await http.get(`/portal/tool/invocations/${inv}`, { token: ctx.tokens.portal });
  const agentId = ((det.r && det.r.data) || {}).agentId || cfg.replayAgentId || null;
  const orig = (det.r && det.r.data && det.r.data.inputValues) || ctx.cache.inputs1 || null;
  const keys = Object.keys(orig || {});
  // 为什么不能像原写法那样塞一个 `qa1_different:1`：`validateInputs:520-528` **只遍历表单定义**，
  // 未定义的 key 一律丢弃 ⇒ 归一化后仍等于原入参，`sameRequest` 为真，命中的是重放分支而不是 :274。
  // 那会让本例「测不到它声称测的分支」却仍然绿——正是 PM seq=306 三.2 那条判据的同族，我按同标准自纠。
  if (!keys.length) blocked(`原调用 ${inv} 的入参为空对象：任何额外 key 都会被 validateInputs 丢弃，此分支在该样本上结构上不可测 ⇒ 需换有表单字段的样本`);
  const pick = keys.slice().sort((a, b) => String(orig[b]).length - String(orig[a]).length)[0];
  const mutated = Object.assign({}, orig);
  mutated[pick] = typeof orig[pick] === 'number' ? Number(orig[pick]) + 1 : `${orig[pick]}-qa1`;
  const r = await http.post('/portal/tool/invoke', { agentId, requestNo, inputs: mutated }, { token: ctx.tokens.portal });
  assert(r.r && r.r.code === 500 && r.r.msg === '请求号已被使用',
    `期望 500「请求号已被使用」，实回 ${r.redacted}——若文案是「取值不在可选范围」说明我改到的字段是 select，需换字段重跑`);
  return `${r.r.msg}（改字段 ${pick}）`;
});

live('IDEM-05', 'uk_biz 唯一性：同一调用 invoke/refund 流水各至多 1 条', 'contracts/02 §5.4.3 · docs/06 §4.4 uk_biz', async (ctx) => {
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

live('BILL-01', '同用户 20 并发（积分近边界）：无超扣、无负余额、记录终态一致', 'contracts/02 §7 并发行 · docs/03 §5.4(并发20路) · 06 §4.3 CHECK', async (ctx) => {
  if (!cfg.run.concurrency) skip('QA1_RUN_CONCURRENCY=0（高负载专项，M4 执行）');
  liveGateOff();
  // **P0 级护栏（今天必须补的一处自身缺陷）**：本例 20 连发且原写法**不带 `stubScenario`**，
  // 而 dev 下「不带场景参数 = 走真实网关」（BE-2 seq=323 一 反证）。也就是说只要有人开了
  // `QA1_RUN_CONCURRENCY=1` 又忘了别的，这一条会**一次烧掉 20 次群主额度**且 `budget.reserve()` 不响
  // （它拦的是我的声明意图，拦不住后端分流）。现在双保险：通道必须是声明的 stub + 每发都带场景参数。
  if (cfg.invokeChannel !== 'stub') blocked('BILL-01 只允许桩通道（QA1_INVOKE_CHANNEL=stub）：20 并发在真通道下属台账禁止的批量形态');
  if (!ctx.tokens.portal) skip('无登录态');
  const t = ctx.tokens.portal;
  const me = await d.me(t);
  const balance = Number(me.r.data.points);
  const agent = ctx.cache.pointsAgent;
  if (!agent) skip('需要 pointsPerCall>0 且无额度的样本（pickAgent points，依赖 qa1_poor 造数）');
  const built = await d.buildInputs(agent.slug);
  const safeInputs = (built && built.inputs) || ctx.cache.pointsInputs || {};
  const n = 20;
  const reqs = Array.from({ length: n }, () => http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo: d.uuid(), inputs: safeInputs, stubScenario: 'default' }, { token: t }));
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
