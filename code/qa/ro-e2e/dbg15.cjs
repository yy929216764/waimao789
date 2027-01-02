'use strict';
// 二分定位：后台资讯新建 400 请求参数格式错误 的具体字段
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
(async () => {
  const T = fs.readFileSync(path.join(L.SEC, 'admin_token'), 'utf8').trim();
  const base = { channelId: '1', title: 'qa2-二分-勿留', cover: '', summary: 's', content: '正文', sourceName: 'QA-2', sourceUrl: '', publishDate: '2027-01-02', snapshotDate: '2027-01-02', region: '', industry: '', tags: [], top: '0', isDraft: '1', status: '1' };
  const variants = [
    ['full-ui-payload', Object.assign({}, base)],
    ['drop top', Object.assign({}, base, { top: undefined })],
    ['top boolean', Object.assign({}, base, { top: false })],
    ['top "1"', Object.assign({}, base, { top: '1' })],
    ['drop isDraft', Object.assign({}, base, { isDraft: undefined })],
    ['isDraft boolean', Object.assign({}, base, { isDraft: false })],
    ['drop both', Object.assign({}, base, { top: undefined, isDraft: undefined })],
    ['only required', { channelId: 1, title: 'qa2-二分-勿留2', summary: 's', content: '正文', publishDate: '2027-01-02', status: '1', sourceName: 'QA-2' }],
  ];
  const made = [];
  for (const [name, body] of variants) {
    const clean = JSON.parse(JSON.stringify(body));
    const r = await L.api('POST', '/portal/admin/news', { token: T, body: clean });
    console.log(name.padEnd(16), JSON.stringify(clean).length > 300 ? '' : '', r.code, String(r.msg).slice(0, 46), r.code === 200 ? '(sent ' + JSON.stringify(clean) + ')' : '');
    await new Promise(x => setTimeout(x, 1000));
  }
  const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  const junk = (list.rows || []).filter(r => /^qa2-二分/.test(String(r.title)));
  if (junk.length) console.log('cleanup', junk.map(r => r.id).join(','), (await L.api('DELETE', '/portal/admin/news/article/' + junk.map(r => r.id).join(','), { token: T })).msg);
})();
