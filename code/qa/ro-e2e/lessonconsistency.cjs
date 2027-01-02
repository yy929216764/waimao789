'use strict';
// 课程卡片「N 节」与真实课时行数一致性（RO-01 主诉残留面取证）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const list = await L.api('GET', '/portal/public/courses?pageNum=1&pageSize=50');
  const out = [];
  for (const r of (list.rows || [])) {
    const d = await L.api('GET', '/portal/public/courses/' + r.id);
    out.push({ id: r.id, name: String(r.courseName).slice(0, 18), card_lessonCount: r.lessonCount, card_text: r.lessonCount + ' 节', detail_lessons: ((d.data || {}).lessons || []).length, detail_lessonCount: (d.data || {}).lessonCount, outline: (((d.data || {}).outline) || []).length });
  }
  fs.writeFileSync(path.join(L.OUT, 'course-lesson-consistency.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
