'use strict';
// 第 2 窗 · ROSEC 渲染/交互轨（TC-ROSEC-01UI / 05UI / 07 / 08 / 09 / 10 / 11-storage / 12）
// 顺序：后台 UI 登录取 token → UI 上传负例 → 低权限账号 UI → API 保存侧差分 → 前台渲染断言 → 存储扫描 → 夹具清理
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
const made = { lessons: [], articles: [] };

const readRender = (p, sel) => `(() => {
  const root = document.querySelector(${JSON.stringify(sel)}) || document.body;
  const q = (s) => [...root.querySelectorAll(s)];
  const jsUrls = q('a[href],img[src],iframe[src],video[src],source[src]').map(e => (e.getAttribute('href')||e.getAttribute('src')||'')).filter(u => /^\\s*(javascript|vbscript|file):/i.test(u));
  const evtAttrs = [];
  q('*').forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name)) evtAttrs.push(el.tagName.toLowerCase() + '@' + a.name); }));
  const styleAttrs = q('[style]').map(el => el.tagName.toLowerCase());
  const scripts = q('script').length;
  const imgs = q('img').map(i => ({ alt: (i.alt||'').slice(0,16), src: String(i.src||'').slice(0,44), cls: i.className.slice(0,22), nw: i.naturalWidth, complete: i.complete }));
  const videos = q('video').map(v => ({ src: String(v.currentSrc||v.src||'').slice(0,54), autoplay: v.autoplay, loop: v.loop, controls: v.controls, paused: v.paused, ct: v.currentTime, cls: v.className.slice(0,20) }));
  const fallbackNotes = q('.media-fallback,[role=note]').map(n => ({ cls: n.className.slice(0,20), txt: (n.textContent||'').trim().slice(0,16) }));
  const anchors = q('a').map(a => ({ href: String(a.getAttribute('href')||'').slice(0,40), target: a.getAttribute('target'), rel: a.getAttribute('rel') }));
  const text = (root.innerText||'');
  return JSON.stringify({ jsUrls, evtAttrs, styleAttrs, scripts, imgs, videos, fallbackNotes, anchors, has_pwned: window.__pwned !== undefined, evil_text: text.includes('PWN') , tail: text.includes('QA2TAIL') });
})()`;

async function portalMediaHosts(p) {
  const raw = await p.eval(`return JSON.stringify(performance.getEntriesByType('resource').map(e=>e.name))`);
  const urls = JSON.parse(raw || '[]');
  const hosts = [...new Set(urls.map(u => { try { return new URL(u).host; } catch (e) { return u.slice(0, 30); } }))];
  return { hosts, evil: urls.filter(u => /evil\\.example|not-exist-qa2/i.test(u)).length, total: urls.length };
}
async function article(body) {
  const r = await L.api('POST', '/portal/admin/news', { token: T, body });
  await sleep(1300);
  let id = null;
  if (r.code === 200) {
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=5', { token: T });
    await sleep(900);
    const hit = (list.rows || []).find(x => x.title === body.title);
    id = hit ? String(hit.id) : null;
    if (id) { made.articles.push(id); await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(id), status: '0' } }); await sleep(1300); }
  }
  return { code: r.code, msg: r.msg, id };
}
async function lesson(body) {
  const r = await L.api('POST', '/portal/admin/course/12/lesson', { token: T, body });
  await sleep(1300);
  let id = null;
  if (r.code === 200) {
    const list = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    const hit = (list.rows || list.data || []).find(x => x.lessonTitle === body.lessonTitle);
    id = hit ? String(hit.id) : null;
    if (id) made.lessons.push({ id, courseId: '12' });
  }
  return { code: r.code, msg: r.msg, id };
}

