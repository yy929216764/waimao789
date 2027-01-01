// 套件 30：报价 / 调用链路 / 结果 / 取消（contracts/02 §4.8/§5；docs/03 §5.4 端到端与三类退回）
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, live, liveGateOff, assert, skip, blocked } = require('../lib/testkit');
const budget = require('../lib/budget');
const { cfg } = require('../lib/config');

/** 流水行主键（不同基表列名兜底，仅供「本轮新增」差分用） */
function ledgerKey(x) {
  const v = x && (x.id !== undefined ? x.id : x.ledgerId);
  return v === undefined || v === null ? `${x.changeType}:${x.points}:${x.createTime}` : String(v);
}

async function token(ctx) {
  if (ctx.tokens.portal) return ctx.tokens.portal;
  const r = await d.listAgents();
  if (http.endpointMissing(r)) blocked('public/agents 未实现，前置依赖缺失');
  if (!cfg.portal) {
    // 走共享夹具：避免与 AUTH/REG 组在同一分钟内互相打满 register IP 限流
    let fx;
    try { fx = await d.portalFixture(); } catch (e) { blocked(e.message); }
    ctx.tokens.portal = fx.token;
    ctx.users.portal = { email: fx.email };
  } else {
    const lg = await d.loginUser(cfg.portal.email, cfg.portal.password);
    if (!lg.r || lg.r.code !== 200) blocked('门户主账号登录失败');
    ctx.tokens.portal = lg.r.data.access_token;
    ctx.users.portal = { email: cfg.portal.email };
  }
  return ctx.tokens.portal;
}

test('QUO-01', 'quote·有可用免费额度 → costPreview=free、canInvoke=true、freeQuota.remaining>0（quota_type=2 不限时为合法哨兵 -1）', 'contracts/02 §5.1（含第 292 行 quota_type=2 → remaining:-1） · docs/03 §5.4(额度优先)', async (ctx) => {
  const t = await token(ctx);
  const pick = await d.pickAgent(t, 'free');
  if (pick && pick.probe) { if (http.endpointMissing(pick.probe)) blocked('quote 未实现（等 WP-04/05）'); blocked(`探测接口异常：${pick.probe.redacted}`); }
  if (!pick || !pick.agent) blocked('无 costPreview=free 的智能体（检查额度种子/已耗尽，需造数）');
  assert(pick.quote.freeQuota && pick.quote.canInvoke === true, `free 口径：${JSON.stringify(pick.quote)}`);
  // 增量②（PM V3.46②.2）：期望值按 contracts/02 §5.1:292 对齐——这不是放宽断言，而是原断言漏写了「不限」哨兵形态。
  const rem = Number(pick.quote.freeQuota.remaining);
  const unlimited = String(pick.quote.quotaType ?? pick.agent.quotaType ?? '') === '2';
  assert(rem > 0 || (unlimited && rem === -1),
    `remaining 形态不符：rem=${rem} quotaType=${pick.quote.quotaType}${unlimited ? '（不限，-1 合法）' : ''}｜${JSON.stringify(pick.quote.freeQuota)}`);
  ctx.cache.freeAgent = pick.agent;
  // 增量⑩（定窗协议可执行性补口）：T0 快照必须早于真调，而 INV-01 的指纹要到进程内才产生——
  // 所以把键控字段前移到只读的 QUO-01：桩态跑一次 `--only=QUO-01` 即可对外报出 T0 锚点，
  // 夹具已跨进程复用，这里给出的 userId 与解冻后真调是同一属主，BE-2 的 `--user-id` 直接可用。
  const meQ = await d.me(t);
  ctx.cache.userId = meQ.r && meQ.r.data && meQ.r.data.userId;
  ctx.cache.preT0Utc = new Date().toISOString();
  return `agent=${pick.agent.slug} remaining=${rem}${unlimited ? '(quota_type=2 不限)' : ''}`
    + `｜T0 锚点 user=${ctx.cache.userId} agent=${pick.agent.id} t0=${ctx.cache.preT0Utc}`;
});

