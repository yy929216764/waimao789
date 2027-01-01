// 百炼真调预算护栏 —— 口径唯一来源：`code/qa/bailian-realcall-ledger.md`（PM 建仓，上限 100 次 / ≥90 停线）。
// 规则（V3.28 ② + 台账「什么算一次」）：
//   1) 只有请求真打到 custom_api compatible-mode 真实网关才计数；桩（stubScenario / route 注入 / mock / 延迟 / 断网）一律记 0；
//   2) M2+M4 全期累计上限 100 次（非每轮、非每人）；全队累计 ≥90 立即停线，由 PM 向群主续批；
//   3) 禁止无界压测与批量回放 —— 成组用例（限流 / 并发）在真调通道下默认禁跑；
//   4) 本账本只记 QA-1 本机发起次数，其他成员消耗由 PM 通过 QA1_INVOKE_USED_BASE 注入合并；
//   5) 账本文件不含凭据，且已 .gitignore，不入库；每轮回报用 ledgerRow() 生成台账行交 PM 追记。
'use strict';
const fs = require('fs');
const { cfg } = require('./config');
const { Blocked } = require('./errors');

function readLedger() {
  try {
    const raw = JSON.parse(fs.readFileSync(cfg.ledgerFile, 'utf8'));
    return { mine: Number(raw.mine) || 0, runs: Array.isArray(raw.runs) ? raw.runs : [] };
  } catch {
    return { mine: 0, runs: [] };
  }
}

function writeLedger(led) {
  try {
    fs.mkdirSync(cfg.ledgerDir, { recursive: true });
    fs.writeFileSync(cfg.ledgerFile, JSON.stringify(led, null, 2));
  } catch { /* 账本写入失败不掩盖测试结论，只在回报里注明 */ }
}

/** 当前用量：team = max(PM 通报的他人累计(base) + 本机账本(mine), 台账定版下限(floor)) */
function state() {
  const { mine } = readLedger();
  const counted = cfg.liveInvokeUsedBase + mine;
  const floor = Number(cfg.liveInvokeTeamFloor) || 0;
  const team = Math.max(counted, floor);
  return {
    channel: cfg.invokeChannel,
    mine,
    base: cfg.liveInvokeUsedBase,
    floor,
    team,
    floored: team > counted,
    budget: cfg.liveInvokeBudget,
    stopAt: cfg.liveStopAt,
    remaining: Math.max(cfg.liveInvokeBudget - team, 0),
  };
}

function summaryLine() {
  const s = state();
  return `百炼真调通道 ${s.channel}｜全队累计 ${s.team}/${s.budget}（本机 ${s.mine} + 上报 ${s.base}${s.floored ? `｜取台账定版下限 ${s.floor}` : ''}）｜≥${s.stopAt} 停线｜余 ${s.remaining}`;
}

/**
 * 真调预扣：n 次整组预留。桩通道不计费（返回 notCharged）；真调通道下不足即 BLOCKED 并提示报备，绝不越界调用。
 * @param {number} n 预计打到真实网关的次数
 * @param {string} label 用例/用途
 * @param {object} [opts] { burst:true } 表示成组消耗（限流/并发类），真调通道下需 PM 显式放行
 */
function reserve(n, label, opts = {}) {
  const count = Number(n) || 1;
  const s0 = state();
  if (s0.channel !== 'real') {
    return { ...s0, charged: 0, notCharged: true, reason: `通道 ${s0.channel}：按台账「桩/mock 记 0」不计费` };
  }
  if (opts.burst && !cfg.allowRealBurst) {
    throw new Blocked(
      `「${label}」需 ${count} 次真实调用，属台账与 V3.28 ② 禁止的批量回放/压测形态（一次吃掉 ${count}/${s0.budget}）。` +
      `改走桩通道（QA1_INVOKE_CHANNEL=stub）或由 PM 授权 QA1_ALLOW_REAL_BURST=1 后再跑。`,
    );
  }
  if (s0.team >= s0.stopAt) {
    throw new Blocked(`停线红线：全队累计 ${s0.team} ≥ ${s0.stopAt}，按台账立即停一切真调，等 PM 向群主续批（本次「${label}」未发起）。`);
  }
  if (s0.team + count > s0.budget) {
    throw new Blocked(
      `百炼真调预算不足已停手：累计 ${s0.team}/${s0.budget}，本组「${label}」需 ${count} 次，余 ${s0.remaining}。` +
      `超出须 PM 向群主报备后放行（续批后更新 QA1_LIVE_INVOKE_BUDGET / QA1_INVOKE_USED_BASE）。`,
    );
  }
  const led = readLedger();
  led.mine += count;
  led.runs.push({ at: new Date().toISOString(), n: count, label: String(label).slice(0, 120) });
  if (led.runs.length > 500) led.runs = led.runs.slice(-500);
  writeLedger(led);
  return { ...state(), charged: count, notCharged: false };
}

/** 生成可直接贴进 code/qa/bailian-realcall-ledger.md 的台账行（只含次数与码值，绝不含 Key/口令） */
function ledgerRow(caseId, entry, result) {
  const s = state();
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  const hh = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')} ${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
  return `| — | ${hh} | 赵飞燕(QA-1) | ${caseId} | ${entry} | ${result} | ${s.channel === 'real' ? 1 : 0} | ${s.mine} | **${s.team} / ${s.budget}** |`;
}

module.exports = { state, reserve, summaryLine, ledgerRow, readLedger };
