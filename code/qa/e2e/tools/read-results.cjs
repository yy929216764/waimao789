const fs = require('fs');
const path = require('path');
const file = process.argv[2] || path.join(__dirname, 'artifacts', 'results.json');
const r = JSON.parse(fs.readFileSync(file, 'utf8'));
const rows = [];
const walk = (node) => {
  for (const sp of node.specs || []) {
    for (const t of sp.tests || []) {
      for (const res of t.results || []) {
        const ann = (res.annotations || []).map((a) => `${a.type}=${a.description}`).join(' || ');
        rows.push(`${sp.title} :: ${res.status} :: ${ann}`);
      }
    }
  }
  for (const s of node.suites || []) walk(s);
};
for (const s of r.suites || []) walk(s);
const stats = r.stats || {};
console.log(`TOTAL suites=${(r.suites || []).length} expected=${stats.expected} skipped=${stats.skipped} unexpected=${stats.unexpected} flaky=${stats.flaky} durationMs=${stats.duration}`);
console.log(rows.join('\n'));
