// WP-11a 接口自动化入口：node run.js [--only=REGEX] [--json]
// 凭据全部来自环境变量（见 .env.example）；报告不打印口令。
'use strict';
const path = require('path');
const fs = require('fs');
const { runAll } = require('./lib/testkit');

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith('--only='));
const filterRe = onlyArg ? new RegExp(onlyArg.slice(7), 'i') : null;

const ctx = { users: {}, tokens: {}, cache: {} };

const suiteFile = fs
  .readdirSync(path.join(__dirname, 'suites'))
  .filter((f) => f.endsWith('.js'))
  .sort();
for (const f of suiteFile) require(path.join(__dirname, 'suites', f));

if (process.argv.includes('--list')) {
  const { registry } = require('./lib/testkit');
  console.log('suites:', suiteFile.join(', '));
  console.log('cases:', registry.length);
  process.exit(0);
}

runAll(filterRe, ctx).then(({ counts, results }) => {
  if (args.includes('--json')) {
    const file = path.join(__dirname, 'report', new Date().toISOString().replace(/[:.]/g, '-') + '.json');
    fs.mkdirSync(path.join(__dirname, 'report'), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ counts, results }, null, 2));
    console.log('report:', file);
  }
  process.exit(counts.FAIL > 0 ? 1 : 0);
});