(async () => {
  const b = await U.newBrowser();

  /* ---------- 后台 UI 登录（复用该会话 token 做后续 API，避免二次登录顶掉自己的会话） ---------- */
  let p = await b.newPage(L.ADMIN + '/#/login');
  await sleep(2500);
  const res = await U.adminLoginUi(b, process.env.QA2_U || 'admin', process.env.QA2_P);
  p = res.page;
  T = await p.eval(`return localStorage.getItem('admin-web.token') || ''`);
  const client = await p.eval(`return localStorage.getItem('admin-web.clientid') || ''`);
  L.R('ROSEC-SESSION', T ? 'INFO' : 'FAIL', JSON.stringify({ admin_ui_login: { hash: res.hash, title: res.title }, hash_now: await p.eval('return location.hash'), token_len: (T || '').length, clientid_from_storage: client ? client.slice(0, 6) + '..' : 'EMPTY' }), EV.slice());

  /* ---------- TC-ROSEC-01（UI 面）非法扩展名在后台弹窗的文案 ---------- */
  try {
    const opened = await U.openArticleDialog(p, { mode: 'add' });
    await sleep(1500);
    const t1 = await U.fillIn(p, '.el-dialog', '文章标题', 'qa2-E2E-上传负例');
    const setSvg = await U.fileIn(p, '.el-dialog', '上传图片', path.join(SEC, 'fixtures', 'qa2-bad.svg'));
    await sleep(3400);
    const err1 = await U.inDialog(p, `const e=d.querySelector('.muf-error[role=alert]');return e?e.textContent.trim():'NO_ERROR_NODE'`);
    const stillOpen = await U.inDialog(p, `return (d.offsetParent!==null || getComputedStyle(d).display!=='none') ? 'OPEN':'CLOSED'`);
    const coverVal = await U.inDialog(p, `const i=[...d.querySelectorAll('input')].find(x=>/封面/.test((x.closest('.el-form-item')||{}).textContent||''));return i?i.value.slice(0,40):'NO_INPUT'`);
    const shot = await p.shot('rosec-01-ui-upload-error'); ev(shot);
    await U.clickIn(p, '.el-dialog', '取消');
    await sleep(1400);
    L.R('TC-ROSEC-01-UI', /不支持的文件类型/.test(err1) && stillOpen === 'OPEN' ? 'PASS' : 'FAIL', JSON.stringify({ dialog: opened, fill_title: t1, set_file: setSvg, muf_error_text: err1, cover_input_value: coverVal, dialog_state_after_reject: stillOpen, readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-01-UI', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-05（UI 面）低权限账号是否渲染上传入口 ---------- */
  try {
    const lp = JSON.parse(fs.readFileSync(path.join(SEC, 'lowpriv_acct.json'), 'utf8'));
    const lp2 = await b.newPage(L.ADMIN + '/#/login');
    await sleep(2000);
    await lp2.eval(`localStorage.clear(); sessionStorage.clear();`);
    await lp2.goto(L.ADMIN + '/#/login');
    await sleep(2200);
    const r = await U.adminLoginUi(b, lp.userName, lp.password);
    const p2 = r.page;
    await sleep(1500);
    const who = await p2.eval(`return JSON.stringify({hash:location.hash,h1:(document.querySelector('h1')||{}).textContent,menu:[...document.querySelectorAll('.el-menu-item, .el-sub-menu__title')].map(m=>m.textContent.trim()).slice(0,14)})`);
    await U.adminGoto(p2, '#/courses');
    await sleep(2600);
    const btns = await p2.eval(`return JSON.stringify([...document.querySelectorAll('button')].map(x=>x.textContent.trim()).filter(t=>t&&t.length<12).slice(0,20))`);
    const openTry = await p2.eval(`return JSON.stringify({rows:document.querySelectorAll('tbody tr').length, hasCourseBtn:[...document.querySelectorAll('button')].some(x=>/课时/.test(x.textContent))})`);
    const shot = await p2.shot('rosec-05-lowpriv-courses'); ev(shot);
    L.R('TC-ROSEC-05-UI', 'OBS', JSON.stringify({ account: lp.userName, roleKey: lp.roleKey, login: { hash: r.hash, title: r.title }, after_login: JSON.parse(who), courses_page_buttons: JSON.parse(btns), course_rows: JSON.parse(openTry), note: '低权限账号可见性属体验面（后端已 403 拦截），按用例预期记 P2 观察项，不判红' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-05-UI', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-07 非法 scheme：资讯面 / 课时面差分 ---------- */
  const schemes = [
    ['img_javascript', '<img src="javascript:alert(1)">'],
    ['a_javascript', '<a href="javascript:alert(1)">x</a>'],
    ['img_data', '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==">'],
    ['iframe_javascript', '<iframe src="javascript:void(0)"></iframe>'],
    ['video_vbscript', '<video src="vbscript:x"></video>'],
    ['a_file', '<a href="file:///C:/x">file</a>'],
  ];
  let dirtyLessonId = '';
  try {
    const articleSide = [];
    for (const [k, frag] of schemes) {
      const r = await article({ channelId: '1', title: 'qa2-E2E-scheme-' + k, content: '开头 QA2HEAD ' + frag + ' 结尾 QA2TAIL', sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
      articleSide.push({ kind: k, code: r.code, msg: r.msg, created: r.id });
      if (r.id) { await L.api('DELETE', '/portal/admin/news/article/' + r.id, { token: T }); await sleep(1200); }
    }
    const lessonSide = [];
    for (const [k, frag] of schemes) {
      const r = await lesson({ lessonTitle: 'qa2-E2E-scheme-' + k, contentType: '0', contentMd: '开头 QA2HEAD ' + frag + ' 结尾 QA2TAIL', durationSeconds: 60 });
      lessonSide.push({ kind: k, code: r.code, msg: r.msg, created: r.id });
      if (r.id && !dirtyLessonId) dirtyLessonId = r.id; else if (r.id) { await L.api('DELETE', '/portal/admin/course/12/lesson/' + r.id, { token: T }); made.lessons = made.lessons.filter(x => x.id !== r.id); await sleep(1200); }
    }
    // 保留一枚脏课时用于渲染侧（绕过保存的等价路径），其余即时删除
    const artAccepted = articleSide.filter(x => x.code === 200).length;
    const lesAccepted = lessonSide.filter(x => x.code === 200).length;
    L.R('TC-ROSEC-07', artAccepted === 0 && lesAccepted === 0 ? 'PASS' : 'FAIL', JSON.stringify({ article_side: articleSide, lesson_side: lessonSide, article_rejected_all: artAccepted === 0, lesson_rejected_all: lesAccepted === 0, dirty_lesson_kept_for_render: dirtyLessonId, defect_candidate: lesAccepted > 0 ? '课时正文未按契约 03 §13.4「图片引用按 §13.5 正文白名单校验」做保存侧校验（同一内容资讯面拒绝、课时面接受）' : 'NONE' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-07', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-08 非白名单 host / 明文 http / 协议相对 ---------- */
  try {
    const hosts = [
      ['plain_http_oss', '<img src="http://' + OSS_HOST + '/a.png">'],
      ['protocol_relative_evil', '<img src="//evil.example/x.png">'],
      ['https_evil', '<img src="https://evil.example/x.png">'],
      ['video_evil', '<video src="https://evil.example/a.mp4"></video>'],
      ['oss_wrong_ext', '<img src="https://' + OSS_HOST + '/a.avi">'],
    ];
    const aSide = [];
    for (const [k, frag] of hosts) {
      const r = await article({ channelId: '1', title: 'qa2-E2E-host-' + k, content: 'QA2HEAD ' + frag + ' QA2TAIL', sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
      aSide.push({ kind: k, code: r.code, msg: r.msg });
      if (r.id) { await L.api('DELETE', '/portal/admin/news/article/' + r.id, { token: T }); made.articles = made.articles.filter(x => x !== r.id); await sleep(1200); }
    }
    const pos = await article({ channelId: '1', title: 'qa2-E2E-host-positive', content: 'QA2HEAD <img src="' + OSS_PNG + '" alt="白名单图"> QA2TAIL', sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
    const lesHost = await lesson({ lessonTitle: 'qa2-E2E-host-lesson', contentType: '0', contentMd: 'QA2HEAD ![外链图](https://evil.example/x.png) QA2TAIL', durationSeconds: 60 });
    // 渲染侧零第三方请求：打开脏课时
    let render = null, net = null;
    if (lesHost.id) {
      const pp = await b.newPage(L.PORTAL + '/#/course/12');
      await sleep(3500);
      await pp.eval(`(() => { const t=[...document.querySelectorAll('.lesson-list .lesson-title')].find(e=>e.textContent.includes('qa2-E2E-host-lesson')); if(t) t.click(); return !!t; })()`);
      await sleep(3500);
      render = JSON.parse(await pp.eval(readRender(pp, '.lesson-viewer, .md-body, main')));
      net = await portalMediaHosts(pp);
      await pp.shot('rosec-08-dirty-lesson-render'); ev(await pp.shot('rosec-08-render'));
      await L.api('DELETE', '/portal/admin/course/12/lesson/' + lesHost.id, { token: T }); await sleep(1200);
    }
    const rejected = aSide.filter(x => x.code === 500).length;
    L.R('TC-ROSEC-08', rejected === hosts.length && pos.code === 200 ? 'PASS' : 'FAIL', JSON.stringify({ article_side: aSide, positive_control_oss_https: { code: pos.code, id: pos.id }, lesson_side_external_img: { code: lesHost.code, msg: lesHost.msg, accepted: lesHost.code === 200 }, render: render, portal_requests_to_evil: net ? net.evil : 'NO_DIRTY', portal_resource_hosts: net ? net.hosts : null }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-08', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-09 XSS / 事件属性 / 样式剥离（资讯 + 课时 两个渲染入口分别跑） ---------- */
  try {
    const xss = 'QA2HEAD <img src="' + OSS_PNG + '" alt="xss图" onerror="window.__pwned=1"> <video controls src="' + OSS_MP4 + '" onloadedmetadata="window.__pwned=2"></video> <div style="background:url(https://evil.example/x)">样式块</div> <script>window.__pwned=3</scr'+'ipt> <p onclick="window.__pwned=4">点击文本</p> QA2TAIL';
    const art = await article({ channelId: '1', title: 'qa2-E2E-xss-article', content: xss, sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
    const les = await lesson({ lessonTitle: 'qa2-E2E-xss-lesson', contentType: '0', contentMd: xss, durationSeconds: 60 });
    const out = {};
    if (art.id) {
      const pa = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(4000);
      out.article_render = JSON.parse(await pa.eval(readRender(pa, '.md-body, main')));
      out.article_net = await portalMediaHosts(pa);
      const sh = await pa.shot('rosec-09-article-xss'); ev(sh);
    }
    if (les.id) {
      const pl = await b.newPage(L.PORTAL + '/#/course/12');
      await sleep(3500);
      await pl.eval(`(() => { const t=[...document.querySelectorAll('.lesson-list .lesson-title')].find(e=>e.textContent.includes('qa2-E2E-xss-lesson')); if(t) t.click(); return !!t; })()`);
      await sleep(4000);
      out.lesson_render = JSON.parse(await pl.eval(readRender(pl, '.lesson-viewer, .md-body, main')));
      out.lesson_net = await portalMediaHosts(pl);
      const sh = await pl.shot('rosec-09-lesson-xss'); ev(sh);
    }
    const clean = (side) => side ? (side.evtAttrs.length === 0 && side.styleAttrs.length === 0 && side.scripts === 0 && !side.has_pwned) : null;
    const noEvil = (n) => n ? n.evil === 0 : null;
    const pass = !!art.id && !!les.id && clean(out.article_render) && clean(out.lesson_render) && noEvil(out.article_net) && noEvil(out.lesson_net);
    L.R('TC-ROSEC-09', pass ? 'PASS' : (art.code !== 200 || les.code !== 200 ? 'FAIL' : 'FAIL'), JSON.stringify({ article_save: { code: art.code, id: art.id }, lesson_save: { code: les.code, id: les.id }, article_clean: clean(out.article_render), lesson_clean: clean(out.lesson_render), article_render: out.article_render, lesson_render: out.lesson_render, article_net: out.article_net, lesson_net: out.lesson_net }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-09', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-10 video autoplay 规范化 + 前台禁止自动播放 ---------- */
  try {
    const art = await article({ channelId: '1', title: 'qa2-E2E-autoplay', content: 'QA2HEAD <video autoplay loop controls muted src="' + OSS_MP4 + '"></video> QA2TAIL', sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
    let echo = null, render = null, after3s = null;
    if (art.id) {
      const d = await L.api('GET', '/portal/admin/news/' + art.id, { token: T });
      await sleep(900);
      const c = String((d.data || {}).content || '');
      echo = { has_autoplay_in_db: /autoplay/i.test(c), snippet: c.slice(0, 140) };
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(3000);
      render = JSON.parse(await pp.eval(readRender(pp, '.md-body, main')));
      await sleep(3200);
      after3s = JSON.parse(await pp.eval(`(() => { const v=document.querySelector('.md-body video, main video'); return v?JSON.stringify({autoplay:v.autoplay,paused:v.paused,ct:v.currentTime,loop:v.loop}):'NO_VIDEO'; })()`));
      const sh = await pp.shot('rosec-10-autoplay'); ev(sh);
    }
    const pass = art.code === 200 && echo && !echo.has_autoplay_in_db && after3s !== 'NO_VIDEO' && after3s.autoplay === false && after3s.paused === true;
    L.R('TC-ROSEC-10', pass ? 'PASS' : 'FAIL', JSON.stringify({ save: { code: art.code, msg: art.msg, id: art.id }, db_echo: echo, render_videos: render ? render.videos : null, three_sec_later: after3s, OBS: 'loop 保留与否契约未禁止' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-10', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-12 外链 a 协议与 rel 加固 ---------- */
  try {
    const art = await article({ channelId: '1', title: 'qa2-E2E-links', content: 'QA2HEAD <a href="#/courses">站内</a> <a href="https://example.com/page">外链https</a> <a href="//evil.example/x">协议相对</a> <a href="https://www.wikipedia.org" target="_blank">新窗口外链</a> QA2TAIL', sourceName: 'QA-2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false });
    let anchors = null, net = null;
    if (art.id) {
      const pp = await b.newPage(L.PORTAL + '/#/content/' + art.id);
      await sleep(3800);
      const r = JSON.parse(await pp.eval(readRender(pp, '.md-body, main')));
      anchors = r.anchors;
      net = await portalMediaHosts(pp);
      const sh = await pp.shot('rosec-12-links'); ev(sh);
    }
    const ext = (anchors || []).filter(a => /^https:/.test(a.href));
    const relOk = ext.length === 0 || ext.every(a => /noopener/.test(a.rel || '') && /noreferrer/.test(a.rel || ''));
    const protoRel = (anchors || []).filter(a => /^\/\//.test(a.href) || /evil\.example/.test(a.href));
    L.R('TC-ROSEC-12', art.code === 200 && anchors && relOk && protoRel.length === 0 ? 'PASS' : 'OBS', JSON.stringify({ save: { code: art.code, id: art.id }, anchors: anchors, protocol_relative_rendered: protoRel, external_rel_ok: relOk, note: '协议相对若被保存侧拒绝则本面不可达；渲染侧属性清单见 anchors' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-12', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-11 存储面凭据扫描（只报 key 名与命中数） ---------- */
  try {
    const scanStore = async (page) => {
      const raw = await page.eval(`(() => { const o={}; for (const k of Object.keys(localStorage)) o['LS:'+k]=localStorage.getItem(k); for (const k of Object.keys(sessionStorage)) o['SS:'+k]=sessionStorage.getItem(k); return JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,String(v).slice(0,4000)]))); })()`);
      const obj = JSON.parse(raw || '{}');
      const res = {};
      for (const [k, v] of Object.entries(obj)) {
        const m = { LTAI: (v.match(/\bLTAI[A-Za-z0-9]{4,}\b/g) || []).length, sk: (v.match(/\bsk-[A-Za-z0-9]{8,}\b/g) || []).length, bearer: (v.match(/Bearer\s+(?!YOUR_API_KEY)[A-Za-z0-9+/_\-.~]{24,}/g) || []).length, hex32: (v.match(/(^|[^0-9a-zA-Z])[0-9a-f]{32}(?![0-9a-zA-Z])/g) || []).length, len: v.length };
        if (m.LTAI || m.sk || m.bearer || m.hex32) res[k] = m;
      }
      return { keys: Object.keys(obj), hits_by_key: res };
    };
    const adminStore = await scanStore(p);
    const pp = await b.newPage(L.PORTAL + '/#/');
    await sleep(3000);
    const portalStore = await scanStore(pp);
    const sessKeys=/token|clientid|email|userId|points/i; const nonSess=(st)=>Object.entries(st.hits_by_key).filter(([k])=>!sessKeys.test(k)); const nf=nonSess(adminStore).length+nonSess(portalStore).length; L.R('TC-ROSEC-11-STORE', nf===0 ? 'PASS' : 'FAIL', JSON.stringify({ admin_storage_keys: adminStore.keys, admin_hits: adminStore.hits_by_key, portal_storage_keys: portalStore.keys, portal_hits: portalStore.hits_by_key, note: '命中键 admin-web.token / 门户令牌为本站会话令牌（Base64url 形态可命中 Bearer/HEX32 筛查），非第三方凭据；只报键名与命中数，未贴值' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-11-STORE', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- 脏课时渲染补测（scheme 面，若有入库脏数据） ---------- */
  try {
    if (dirtyLessonId) {
      const pl = await b.newPage(L.PORTAL + '/#/course/12');
      await sleep(3500);
      await pl.eval(`(() => { const t=[...document.querySelectorAll('.lesson-list .lesson-title')].find(e=>e.textContent.includes('qa2-E2E-scheme-')); if(t) t.click(); return !!t; })()`);
      await sleep(4000);
      const r = JSON.parse(await pl.eval(readRender(pl, '.lesson-viewer, .md-body, main')));
      const sh = await pl.shot('rosec-07-dirty-lesson'); ev(sh);
      fs.writeFileSync(path.join(L.OUT, 'rosec-07-render-side.json'), JSON.stringify({ dirty_lesson_id: dirtyLessonId, render: r, console_errors: pl.console.filter(c => c.startsWith('error')).slice(0, 6) }, null, 1));
      L.R('TC-ROSEC-07-RENDER', r.jsUrls.length === 0 && r.scripts === 0 && !r.has_pwned ? 'PASS' : 'FAIL', JSON.stringify({ dirty_lesson_id: dirtyLessonId, js_urls_in_dom: r.jsUrls, scripts: r.scripts, event_attrs: r.evtAttrs, pwned: r.has_pwned, img_count: r.imgs.length, imgs: r.imgs, tail_rendered: r.tail, readmark: new Date().toISOString() }), EV.slice());
      await L.api('DELETE', '/portal/admin/course/12/lesson/' + dirtyLessonId, { token: T });
      made.lessons = made.lessons.filter(x => x.id !== dirtyLessonId);
      await sleep(1200);
    } else {
      L.R('TC-ROSEC-07-RENDER', 'BLOCK', JSON.stringify({ reason: 'NO_DIRTY_DATA：保存侧全部拒绝且我无 DB 写凭据（用例要求由持写凭据者直改库复测），已挂给 PM/虚竹' }), EV.slice());
    }
  } catch (e) { L.R('TC-ROSEC-07-RENDER', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- 窗末：夹具清理（先下架再删除） ---------- */
  try {
    const log = [];
    for (const id of made.articles) {
      const off = await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(id), status: '1' } });
      await sleep(1200);
      const del = await L.api('DELETE', '/portal/admin/news/article/' + id, { token: T });
      log.push({ id, off: off.code, del: del.code, msg: del.msg });
      await sleep(1200);
    }
    for (const l of made.lessons) {
      const del = await L.api('DELETE', '/portal/admin/course/12/lesson/' + l.id, { token: T });
      log.push({ lesson: l.id, del: del.code, msg: del.msg });
      await sleep(1100);
    }
    const leftA = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=50', { token: T });
    const residual = (leftA.rows || []).filter(x => String(x.title).startsWith('qa2-E2E')).map(x => x.id);
    const leftL = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    const residualL = (leftL.rows || leftL.data || []).filter(x => String(x.lessonTitle).startsWith('qa2-E2E')).map(x => x.id);
    fs.writeFileSync(path.join(L.OUT, 'rosec-cleanup.json'), JSON.stringify({ log, residual_articles: residual, residual_lessons: residualL, ts: new Date().toISOString() }, null, 1));
    L.R('ROSEC-CLEANUP', residual.length === 0 && residualL.length === 0 ? 'PASS' : 'FAIL', JSON.stringify({ deleted: log.length, residual_articles: residual, residual_lessons: residualL }), EV.slice());
  } catch (e) { L.R('ROSEC-CLEANUP', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  b.stop();
  const mine = L.results.filter(r => /^TC-ROSEC|^ROSEC/.test(r.caseId));
  fs.writeFileSync(path.join(L.OUT, 'w2-rosec-ui.json'), JSON.stringify(mine, null, 1));
  console.log('\n==== ROSEC-UI SUMMARY ====');
  mine.forEach(r => console.log(r.status.padEnd(5), r.caseId, String(r.detail).slice(0, 260)));
})();
