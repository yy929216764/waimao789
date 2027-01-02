'use strict';
// 前后端路径一致性直断（用真实后端 6039 复现 admin-web api 层声明的路径）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const T = fs.readFileSync(path.join(L.SEC, 'admin_token'), 'utf8').trim();
  const tries = [
    ['POST', '/portal/admin/news/article', { channelId: 1, title: 'qa2-路径探测-勿留', content: 'x', publishDate: '2027-01-02' }],
    ['PUT', '/portal/admin/news/article', { id: 17, channelId: 1, title: 'qa2-路径探测', content: 'x', publishDate: '2027-01-02' }],
    ['GET', '/portal/admin/news/article/17', null],
    ['GET', '/portal/admin/news/17', null],
    ['POST', '/portal/admin/news', { channelId: 1, title: 'qa2-探路-删除我', content: 'x', publishDate: '2027-01-02' }],
    ['GET', '/portal/admin/course/12', null],
    ['GET', '/portal/admin/course/12/lesson/list', null],
    ['GET', '/portal/admin/agent/list?pageNum=1&pageSize=2', null],
    ['GET', '/portal/admin/invocation/list?pageNum=1&pageSize=2', null],
    ['GET', '/portal/admin/credit/account/list?pageNum=1&pageSize=2', null],
    ['GET', '/portal/admin/dashboard/overview?days=7', null],
    ['GET', '/portal/admin/rule/detail', null],
    ['GET', '/portal/admin/category/list', null],
    ['GET', '/portal/admin/nav/list?pageNum=1&pageSize=2', null],
    ['GET', '/portal/admin/news/channel/list', null],
  ];
  const out = [];
  for (const [m, p, body] of tries) {
    const r = await L.api(m, p, { token: T, body: body || undefined });
    out.push({ m, p, status: r.status, code: r.code, msg: (r.msg || '').slice(0, 30) });
    console.log(m.padEnd(5), p.slice(0, 46).padEnd(48), r.status, String(r.code).padEnd(5), (r.msg || '').slice(0, 26));
  }
  fs.writeFileSync(path.join(L.OUT, 'path-mismatch-probe.json'), JSON.stringify(out, null, 1));
})();