test('QUO-02', 'quote·无额度需积分且余额充足 → costPreview=points', 'contracts/02 §5.1/§2.3', async (ctx) => {
  const t = await token(ctx);
  const pick = await d.pickAgent(t, 'points');
  if (!pick || !pick.agent) blocked('无 costPreview=points 可调用样本（额度充足时正常不可见，专项造数后跑）');
  ctx.cache.pointsAgent = pick.agent;
  return `agent=${pick.agent.slug} pointsPerCall=${pick.quote.pointsPerCall} balance=${pick.quote.balance}`;
});

test('QUO-03', 'quote·免费工具 pointsPerCall=0 → costPreview=free_tool（若存在样本）', 'contracts/02 §5.1', async (ctx) => {
  const t = await token(ctx);
  const pick = await d.pickAgent(t, 'free_tool');
  if (!pick || !pick.agent) skip('种子里 pointsPerCall=0 的在线智能体可能不存在（26 智能体口径复核后改判）');
  return `agent=${pick.agent.slug}`;
});

test('QUO-04', 'quote·余额不足 → canInvoke=false 且 shortagePoints=pointsPerCall-balance', 'contracts/02 §5.1/§2.3 第 3 条 · docs/ui/02 §1(P-积分不足)', async (ctx) => {
  const t = await token(ctx);
  const pick = await d.pickAgent(t, 'shortage');
  if (!pick || !pick.agent) skip('主账号余额充足（需低余额专用账号 qa1_poor，M4 造数）');
  const q = pick.quote;
  assert(q.canInvoke === false && q.shortagePoints === q.pointsPerCall - q.balance, `差额口径：${JSON.stringify(q)}`);
  return `shortage=${q.shortagePoints}`;
});

test('QUO-05', 'quote·不存在/已下架 agentId → 601「该工具已下架或不存在」', 'contracts/02 §5.1/§1.3', async (ctx) => {
  const t = await token(ctx);
  const r = await http.get('/portal/tool/agents/999999999/quote', { token: t });
  if (http.endpointMissing(r)) blocked('quote 未实现');
  assert(r.r && r.r.code === 601 && r.r.msg === '该工具已下架或不存在', `${r.redacted}`);
  return r.r.msg;
});

test('QUO-06', 'quote·未登录 → 401 固定文案，不整页语义', 'contracts/02 §1.2/§1.3', async () => {
  const r = await http.get('/portal/tool/agents/1/quote');
  if (http.endpointMissing(r)) blocked('quote 未实现（等 WP-04/05）');
  const code = r.http === 401 || (r.r && r.r.code === 401);
  assert(code, `期望 401：HTTP ${r.http} ${r.redacted}`);
  return '401 拦截';
});

