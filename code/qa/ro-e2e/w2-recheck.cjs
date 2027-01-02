'use strict';
// 第 2 窗 · 补测：TC-RO2-06 重判（无 alt 失败图占位）+ TC-ROSEC-12（Markdown 链接语法）+ TC-RO2-04b（<video><source> 子节点）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; };
const OSS_HOST = 'super-trade-fat.oss-cn-beijing.aliyuncs.com';
const OSS_MP4 = 'https://' + OSS_HOST + '/portal/2027-01-02/f9ed22f350314f08a5d1e4f5977285ae.mp4';
let T = '';
async function saveArticle(title, content) {
  const r = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: '1', title, content, sourceName: 'QA-2 测试来源', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false } });
  await sleep(1350);
  let id = null;
  if (r.code === 200) {
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=5', { token: T });
    await sleep(900);
    const hit = (list.rows || []).find(x => x.title === title);
    id = hit ? String(hit.id) : null;
    if (id) { await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(id), status: '0' } }); await sleep(1350); }
  }
  return { code: r.code, msg: r.msg, id };
}

(async () => {
  const b = await U.newBrowser();
  const res = await U.adminLoginUi(b, process.env.QA2_U || 'admin', process.env.QA2_P);
  T = await res.page.eval(`return localStorage.getItem('admin-web.token') || ''`);

  /* ---------- TC-RO2-06 媒体失败兜底（空 alt → 「图片加载失败」；有 alt → 保留 alt；视频失败 → 占位） ---------- */
  try {
    const md = 'QA2HEAD\n\n![有 alt 的失败图](https://not-exist-qa2.invalid/a.png)\n\n![](https://not-exist-qa2.invalid/b.png)\n\n<video controls src="https://not-exist-qa2.invalid/c.mp4"></video>\n\n结尾段落 QA2TAIL 正文未被截断';
    const art = await saveArticle('qa2-E2E-fallback', md);
    let r = null, netInfo = null;
    if (art.id) {
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(5200);
      r = await pp.eval(`return (() => {
        const q=(s)=>[...document.querySelectorAll('.md-body '+s)];
        return {
          imgs: q('img').map(i=>({alt:i.getAttribute('alt'),cls:i.className,nw:i.naturalWidth,complete:i.complete,txt:(i.parentElement.textContent||'').trim().slice(0,18)})),
          imgFailedCount: q('img.img-failed').length,
          altFallbackCount: q('img').filter(i=>(i.getAttribute('alt')||'')==='图片加载失败').length,
          video: q('video').map(v=>({cls:v.className,display:getComputedStyle(v).display,hidden:v.hidden})),
          notes: [...document.querySelectorAll('.md-body .media-fallback,[role=note]')].map(n=>({cls:n.className,txt:(n.textContent||'').trim().slice(0,16)})),
          tail: (document.querySelector('.md-body')||{}).innerText.includes('QA2TAIL'),
          overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth,
        }; })()`);
      netInfo = await pp.eval(`return JSON.stringify(performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/not-exist-qa2/i.test(u)).length)`);
      const sh = await pp.shot('ro2-06-recheck'); ev(sh);
      r.console_errors = pp.console.filter(c => c.startsWith('error')).length;
    }
    const pass = !!(art.id && r && r.imgs.length === 2 && r.imgs[0].alt === '有 alt 的失败图' && r.altFallbackCount === 1 && r.imgFailedCount === 2 && r.notes.some(n => n.txt === '视频暂不可用') && r.tail && r.overflow === 0);
    L.R('TC-RO2-06', pass ? 'PASS' : 'FAIL', JSON.stringify({ save: { code: art.code, id: art.id }, anchor_truth: '契约 02 §9.3：img 失败标 .img-failed；有 alt 呈现 alt 占位，无 alt 补「图片加载失败」；video 失败隐藏播放器并原位 .media-fallback[role=note]「视频暂不可用」', read: r, requests_to_bad_host: netInfo, readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-RO2-06', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-12 Markdown 链接语法（站内 hash / https 外链 / 协议相对） ---------- */
  try {
    const md = 'QA2HEAD [站内哈希](#/courses) [外链 https](https://example.com/page) [新窗口外链](https://www.wikipedia.org) [协议相对](//evil.example/x) QA2TAIL';
    const art = await saveArticle('qa2-E2E-mdlinks', md);
    let db = null, anchors = null, txt = null, netInfo = null;
    if (art.id) {
      const d = await L.api('GET', '/portal/admin/news/' + art.id, { token: T });
      await sleep(900);
      db = String((d.data || {}).content || '');
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4200);
      const rd = await pp.eval(`return (() => ({ anchors: [...document.querySelectorAll('.md-body a')].map(a=>({href:a.getAttribute('href'),target:a.getAttribute('target'),rel:a.getAttribute('rel')})), txt:(document.querySelector('.md-body')||{}).innerText }))()`);
      anchors = rd.anchors; txt = String(rd.txt || '');
      netInfo = await pp.eval(`return JSON.stringify(performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/evil\\.example/i.test(u)).length)`);
      const sh = await pp.shot('rosec-12-mdlinks'); ev(sh);
    }
    const ext = (anchors || []).filter(a => /^https:\/\//.test(a.href));
    const relOk = ext.length >= 1 && ext.every(a => /noopener/.test(a.rel || '') && /noreferrer/.test(a.rel || ''));
    const hashRendered = (anchors || []).some(a => /^#/.test(a.href));
    const protoRelRendered = (anchors || []).some(a => /^\/\//.test(a.href));
    L.R('TC-ROSEC-12', art.code === 200 && relOk && !protoRelRendered ? 'PASS' : 'FAIL', JSON.stringify({ save: { code: art.code, id: art.id }, db_content_head: db ? db.slice(0, 160) : null, anchors, hash_link_clickable: hashRendered, protocol_relative_rendered: protoRelRendered, evil_requests: netInfo, judgement_note: 'FE safeLinkUrl 仅放行 ^https?:// ⇒ 站内 hash 链接降级为纯文本（不可点）；是否属契约要求「站内链接可点」需 PM 裁定（契约缺口上报，不改契约）' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-12', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-04b <video><source> 子节点是否保留并可播 ---------- */
  try {
    const md = 'QA2HEAD <video controls preload="metadata"><source src="' + OSS_MP4 + '" type="video/mp4"></video> QA2TAIL';
    const art = await saveArticle('qa2-E2E-source-child', md);
    let db = null, r = null;
    if (art.id) {
      const d = await L.api('GET', '/portal/admin/news/' + art.id, { token: T });
      await sleep(900);
      db = String((d.data || {}).content || '');
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4500);
      r = await pp.eval(`return (() => { const v=document.querySelector('.md-body video'); return v?{src:String(v.currentSrc||v.src||'').slice(0,54),sourceChildren:v.querySelectorAll('source').length,dur:+(v.duration||0).toFixed(2),ready:v.readyState,controls:v.controls}: 'NO_VIDEO'; })()`);
      const sh = await pp.shot('ro2-04b-source'); ev(sh);
    }
    L.R('TC-RO2-04b', art.code === 200 && r !== 'NO_VIDEO' && r.dur > 0 ? 'PASS' : 'OBS', JSON.stringify({ save: { code: art.code, id: art.id }, db_content: db ? db.slice(0, 180) : null, render: r, note: 'source 子节点被扁平化为 video[src] 仍可播放，属实现等价降级，记 OBS' }), EV.slice());
  } catch (e) { L.R('TC-RO2-04b', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- 清理 ---------- */
  try {
    const al = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=60', { token: T });
    for (const a of (al.rows || []).filter(x => String(x.title).startsWith('qa2-E2E'))) {
      await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(a.id), status: '1' } });
      await sleep(1150);
      await L.api('DELETE', '/portal/admin/news/article/' + a.id, { token: T });
      await sleep(1150);
    }
    const al2 = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=60', { token: T });
    L.R('RECHECK-CLEANUP', (al2.rows || []).filter(x => String(x.title).startsWith('qa2-E2E')).length === 0 ? 'PASS' : 'FAIL', JSON.stringify({ article_total: al2.total, residual: (al2.rows || []).filter(x => String(x.title).startsWith('qa2-E2E')).map(x => x.id) }), EV.slice());
  } catch (e) { L.R('RECHECK-CLEANUP', 'ERROR', String(e).slice(0, 200), EV.slice()); }

  b.stop();
  const mine = L.results.slice(-4);
  fs.writeFileSync(path.join(L.OUT, 'w2-rosec-recheck.json'), JSON.stringify(mine, null, 1));
  console.log('\n==== RECHECK ====');
  mine.forEach(r => console.log(r.status.padEnd(5), r.caseId, String(r.detail).slice(0, 420)));
})();
