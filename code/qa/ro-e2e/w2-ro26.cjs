'use strict';
// 第 2 窗 · TC-RO2-06 重判：白名单域内不存在对象（渲染期 404）触发媒体失败兜底
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; };
const OSS_HOST = 'super-trade-fat.oss-cn-beijing.aliyuncs.com';
const BAD_PNG = 'https://' + OSS_HOST + '/portal/2027-01-02/qa2-nonexistent-404a1b2c3d4e5f60718293a4b5c6d7.png';
const BAD_MP4 = 'https://' + OSS_HOST + '/portal/2027-01-02/qa2-nonexistent-404a1b2c3d4e5f60718293a4b5c6d7.mp4';
let T = '';

(async () => {
  const b = await U.newBrowser();
  const res = await U.adminLoginUi(b, process.env.QA2_U || 'admin', process.env.QA2_P);
  try {
    await sleep(2000);
    T = await res.page.eval(`return (location.origin === ${JSON.stringify(L.ADMIN)} ? (localStorage.getItem('admin-web.token') || '') : 'ORIGIN:' + location.origin)`);
  } catch (e) { T = ''; }
  if (!T) T = await L.refreshAdminToken();
  const md = 'QA2HEAD\n\n![有 alt 的失败图](' + BAD_PNG + ')\n\n![](' + BAD_PNG + ')\n\n<video controls src="' + BAD_MP4 + '"></video>\n\n结尾段落 QA2TAIL 正文未被截断';
  const r0 = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: '1', title: 'qa2-E2E-fallback-404', content: md, sourceName: 'QA-2 测试来源', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false } });
  await sleep(1400);
  let id = null;
  if (r0.code === 200) {
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=5', { token: T });
    await sleep(900);
    const hit = (list.rows || []).find(x => x.title === 'qa2-E2E-fallback-404');
    id = hit ? String(hit.id) : null;
    if (id) { await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(id), status: '0' } }); await sleep(1400); }
  }
  let read = null, net = null, overflow = null;
  if (id) {
    const pp = await b.newPage(L.PORTAL + '/#/content/' + id);
    await sleep(6000);
    read = await pp.eval(`return (() => {
      const root=document.querySelector('.md-body')||document.body;
      const q=(s)=>[...root.querySelectorAll(s)];
      return {
        imgs: q('img').map(i=>({alt:i.getAttribute('alt'),cls:i.className.slice(0,22),nw:i.naturalWidth,complete:i.complete,visible:i.offsetWidth+'x'+i.offsetHeight})),
        imgTotal: q('img').length,
        imgFailed: q('img.img-failed').length,
        altFilledFallback: q('img').filter(i=>(i.getAttribute('alt')||'')==='图片加载失败').length,
        visibleFallbackText: (root.innerText||'').includes('图片加载失败'),
        videos: q('video').map(v=>({cls:v.className.slice(0,22),display:getComputedStyle(v).display,w:v.offsetWidth,h:v.offsetHeight,ready:v.readyState})),
        notes: [...root.querySelectorAll('.media-fallback,[role=note]')].map(n=>({cls:n.className.slice(0,20),role:n.getAttribute('role'),txt:(n.textContent||'').trim().slice(0,16)})),
        tail: (root.innerText||'').includes('QA2TAIL'),
      }; })()`);
    overflow = await pp.eval(`return document.documentElement.scrollWidth-document.documentElement.clientWidth`);
    net = await pp.eval(`return JSON.stringify(performance.getEntriesByType('resource').filter(e=>/qa2-nonexistent/.test(e.name)).map(e=>({u:e.name.slice(0,60),status:e.responseStatus})))`);
    const sh = await pp.shot('ro2-06-recheck-404'); ev(sh);
    read.console_errors = pp.console.filter(c => c.startsWith('error')).length;
  }
  const pass = !!(id && read && read.imgTotal === 2 && read.imgFailed === 2 && read.altFilledFallback === 1 && read.imgs[0].alt === '有 alt 的失败图' && read.notes.some(n => n.txt === '视频暂不可用') && read.tail && overflow === 0);
  L.R('TC-RO2-06', pass ? 'PASS' : 'FAIL', JSON.stringify({
    method_change: '第 1 次判红无效：非白名单域在保存侧即被拒（正文图片地址不在允许范围），无法产生「已入库失败图」；本轮改用白名单 OSS 域内不存在对象 ⇒ 保存通过、渲染期 404',
    save: { code: r0.code, msg: r0.msg, id }, read, overflow, requests: JSON.parse(net || '[]'),
    anchor: '契约 02 §9.3 加载失败兜底 + v1.1.27 §2.13 锚点 txtImgLoadFailed=「图片加载失败」/ txtVideoUnavailable=「视频暂不可用」',
    readmark: new Date().toISOString(), ttl_min: 30,
  }), EV.slice());
  try {
    if (id) {
      await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(id), status: '1' } });
      await sleep(1200);
      const d = await L.api('DELETE', '/portal/admin/news/article/' + id, { token: T });
      console.log('cleanup', id, d.code, d.msg);
    }
  } catch (e) { }
  b.stop();
  fs.writeFileSync(path.join(L.OUT, 'w2-ro26-recheck.json'), JSON.stringify(L.results.slice(-1), null, 1));
  console.log('\n==== RO2-06 RECHECK ====');
  L.results.slice(-1).forEach(r => console.log(r.status, r.caseId, String(r.detail).slice(0, 900)));
})();