// GATE-01（PM seq=306 二 定为「开跑前置门禁」，不只是计划里的一句话）
// 根因面：`PortalStubChannel.switchEnabled():112-114` 只在 dev/test profile 生效。若现网 `SPRING_PROFILES_ACTIVE`
// 不是 dev/test，请求体里的 `stubScenario` 会被**静默忽略**并直打真实网关——而 `lib/budget.js` 拦的是我这侧的
// 声明意图（`QA1_INVOKE_CHANNEL`），拦不住后端的分流。所以「我以为在跑桩、实际在烧群主额度」是一种反向失效，
// 必须在整批第一条用**读数签名**证伪，而不是靠我声明。
// 签名（源码依据 `PortalStubChannel.java:56-61`）：`slow` 分支先 `Thread.sleep(timeoutMs + 500)` 再回
// `Outcome.fail(FAIL_REASON_TIMEOUT, MSG_MODEL_TIMEOUT)` ⇒ 终态必为「超时」且时长 ≥ `timeout` 秒。
// 反证：真实网关的 20021 短产出样本实测 7 973 ms / 687 tok（台账 1019）⇒ **快速 done 即桩没接管**。
live('GATE-01', '桩接管自证（整批第一条）：stubScenario=slow 必须回超时终态且时长 ≥ timeout；快速 done 即判桩未接管、整批中止', 'PM seq=306 二 门禁 · PortalStubChannel:56-61/112-114', async (ctx) => {
  liveGateOff();
  const t = await token(ctx);
  const agent = ctx.cache.freeAgent || (await d.pickAgent(t, 'free')).agent;
  if (!agent) blocked('无可调用样本（先跑 QUO-01）');
  const timeoutMs = (Number(cfg.invokeTimeoutSeconds) || 120) * 1000;
  const t0 = Date.now();
  const s = await http.sse('/portal/tool/invoke', {
    agentId: agent.id, requestNo: d.uuid(), inputs: {}, stubScenario: 'slow',
  }, { token: t });
  const elapsed = Date.now() - t0;
  const last = s.kind === 'sse' ? s.events[s.events.length - 1] : null;
  const lastMsg = last && last.data ? `${last.data.code || ''} ${last.data.msg || last.data.failReason || ''}` : '';
  if (s.kind === 'sse' && last && last.event === 'done') {
    blocked(`桩未接管，整批中止：stubScenario=slow 却拿到快速 done（${elapsed} ms）⇒ 现网 profile 很可能非 dev/test`
      + `（PortalStubChannel:112-114），本笔**可能已打到真实网关**。请立即：① 报 PM；② 用 /portal/tool/invocations/{id}`
      + ` 读该笔 duration_ms/total_tokens 判是否需追记台账 +1；③ 未取得 profile 读数前不得再发本批任何用例。`);
  }
  assert(s.kind === 'json' || (last && last.event === 'error'),
    `期望超时终态（error/前置 JSON），实际 ${s.kind}/${last && last.event}｜${elapsed} ms`);
  assert(/超时|TIMEOUT|模型调用失败/.test(lastMsg) || s.kind === 'json',
    `终态文案非超时族：${JSON.stringify(last && last.data).slice(0, 200)}`);
  assert(elapsed >= timeoutMs - 5000,
    `时长 ${elapsed} ms < timeout ${timeoutMs} ms − 5 s 容差 ⇒ 不像桩的 sleep(timeout+500) 签名，判桩未接管，整批中止`);
  return `桩接管成立：终态=${last ? last.event : 'json'}｜${elapsed} ms ≥ ${timeoutMs} ms 签名｜本批后续用例可真零额度`;
});

