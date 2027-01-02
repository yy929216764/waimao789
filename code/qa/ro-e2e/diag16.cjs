'use strict';
// 诊断：资讯正文引用「OSS 域内不存在对象」保存 500 系统异常 的成因二分
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OSS_HOST = 'super-trade-fat.oss-cn-beijing.aliyuncs.com';
const REAL_PNG = 'https://' + OSS_HOST + '/portal/2027-01-02/b5d39d819a5a4f8593faa7d8ab1df0d8.png';
const REAL_MP4 = 'https://' + OSS_HOST + '/portal/2027-01-02/f9ed22f350314f08a5d1e4f5977285ae.mp4';
let T;
async function post(tag, content) {
  const r = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: '1', title: 'qa2-DIAG-' + tag, content, sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false } });
  console.log(tag, r.code, JSON.stringify(r.msg), r.data && r.data.id ? r.data.id : '');
  await sleep(1350);
  return r;
}
(async () => {
  T = await L.refreshAdminToken();
  const out = {};
  out.no_media = await post('nomedia', 'QA2HEAD 纯文本 QA2TAIL');
  out.real_img = await post('realimg', 'QA2HEAD ![a](' + REAL_PNG + ') QA2TAIL');
  out.missing_img_md = await post('missimg', 'QA2HEAD ![a](https://' + OSS_HOST + '/portal/2027-01-02/qa2-nope.png) QA2TAIL');
  out.missing_img_html = await post('misshtml', 'QA2HEAD <img src="https://' + OSS_HOST + '/portal/2027-01-02/qa2-nope2.png" alt="x"> QA2TAIL');
  out.missing_video = await post('missvid', 'QA2HEAD <video controls src="https://' + OSS_HOST + '/portal/2027-01-02/qa2-nope3.mp4"></video> QA2TAIL');
  out.long_name = await post('longname', 'QA2HEAD ![a](https://' + OSS_HOST + '/portal/2027-01-02/qa2-nonexistent-404a1b2c3d4e5f60718293a4b5c6d7.png) QA2TAIL');
  out.real_video = await post('realvid', 'QA2HEAD <video controls src="' + REAL_MP4 + '"></video> QA2TAIL');
  out.empty_alt = await post('emptyalt', 'QA2HEAD ![](' + REAL_PNG + ') QA2TAIL');
  fs.writeFileSync(path.join(L.OUT, 'ro26-diag.json'), JSON.stringify({ out, ts: new Date().toISOString() }, null, 1));
  // 清理
  const al = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=30', { token: T });
  for (const a of (al.rows || []).filter(x => String(x.title).startsWith('qa2-DIAG'))) {
    await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(a.id), status: '1' } });
    await sleep(1100);
    const d = await L.api('DELETE', '/portal/admin/news/article/' + a.id, { token: T });
    console.log('del', a.id, d.code, d.msg);
    await sleep(1100);
  }
})();
