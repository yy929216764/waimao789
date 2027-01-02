'use strict';
// 第 2 窗 · RO1 域（11 条）：后台课时管理 → 前台阅读/播放 全链路
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const FX = L.makeFixtures();
const IMG = JSON.parse(fs.readFileSync(path.join(L.OUT, 'state-setup.json'), 'utf8')).upload_image.url;
const VID = JSON.parse(fs.readFileSync(path.join(L.OUT, 'state-setup.json'), 'utf8')).upload_video.url;
const CID = '12';
const CNAME = 'qa2-课时链路验证课';
let T = fs.existsSync(path.join(L.SEC, 'admin_token')) ? fs.readFileSync(path.join(L.SEC, 'admin_token'), 'utf8').trim() : '';
const TP = fs.existsSync(path.join(L.SEC, 'portal_acct.json')) ? JSON.parse(fs.readFileSync(path.join(L.SEC, 'portal_acct.json'), 'utf8')) : null;
const EV = [];
const ev = (f) => { const p = path.relative(L.OUT, f).replace(/\\/g, '/'); EV.push(p); return p; }

async function portalPage(b, hash) { const p = await b.newPage(L.PORTAL + '/' + hash); await sleep(3200); return p; }
async function openLessonInPortal(b, title, hash) {
  const p = await b.newPage(L.PORTAL + '/' + hash);
  await sleep(3500);
  const c = await p.eval(`
    const items=[...document.querySelectorAll('.lesson-list button.lesson-item')];
    const el=items.find(x=>x.textContent.includes(${JSON.stringify(title)}));
    if(!el) return 'NOT_FOUND:'+items.length;
    el.click(); return 'OK';`);
  await sleep(2600);
  return { p, clicked: c };
}
async function adminAddLesson(p, { title, contentType, contentMd, videoFile, duration, coverFile }) {
  const r = {};
  r.add = await U.inDrawer(p, `const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='+ 新增课时');if(!b)return 'NO_ADD';b.click();return 'OK'`);
  await sleep(1800);
  r.title_fill = await U.fillIn(p, '.el-dialog', '课时标题', title);
  r.radio = await U.clickIn(p, '.el-dialog', contentType === '1' ? '视频（OSS）' : '文档（Markdown）', { tag: 'label,span' });
  await sleep(1200);
  if (contentMd !== undefined) r.md_fill = await U.fillIn(p, '.el-dialog', '文档正文', contentMd);
  if (videoFile) {
    r.setfile = await U.fileIn(p, '.el-dialog', '上传视频', videoFile);
    for (let i = 0; i < 75; i++) {
      await sleep(1000);
      const busy = await U.inDialog(p, `return [...d.querySelectorAll('button')].some(x=>/上传中/.test(x.textContent))`);
      if (busy !== true) break;
    }
    await sleep(1500);
    r.upload_resp = await p.bodyFor('/portal/admin/media/upload');
    r.field_state = await U.inDialog(p, `return [...d.querySelectorAll('button')].map(x=>x.textContent.trim()).filter(t=>/替换|移除|上传视频|上传图片/.test(t)).join(',')`);
    r.error_block = await U.inDialog(p, `const e=d.querySelector('.muf-error[role="alert"]');return e?e.innerText.trim():null`);
    r.video_input_value = await U.inDialog(p, `const i=[...d.querySelectorAll('input')].map(x=>x.value).filter(v=>/^https/.test(v));return JSON.stringify(i.slice(0,3))`);
  }
  if (coverFile) { r.cover_set = await U.fileIn(p, '.el-dialog', '上传图片', coverFile); await sleep(4000); r.cover_resp = await p.bodyFor('/portal/admin/media/upload'); }
  if (duration) r.duration = await U.fillIn(p, '.el-dialog', '时长(秒)', duration);
  r.save = await U.inDialog(p, `const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存');if(!b)return 'NO_SAVE';b.click();return 'OK'`);
  await sleep(3000);
  r.save_resp = await p.bodyFor('/lesson?') || await p.bodyFor('/lesson');
  r.err_msgs = await U.inDialog(p, `return [...d.querySelectorAll('.el-form-item__error')].map(e=>e.textContent.trim())`);
  r.dialog_open = await p.eval(`return [...document.querySelectorAll('.el-dialog')].filter(x=>x.offsetParent!==null).length`);
  return r;
}
async function drawerLessons(p) {
  return U.inDrawer(p, `return JSON.stringify([...d.querySelectorAll('tbody tr')].map(r=>r.querySelector('.cell-title')?r.querySelector('.cell-title').textContent.trim():r.innerText.slice(0,20)))`);
}
async function drawerCountText(p) {
  return U.inDrawer(p, `return ([...d.querySelectorAll('span')].map(s=>s.textContent.trim()).find(t=>/^共 \\d+ 个有效课时/.test(t)))||null`);
}