live('INV-01', 'invoke 成功：SSE 序列 meta→content→done、终态字段与响应头口径', 'contracts/02 §5.2 · docs/03 §5.4(端到端) · WP-06 桩(C3=B)', async (ctx) => {
  liveGateOff();
  const t = await token(ctx);
  const agent = ctx.cache.freeAgent || (await d.pickAgent(t, 'free')).agent;
  if (!agent) blocked('无可调用样本');
  const built = await d.buildInputs(agent.slug);
  if (!built) blocked('agent 详情接口不可用');
  const requestNo = d.uuid();
  // 增量④（QA-1 自纠，PM V3.53 五.2）：调用前只读快照流水。夹具账号改为跨进程复用后，
  // INV-02 的「整表无 invoke」会误把历史流水判成本轮缺陷，故按「本轮新增」判定；此读取不打模型、不计台账。
  ctx.cache.ledgerBefore = new Set((await d.fullLedger(t)).map(ledgerKey));
  // 增量⑥配套：记下被调样本的调用前额度读数，供 INV-02 做「usedCount 增量 == done.costQuota」自洽判定
  // （真路径 `/auth/portal/me/quotas` 在新账号上返回空数组，额度消耗只能按 §5.1 quote 的 freeQuota 读）。
  const qb = await http.get(`/portal/tool/agents/${agent.id}/quote`, { token: t });
  ctx.cache.quoteBefore = (qb.r && qb.r.data) || null;
  ctx.cache.invokedAgentId = agent.id;
  // 增量⑨（PM V3.55 六.2 + BE-2 seq=160 二 的定窗协议）：把 user_id 与 UTC 时刻戳打进取证串，
  // 让 DB 侧同窗快照能按 user_id 键控——否则「快照」和「调用」对不上号，三轨合成不了。
  const mePre = await d.me(t);
  ctx.cache.userId = mePre.r && mePre.r.data && mePre.r.data.userId;
  ctx.cache.t0Utc = new Date().toISOString();
  // 增量③：真调计费点（PM V3.46②.3 要求补挂）。仅在通道为 real 时计费，stub 记 0；
  // 超限/≥90 停线由 lib/budget.js 抛 BLOCKED，绝不越界发起调用。
  budget.reserve(1, 'INV-01 真调端到端取证');
  const s = await http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo, inputs: built.inputs }, { token: t });
  if (s.kind === 'json') blocked(`前置校验未通过：${JSON.stringify(s.r)}`);
  assert(s.kind === 'sse', `非 SSE：${JSON.stringify(s).slice(0, 200)}`);
  const names = s.events.map((e) => e.event);
  assert(names[0] === 'meta', '首事件应为 meta');
  const lastEvt = names[names.length - 1];
  const lastData = s.events[s.events.length - 1].data;
  // 增量①：M2 闭环判据是 done。终态 error 属「链路可达但模型未成功」，必须判 FAIL 并**原样带出 error.data**，
  // 不再当作合法终态记 PASS（首轮取证即因放行 error 而拿不到定因证据）。
  // 增量⑤（PM V3.53 四.3）：超时/失败不再是白烧——同进程零额外真调补取 §5.3 一手证据
  // （终态记录 status/refundFlag + 本轮新增流水配对），使 INV-06 判定不再依赖后台凭据与 WP-06 桩开关。
  let failTrail = '';
  if (lastEvt !== 'done' && lastData && lastData.invocationId) {
    const rec = await http.get(`/portal/tool/invocations/${lastData.invocationId}`, { token: t });
    const rd = (rec.r && rec.r.data) || {};
    const fresh = (await d.fullLedger(t)).filter((x) => !ctx.cache.ledgerBefore.has(ledgerKey(x)));
    failTrail = `｜终态追证 rec.code=${rec.r && rec.r.code} rec.status=${rd.status}`
      + ` rec.refundFlag=${rd.refundFlag} rec.costPoints=${rd.costPoints} rec.costQuota=${rd.costQuota}`
      + `｜本轮新增流水=${JSON.stringify(fresh.map((x) => ({ type: x.changeType, points: x.points, inv: x.invocationId })))}`
      + `｜同窗指纹 user=${ctx.cache.userId} agent=${ctx.cache.invokedAgentId} t0=${ctx.cache.t0Utc}`;
  }
  assert(lastEvt === 'done',
    `真调未成功（终态=${lastEvt}）｜error 载荷=${JSON.stringify(lastData).slice(0, 400)}` +
    `｜keepalive=${s.keepalives}｜事件序列=${names.join(',')}｜requestNo=${requestNo}${failTrail}`);
  const meta = s.events[0].data;
  assert(meta.invocationId && meta.status === '0', `meta 字段：${JSON.stringify(meta)}`);
  const done = lastData;
  {
    assert(done.status === '1', `done.status 应为 1：${JSON.stringify(done)}`);
    assert(typeof done.costPoints === 'number' && typeof done.costQuota === 'number');
    ctx.cache.invocationId = done.invocationId;
    ctx.cache.costQuota = done.costQuota;
    ctx.cache.costPoints = done.costPoints;
    ctx.cache.requestNo1 = requestNo;
    ctx.cache.inputs1 = built.inputs;
    // 增量⑦（BE-2 seq=148 库侧实锤，③ 的硬前置）：done 之后**立刻**在同一进程取额度行与流水快照。
    // PortalDemoAdminServiceImpl 的 `SEED_FREE_QUOTA`（现行 `:62` 常量 + `:101` 删除清单，PM 实测校正）会
    // `delete from portal_free_quota where id between …50000 and …59999`，而 QA 夹具的额度行实测就落在这段
    // （BE-2 二次实扫：全表 47 行命中率 **100%**，min=…50001 / max=…50144）——1011 那笔真调的额度行已被它删掉，
    // 事后补读不可证。所以扣费侧证必须在调用窗口内取走，不能留给 INV-02 之后再读（中间隔着别人的重置动作）。
    const qNow = await http.get(`/portal/tool/agents/${agent.id}/quote`, { token: t });
    ctx.cache.quoteAtDone = (qNow.r && qNow.r.data) || null;
    ctx.cache.ledgerAtDone = await d.fullLedger(t);
    // 增量⑧（PM V3.54 六 要求的「额度行未被中途清理」自证）：窗口内必须仍读得到额度行本体，
    // 否则 usedCount 的 0→1 无法区分「没扣」与「扣了但行被演示重置删掉」——DEF-RST-02 的实测区间是 …50000–59999。
    const fqA = (ctx.cache.quoteAtDone || {}).freeQuota || {};
    ctx.cache.quotaRowAlive = Number(fqA.totalCount) > 0 && fqA.usedCount !== undefined;
  }
  assert(s.headers && /text\/event-stream/.test(s.headers.ct || ''), 'Content-Type 应为 text/event-stream');
  const ub = ctx.cache.quoteBefore && Number((ctx.cache.quoteBefore.freeQuota || {}).usedCount);
  const ua = ctx.cache.quoteAtDone && Number((ctx.cache.quoteAtDone.freeQuota || {}).usedCount);
  return `events=${names.join(',')} keepalive=${s.keepalives} inv=${ctx.cache.invocationId || '-'}`
    + ` costQuota=${ctx.cache.costQuota} costPoints=${ctx.cache.costPoints} usedCount ${ub}→${ua}`
    + ` 额度行窗口内在档=${ctx.cache.quotaRowAlive ? 'yes' : 'no（DEF-RST-02 风险，INV-02 将判 BLOCKED）'}`
    + `｜同窗指纹 user=${ctx.cache.userId} agent=${ctx.cache.invokedAgentId} t0=${ctx.cache.t0Utc}`;
});

