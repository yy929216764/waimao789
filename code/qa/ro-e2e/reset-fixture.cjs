'use strict';
// 夹具复位：删除本窗产生的 qa2-E2E* 课时与资讯，回到开窗基线（课 12 = 3 课时）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const T = await L.refreshAdminToken();
  const list = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
  const del = (list.data || []).filter(x => String(x.lessonTitle).startsWith('qa2-E2E')).map(x => x.id);
  if (del.length) console.log('lessons deleted', del.join(','), (await L.api('DELETE', '/portal/admin/course/12/lesson/' + del.join(','), { token: T })).msg);
  const after = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
  console.log('course12 lessons now', (after.data || []).map(x => x.lessonTitle).join(' | '));
  const arts = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  const junk = (arts.rows || []).filter(r => /E2E|探路|待删|草稿|白名单|外链/.test(String(r.title)));
  console.log('candidate junk articles', junk.map(r => r.id + ':' + r.title).join(' | ') || 'none');
  const snap = {
    courses: (await L.api('GET', '/portal/admin/course/list?pageNum=1&pageSize=100', { token: T })).total,
    articles: arts.total,
    agents: (await L.api('GET', '/portal/admin/agent/list?pageNum=1&pageSize=300', { token: T })).total,
    invocations: (await L.api('GET', '/portal/admin/invocation/list?pageNum=1&pageSize=1', { token: T })).total,
    portal_users: (await L.api('GET', '/portal/admin/user/portal/list?pageNum=1&pageSize=1', { token: T })).total,
  };
  console.log('snapshot', JSON.stringify(snap));
})();
