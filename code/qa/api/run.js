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
  const { registry, collect } = require('./lib/testkit');
  const { run, held } = collect(filterRe);
  console.log('suites:', suiteFile.join(', '));
  console.log('cases:', registry.length, '| 本轮收集:', run.length, '| 真调门禁挡下:', held.length);
  // 负向对照（QA-2 seq=190 三道门同构）：默认档必须「列都列不出来」，只有关开才出现在收集集合里。
  if (held.length) console.log('未收集(live):', held.join(' '));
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