test('INV-02', '计费顺序：有额度→costQuota=1/costPoints=0 且无积分流水', 'contracts/02 §2.3 第 1 条/§5.4.3 · docs/05 §7.1', async (ctx) => {
  if (!ctx.cache.invocationId) skip('依赖 INV-01 成功调用');
  const t = ctx.tokens.portal;
  const me = await d.me(t);
  // 同上：流水优先取 done 窗口内快照，避免被 50000 段清理 / 后台重置动作吃掉本轮证据。
  const ledger = (ctx.cache.ledgerAtDone && ctx.cache.ledgerAtDone.length) ? ctx.cache.ledgerAtDone : await d.fullLedger(t);
  // 增量④：夹具账号跨进程复用（可复核性需要）后按「本轮新增」判定，不是放宽——
  // 本轮额度抵扣路径若产生积分 invoke 流水，新增集合里一定出现，判 FAIL 依旧成立。
  const before = ctx.cache.ledgerBefore || new Set();
  const fresh = ledger.filter((x) => !before.has(ledgerKey(x)));
  const inv = fresh.filter((x) => x.changeType === 'invoke');
  assert(inv.length === 0, `额度抵扣路径不应产生积分 invoke 流水：本轮新增 ${inv.length} 条（全表 ${ledger.filter((x) => x.changeType === 'invoke').length} 条不计入本轮判定）`);
  // 增量⑥/⑧（PM V3.54 三 定案）：三态按 contracts/02 第 20/89/274/292/299 行 —— `0=每日`(period=yyyyMMdd，
  // 读取时惰性重置)、`1=总量`(period=ALL)、`2=不限`(remaining:-1)。扣费侧证只认 quotaType=1：
  // 2 结构上不计量（20003 实测 points_per_call=0/quota_count=0），0 会被跨日惰性重置抹平增量（PM 黑名单同此）。
  // 另：新账号 `/auth/portal/me/quotas` 返回 [] 是 §4.4 合规行为（只列 usedCount>0 或 totalCount>0 的行），
  // **不是接口缺失**——写成「接口缺失」的读数按 PM 口径一律打回。
  const qa = ctx.cache.quoteBefore;
  const qt = qa && String(qa.quotaType);
  if (!qa || qt !== '1') {
    blocked(`本轮被调样本 quotaType=${qt || '未知'}（非 1=总量），扣费侧不可证——按增量⑥取 20021/20012 一类总量样本，或专项造数走 WP-15`);
  }
  // 增量⑧（PM V3.54 六.1）：额度行必须在取证窗口内仍在档，否则 usedCount 的 0→1 分不清
  // 「没扣」与「扣了但行被演示重置删掉」——这就是 DEF-RST-02 的 …50000–59999 区间。
  if (!ctx.cache.quotaRowAlive) {
    blocked('额度行在窗口内读不到（totalCount/usedCount 缺省）——疑被演示重置清理，本轮扣费侧证不成立，待 DEF-RST-02 修复后复跑');
  }
  // 优先用 INV-01 在 done 窗口内取的快照（增量⑦）；没有快照才现读，并在结论里标明是补读（可能已被清理）。
  const after = ctx.cache.quoteAtDone
    || ((await http.get(`/portal/tool/agents/${ctx.cache.invokedAgentId}/quote`, { token: t })).r || {}).data
    || {};
  const used0 = Number((qa.freeQuota || {}).usedCount) || 0;
  const used1 = Number((after.freeQuota || {}).usedCount) || 0;
  assert(used1 - used0 === Number(ctx.cache.costQuota),
    `额度消耗与 done.costQuota 不自洽：usedCount ${used0}→${used1}（增量 ${used1 - used0}）但 done.costQuota=${ctx.cache.costQuota}${ctx.cache.quoteAtDone ? '' : '（注意：无窗口内快照，此为本用例补读）'}`);
  return `points=${me.r.data.points} agent=${ctx.cache.invokedAgentId} usedCount ${used0}→${used1}=costQuota${ctx.cache.costQuota}（本轮新增流水 ${fresh.length} 条，类型 ${JSON.stringify(fresh.map((x) => x.changeType))}）`;
});

