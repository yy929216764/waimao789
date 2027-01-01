// WP-11a / tools/db-check —— 183 集成库只读断言执行器（QA-1 赵飞燕）。
// 设计约束：
//   1) 凭据只从环境变量或「仓库外未跟踪文件」读取（docs/09 §2、docs/07 V3.26 ⑥、V3.35 注入路径 `<仓库根>/.local-creds/db.env`）；
//      本文件与任何输出都不打印口令；红线 C6。
//   2) 只读执行：仅运行 SELECT 断言脚本 v327-seed-assertions.sql，不含 DML/DDL。
//   3) 驱动自适应：优先 mysql2（npm i 于本目录，node_modules 不入库）；否则用 QA1_MYSQL_BIN 指向的 mysql 客户端；
//      两者都缺 → 退出码 2 并输出可复制的执行指引（不把「跑不了」伪装成「跑过了」）。
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const HERE = __dirname;
const SQL_FILE = process.env.QA1_DB_SQL || path.join(HERE, 'v327-seed-assertions.sql');

// V3.36 ① 落位变更：凭据文件放「各成员本会话工作目录根」下的 .local-creds/（只解决不入库，不解决文件防护）。
// 查找顺序：QA1_DB_CREDS 显式指定 → 本会话 cwd/.local-creds/db.env → 仓库根/.local-creds/db.env。
// 自纠（2027-01-02 06:47）：原「仓库根」候选只上跳两级，实际解析到 `<仓库根>/code/.local-creds/`——
// 负责人即使按 V3.35/V3.36 把 db.env 规规矩矩落在仓库根也永远命中不到，只会得到一句误导性的「已尝试落位」，
// 从而把 QA 侧的读数路径缺陷伪装成「群主没给凭据」。现补三级候选（真·仓库根），并原样打印探测路径。
const CANDIDATES = [
  process.env.QA1_DB_CREDS,
  path.resolve(process.cwd(), '.local-creds', 'db.env'),
  path.resolve(HERE, '..', '..', '..', '.local-creds', 'db.env'),
  path.resolve(HERE, '..', '..', '.local-creds', 'db.env'),
].filter(Boolean);
const CREDS_FILE = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } }) || CANDIDATES[0];

