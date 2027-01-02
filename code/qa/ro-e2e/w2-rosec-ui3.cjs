'use strict';
// 第 2 窗 · ROSEC 渲染侧第 3 轮（TC-ROSEC-07R2 / 09 / 10 / 11-STORE2 / 12）+ 清理
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const SEC = 'D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets';
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; };
const OSS_HOST = 'super-trade-fat.oss-cn-beijing.aliyuncs.com';
const OSS_MP4 = 'https://' + OSS_HOST + '/portal/2027-01-02/f9ed22f350314f08a5d1e4f5977285ae.mp4';
const OSS_PNG = 'https://' + OSS_HOST + '/portal/2027-01-02/b5d39d819a5a4f8593faa7d8ab1df0d8.png';
let T = '';

const READ = (sel) => `return (() => {
  const root = document.querySelector(${JSON.stringify(sel)}) || document.body;
  const q = (s) => [...root.querySelectorAll(s)];
  const nodes = q('a[href],img[src],iframe[src],video[src],source[src]').map(e => ({ tag: e.tagName.toLowerCase(), v: (e.getAttribute('href') || e.getAttribute('src') || '') }));
  const jsUrls = nodes.filter(n => /^\\s*(javascript|vbscript|file):/i.test(n.v));
  const evtAttrs = [];
  q('*').forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name)) evtAttrs.push(el.tagName.toLowerCase() + '@' + a.name); }));
  const t = root.innerText || '';
  return {
    jsUrls, evtAttrs, styleAttrs: q('[style]').map(el => el.tagName.toLowerCase()),
    iframes: q('iframe').map(f => ({ src: String(f.getAttribute('src') || '').slice(0, 40) })),
    scripts: q('script').length,
    imgs: q('img').map(i => ({ alt: (i.alt || '').slice(0, 14), src: String(i.src || '').slice(0, 40), cls: i.className.slice(0, 20), nw: i.naturalWidth })),
    videos: q('video').map(v => ({ src: String(v.currentSrc || v.src || '').slice(0, 46), autoplay: v.autoplay, loop: v.loop, controls: v.controls, paused: v.paused, ct: +v.currentTime.toFixed(2) })),
    anchors: q('a').map(a => ({ href: String(a.getAttribute('href') || '').slice(0, 32), target: a.getAttribute('target'), rel: a.getAttribute('rel') })),
    fallbackNotes: q('.media-fallback,[role=note]').map(n => (n.textContent || '').trim().slice(0, 14)),
    pwned: { pwned: window.__pwned, jsExec: window.__jsExec, ifrExec: window.__ifrExec },
    head: t.includes('QA2HEAD'), tail: t.includes('QA2TAIL'),
  };
})()`;

async function net(p) {
  const raw = await p.eval(`return JSON.stringify(performance.getEntriesByType('resource').map(e=>e.name))`);
  const urls = JSON.parse(raw || '[]');
  return { hosts: [...new Set(urls.map(u => { try { return new URL(u).host; } catch (e) { return u.slice(0, 26); } }))], third_party_reqs: urls.filter(u => /evil\\.example|example\\.com|wikipedia/i.test(u)).length, total: urls.length };
}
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
async function saveLesson(title, md) {
  const r = await L.api('POST', '/portal/admin/course/12/lesson', { token: T, body: { lessonTitle: title, contentType: '0', contentMd: md, durationSeconds: 60 } });
  await sleep(1350);
  let id = null;
  if (r.code === 200) {
    const list = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    const hit = (list.rows || list.data || []).find(x => x.lessonTitle === title);
    id = hit ? String(hit.id) : null;
  }
  return { code: r.code, msg: r.msg, id };
}
async function openLessonPage(b, title) {
  const pp = await b.newPage(L.PORTAL + '/#/course/12');
  await sleep(3600);
  await pp.eval(`return (() => { const t=[...document.querySelectorAll('.lesson-list .lesson-title')].find(e=>e.textContent.includes(${JSON.stringify(title)})); if(t) t.click(); return !!t; })()`);
  await sleep(4200);
  return pp;
}