live('INV-03', 'invoke·余额不足 → 500「积分不足，还差 {n} 积分」且不建记录不写流水', 'contracts/02 §2.3 第 3 条/§5.2 前置校验④', async (ctx) => {
  liveGateOff();
  const t = await token(ctx);
  const pick = await d.pickAgent(t, 'shortage');
  if (!pick || !pick.agent) skip('无 shortage 样本');
  const before = await d.fullLedger(t);
  const r = await http.sse('/portal/tool/invoke', { agentId: pick.agent.id, requestNo: d.uuid(), inputs: {} }, { token: t });
  assert(r.kind === 'json' && r.r && r.r.code === 500 && /积分不足，还差 \d+ 积分/.test(r.r.msg), `期望 500 差额文案：${JSON.stringify(r.r || r).slice(0, 160)}`);
  const after = await d.fullLedger(t);
  assert(after.length === before.length, '不足时不应写流水');
  return r.r.msg;
});

live('INV-04', 'invoke·输入校验组：必填缺失/select 非法值 → 500 契约文案；多余 key 忽略', 'contracts/02 §5.2 前置校验③ · docs/03 §5.4', async (ctx) => {
  liveGateOff();
  const t = await token(ctx);
  const agent = ctx.cache.freeAgent;
  if (!agent) blocked('无样本（先跑 QUO-01）');
  const built = await d.buildInputs(agent.slug);
  if (built.fields.some((f) => f.required)) {
    const first = built.fields.find((f) => f.required);
    const missing = Object.assign({}, built.inputs);
    delete missing[first.fieldKey];
    const r = await http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo: d.uuid(), inputs: missing }, { token: t });
    assert(r.kind === 'json' && r.r.code === 500 && new RegExp(first.fieldLabel + '不能为空').test(r.r.msg), `必填文案：${JSON.stringify(r.r || {}).slice(0, 160)}`);
  }
  const sel = built.fields.find((f) => f.fieldType === 'select' && f.options && f.options.length);
  if (sel) {
    const bad = Object.assign({}, built.inputs, { [sel.fieldKey]: 'qa1-invalid-option' });
    const r = await http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo: d.uuid(), inputs: bad }, { token: t });
    assert(r.kind === 'json' && r.r.code === 500 && /取值不在可选范围/.test(r.r.msg), `select 文案：${JSON.stringify(r.r || {}).slice(0, 160)}`);
  }
  return '校验组 OK（number 越界/text 超长/多余 key 变体在联调窗口补齐执行）';
});

live('INV-05', 'invoke·模型失败 → SSE error「模型调用失败，本次消耗已退回」+ refund 流水成对 + refund_flag', 'contracts/02 §5.2 error/§2.3 第 4 条 · docs/03 §5.4(失败退回)', async () => {
  liveGateOff();
  blocked('待 WP-06 提供 error 注入开关后执行：断言 status=2、ledger invoke+refund 各 1、refundFlag=true、/me/invocations 可见');
});

