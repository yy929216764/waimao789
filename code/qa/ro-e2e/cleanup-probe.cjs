'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const T = fs.readFileSync(path.join(L.SEC, 'admin_token'), 'utf8').trim();
  const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  const junk = (list.rows || []).filter(r => String(r.title).includes('探路'));
  for (const r of junk) {
    const d = await L.api('DELETE', '/portal/admin/news/article/' + r.id, { token: T });
    console.log('del', r.id, r.title, d.code, d.msg);
  }
  const after = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  console.log('articles_total', after.total, 'qa2_kept', (after.rows || []).filter(r => String(r.title).startsWith(L.PREFIX)).map(r => r.id + ':' + r.title).join('|'));
})();