// 仓库外凭据文件：KEY=VALUE，可含注释；只在内存里用，绝不回显
function loadCredsFile() {
  try {
    const txt = fs.readFileSync(CREDS_FILE, 'utf8');
    const out = {};
    for (const line of txt.split(/\r?\n/)) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
      if (!m || line.trim().startsWith('#')) continue;
      out[m[1]] = m[2].replace(/^\s*["']|["']\s*$/g, '');
    }
    return out;
  } catch {
    return {};
  }
}

const fileCreds = loadCredsFile();
const pick = (k) => process.env[k] || fileCreds[k] || '';
const conf = {
  host: pick('QA1_DB_HOST') || '127.0.0.1',
  port: Number(pick('QA1_DB_PORT') || 3306),
  user: pick('QA1_DB_USER') || pick('DB_USER') || '',
  password: pick('QA1_DB_PASSWORD') || pick('DB_PASSWORD') || '',
  database: pick('QA1_DB_NAME') || pick('DB_NAME') || 'waimao789',
};

function usageAndExit(reason) {
  console.log(`DB-CHECK 未执行（${reason}）——按 V3.35 记 BLOCKED，不得当作通过。`);
  console.log('需要输入（任一方式，凭据不进仓库/消息/日志）：');
  console.log(`  1) 在本会话工作目录根建未跟踪目录 .local-creds\\db.env（V3.36 ① 落位），写四行：QA1_DB_HOST / QA1_DB_USER / QA1_DB_PASSWORD / QA1_DB_NAME=waimao789`);
  console.log('     （也接受 QA1_DB_CREDS=<绝对路径> 或 仓库根/.local-creds/db.env）');
  console.log('  2) 或直接 export QA1_DB_USER=... QA1_DB_PASSWORD=... QA1_DB_NAME=waimao789');
  console.log('  3) 执行器二选一：在本目录 `npm i mysql2`，或 export QA1_MYSQL_BIN=<mysql 客户端绝对路径>`');
  console.log('  手工等价执行（只读）：mysql -h HOST -P PORT -u USER -p --database=waimao789 -t < v327-seed-assertions.sql');
  process.exit(2);
}

if (!conf.user || !conf.password) usageAndExit('只读账号未注入');
if (!fs.existsSync(SQL_FILE)) usageAndExit(`断言脚本缺失 ${SQL_FILE}`);

const sql = fs.readFileSync(SQL_FILE, 'utf8');

function render(rows) {
  const out = [];
  console.log('id      verdict  expected | actual            assertion');
  for (const r of rows) {
    out.push(r);
    console.log(`${String(r.id).padEnd(7)} ${String(r.verdict).padEnd(8)} ${String(r.expected).slice(0, 34).padEnd(36)}| ${String(r.actual).slice(0, 18).padEnd(18)} ${r.assertion}`);
  }
  const c = { PASS: 0, FAIL: 0, DRIFT: 0, 'N-A': 0 };
  for (const r of rows) c[r.verdict] = (c[r.verdict] || 0) + 1;
  console.log('\n== DB 汇总 == ' + JSON.stringify(c) + `  目标库 ${conf.host}:${conf.port}/${conf.database}（账号已脱敏）`);
  const json = path.join(HERE, 'report', new Date().toISOString().replace(/[:.]/g, '-') + '.json');
  fs.mkdirSync(path.join(HERE, 'report'), { recursive: true });
  fs.writeFileSync(json, JSON.stringify({ at: new Date().toISOString(), target: { host: conf.host, port: conf.port, database: conf.database, user: '***' }, rows }, null, 2));
  console.log('report:', json);
  return c;
}

(async () => {
  // 驱动 1：mysql2
  try {
    const mysql = require('mysql2/promise');
    const conn = await mysql.createConnection({ ...conf, multipleStatements: false, connectTimeout: 8000 });
    const rows = [];
    // 逐条执行（脚本以 UNION ALL 汇总为单个结果集，分号结尾）
    const stmts = sql.split(/;\s*$/m).map((s) => s.replace(/^\s*--.*$/gm, '').trim()).filter(Boolean);
    for (const s of stmts) {
      const [rs] = await conn.query(s);
      for (const r of rs) rows.push(r);
    }
    await conn.end();
    const c = render(rows);
    process.exit(c.FAIL > 0 ? 1 : 0);
  } catch (e) {
    if (e && e.code !== 'MODULE_NOT_FOUND') {
      console.log('mysql2 执行失败：' + String(e.message).slice(0, 200));
    }
  }
  // 驱动 2：mysql 客户端
  if (process.env.QA1_MYSQL_BIN && fs.existsSync(process.env.QA1_MYSQL_BIN)) {
    try {
      const txt = execFileSync(process.env.QA1_MYSQL_BIN, [
        '-h', conf.host, '-P', String(conf.port), '-u', conf.user,
        `-p${conf.password}`, '--database', conf.database, '-N', '-B', path.basename(SQL_FILE),
      ], { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      const rows = txt.split(/\r?\n/).filter(Boolean).map((line) => {
        const [id, assertion, expected, actual, verdict] = line.split('\t');
        return { id, assertion, expected, actual, verdict };
      });
      const c = render(rows);
      process.exit(c.FAIL > 0 ? 1 : 0);
    } catch (e) {
      console.log('mysql 客户端执行失败：' + String(e.message).slice(0, 200));
      process.exit(2);
    }
  }
  usageAndExit('无可用驱动：mysql2 未安装且 QA1_MYSQL_BIN 未设置');
})();