live('INV-06', 'invoke·超时 → status=3「模型响应超时，本次消耗已退回」；补偿任务扫遗留（>timeout+60s→status2）', 'contracts/02 §5.3 · docs/03 §5.4(超时不挂起)', async () => {
  liveGateOff();
  blocked('待 WP-06/WP-05 定时器联调窗口：构造 status0 遗留记录 → 手动触发对账 → 断言迁移与退回');
});

// INV-07 重写（PM seq=306 三.2 照批）。原写法是**恒真锚**：拿 INV-01 已成功（`status=1`）的记录去取消，
// 首枪必走 `PortalInvokeServiceImpl:210→:211`，而我断的是 `[200,500]` —— 值域覆盖了该分支的全部出口，
// 结构上不可能失败，于是 §5.6「生成中可取消」这条真正要验的分支**从未被执行过**。
// 修法两枪：① 终态记录取消 → 必 500 固定文案（这是 §5.6 的负向条款，可断死）；
// ② 用桩 `slow` 造一个真·生成中（`status=0`）窗口，`sseLive` 增量读 `meta` 拿 id → 取消 → 断退回配对 → 再取消断不可取消。
live('INV-07', '取消：终态记录 → 500 固定文案；桩态 status=0 窗口 → 取消成功并退回，再取消 → 500 不可取消', 'contracts/02 §5.6 · PortalInvokeServiceImpl:210-221 · PM seq=306 三.2', async (ctx) => {
  liveGateOff();
  const t = await token(ctx);
  const notes = [];
  // ① 终态负向枪（有 INV-01 样本才打；无样本不假装验过）
  if (ctx.cache.invocationId) {
    const term = await http.post(`/portal/tool/invocations/${ctx.cache.invocationId}/cancel`, {}, { token: t });
    assert(term.r && term.r.code === 500 && term.r.msg === '当前状态不可取消',
      `终态记录取消应 500「当前状态不可取消」：${term.redacted}`);
    notes.push(`终态枪=500/${term.r.msg}`);
  } else {
    notes.push('终态枪=未执行（无 INV-01 样本，不假装验过）');
  }
  // ② 生成中正向枪：必须走桩，否则这一枪就是白烧一次真实额度
  if (cfg.invokeChannel !== 'stub') blocked('INV-07 第二枪要求 `QA1_INVOKE_CHANNEL=stub`：真通道下 120 s 窗口属不可控时长，且要花额度');
  const agent = ctx.cache.freeAgent || (await d.pickAgent(t, 'free')).agent;
  if (!agent) blocked('无可调用样本（先跑 QUO-01）');
  let mid = null;
  let jsonEarly = null;
  const h = http.sseLive('/portal/tool/invoke', {
    agentId: agent.id, requestNo: d.uuid(), inputs: {}, stubScenario: 'slow',
  }, { token: t, onEvent: (e) => { if (e.event === 'meta' && !mid) mid = e.data; } });
  h.started.then((r) => { if (r.kind !== 'sse') jsonEarly = r; });
  const deadline = Date.now() + 20000;
  while (!mid && !jsonEarly && Date.now() < deadline) await new Promise((r) => setTimeout(r, 200));
  assert(mid && mid.invocationId, `未拿到 meta（生成中窗口未建立）｜非 SSE 早返=${JSON.stringify(jsonEarly && jsonEarly.r).slice(0, 200)}`);
  const inv = mid.invocationId;
  assert(String(mid.status) === '0', `meta.status 应为 0（生成中）：${JSON.stringify(mid)}`);
  const c1 = await http.post(`/portal/tool/invocations/${inv}/cancel`, {}, { token: t });
  assert(c1.r && c1.r.code === 200, `生成中取消应 200：${c1.redacted}`);
  const det = await http.get(`/portal/tool/invocations/${inv}`, { token: t });
  const dd = (det.r && det.r.data) || {};
  assert(String(dd.status) === '2', `取消后应 status=2 已取消：${JSON.stringify(dd).slice(0, 200)}`);
  assert(dd.refundFlag === true, `取消必须退回：refundFlag=${dd.refundFlag}`);
  assert(/取消/.test(String(dd.failReason || '')) || /取消/.test(String(dd.statusLabel || '')),
    `失败原因/状态标签应含「取消」：${JSON.stringify(dd).slice(0, 200)}`);
  const c2 = await http.post(`/portal/tool/invocations/${inv}/cancel`, {}, { token: t });
  assert(c2.r && c2.r.code === 500 && c2.r.msg === '当前状态不可取消', `重复取消文案：${c2.redacted}`);
  // 流水配对（§5.4.3 uk_biz）：本轮新增里 invoke 与 refund 各 1，且不产生积分负值残留
  const fresh = (await d.fullLedger(t)).filter((x) => !ctx.cache.ledgerBefore || !ctx.cache.ledgerBefore.has(ledgerKey(x)));
  const pair = fresh.filter((x) => String(x.invocationId) === String(inv));
  notes.push(`inv=${inv} 首枪=${c1.r.code} 重复=${c2.r.msg} 该笔流水 ${pair.length} 条[${pair.map((x) => x.changeType).join(',')}]`);
  h.abort();
  return notes.join('｜');
});

