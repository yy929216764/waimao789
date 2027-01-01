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

async function runAll(filterRe, ctx) {
  const results = [];
  console.log(`基线≥${cfg.baseline}｜develop 头 ${cfg.developHead || '-'}｜运行时 HEAD ${cfg.runtimeHead || '未声明'}｜被测 ${cfg.baseUrl}`);
  console.log(`${budget.summaryLine()}\n`);
  for (const t of registry) {
    if (filterRe && !filterRe.test(t.id)) continue;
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
  }
  const c = { PASS: 0, FAIL: 0, SKIP: 0, BLOCKED: 0 };
  for (const r of results) c[r.status] += 1;
  const led = budget.state();
  console.log('\n== 汇总 == ' + JSON.stringify(c));
  console.log('== 真调台账 == ' + JSON.stringify(led));
  for (const r of results) if (r.status === 'FAIL') console.log(`  FAIL ${r.id}: ${r.detail}`);
  return { results, counts: c, liveInvoke: led, meta: { baseline: cfg.baseline, developHead: cfg.developHead, runtimeHead: cfg.runtimeHead, baseUrl: cfg.baseUrl } };
}

module.exports = { test, runAll, assert, eq, skip, blocked, Skip, Blocked, registry };
