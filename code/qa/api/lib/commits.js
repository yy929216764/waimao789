// 被测构建包含性判定：把「派单基线落后于 develop」与「产品缺陷」区分开。
// 取值来自环境变量 QA1_BASELINE_COMMITS（起跑前用 `git log --oneline <被测包>` 复制过来）。
'use strict';
const { cfg } = require('./config');

const list = (process.env.QA1_BASELINE_COMMITS || '').split(/[,\s]+/).filter(Boolean);

function hasCommit(sha) {
  return list.some((s) => s === sha || s.startsWith(sha) || sha.startsWith(s));
}

/** 未声明时抛 BLOCKED，避免误判 FAIL */
function requireCommit(sha, what) {
  if (!hasCommit(sha)) {
    const { Blocked } = require('./errors');
    throw new Blocked(`被测包未声明包含 ${sha}（${what}）——基线 ${cfg.baseline} 落后于该收口提交，QA1_BASELINE_COMMITS 补齐后复跑`);
  }
}

module.exports = { hasCommit, requireCommit, list };