test('INV-08', '结果仅本人：本人 200 全字段；他人 → 403「无权查看该结果」；不存在 → 601；未登录 401', 'contracts/02 §5.5 · docs/ui/02 §2(仅本人)', async (ctx) => {
  const t = await token(ctx);
  const inv = ctx.cache.invocationId;
  if (!inv) skip('无成功调用样本（INV-01 后执行）');
  const mine = await http.get(`/portal/tool/invocations/${inv}`, { token: t });
  assert(mine.r && mine.r.code === 200 && mine.r.data.resultContent, `本人查询：${mine.redacted}`);
  const reg2 = await d.registerUser(d.uniqueEmail('other'), 'Abcd1234');
  if (reg2.r && reg2.r.code === 200) {
    const other = await http.get(`/portal/tool/invocations/${inv}`, { token: reg2.r.data.access_token });
    assert(other.r && other.r.code === 403 && other.r.msg === '无权查看该结果', `越权应 403：${other.redacted}`);
  }
  // 收紧（PM seq=306 三.1 判例「契约为准，FAIL 即证据，不要为了绿而迁就实现」）：
  // 门户的业务码表里「不存在」只有 601（`contracts/02 §1.3`），原写法 `[601,404]` 把两个出口都放行＝
  // 若后端按 RuoYi 惯例回 body code 404，我会绿着放过一次对外口径偏差。现在 404 一律 FAIL 并作为立案证据。
  const nf = await http.get('/portal/tool/invocations/999999999', { token: t });
  assert(nf.r && nf.r.code === 601, `不存在应 601（§1.3）：实回 ${nf.redacted}——若非 601，按 INV-04 同例处理为对外文案偏差候选，不改断言迁就实现`);
  return `403/601 OK（body code ${nf.r.code}）`;
});

live('INV-09', '断线续传：SSE 中途 abort，服务端继续执行落终态，重连以 §5.5 查询为准', 'contracts/02 §5.2 尾注 · docs/03 §5.4', async () => {
  liveGateOff();
  blocked('待 WP-06：发起调用 1s 后 abort，轮询 /portal/tool/invocations/{id} 直至终态∈{1,2,3}');
});

test('INV-10', '结果截断：超过 portal.invoke.maxResultLength 的桩输出 → 截断入库、done 仍成功', 'contracts/02 §5.2 done 注 · docs/06 §4.6', async () => {
  skip('依赖 WP-06 长文本桩（P2，联调窗口）');
});

live('INV-11', '用户维度限流：portal.rate.user.perMinute 打满 → 500「操作过于频繁，请稍后再试」', 'contracts/02 §5.2 前置校验⑤ · docs/03 §5.4(限流即时生效)', async (ctx) => {
  if (!cfg.run.concurrency) skip('QA1_RUN_CONCURRENCY=0（会打满限流影响同用户其他用例）');
  liveGateOff();
  const t = await token(ctx);
  const agent = ctx.cache.freeAgent;
  if (!agent) skip('无免费样本');
  let hit = null;
  for (let i = 0; i < 25 && !hit; i += 1) {
    const r = await http.sse('/portal/tool/invoke', { agentId: agent.id, requestNo: d.uuid(), inputs: { qa1_probe: 'x' } }, { token: t });
    if (r.kind === 'json' && r.r && r.r.msg === '操作过于频繁，请稍后再试') hit = r.r.msg;
  }
  assert(hit, '25 连发未触发用户限流');
  return hit;
});