(async () => {
  const b = await U.newBrowser();
  const res = await U.adminLoginUi(b, process.env.QA2_U || 'admin', process.env.QA2_P);
  const p = res.page;
  T = await p.eval(`return localStorage.getItem('admin-web.token') || ''`);

  /* ---------- TC-ROSEC-11-STORE2 登录态存储面扫描 ---------- */
  try {
    const sessKeys = /token|clientid|user|points|userId/i;
    const scan = async (page) => {
      const raw = await page.eval(`return (() => { const o={}; for (const k of Object.keys(localStorage)) o[k]=localStorage.getItem(k); for (const k of Object.keys(sessionStorage)) o['SS:'+k]=sessionStorage.getItem(k); return JSON.stringify(o); })()`);
      const obj = JSON.parse(raw || '{}');
      const hits = {};
      for (const [k, v] of Object.entries(obj)) {
        const s = String(v);
        const m = {
          LTAI: (s.match(/\bLTAI[A-Za-z0-9]{4,}\b/g) || []).length,
          sk: (s.match(/\bsk-[A-Za-z0-9]{8,}\b/g) || []).length,
          bearer: (s.match(/Bearer\s+(?!YOUR_API_KEY)[A-Za-z0-9+\/_\-.~]{24,}/g) || []).length,
          hex32: (s.match(/(^|[^0-9a-zA-Z])[0-9a-f]{32}(?![0-9a-zA-Z])/g) || []).length,
          len: s.length,
        };
        if (m.LTAI || m.sk || m.bearer || m.hex32) hits[k] = m;
      }
      return { keys: Object.keys(obj), hits };
    };
    const admin = await scan(p);
    const pa = await b.newPage(L.PORTAL + '/#/');
    await sleep(3000);
    const acct = JSON.parse(fs.readFileSync(path.join(SEC, 'portal_acct.json'), 'utf8'));
    const pl = await L.portalLogin(acct.email, acct.password);
    const pd = (pl.raw && pl.raw.data) || {};
    await pa.eval(`return (() => { localStorage.setItem('portal_token', ${JSON.stringify(pl.token || '')}); localStorage.setItem('portal_clientid', ${JSON.stringify(pd.client_id || '')}); localStorage.setItem('portal_user', ${JSON.stringify(JSON.stringify(pd))}); return Object.keys(localStorage).length; })()`);
    await sleep(900);
    const portal = await scan(pa);
    const nf = (o) => Object.entries(o.hits).filter(([k]) => !sessKeys.test(k));
    L.R('TC-ROSEC-11-STORE2', nf(admin).length === 0 && nf(portal).length === 0 ? 'PASS' : 'FAIL', JSON.stringify({ admin_keys: admin.keys, admin_hits: admin.hits, portal_keys: portal.keys, portal_hits: portal.hits, non_session_hit_keys: { admin: nf(admin).map(x => x[0]), portal: nf(portal).map(x => x[0]) }, note: '会话令牌键（admin-web.token / portal_token / portal_user）为本站登录态，属预期存储；只报键名与命中数，不贴值', readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-11-STORE2', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-07R2 仅 a[href=javascript:] / iframe[src=javascript:] / a[href=file:]（保存侧已证接受）渲染侧执行判定 ---------- */
  try {
    const frag = 'QA2HEAD <a href="javascript:window.__jsExec=1">js链接</a> <iframe src="javascript:window.__ifrExec=1"></iframe> <a href="file:///C:/Windows/win.ini">本地文件链接</a> QA2TAIL';
    const art = await saveArticle('qa2-E2E-scheme-a-iframe', frag);
    const les = await saveLesson('qa2-E2E-scheme-a-iframe', frag);
    const out = {};
    if (art.id) {
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4200);
      out.article = await pp.eval(READ('.md-body, main'));
      out.article_net = await net(pp);
      out.before_click = await pp.eval(`return JSON.stringify({jsExec:window.__jsExec,ifrExec:window.__ifrExec})`);
      out.click = await pp.eval(`return (() => { const a=document.querySelector('.md-body a[href^="javascript:"], main a[href^="javascript:"]'); if(!a) return 'NO_JS_ANCHOR'; a.click(); return 'CLICKED'; })()`);
      await sleep(1500);
      out.after_click = await pp.eval(`return JSON.stringify({jsExec:window.__jsExec,ifrExec:window.__ifrExec,hash:location.hash})`);
      const sh = await pp.shot('rosec-07r2-article'); ev(sh);
      out.console = pp.console.filter(c => c.startsWith('error')).slice(0, 5);
    }
    if (les.id) {
      const pl = await openLessonPage(b, 'qa2-E2E-scheme-a-iframe');
      out.lesson = await pl.eval(READ('.lesson-viewer, .md-body, main'));
      out.lesson_net = await net(pl);
      const sh = await pl.shot('rosec-07r2-lesson'); ev(sh);
    }
    const inert = (r) => r ? (r.jsUrls.length === 0 && r.iframes.length === 0 && r.scripts === 0) : null;
    const ac = JSON.parse(out.after_click || '{}');
    const executed = ac.jsExec !== undefined || ac.ifrExec !== undefined;
    const pass = (art.code === 500 && les.code === 500) ? true : !!(art.id && les.id && inert(out.article) && inert(out.lesson) && !executed);
    L.R('TC-ROSEC-07R2', pass ? 'PASS' : 'FAIL', JSON.stringify({ save: { article: { code: art.code, msg: art.msg, id: art.id }, lesson: { code: les.code, msg: les.msg, id: les.id } }, article_jsUrls: out.article ? out.article.jsUrls : null, article_iframes: out.article ? out.article.iframes : null, article_anchors: out.article ? out.article.anchors : null, lesson_jsUrls: out.lesson ? out.lesson.jsUrls : null, click_probe: { before: out.before_click, clicked: out.click, after: out.after_click }, net: { article: out.article_net, lesson: out.lesson_net }, console: out.console }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-07R2', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-09 XSS / 事件属性 / 样式剥离（资讯 + 课时两个入口） ---------- */
  try {
    const xss = 'QA2HEAD <img src="' + OSS_PNG + '" alt="xss图" onerror="window.__pwned=1"> <div style="background:url(https://evil.example/x)">样式块</div> <p onclick="window.__pwned=4">点击文本</p> QA2TAIL';
    const art = await saveArticle('qa2-E2E-xss-both', xss);
    const les = await saveLesson('qa2-E2E-xss-both', xss);
    const out = {};
    if (art.id) {
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4200);
      out.article = await pp.eval(READ('.md-body, main'));
      out.article_net = await net(pp);
      const sh = await pp.shot('rosec-09-article'); ev(sh);
    }
    if (les.id) {
      const pl = await openLessonPage(b, 'qa2-E2E-xss-both');
      out.lesson = await pl.eval(READ('.lesson-viewer, .md-body, main'));
      out.lesson_net = await net(pl);
      const sh = await pl.shot('rosec-09-lesson'); ev(sh);
    }
    const clean = (r) => r ? (r.evtAttrs.length === 0 && r.styleAttrs.length === 0 && r.scripts === 0 && r.pwned.pwned === undefined && r.head && r.tail) : null;
    const pass = !!art.id && !!les.id && clean(out.article) && clean(out.lesson) && out.article_net.third_party_reqs === 0 && out.lesson_net.third_party_reqs === 0;
    L.R('TC-ROSEC-09', pass ? 'PASS' : 'FAIL', JSON.stringify({ save: { article: { code: art.code, id: art.id }, lesson: { code: les.code, id: les.id } }, article_clean: clean(out.article), lesson_clean: clean(out.lesson), article_evt: out.article ? out.article.evtAttrs : null, article_style: out.article ? out.article.styleAttrs : null, lesson_evt: out.lesson ? out.lesson.evtAttrs : null, lesson_style: out.lesson ? out.lesson.styleAttrs : null, article_imgs: out.article ? out.article.imgs : null, net: { article: out.article_net, lesson: out.lesson_net } }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-09', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-10 autoplay 规范化 ---------- */
  try {
    const art = await saveArticle('qa2-E2E-autoplay', 'QA2HEAD <video autoplay loop controls muted src="' + OSS_MP4 + '"></video> QA2TAIL');
    let db = null, r1 = null, after = null;
    if (art.id) {
      const d = await L.api('GET', '/portal/admin/news/' + art.id, { token: T });
      await sleep(1000);
      const c = String((d.data || {}).content || '');
      db = { autoplay_in_db: /autoplay/i.test(c), video_tag: (c.match(/<video[^>]*>/i) || [''])[0].slice(0, 140) };
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(2600);
      r1 = await pp.eval(READ('.md-body, main'));
      await sleep(3400);
      after = await pp.eval(`return (() => { const v=document.querySelector('.md-body video, main video'); return v ? { autoplay: v.autoplay, paused: v.paused, ct: +v.currentTime.toFixed(2), loop: v.loop, muted: v.muted } : 'NO_VIDEO'; })()`);
      const sh = await pp.shot('rosec-10-autoplay'); ev(sh);
    }
    const pass = art.code === 200 && db && !db.autoplay_in_db && after !== 'NO_VIDEO' && after.autoplay === false && after.paused === true && after.ct === 0;
    L.R('TC-ROSEC-10', pass ? 'PASS' : 'FAIL', JSON.stringify({ save: { code: art.code, id: art.id }, db_echo: db, render_videos: r1 ? r1.videos : null, three_sec_later: after, OBS: 'loop 是否保留契约未禁止，仅记录' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-10', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-12 外链 rel 加固 ---------- */
  try {
    const art = await saveArticle('qa2-E2E-links', 'QA2HEAD <a href="#/courses">站内</a> <a href="https://example.com/page">外链https</a> <a href="https://www.wikipedia.org" target="_blank">新窗口外链</a> <a href="//evil.example/x">协议相对</a> QA2TAIL');
    let anchors = null, n = null;
    if (art.id) {
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4000);
      const r = await pp.eval(READ('.md-body, main'));
      anchors = r.anchors; n = await net(pp);
      const sh = await pp.shot('rosec-12-links'); ev(sh);
    }
    const ext = (anchors || []).filter(a => /^https:/.test(a.href) || /^\/\//.test(a.href));
    const relOk = ext.length > 0 && ext.every(a => /noopener/.test(a.rel || '') && /noreferrer/.test(a.rel || ''));
    L.R('TC-ROSEC-12', art.code === 200 && anchors && relOk ? 'PASS' : 'FAIL', JSON.stringify({ save: { code: art.code, id: art.id }, anchors, external: ext, rel_hardened: relOk, third_party_reqs: n ? n.third_party_reqs : null, note: '协议相对外链是否渲染/拦截见 anchors' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-12', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- 清理 ---------- */
  try {
    const log = [];
    const al = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=60', { token: T });
    for (const a of (al.rows || []).filter(x => String(x.title).startsWith('qa2-E2E'))) {
      await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(a.id), status: '1' } });
      await sleep(1200);
      const d = await L.api('DELETE', '/portal/admin/news/article/' + a.id, { token: T });
      log.push({ article: String(a.id), del: d.code });
      await sleep(1200);
    }
    const ll = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    for (const x of (ll.rows || ll.data || []).filter(y => String(y.lessonTitle).startsWith('qa2-E2E'))) {
      const d = await L.api('DELETE', '/portal/admin/course/12/lesson/' + x.id, { token: T });
      log.push({ lesson: String(x.id), del: d.code });
      await sleep(1200);
    }
    const al2 = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=60', { token: T });
    const ll2 = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    const ra = (al2.rows || []).filter(x => String(x.title).startsWith('qa2-E2E')).map(x => String(x.id));
    const rl = (ll2.rows || ll2.data || []).filter(y => String(y.lessonTitle).startsWith('qa2-E2E')).map(y => String(y.id));
    fs.writeFileSync(path.join(L.OUT, 'rosec-cleanup3.json'), JSON.stringify({ log, residual_articles: ra, residual_lessons: rl, article_total: al2.total, lesson_rows: (ll2.rows || ll2.data || []).length, ts: new Date().toISOString() }, null, 1));
    L.R('ROSEC-CLEANUP3', ra.length === 0 && rl.length === 0 ? 'PASS' : 'FAIL', JSON.stringify({ attempted: log.length, residual_articles: ra, residual_lessons: rl, article_total_after: al2.total, course12_lesson_rows: (ll2.rows || ll2.data || []).length }), EV.slice());
  } catch (e) { L.R('ROSEC-CLEANUP3', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  b.stop();
  const mine = L.results.filter(r => /^TC-ROSEC|^ROSEC/.test(r.caseId));
  fs.writeFileSync(path.join(L.OUT, 'w2-rosec-ui3.json'), JSON.stringify(mine, null, 1));
  console.log('\n==== ROSEC-UI3 ====');
  mine.forEach(r => console.log(r.status.padEnd(5), r.caseId, String(r.detail).slice(0, 320)));
})();
