// 极简测试记录器：注册用例 → 顺序执行 → 输出「通过/失败/跳过/受阻」与证据摘录。
// 状态语义：PASS 断言通过；FAIL 断言失败（缺陷候选）；SKIP 按口径/开关主动跳过；BLOCKED 依赖未就绪（接口/权限/环境/预算）。
'use strict';
const { redact, cfg } = require('./config');
const { Skip, Blocked } = require('./errors');
const budget = require('./budget');

const skip = (m) => { throw new Skip(m); };
const blocked = (m) => { throw new Blocked(m); };

/** 被测服务不可达属环境门禁（V3.34 ⑥：起服前 QA 全记 BLOCKED），不得记为产品缺陷 */
const NET_DOWN = /网络失败|fetch failed|ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|socket hang up|TimeoutError.*fetch/i;

function assert(cond, msg) { if (!cond) throw new Error(msg || '断言失败'); }
function eq(actual, expected, msg) {
  if (actual !== expected) throw new Error(`${msg || '相等断言'}: 期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`);
}

const registry = [];
function test(id, title, trace, fn, opts = {}) { registry.push({ id, title, trace, fn, opts }); }

/**
 * 收集层真调门禁（PM V3.65 ⑤.2 点名 QA-1 补做，与 QA-2 的 `testIgnore` 同构）：
 * 凡会打真实网关 / 发 SSE invoke 的用例一律用 `live()` 登记。未开 `QA1_RUN_LIVE_INVOKE` 时
 * 这些用例**整条不收集**——不执行、不产生 requestNo、不进报告，而不是进 spec 再 skip。
 * 原委：spec 内 skip 依赖「有人记得在每个用例里写守卫」，宽口径（`--only=INV`）仍能把真调拉起来；
 * 收集层挡下是「列都列不出来」，越界需要同时改开关与门禁两处，单点误操作烧不掉群主的额度。
 */
function live(id, title, trace, fn, opts = {}) { test(id, title, trace, fn, Object.assign({}, opts, { live: true })); }

/**
 * 门禁用例（PM seq=334「不符即整批中止」+ seq=399 批准 `GATE-00` 的结构化实现）。
 * 我此前只在**单条用例内**写「整批中止」的措辞——`blocked()` 只抛这一条，`runAll` 会继续跑下一条，
 * 所以那句话一直是假的。本函数把它变成真机制：门禁用例非 PASS ⇒ 后续已收集的用例一律不执行，
 * 逐条记 BLOCKED 并写明是被谁挡住的（不静默消失，也不误记 SKIP）。
 * `opts.live` 可与门禁并存：既要求开收集开关，又要求非 PASS 即断批（GATE-01 就是这个形状）。
 */
function gate(id, title, trace, fn, opts = {}) { test(id, title, trace, fn, Object.assign({}, opts, { gate: true })); }

/** 按真调开关 + `--only` 切分「本轮收集」与「被收集层门禁挡下」 */
function collect(filterRe) {
  const on = !!(cfg.run && cfg.run.liveInvoke);
  const run = [];
  const held = [];
  for (const t of registry) {
    if (filterRe && !filterRe.test(t.id)) continue;
    if (t.opts && t.opts.live && !on) held.push(t.id);
    else run.push(t);
  }
  return { run, held };
}

/** live 用例被误执行 = 门禁失效，必须当场判 BLOCKED 而不是静默打出去 */
const liveGateOff = () => {
  if (cfg.run && cfg.run.liveInvoke) return;
  blocked('收集层门禁失效：live 用例在 QA1_RUN_LIVE_INVOKE=0 下被收集（应不可收集，属 harness 缺陷非产品缺陷）');
};

async function runAll(filterRe, ctx) {
  const { run, held } = collect(filterRe);
  const results = [];
  console.log(`基线≥${cfg.baseline}｜develop 头 ${cfg.developHead || '-'}｜运行时 HEAD ${cfg.runtimeHead || '未声明'}｜被测 ${cfg.baseUrl}`);
  console.log(`${budget.summaryLine()}`);
  if (held.length) console.log(`真调门禁（收集层）：挡下 ${held.length} 条 live 用例（不执行、不记 SKIP、无 requestNo）：${held.join(' ')}`);
  console.log('');
  let gateBroken = null;
  for (const t of run) {
    if (gateBroken) {
      const row = {
        id: t.id, title: t.title, trace: t.trace, status: 'BLOCKED',
        detail: `上游门禁 ${gateBroken} 未过 ⇒ 整批不启（PM 口径：门禁不符即中止，不得让后续用例在坏环境上产出假红/假绿）`.slice(0, 300),
        ms: 0,
      };
      results.push(row);
      console.log(`[BLOCKED] ${row.id} ${row.title} — 门禁 ${gateBroken} 挡下`);
      continue;
    }
    let status = 'PASS';
    let detail = '';
    const t0 = Date.now();
    try {
      detail = (await t.fn(ctx)) || '';
    } catch (e) {
      if (e && e.kind) { status = e.kind; detail = e.message; }
      else if (e && e.name === 'ApiError' && NET_DOWN.test(e.message || '')) {
        status = 'BLOCKED';
        detail = `被测服务不可达（环境门禁，非产品缺陷）：${e.message}`;
      } else { status = 'FAIL'; detail = (e && e.message) || String(e); }
    }
    const row = { id: t.id, title: t.title, trace: t.trace, status, detail: redact(detail).slice(0, 300), ms: Date.now() - t0 };
    results.push(row);
    console.log(`[${status}] ${row.id} ${row.title} (${row.ms}ms)${detail ? ' — ' + row.detail : ''}`);
    if (t.opts && t.opts.gate && status !== 'PASS') {
      gateBroken = t.id;
      console.log(`!! 门禁 ${t.id} 判 ${status} ⇒ 本批后续 ${run.length - results.length} 条不再执行`);
    }
  }
  const c = { PASS: 0, FAIL: 0, SKIP: 0, BLOCKED: 0 };
  for (const r of results) c[r.status] += 1;
  const led = budget.state();
  console.log('\n== 汇总 == ' + JSON.stringify(c) + ` 收集 ${run.length}/登记 ${registry.length}｜真调门禁挡下 ${held.length}`);
  console.log('== 真调台账 == ' + JSON.stringify(led));
  for (const r of results) if (r.status === 'FAIL') console.log(`  FAIL ${r.id}: ${r.detail}`);
  return { results, counts: c, held, liveInvoke: led, meta: { baseline: cfg.baseline, developHead: cfg.developHead, runtimeHead: cfg.runtimeHead, baseUrl: cfg.baseUrl } };
}

module.exports = { test, live, gate, collect, liveGateOff, runAll, assert, eq, skip, blocked, Skip, Blocked, registry };