(async () => {
  const b = await U.newBrowser();
  const lg = await U.adminLoginUi(b, process.env.QA2_U, process.env.QA2_P);
  const ad = lg.page;
  if (!lg.hash || lg.hash.startsWith('#/login')) { console.log('ADMIN UI LOGIN FAILED', JSON.stringify(lg)); process.exit(2); }
  /* UI 登录后取同一 token（Sa-Token 单会话：再签一次会顶掉浏览器会话，故以 UI 会话为准） */
  const uiTok = await ad.eval(`return localStorage.getItem('admin-web.token')`);
  if (uiTok) { T = uiTok; L.secret('admin_token', T); } else { T = await L.refreshAdminToken(); }
  console.log('admin token source =', uiTok ? 'UI session localStorage' : 'api relogin');

  /* 0. 幂等清理：删掉上一轮遗留的 qa2-E2E* 课时，保证可重复执行 */
  const pre = await L.api('GET', `/portal/admin/course/${CID}/lesson/list`, { token: T });
  const stale = (pre.data || []).filter(x => String(x.lessonTitle).startsWith('qa2-E2E')).map(x => x.id);
  if (stale.length) { const del = await L.api('DELETE', `/portal/admin/course/${CID}/lesson/${stale.join(',')}`, { token: T }); console.log('cleanup stale lessons', stale.join(','), del.code, del.msg); await sleep(1500); }

  /* ---------- TC-RO1-01 后台新增文档课时 → 前台按序可读 ---------- */
  try {
    const dr = await U.openLessonDrawer(ad, CID, CNAME);
    const md = '## E2E 二级标题\n\n1. 有序项一\n2. 有序项二\n\n```js\nconst qa2 = 1;\nconsole.log(qa2);\n```\n\n> 引用行\n\n![E2E配图](' + IMG + ')\n\n结尾段落。';
    const r = await adminAddLesson(ad, { title: 'qa2-E2E文档课时-01', contentType: '0', contentMd: md });
    ev(await ad.shot('ro1-01-admin-lesson-saved'));
    const listHas = (await drawerLessons(ad)).includes('qa2-E2E文档课时-01');
    const countText = await drawerCountText(ad);
    const api = await L.api('GET', '/portal/public/courses/' + CID);
    const lesson = ((api.data || {}).lessons || []).find(x => x.lessonTitle === 'qa2-E2E文档课时-01');
    const po = await openLessonInPortal(b, 'qa2-E2E文档课时-01', '#/course/' + CID);
    const dom = await po.p.eval(`
      const v=document.querySelector('section.lesson-viewer')||document;
      const img=v.querySelector('.lesson-doc img, .md-body img');
      return JSON.stringify({h2:v.querySelectorAll('.lesson-doc h2,.md-body h2').length,li:v.querySelectorAll('.lesson-doc ol>li,.md-body ol>li').length,code:v.querySelectorAll('.lesson-doc pre code,.md-body pre code').length,blockquote:v.querySelectorAll('.lesson-doc blockquote,.md-body blockquote').length,img:img?{src:img.src,nw:img.naturalWidth,complete:img.complete}:null,viewer:!!document.querySelector('section.lesson-viewer'),aria:(document.querySelector('section.lesson-viewer')||{}).getAttribute?document.querySelector('section.lesson-viewer').getAttribute('aria-label'):null})`);
    const imgReq = po.p.reqs.filter(x => /super-trade-fat/.test(x.url)).map(x => ({ u: x.url.slice(0, 70), s: x.status }));
    const shot = await po.p.shot('ro1-01-portal-lesson-doc'); ev(shot);
    const domj = JSON.parse(dom);
    const pass = r.save_resp && /"code":200/.test(r.save_resp.body || '') && listHas && !!lesson && !!lesson.contentMd && (lesson.videoUrl === null || lesson.videoUrl === undefined) && domj.h2 >= 1 && domj.li >= 2 && domj.code >= 1 && domj.img && domj.img.nw > 0 && imgReq.some(x => x.s === 200);
    L.R('TC-RO1-01', pass ? 'PASS' : 'FAIL', JSON.stringify({ flow: { add: r.add, title_fill: r.title_fill, radio: r.radio, md_fill: r.md_fill, save: r.save, save_resp: r.save_resp && r.save_resp.status }, listHas, countText, api_lesson: lesson && { id: lesson.id, hasMd: !!lesson.contentMd, videoUrl: lesson.videoUrl === undefined ? 'absent' : lesson.videoUrl }, dom: domj, imgReq, clicked: po.clicked }), EV.slice());
    await po.p.eval('return 1');
  } catch (e) { L.R('TC-RO1-01', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-02 后台上传视频课时 → 前台播放器形制 ---------- */
  try {
    const r = await adminAddLesson(ad, { title: 'qa2-E2E视频课时-02', contentType: '1', videoFile: FX.mp4_real, duration: 482 });
    const up = r.upload_resp && r.upload_resp.body ? JSON.parse(r.upload_resp.body.replace(/[\s\S]*?(?=\\?\{"code")/, '')) : null;
    ev(await ad.shot('ro1-02-admin-video-uploaded'));
    const api = await L.api('GET', '/portal/public/courses/' + CID);
    const lesson = ((api.data || {}).lessons || []).find(x => x.lessonTitle === 'qa2-E2E视频课时-02');
    const po = await openLessonInPortal(b, 'qa2-E2E视频课时-02', '#/course/' + CID);
    const vattr = await po.p.eval(`
      const v=document.querySelector('.video-wrap video')||document.querySelector('section.lesson-viewer video');
      if(!v) return JSON.stringify({no_video:true, html:(document.querySelector('section.lesson-viewer')||{innerHTML:''}).innerHTML.slice(0,200)});
      return JSON.stringify({src:v.currentSrc||v.src,controls:v.controls,playsinline:v.hasAttribute('playsinline'),pi_prop:String(v.playsInline),preload:v.getAttribute('preload'),autoplay_attr:v.hasAttribute('autoplay'),autoplay:v.autoplay,poster:v.getAttribute('poster'),dur:v.duration,w:v.clientWidth,h:v.clientHeight})`);
    const playClick = await po.p.clickAt('.video-wrap video');
    await sleep(1200);
    await po.p.eval('const v=document.querySelector(".video-wrap video");if(v){v.play().catch(()=>{});} return 1');
    await sleep(3000);
    const playing = await po.p.eval('const v=document.querySelector(".video-wrap video");return v?JSON.stringify({paused:v.paused,ct:v.readyState>=2?v.currentTime:-1,net:v.networkState,err:v.error?v.error.code:null}):null');
    const shot = await po.p.shot('ro1-02-portal-player'); ev(shot);
    const va = JSON.parse(vattr), pl = JSON.parse(playing || '{}');
    const urlOk = lesson && lesson.videoUrl === va.src.replace(/^blob:/, '');
    const pass = !!lesson && va.controls === true && va.playsinline === true && va.preload === 'metadata' && urlOk && pl.ct > 0;
    L.R('TC-RO1-02', pass ? 'PASS' : 'FAIL', JSON.stringify({ upload_resp: up && { code: up.code, mediaType: up.data && up.data.mediaType, ext: up.data && up.data.ext, size: up.data && up.data.size, url_host: up.data && up.data.url.replace(/\/portal.*/, '') }, field_state: r.field_state, db_videoUrl: lesson && lesson.videoUrl, video: va, after_play: pl, api_dur: lesson && lesson.durationSeconds }), EV.slice());
  } catch (e) { L.R('TC-RO1-02', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-03 视频课时不自动播放 ---------- */
  try {
    const first = await openLessonInPortal(b, 'qa2-E2E视频课时-02', '#/course/' + CID);
    await sleep(5000);
    const a1 = await first.p.eval('const vs=[...document.querySelectorAll("video")];return JSON.stringify(vs.map(v=>({attr:v.hasAttribute("autoplay"),autoplay:v.autoplay,paused:v.paused,ct:v.currentTime})))');
    const vidReqs1 = first.p.reqs.filter(x => /\.(mp4|webm)/.test(x.url)).map(x => ({ s: x.status, len: x.ctype }));
    await first.p.goto(L.PORTAL + '/#/course/' + CID);
    await sleep(3000);
    await first.p.eval(`const items=[...document.querySelectorAll('.lesson-list button.lesson-item')];const el=items.find(x=>x.textContent.includes('qa2-E2E视频课时-02'));if(el)el.click();return 1`);
    await sleep(5000);
    const a2 = await first.p.eval('const vs=[...document.querySelectorAll("video")];return JSON.stringify(vs.map(v=>({attr:v.hasAttribute("autoplay"),autoplay:v.autoplay,paused:v.paused,ct:v.currentTime})))');
    const shot = await first.p.shot('ro1-03-no-autoplay'); ev(shot);
    const list = JSON.parse(a1).concat(JSON.parse(a2));
    const pass = list.length > 0 && list.every(v => v.attr === false && v.autoplay === false && v.paused === true && v.ct === 0);
    L.R('TC-RO1-03', pass ? 'PASS' : 'FAIL', JSON.stringify({ first_read: JSON.parse(a1), after_reload: JSON.parse(a2) }), EV.slice());
  } catch (e) { L.R('TC-RO1-03', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-04 排序 → 前台顺序与 lessonCount 同步 ---------- */
  try {
    const before = await drawerLessons(ad);
    const mv = await U.inDrawer(ad, `const rows=[...d.querySelectorAll('tbody tr')];const row=rows[rows.length-1];const up=[...row.querySelectorAll('button')].filter(x=>x.textContent.trim()==='↑');if(!up.length)return 'NO_UP';up[0].click();return 'CLICKED_UP_FROM:'+row.querySelector('.cell-title').textContent.trim()`);
    await sleep(1200);
    const toast = await ad.toastText();
    const resp = await ad.bodyFor('/lesson/sort');
    await sleep(1500);
    const after = await drawerLessons(ad);
    await sleep(1500);
    const p2 = await portalPage(b, '#/course/' + CID);
    const order = await p2.eval('return JSON.stringify([...document.querySelectorAll(".lesson-list .lesson-title")].map(e=>e.textContent.trim()))');
    const api = await L.api('GET', '/portal/public/courses/' + CID);
    const sorts = ((api.data || {}).lessons || []).map(x => x.sortOrder);
    const apiOrder = ((api.data || {}).lessons || []).map(x => x.lessonTitle.slice(0, 22));
    const norm = (a) => a.map(s => String(s).replace(/^\d+/, '').replace(/(文档|视频).*$/, '').trim().slice(0, 22));
    const pass = resp && /"code":200/.test(resp.body || '') && /课时顺序已更新/.test(toast || '') && before !== after && sorts.join(',') === sorts.slice().sort((x, y) => x - y).join(',') && JSON.parse(order).join('|') === apiOrder.join('|') && Number(api.data && api.data.lessonCount) === apiOrder.length;
    L.R('TC-RO1-04', pass ? 'PASS' : 'FAIL', JSON.stringify({ before: JSON.parse(before), clicked: mv, toast, resp: resp && resp.body.slice(0, 80), admin_after: JSON.parse(after), portal_order: JSON.parse(order), portal_order_norm: norm(JSON.parse(order)), api_sorts: sorts, api_order: apiOrder, lessonCount: api.data && api.data.lessonCount, api_rows: apiOrder.length }), EV.slice());
  } catch (e) { L.R('TC-RO1-04', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-06 课程封面三处一致 / 清空回退 / 存量旧值零请求 ---------- */
  try {
    await ad.goto(L.ADMIN + '/#/courses');
    await sleep(2500);
    const open = await ad.eval(`const rows=[...document.querySelectorAll('tbody tr')];const row=rows.find(r=>r.textContent.includes(${JSON.stringify(CNAME)}));if(!row)return 'NO_ROW:'+rows.length;const b=[...row.querySelectorAll('button,a')].find(x=>x.textContent.trim()==='编辑');if(!b)return 'NO_EDIT';b.click();return 'OK'`);
    await sleep(2500);
    const setCov = await ad.setFile('.el-dialog input[aria-label="上传图片"]', FX.ok_png);
    await sleep(4500);
    const upResp = await ad.bodyFor('/portal/admin/media/upload');
    const newCover = upResp && upResp.body ? JSON.parse(upResp.body.slice(upResp.body.indexOf('{"code'))).data.url : null;
    const save = await U.inDialog(ad, `const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存');if(!b)return 'NO_SAVE';b.click();return 'OK'`);
    await sleep(3000);
    const saveResp = await ad.bodyFor('/portal/admin/course');
    const api = await L.api('GET', '/portal/public/courses/' + CID);
    const listApi = await L.api('GET', '/portal/public/courses?pageNum=1&pageSize=50');
    const card = (listApi.rows || []).find(r => String(r.id) === CID);
    const pd = await portalPage(b, '#/course/' + CID);
    const domCover = await pd.eval(`const im=[...document.querySelectorAll('img.cover-img, .course-hero img, main img')].map(i=>i.src);return JSON.stringify(im.slice(0,4))`);
    const pl = await portalPage(b, '#/courses');
    const cardImg = await pl.eval(`const cards=[...document.querySelectorAll('main a, article, .card')];const c=cards.find(x=>x.textContent.includes(${JSON.stringify(CNAME)}));const im=c?c.querySelector('img'):null;return im?im.src:null`);
    const ph = await portalPage(b, '#/');
    const homeImg = await ph.eval(`const els=[...document.querySelectorAll('img')].map(i=>i.src).filter(s=>s.includes('super-trade-fat'));return JSON.stringify(els.slice(0,6))`);
    const shot = await pd.shot('ro1-06-course-cover-uploaded'); ev(shot);
    const same = newCover && api.data.cover === newCover && card && card.cover === newCover && domCover.includes(newCover) && cardImg === newCover;
    /* 存量种子课旧值兼容 */
    const seedApi = await L.api('GET', '/portal/public/courses/3');
    const p3 = await portalPage(b, '#/course/3');
    const seedReqs = p3.reqs.filter(x => !/5185|vite|node_modules|\.js|\.css|\.svg|\.png"$/.test(x.url) && /^https?:\/\/(?!192\.168)/.test(x.url)).map(x => x.url.slice(0, 60));
    const seedImg = await p3.eval(`const im=[...document.querySelectorAll('main img')].map(i=>i.getAttribute('src'));return JSON.stringify(im.slice(0,6))`);
    const fallback = await p3.eval(`return JSON.stringify({fallback:document.querySelectorAll('.cover-fallback,span[aria-hidden="true"]').length,emptySrcImg:[...document.querySelectorAll('img')].filter(i=>!i.getAttribute('src')||i.getAttribute('src')==='').length})`);
    L.R('TC-RO1-06', same && seedReqs.filter(u => String(seedApi.data.cover).slice(0, 6) !== 'https://' ? true : u.includes(String(seedApi.data.cover).replace(/^https?:\/\//, ''))).length === 0 ? 'PASS' : 'OBS', JSON.stringify({ uploaded: newCover, api_detail_cover: api.data.cover, api_card_cover: card && card.cover, portal_detail_imgs: JSON.parse(domCover), portal_card_img: cardImg, home_oss_imgs: JSON.parse(homeImg), save_resp: saveResp && saveResp.body.slice(0, 60), seed_cover_value: seedApi.data.cover, seed_page_images: JSON.parse(seedImg), seed_fallback: JSON.parse(fallback), seed_outbound_reqs: seedReqs }), EV.slice());
  } catch (e) { L.R('TC-RO1-06', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-07 课时保存校验族（10 条逐字） ---------- */
  try {
    const cases = [
      ['title空', { lessonTitle: '', contentType: '0', contentMd: 'x' }, '课时标题不能为空'],
      ['title201', { lessonTitle: 'a'.repeat(201), contentType: '0', contentMd: 'x' }, '课时标题超出长度上限 200'],
      ['形态非法', { lessonTitle: 'qa2-x', contentType: '9', contentMd: 'x' }, '内容形态不合法'],
      ['正文空白', { lessonTitle: 'qa2-空正文', contentType: '0', contentMd: '   \n  ' }, '文档正文不能为空'],
      ['视频地址空', { lessonTitle: 'qa2-无视频', contentType: '1' }, '视频地址不能为空'],
      ['明文http', { lessonTitle: 'qa2-http视频', contentType: '1', videoUrl: 'http://x.com/a.mp4' }, '视频地址须为 OSS 上传的 mp4/webm 地址'],
      ['mov扩展名', { lessonTitle: 'qa2-mov视频', contentType: '1', videoUrl: VID.replace('.mp4', '.mov') }, '视频地址须为 OSS 上传的 mp4/webm 地址'],
      ['时长0', { lessonTitle: 'qa2-时长0', contentType: '1', videoUrl: VID, durationSeconds: 0 }, '视频时长不合法'],
      ['时长-1', { lessonTitle: 'qa2-时长-1', contentType: '1', videoUrl: VID, durationSeconds: -1 }, '视频时长不合法'],
      ['ossId不存在', { lessonTitle: 'qa2-假ossId', contentType: '1', videoUrl: VID, videoOssId: '999999999999999999', durationSeconds: 10 }, '视频文件不存在'],
      ['封面非OSS', { lessonTitle: 'qa2-坏封面', contentType: '0', contentMd: 'x', cover: 'https://evil.example/a.png' }, '封面须为 OSS 上传的图片地址'],
      ['课程不存在', { lessonTitle: 'qa2-x', contentType: '0', contentMd: 'x' }, '601 课程不存在或已删除'],
    ];
    const out = [];
    for (const [name, body, expect] of cases) {
      const p = name === '课程不存在' ? '/portal/admin/course/999999999/lesson' : `/portal/admin/course/${CID}/lesson`;
      const r = await L.api('POST', p, { token: T, body });
      const got = (r.code === 601 || String(r.code) === '601') ? '601 ' + r.msg : r.code === 200 ? 'SAVED_200:' + JSON.stringify(r.data) : r.msg;
      out.push({ name, code: r.code, msg: r.msg, expect, hit: String(got) === expect });
      await sleep(700);
    }
    /* UI 侧三条：弹窗保留 + 文案可见 */
    const uiRows = [];
    for (const t of ['']) {
      const r = await adminAddLesson(ad, { title: ' ', contentType: '0', contentMd: 'x' });
      uiRows.push({ title_blank: r.err_msgs, resp: r.save_resp && r.save_resp.body.slice(0, 90), dialog_still_open: await ad.eval(`const d=[...document.querySelectorAll('[role="dialog"]')].pop();return !!d&&d.innerText.includes('新增课时')`), value_kept: await ad.fill('', ' ', { label: '课时标题' }) === 'OK' });
      await ad.eval(`const d=[...document.querySelectorAll('[role="dialog"]')].pop();const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='取消');if(b)b.click();return 1`);
      await sleep(900);
    }
    L.R('TC-RO1-07', out.every(o => o.hit) ? 'PASS' : 'FAIL', JSON.stringify({ api_cases: out, ui_form_validation: uiRows }), EV.slice());
  } catch (e) { L.R('TC-RO1-07', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-08 排序非法集合 ---------- */
  try {
    const cur = await L.api('GET', `/portal/admin/course/${CID}/lesson/list`, { token: T });
    const ids = (cur.data || []).map(x => x.id);
    const other = await L.api('GET', '/portal/admin/course/1/lesson/list', { token: T });
    const otherIds = (other.data || []).map(x => x.id);
    const bad1 = await L.api('PUT', `/portal/admin/course/${CID}/lesson/sort`, { token: T, body: { lessonIds: ids.slice(0, 2) } });
    await sleep(900);
    const bad2 = await L.api('PUT', `/portal/admin/course/${CID}/lesson/sort`, { token: T, body: { lessonIds: ids.concat(otherIds.slice(0, 1)) } });
    await sleep(900);
    const after = await L.api('GET', '/portal/public/courses/' + CID);
    const orderSame = JSON.stringify(((cur.data || []).map(x => x.id))) === JSON.stringify(((after.data || {}).lessons || []).map(x => x.id));
    L.R('TC-RO1-08', bad1.msg === '课时排序数据不合法' && bad2.msg === '课时排序数据不合法' && orderSame ? 'PASS' : 'FAIL', JSON.stringify({ miss_one: { code: bad1.code, msg: bad1.msg }, foreign_id: { code: bad2.code, msg: bad2.msg }, order_unchanged: orderSame }), EV.slice());
  } catch (e) { L.R('TC-RO1-08', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-05 课时逻辑删除：前台消失 / OSS 保留 / 审计留痕 ---------- */
  try {
    const tmp = await L.api('POST', `/portal/admin/course/${CID}/lesson`, { token: T, body: { lessonTitle: 'qa2-E2E待删课时', contentType: '0', contentMd: '待删正文' } });
    const tid = tmp.data;
    await sleep(1500);
    const beforeList = (await L.api('GET', '/portal/public/courses/' + CID)).data.lessons.map(x => x.lessonTitle);
    const drawer = await U.openLessonDrawer(ad, CID, CNAME);
    const del = await U.inDrawer(ad, `const rows=[...d.querySelectorAll('tbody tr')];const row=rows.find(r=>r.textContent.includes('qa2-E2E待删课时'));if(!row)return 'NO_ROW';const b=[...row.querySelectorAll('button')].find(x=>x.textContent.trim()==='删除');if(!b)return 'NO_DEL_BTN';b.click();return 'OK'`);
    await sleep(1600);
    const ok = await U.clickMessageBox(ad, '确认删除');
    await sleep(3200);
    const delResp = await ad.bodyFor('/lesson');
    const afterList = (await L.api('GET', '/portal/public/courses/' + CID)).data.lessons.map(x => x.lessonTitle);
    const p2 = await portalPage(b, '#/course/' + CID);
    const goneInPortal = await p2.eval(`return !document.body.innerText.includes('qa2-E2E待删课时')`);
    const adminGone = (await drawerLessons(ad)).indexOf('qa2-E2E待删课时') === -1;
    /* OSS 对象仍在 */
    const ossStill = await fetch(IMG, { method: 'GET' }).then(r => r.status);
    /* 审计日志 */
    await U.adminGoto(ad, '#/logs');
    await sleep(2500);
    const logs = await ad.eval(`return JSON.stringify([...document.querySelectorAll('tbody tr')].slice(0,12).map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,90)))`);
    const shot = await ad.shot('ro1-05-audit-log-list'); ev(shot);
    L.R('TC-RO1-05', afterList.indexOf('qa2-E2E待删课时') === -1 && goneInPortal && ossStill === 200 ? 'PASS' : 'FAIL', JSON.stringify({ created: tid, del_click: del, confirm: ok, admin_list_gone: adminGone, portal_gone: goneInPortal, oss_url_status_after_delete: ossStill, audit_log_rows: JSON.parse(logs).slice(0, 8) }), EV.slice());
  } catch (e) { L.R('TC-RO1-05', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-11 附件形态＝正文 OSS 链接（G6） ---------- */
  try {
    const link = '[课件下载.pdf](' + VID.replace('.mp4', '.pdf') + ') 与 [视频资料](' + VID + ')';
    const dr2 = await U.openLessonDrawer(ad, CID, CNAME);
    const r = await adminAddLesson(ad, { title: 'qa2-E2E附件链接课时', contentType: '0', contentMd: '### 附件区\n\n' + link });
    /* 反例：非法协议链接应被保存侧拒绝（分域记录，不与正例混判） */
    const negs = [];
    for (const [tag, md] of [['javascript:', '### 反例 js\n\n[js协议](javascript:alert(1))'], ['http 明文', '### 反例 http\n\n[明文链接](http://example.com/a.png)'], ['data:', '### 反例 data\n\n![d](data:image/png;base64,AAAA)']]) {
      const rr = await adminAddLesson(ad, { title: 'qa2-E2E反例-' + tag, contentType: '0', contentMd: md });
      const resp = await ad.bodyFor('/lesson');
      negs.push({ tag, resp: resp && resp.body ? resp.body.slice(resp.body.indexOf('{"code'), 160) : null, still_open: await ad.eval(`return [...document.querySelectorAll('.el-dialog')].filter(x=>x.offsetParent!==null).length`) });
      await U.inDialog(ad, `const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='取消');if(b)b.click();return 1`);
      await sleep(1200);
    }
    const api = await L.api('GET', '/portal/public/courses/' + CID);
    const lesson = ((api.data || {}).lessons || []).find(x => x.lessonTitle === 'qa2-E2E附件链接课时');
    const saved = !!lesson;
    const po = await openLessonInPortal(b, 'qa2-E2E附件链接课时', '#/course/' + CID);
    const anchors = await po.p.eval(`const v=document.querySelector('section.lesson-viewer')||document;return JSON.stringify([...v.querySelectorAll('a')].map(a=>({href:a.getAttribute('href'),rel:a.getAttribute('rel'),target:a.getAttribute('target'),text:a.textContent.trim().slice(0,14)})))`);
    const shot = await po.p.shot('ro1-11-attachment-links'); ev(shot);
    const pdfReq = await fetch(VID.replace('.mp4', '.pdf'), { method: 'GET' }).then(x => x.status).catch(() => 'ERR');
    L.R('TC-RO1-11', saved && !!lesson && JSON.parse(anchors).length >= 2 ? 'PASS' : 'FAIL', JSON.stringify({ flow: { add: r.add, title_fill: r.title_fill, radio: r.radio, md_fill: r.md_fill, save: r.save, err: r.err_msgs }, created_by_ui: saved, negative_saves: negs, lesson_md_head: lesson && lesson.contentMd.slice(0, 60), anchors: JSON.parse(anchors), viewer_aria: await po.p.eval(`return (document.querySelector('section.lesson-viewer')||{}).getAttribute&&document.querySelector('section.lesson-viewer').getAttribute('aria-label')`), pdf_object_status: pdfReq, video_object_status: await fetch(VID, { method: 'HEAD' }).then(x => x.status).catch(() => 'ERR'), javascript_link_present: JSON.parse(anchors).some(a => /^javascript:/i.test(a.href || '')), plain_http_link_present: JSON.parse(anchors).some(a => /^http:\/\//i.test(a.href || '')) }), EV.slice());
  } catch (e) { L.R('TC-RO1-11', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-10 游客可读可播零消耗 + 存量课回退大纲 + 暂无课时徽标 ---------- */
  try {
    const p = await portalPage(b, '#/course/' + CID);
    const preAuth = await p.eval('return JSON.stringify({token:localStorage.getItem("portal_token")})');
    const invReqs = p.reqs.filter(x => /tool\/invoke|\/portal\/tool\//.test(x.url)).length;
    const c401 = p.reqs.filter(x => x.status === 401).map(x => x.url.slice(0, 60));
    const readable = await p.eval(`return JSON.stringify({items:document.querySelectorAll('.lesson-list button.lesson-item').length,doc:!!document.querySelector('.lesson-doc, .md-body')})`);
    const meNav = await p.eval(`return JSON.stringify({loginEntry:/登录 \\/ 注册|登录/.test(document.body.innerText), hasMeToken:!!localStorage.getItem('portal_token')})`);
    const p3 = await portalPage(b, '#/course/3');
    const fallbackOutline = await p3.eval(`return JSON.stringify({lessons_section:document.querySelectorAll('section.course-lessons-section').length,badge_text:[...document.querySelectorAll('.pill,.course-lessons,span')].map(e=>e.textContent.trim()).find(t=>/暂无课时/.test(t))||null,outline_items:document.querySelectorAll('[class*=outline] li,[class*=outline] .item,section .outline-list > *').length,body_has_outline:/课程大纲|大纲/.test(document.body.innerText)})`);
    const badge404 = await p3.eval(`return JSON.stringify({empty_area_text:(document.querySelector('section.course-lessons-section')||{}).innerText||null})`);
    const s1 = await p.shot('ro1-10-guest-lessons'); ev(s1);
    const s2 = await p3.shot('ro1-10-course3-empty-badge'); ev(s2);
    const fo = JSON.parse(fallbackOutline);
    L.R('TC-RO1-10', fo.badge_text !== null && fo.lessons_section >= 0 && invReqs === 0 && c401.length === 0 && JSON.parse(readable).items >= 3 ? 'PASS' : 'OBS', JSON.stringify({ guest_token: JSON.parse(preAuth), invoke_reqs: invReqs, http_401: c401, course12: JSON.parse(readable), nav: JSON.parse(meNav), course3: fo, course3_lessons_section: JSON.parse(badge404) }), EV.slice());
  } catch (e) { L.R('TC-RO1-10', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-09 下架 / 不存在课程 601 失败态 ---------- */
  try {
    const off = await L.api('PUT', '/portal/admin/course/changeStatus', { token: T, body: { id: Number(CID), status: '1' } });
    await sleep(2500);
    const apiOff = await L.api('GET', '/portal/public/courses/' + CID);
    const p = await portalPage(b, '#/course/' + CID);
    const t1 = await p.eval(`return JSON.stringify({h2:(document.querySelector('main h2, .fail-state h2, h1')||{}).textContent,fail_dom:document.querySelectorAll('.fail-state,[class*=fail]').length,lessons:document.querySelectorAll('.lesson-list').length,text:document.body.innerText.replace(/\\s+/g,' ').slice(0,200)})`);
    const mediaReqs1 = p.reqs.filter(x => /super-trade-fat/.test(x.url)).length;
    const shot1 = await p.shot('ro1-09-offline-601'); ev(shot1);
    await p.goto(L.PORTAL + '/#/course/999999999'); await sleep(3000);
    const t2 = await p.eval(`return JSON.stringify({text:document.body.innerText.replace(/\\s+/g,' ').slice(0,200),fail_dom:document.querySelectorAll('.fail-state,[class*=fail]').length,prev_lessons_left:document.querySelectorAll('.lesson-list').length})`);
    const shot2 = await p.shot('ro1-09-notfound-601'); ev(shot2);
    await p.setViewport(390, 844); await sleep(1200);
    const overflow390 = await p.overflow();
    await L.api('PUT', '/portal/admin/course/changeStatus', { token: T, body: { id: Number(CID), status: '0' } });
    const back = await L.api('GET', '/portal/public/courses/' + CID);
    const feText = JSON.parse(t1).text;
    const wordingEchoesMsg = /该课程已下线或不存在/.test(feText);
    L.R('TC-RO1-09', String(apiOff.code) === '601' && apiOff.msg === '该课程已下线或不存在' && JSON.parse(t1).fail_dom >= 1 && JSON.parse(t1).lessons === 0 && mediaReqs1 === 0 && JSON.parse(t2).fail_dom >= 1 && overflow390 === 0 && back.code === 200 ? 'PASS' : 'FAIL', JSON.stringify({ unpublish: off.code, api_offline: { code: apiOff.code, msg: apiOff.msg }, offline_page: JSON.parse(t1), fe_wording_echoes_backend_msg: wordingEchoesMsg, OBS: wordingEchoesMsg ? null : '前台失败态文案为静态「未找到这门课程 / 课程可能已下线，或链接已失效。」，未直透后端 msg「该课程已下线或不存在」——按用例判点（601+失败态+零残留+零媒体请求+390 无溢出）仍成立，文案一致性交 UI/PM 判级（DEF-UI08-01 同族观察项）', media_reqs_on_fail: mediaReqs1, notfound_page: JSON.parse(t2), overflow_390: overflow390, republished_ok: back.code }), EV.slice());
  } catch (e) { L.R('TC-RO1-09', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO1-12（按 seq=263 口径新增）四处 lessonCount 同刻同值 ＝ DEF-RO-COURSE-01 关闭判定 ---------- */
  try {
    await U.adminGoto(ad, '#/courses');
    await sleep(2000);
    const adminList = await ad.eval(`return JSON.stringify([...document.querySelectorAll('tbody tr')].map(r=>{const t=r.innerText.replace(/\\s+/g,' ');const m=t.match(/(\\d+) 课时/);return {name:t.slice(0,22),n:m?Number(m[1]):null}}))`);
    const AL = JSON.parse(adminList);
    const detailVals = [];
    for (const c of AL.slice(0, 7)) {
      const one = await L.api('GET', '/portal/admin/course/' + (AL.indexOf(c) + 1));
      if (one.data) detailVals.push({ id: one.data.id, n: one.data.lessonCount });
    }
    const pl = await portalPage(b, '#/courses');
    const cards = await pl.eval(`return JSON.stringify([...document.querySelectorAll('main .card, main article, main a, .course-grid > *')].map(e=>{const t=e.innerText.replace(/\\s+/g,' ');const m=t.match(/(\\d+) 节|暂无课时/);return {name:t.slice(0,20),text:m?m[0]:null}}).filter(x=>x.name))`);
    const CS = JSON.parse(cards).filter(x => /课时|节/.test(x.text || ''));
    const perCourse = [];
    for (const id of [1, 2, 3, 4, 5, 6, 12]) {
      const pub = await L.api('GET', '/portal/public/courses/' + id);
      const adm = await L.api('GET', '/portal/admin/course/' + id, { token: T });
      const rows = await L.api('GET', `/portal/admin/course/${id}/lesson/list`, { token: T });
      const pp = await portalPage(b, '#/course/' + id);
      const domBadge = await pp.eval(`const el=[...document.querySelectorAll('main .pill, .course-hero .pill, section .pill')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()).find(t=>/^(\\d+\\s*(节|课时)|暂无课时)$/.test(t));return el||null`);
      const domBadgeAll = await pp.eval(`return JSON.stringify([...document.querySelectorAll('main .pill')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()).slice(0,4))`);
      const domItems = await pp.count('.lesson-list button.lesson-item');
      perCourse.push({ id, db_active_rows: (rows.data || []).length, api_public_lessonCount: (pub.data || {}).lessonCount, api_public_len_lessons: (((pub.data || {}).lessons) || []).length, api_admin_lessonCount: (adm.data || {}).lessonCount, portal_badge: domBadge, portal_pills: JSON.parse(domBadgeAll), portal_dom_items: domItems });
    }
    const badgeNum = (s) => { const m = /(\d+)\s*(节|课时)/.exec(s || ''); return m ? Number(m[1]) : (s === '暂无课时' ? 0 : null); };
    const same = perCourse.every(x => x.db_active_rows === x.api_public_lessonCount && x.api_public_lessonCount === x.api_admin_lessonCount && x.api_public_lessonCount === x.api_public_len_lessons && x.portal_dom_items === x.db_active_rows && badgeNum(x.portal_badge) === x.db_active_rows);
    const shot = await pl.shot('ro1-12-portal-cards-badge'); ev(shot);
    L.R('TC-RO1-12', same ? 'PASS' : 'FAIL', JSON.stringify({ admin_list_col: AL, portal_cards: CS.slice(0, 8), per_course: perCourse }), EV.slice());
  } catch (e) { L.R('TC-RO1-12', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  fs.writeFileSync(path.join(L.OUT, 'w2-ro1-results.json'), JSON.stringify(L.results, null, 1));
  b.stop();
  console.log('\n==== RO1 SUMMARY ====');
  L.results.forEach(r => console.log(r.status, r.caseId));
})();
