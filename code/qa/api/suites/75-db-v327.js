// 套件 75：V3.27 ③ / V1.0.6 的「库侧权威断言」——经 tools/db-check（code/qa/db-check）只读执行。
// 依据：docs/07 V3.27 ③（三供应商行 + custom_api.api_host 等值 + 模型 8+1，禁止数种子语句条数）、
//       docs/07 V3.25 ②③④（uk_config_key_tenant 复合唯一 + 第 0/3/5 步留档）、V3.35（凭据走 .local-creds，缺则 BLOCKED）。
// 纪律：只读账号未注入 → 一律 BLOCKED，不得改断言放宽，也不得以接口侧读数冒充库侧取证（70 套件 SEED-90/91 是 HTTP 侧，两者不互替）。
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { test, blocked } = require('../lib/testkit');

const CHECK = path.join(__dirname, '..', '..', 'db-check', 'check.js');
let ran = null; // null=未跑，{code, out}=已跑

function runCheck() {
  if (ran) return ran;
  if (!fs.existsSync(CHECK)) blocked(`db-check 缺失：${CHECK}`);
  try {
    const out = execFileSync(process.execPath, [CHECK], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] });
    ran = { code: 0, out };
  } catch (e) {
    ran = { code: e.status === undefined ? 2 : e.status, out: String(e.stdout || '') + String(e.stderr || '') };
  }
  if (ran.code === 2) {
    blocked('183 集成库只读账号未注入（V3.35 注入路径 <仓库根>/.local-creds/db.env 或 QA1_DB_* 环境变量），DB 侧断言不可执行——环境阻塞，非产品缺陷');
  }
  return ran;
}

function verdictOf(rowsOut, prefixList) {
  const lines = rowsOut.split(/\r?\n/).filter((l) => /^\s*DB-\d+\s/.test(l));
  const hit = lines.filter((l) => prefixList.some((p) => l.startsWith(p)));
  return { hit, bad: hit.filter((l) => /\bFAIL\b/.test(l)) };
}

test('DB-01..07', 'V3.27 ③ 库侧：bailian/internal/custom_api 三行存在 + custom_api.api_host 等值工作区网关 + 默认模型链路与 Key 写库位', 'docs/07 V3.27 ③ · contracts/03 v1.1 · V1.0.3 种子', async () => {
  const r = runCheck();
  const { hit, bad } = verdictOf(r.out, ['DB-01', 'DB-02', 'DB-03', 'DB-04', 'DB-05', 'DB-06', 'DB-07']);
  if (!hit.length) blocked('db-check 输出未含 DB-01…07 行（断言脚本或驱动异常）：' + r.out.slice(0, 160));
  if (bad.length) throw new Error('库侧 V3.27 ③ 断言失败：\n' + bad.join('\n'));
  const drift = hit.filter((l) => /\bDRIFT\b/.test(l));
  return `DB-01…07 无 FAIL（${hit.length} 行已判）${drift.length ? '；DRIFT 待 PM 裁定：' + drift.map((x) => x.split(/\s+/)[0]).join(',') : ''}`;
});

test('DB-08..11', 'V1.0.6 执行登记佐证：第 0 步无重复行 + uk_config_key_tenant 已建且列序复合 + 第 3 步备份表留档', 'docs/07 V3.25 ②③④ · V1.0.6 / R1.0.6 · WP-14 登记', async () => {
  const r = runCheck();
  const { hit, bad } = verdictOf(r.out, ['DB-08', 'DB-09', 'DB-10', 'DB-11']);
  if (!hit.length) blocked('db-check 输出未含 DB-08…11 行');
  if (bad.length) throw new Error(`V1.0.6 未在 183 集成库生效（DB-08/09/10 FAIL）：\n${bad.join('\n')}`);
  return hit.map((x) => x.split(/\s+/).slice(0, 2).join('=')).join(' ');
});

test('DB-12..14', '库态一致性：portal.* 种子键 + 表数 98 + 内容种子 8|44|12|6|128|26（配合 ADM-16 销项）', 'docs/03 §5.2 · docs/06 §1 · contracts/03 §9', async () => {
  const r = runCheck();
  const { hit, bad } = verdictOf(r.out, ['DB-12', 'DB-13', 'DB-14']);
  if (!hit.length) blocked('db-check 输出未含 DB-12…14 行');
  if (bad.length) throw new Error('库态断言 FAIL：\n' + bad.join('\n'));
  const drift = hit.filter((l) => /\bDRIFT\b/.test(l));
  return `无 FAIL${drift.length ? '；DRIFT 明细：' + drift.map((x) => x.slice(0, 90)).join(' / ') : ''}`;
});
