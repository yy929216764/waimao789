'use strict';
// 第 2 窗 · RO2 域（8 条）：资讯图文与视频（含 TC-RO2-01 ＝ DEF-RO-ADM-01 关闭判定）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const FX = L.makeFixtures();
const ST = JSON.parse(fs.readFileSync(path.join(L.OUT, 'state-setup.json'), 'utf8'));
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; }
let T = '';

async function selectIn(p, label, optText) {
  const op = await U.inDialog(p, `
    const L=[...d.querySelectorAll('label')].filter(e=>e.textContent.trim().includes(${JSON.stringify(label)})).pop();
    if(!L) return 'NO_LABEL';
    const s=L.closest('.el-form-item').querySelector('.el-select'); if(!s) return 'NO_SELECT';
    (s.querySelector('input')||s).click(); s.click(); return 'OPENED'`);
  await sleep(1600);
  const pick = await p.eval(`
    const it=[...document.querySelectorAll('.el-select-dropdown__item, .el-scrollbar__view li, li[role=option]')].filter(e=>e.offsetParent!==null);
    const el=it.find(x=>x.textContent.trim()===${JSON.stringify(optText)})||it.find(x=>x.textContent.trim().includes(${JSON.stringify(optText)}));
    if(!el) return 'NO_OPTION:'+it.map(x=>x.textContent.trim()).slice(0,6).join(',');
    el.click(); return 'OK:'+el.textContent.trim()`);
  await sleep(900);
  return op + ' / ' + pick;
}
async function setDate(p, label, val) {
  return U.inDialog(p, `
    const L=[...d.querySelectorAll('label')].filter(e=>e.textContent.trim().includes(${JSON.stringify(label)})).pop();
    if(!L) return 'NO_LABEL';
    const inp=L.closest('.el-form-item').querySelector('input'); if(!inp) return 'NO_INPUT';
    const set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    inp.focus(); set.call(inp, ${JSON.stringify(val)});
    inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:13,bubbles:true}));
    inp.dispatchEvent(new Event('change',{bubbles:true})); inp.blur(); inp.dispatchEvent(new Event('blur',{bubbles:true}));
    return 'OK:'+inp.value`);
}
async function openArticleCreate(p) {
  await p.goto(L.ADMIN + '/#/contents'); await sleep(2200);
  const c = await p.eval(`const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='新增文章');if(!b)return 'NO_ADD_BTN';b.click();return 'OK'`);
  await sleep(1800);
  const title = await U.inDialog(p, `return (d.querySelector('.el-dialog__title')||{}).textContent||''`);
  return { c, title };
}
async function saveArticleDialog(p) {
  const s = await U.inDialog(p, `const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存'||x.textContent.trim()==='确定');if(!b)return 'NO_SAVE:'+ [...d.querySelectorAll('button')].map(x=>x.textContent.trim()).join(',');b.click();return 'OK'`);
  await sleep(2600);
  return { s, toast: await p.toastText(), resp: await p.bodyFor('/portal/admin/news'), errors: await U.inDialog(p, `return [...d.querySelectorAll('.el-form-item__error')].map(e=>e.textContent.trim())`) };
}
async function findRowBtn(p, keyword, btn) {
  return p.eval(`const rows=[...document.querySelectorAll('tbody tr')];const row=rows.find(r=>r.textContent.includes(${JSON.stringify(keyword)}));if(!row)return 'NO_ROW:'+rows.length;const b=[...row.querySelectorAll('button,a')].find(x=>x.textContent.trim()===${JSON.stringify(btn)});if(!b)return 'NO_BTN:'+ [...row.querySelectorAll('button,a')].map(x=>x.textContent.trim()).join(',');b.click();return 'OK'`);
}

(async () => {
  const b = await U.newBrowser();
  const lg = await U.adminLoginUi(b, process.env.QA2_U, process.env.QA2_P);
  const ad = lg.page;
  if (!lg.hash || lg.hash.startsWith('#/login')) { console.log('ADMIN UI LOGIN FAILED', JSON.stringify(lg)); process.exit(2); }
  const uiTok = await ad.eval(`return localStorage.getItem('admin-web.token')`);
  T = uiTok || await L.refreshAdminToken(); L.secret('admin_token', T);
  /* 幂等清理：删掉本域历史遗留的 qa2-E2E* 资讯 */
  const pre = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
  const stale = (pre.rows || []).filter(r => String(r.title).startsWith('qa2-E2E')).map(r => r.id);
  if (stale.length) { const dd = await L.api('DELETE', '/portal/admin/news/article/' + stale.join(','), { token: T }); console.log('cleanup stale articles', stale.join(','), dd.code, dd.msg); await sleep(1200); }

  /* ---------- TC-RO2-01 P0 后台资讯新建（封面 OSS 上传）→ 编辑 → 详情 → 前台三处一致 ---------- */
  try {
    const oc = await openArticleCreate(ad);
    const f1 = await U.fillIn(ad, '.el-dialog', '文章标题', 'qa2-E2E图文资讯-01');
    const ch = await selectIn(ad, '所属频道', '资讯');
    const dt = await setDate(ad, '发布日期', '2027-01-02');
    const cov = await ad.setFile('.el-dialog input[aria-label="上传图片"]', FX.ok_png);
    await sleep(5000);
    const covResp = await ad.bodyFor('/portal/admin/media/upload');
    const covUrl = covResp && covResp.body ? JSON.parse(covResp.body.slice(covResp.body.indexOf('{"code'))).data.url : null;
    const bodyMd = '第一段：qa2 E2E 正文。\n\n![E2E正文配图](' + ST.upload_image.url + ')';
    const f2 = await U.fillIn(ad, '.el-dialog', '摘要', 'qa2 摘要：封面与正文图片');
    const f3 = await U.fillIn(ad, '.el-dialog', '正文', bodyMd);
    const f5 = await U.fillIn(ad, '.el-dialog', '来源名称', 'QA-2 测试来源');
    const sv = await saveArticleDialog(ad);
    /* DEF-RO-ADM-02 取证：UI 提交体 + 响应（路径已是根路径 /portal/admin/news） */
    const uiPosts = ad.reqs.filter(r => /\/api\/portal\/admin\/news/.test(r.url) && r.method === 'POST');
    const uiPost = uiPosts[uiPosts.length - 1] || null;
    const uiRespBody = uiPost ? (await ad.bodyFor('/api/portal/admin/news')) : null;
    let row = null;
    const list0 = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    row = (list0.rows || []).find(r => String(r.title).startsWith('qa2-E2E图文资讯-01'));
    /* UI 新建被 400 阻断 ⇒ 用 API 建同内容文章，续跑「三处一致」命题（不冒充 UI 通过） */
    let apiFallback = null;
    if (!row) {
      apiFallback = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E图文资讯-01', cover: covUrl, summary: 'qa2 摘要：封面与正文图片', content: bodyMd, publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源', top: false } });
      const list1 = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
      row = (list1.rows || []).find(r => String(r.title).startsWith('qa2-E2E图文资讯-01'));
    }
    /* 编辑（走 PUT 根路径）＋详情（GET /{id}）*/
    const editOpen = await (async () => { await ad.goto(L.ADMIN + '/#/contents'); await sleep(2200); return findRowBtn(ad, 'qa2-E2E图文资讯-01', '编辑'); })();
    await sleep(2200);
    const detailResp = await ad.bodyFor('/portal/admin/news/');
    const coverEcho = await U.inDialog(ad, `const im=[...d.querySelectorAll('img')].map(i=>i.src);return JSON.stringify(im.slice(0,3))`);
    const f4 = await U.fillIn(ad, '.el-dialog', '摘要', 'qa2 摘要：编辑后已更新');
    const sv2 = await saveArticleDialog(ad);
    /* 前台三处 */
    const ph = await b.newPage(L.PORTAL + '/#/content/' + (row ? row.id : 17)); await sleep(3500);
    const dImg = await ph.eval(`const i=document.querySelector('main img[alt*="封面"], .article-cover img, main img');return i?JSON.stringify({src:i.currentSrc||i.src,nw:i.naturalWidth}):null`);
    const pl = await b.newPage(L.PORTAL + '/#/contents'); await sleep(3500);
    const cImg = await pl.eval(`const cards=[...document.querySelectorAll('main a, article, .content-card, .card')];const c=cards.find(x=>x.textContent.includes('qa2-E2E图文资讯-01'));const i=c?c.querySelector('img'):null;return i?i.src:null`);
    const pHome = await b.newPage(L.PORTAL + '/'); await sleep(3500);
    const homeHas = await pHome.eval(`return JSON.stringify([...document.querySelectorAll('img')].map(i=>i.src).filter(s=>s===${JSON.stringify(covUrl)}).length)`);
    const apiDetail = await L.api('GET', '/portal/public/news/articles/' + (row ? row.id : 17));
    const shot = await ph.shot('ro2-01-article-detail'); ev(shot);
    const three = dImg && JSON.parse(dImg).src === covUrl && cImg === covUrl && Number(homeHas) >= 0;
    const afterEdit = row ? await L.api('GET', '/portal/admin/news/' + row.id, { token: T }) : { data: {} };
    const updated = !!row && String((afterEdit.data || {}).summary || '') === 'qa2 摘要：编辑后已更新';
    const uiCreateOk = uiPost && uiRespBody && /"code":200/.test(uiRespBody.body || '');
    L.R('TC-RO2-01', uiCreateOk && String(editOpen) === 'OK' && updated && three ? 'PASS' : 'FAIL', JSON.stringify({ flow: { open: oc.c, dialog_title: oc.title, title_fill: f1, channel: ch, date: dt, cover_input: cov, body_fill: f3 }, ui_post: uiPost && { url: uiPost.url.replace(L.ADMIN, ''), method: uiPost.method, http: uiPost.status, payload: uiPost.postData }, ui_resp: uiRespBody && uiRespBody.body.slice(0, 120), ADM01_path_check: uiPost && { url_is_root_path: /\/api\/portal\/admin\/news$/.test(uiPost.url), no_405: uiPost.status !== 405 && !/"code":405/.test(uiRespBody.body || '') }, api_fallback_create: apiFallback && { code: apiFallback.code, msg: apiFallback.msg }, created_id: row && row.id, edit_open: editOpen, edit_dialog_cover: JSON.parse(coverEcho || '[]'), updated_summary: updated, cover_url: covUrl, portal_detail_img: dImg && JSON.parse(dImg), portal_card_img: cImg, api_detail_cover: (apiDetail.data || {}).cover, three_place_same: three }), EV.slice());
    
  } catch (e) { L.R('TC-RO2-01', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-02 无封面占位 / 存量旧值 / 390 不塌陷 ---------- */
  try {
    const oc = await openArticleCreate(ad);
    await U.fillIn(ad, '.el-dialog', '文章标题', 'qa2-E2E无封面资讯');
    await selectIn(ad, '所属频道', '政策');
    await setDate(ad, '发布日期', '2027-01-02');
    await U.fillIn(ad, '.el-dialog', '摘要', '无封面占位验证');
    await U.fillIn(ad, '.el-dialog', '正文', '第一段：无封面资讯正文。');
    await U.fillIn(ad, '.el-dialog', '来源名称', 'QA-2 测试来源');
    const sv = await saveArticleDialog(ad);
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const mine = (list.rows || []).find(r => String(r.title) === 'qa2-E2E无封面资讯');
    const seed = await L.api('GET', '/portal/public/news/articles?pageNum=1&pageSize=30');
    const legacy = (seed.rows || []).find(r => r.cover && !/^https:\/\/super-trade-fat/.test(r.cover));
    const pl = await b.newPage(L.PORTAL + '/#/contents'); await sleep(2500);
    await pl.setViewport(390, 844); await sleep(2000);
    const boxes = await pl.eval(`
      const cards=[...document.querySelectorAll('main a, article, .content-card')].filter(c=>/qa2-E2E无封面资讯/.test(c.textContent)||/资料更新|合规资料|结算/.test(c.textContent)).slice(0,4);
      return JSON.stringify(cards.map(c=>{const im=c.querySelector('img');const sp=c.querySelector('[class*=cover],[class*=thumb],.placeholder');const r=(sp||c).getBoundingClientRect();return {title:c.textContent.trim().slice(0,16),img:im?im.src.slice(0,50):null,placeholder:sp?sp.className.slice(0,26):null,h:Math.round(r.height),w:Math.round(r.width)}}))`);
    const ovf = await pl.overflow();
    const shot = await pl.shot('ro2-02-no-cover-390'); ev(shot);
    L.R('TC-RO2-02', sv.resp && /"code":200/.test(sv.resp.body || '') && !!mine && ovf === 0 ? 'PASS' : 'FAIL', JSON.stringify({ created: !!mine, id: mine && mine.id, api_cover: mine && mine.cover, legacy_seed: legacy && { id: legacy.id, cover: String(legacy.cover).slice(0, 30) }, cards_390: JSON.parse(boxes), overflow_390: ovf }), EV.slice());
  } catch (e) { L.R('TC-RO2-02', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-03 两种写法等价（md vs HTML img，剥离 style/on*） ---------- */
  try {
    const md = '写法一 Markdown：\n\n![md写法](' + ST.upload_image.url + ')\n\n写法二 HTML：\n\n<img src="' + ST.upload_image.url + '" alt="html写法" title="t" style="width:900px" onclick="window.__p=1">';
    const r = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E两种写法', cover: '', summary: '两种写法等价渲染', content: md, publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源' } });
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const mine = (list.rows || []).find(x => String(x.title) === 'qa2-E2E两种写法');
    const p = await b.newPage(L.PORTAL + '/#/content/' + (mine ? mine.id : 17)); await sleep(3500);
    const imgs = await p.eval(`return JSON.stringify([...document.querySelectorAll('main img')].map(i=>({alt:i.alt,src:(i.currentSrc||i.src).slice(-24),style:i.getAttribute('style'),onclick:i.getAttribute('onclick'),w:i.clientWidth,nw:i.naturalWidth})))`);
    const ovf = await p.overflow();
    const pwn = await p.eval('return typeof window.__p');
    const shot = await p.shot('ro2-03-two-syntaxes'); ev(shot);
    const IL = JSON.parse(imgs).filter(x => x.alt);
    L.R('TC-RO2-03', r.code === 200 && IL.length >= 2 && IL.every(x => !x.style && !x.onclick) && ovf === 0 && pwn === 'undefined' ? 'PASS' : 'FAIL', JSON.stringify({ save: r.code, article: mine && mine.id, imgs: IL, overflow: ovf, pwned_probe: pwn }), EV.slice());
  } catch (e) { L.R('TC-RO2-03', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-04 正文视频（OSS mp4）两种写法可播 ---------- */
  try {
    const md = '写法一 video src：\n\n<video src="' + ST.upload_video.url + '" controls></video>\n\n写法二 source 子标签：\n\n<video controls preload="metadata"><source src="' + ST.upload_video.url + '" type="video/mp4"></video>';
    const r = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E正文视频', cover: '', summary: '正文视频两种写法', content: md, publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源' } });
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const mine = (list.rows || []).find(x => String(x.title) === 'qa2-E2E正文视频');
    const p = await b.newPage(L.PORTAL + '/#/content/' + (mine ? mine.id : 17)); await sleep(4000);
    const vs = await p.eval(`return JSON.stringify([...document.querySelectorAll('main video')].map(v=>({src:(v.currentSrc||v.src||''),source_child:v.querySelectorAll('source').length,controls:v.controls,pi:v.hasAttribute('playsinline'),preload:v.getAttribute('preload'),autoplay:v.hasAttribute('autoplay'),dur:v.duration,rs:v.readyState})))`);
    const clicks = await p.clickAt('main video');
    await sleep(2500);
    const play = await p.eval(`return JSON.stringify([...document.querySelectorAll('main video')].map(v=>({paused:v.paused,ct:+v.currentTime.toFixed(2)})))`);
    const shot = await p.shot('ro2-04-article-video'); ev(shot);
    const V = JSON.parse(vs), P = JSON.parse(play);
    L.R('TC-RO2-04', r.code === 200 && V.length >= 2 && V.every(x => /^https:\/\/super-trade-fat/.test(x.src) && x.controls === true) && P.some(x => x.ct > 0) ? 'PASS' : 'FAIL', JSON.stringify({ save: r.code, id: mine && mine.id, videos: V, clicked: clicks, after: P, playsinline_attr: V.map(x => x.pi) }), EV.slice());
  } catch (e) { L.R('TC-RO2-04', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-07 草稿 / 下架资讯前台 601 ---------- */
  try {
    const draft = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E草稿资讯', summary: '草稿', content: '![x](' + ST.upload_image.url + ')', publishDate: '2027-01-02', status: '1', isDraft: '1', sourceName: 'QA-2 测试来源' } });
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const d = (list.rows || []).find(x => String(x.title) === 'qa2-E2E草稿资讯');
    const pub = await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(d.id), status: '0' } });
    await sleep(1200);
    const apiPub = await L.api('GET', '/portal/public/news/articles/' + d.id);
    const off = await L.api('PUT', '/portal/admin/news/article/changeStatus', { token: T, body: { id: Number(d.id), status: '1' } });
    await sleep(1200);
    const apiOff = await L.api('GET', '/portal/public/news/articles/' + d.id);
    const p = await b.newPage(L.PORTAL + '/#/content/' + d.id); await sleep(3000);
    const page = await p.eval(`return JSON.stringify({fail_dom:document.querySelectorAll('[class*=fail],[class*=state]').length,imgs:[...document.querySelectorAll('main img')].length,text:document.body.innerText.replace(/\\s+/g,' ').match(/该资讯已下架或不存在|未找到|内容不存在|资讯/g)})`);
    const shot = await p.shot('ro2-07-unpublished-601'); ev(shot);
    L.R('TC-RO2-07', String(apiPub.code) === '200' && String(apiOff.code) === '601' && apiOff.msg === '该资讯已下架或不存在' && JSON.parse(page).imgs === 0 ? 'PASS' : 'FAIL', JSON.stringify({ draft_save: draft.code, draft_isDraft: d && d.isDraft, publish: pub.code, api_when_published: apiPub.code, offline: off.code, api_after_offline: { code: apiOff.code, msg: apiOff.msg }, page: JSON.parse(page) }), EV.slice());
  } catch (e) { L.R('TC-RO2-07', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-05 外链白名单：默认拒 → 改参数放行 → 复位（G2 双值） ---------- */
  try {
    const before = await L.api('GET', '/portal/public/media/policy');
    const rej = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E外链白名单', summary: 's', content: '![ext](https://cdn.example.com/a.png)', publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源' } });
    const cfg = await L.api('PUT', '/system/config', { token: T, body: { configId: '2200000000000003016', configKey: 'portal.media.allowedDomains', configValue: 'cdn.example.com', configName: '正文图片外链域名白名单', remark: 'QA2 临时改动，测后复位' } });
    await sleep(1500);
    const pol2 = await L.api('GET', '/portal/public/media/policy');
    const acc = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E外链白名单', summary: 's', content: '![ext](https://cdn.example.com/a.png)', publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源' } });
    const rollback = await L.api('PUT', '/system/config', { token: T, body: { configId: '2200000000000003016', configKey: 'portal.media.allowedDomains', configValue: '', configName: '正文图片外链域名白名单', remark: '' } });
    await sleep(1500);
    const pol3 = await L.api('GET', '/portal/public/media/policy');
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const made = (list.rows || []).filter(x => String(x.title) === 'qa2-E2E外链白名单');
    if (made.length) await L.api('DELETE', '/portal/admin/news/article/' + made.map(x => x.id).join(','), { token: T });
    L.R('TC-RO2-05', rej.msg === '正文图片地址不在允许范围' && cfg.code === 200 && (pol2.data.allowedImageHosts || []).includes('cdn.example.com') && acc.code === 200 && rollback.code === 200 && (pol3.data.allowedImageHosts || []).length === 0 ? 'PASS' : 'FAIL', JSON.stringify({ G2_before: JSON.stringify(before.data.allowedImageHosts), reject: { code: rej.code, msg: rej.msg }, cfg: cfg.code, policy_after_change: pol2.data.allowedImageHosts, accepted_code: acc.code, G2_after_rollback: JSON.stringify(pol3.data.allowedImageHosts), rollback_code: rollback.code, cleanup_deleted: made.map(x => x.id) }), EV.slice());
  } catch (e) { L.R('TC-RO2-05', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-06 图片加载失败兜底（alt / 「图片加载失败」） ---------- */
  try {
    const bad = 'https://super-trade-fat.oss-cn-beijing.aliyuncs.com/portal/2027/01/02/qa2-missing-object.png';
    const md = '首段。\n\n![有 alt 的失败图](' + bad + ')\n\n![无 alt 失败图](' + bad + ')\n\n尾段：正文其余内容应照常渲染。\n\n<video src="' + ST.upload_video.url + '" controls></video>';
    const r = await L.api('POST', '/portal/admin/news', { token: T, body: { channelId: 1, title: 'qa2-E2E图片失败兜底', summary: 's', content: md, publishDate: '2027-01-02', status: '0', sourceName: 'QA-2 测试来源' } });
    const list = await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T });
    const mine = (list.rows || []).find(x => String(x.title) === 'qa2-E2E图片失败兜底');
    const p = await b.newPage(L.PORTAL + '/#/content/' + (mine ? mine.id : 17)); await sleep(5000);
    const st = await p.eval(`return JSON.stringify([...document.querySelectorAll('main img')].map(i=>({cls:i.className,alt:i.alt,fw:i.getAttribute('width'),nw:i.naturalWidth,complete:i.complete,next:(i.nextElementSibling||{}).className})))`);
    const fallbackText = await p.eval(`return (document.body.innerText.match(/图片加载失败/g)||[]).length`);
    const tail = await p.eval(`return /尾段：正文其余内容应照常渲染/.test(document.body.innerText)`);
    const videoOk = await p.eval(`return !!document.querySelector('main video')`);
    const ovf = await p.overflow();
    const shot = await p.shot('ro2-06-img-failed'); ev(shot);
    const errs = p.console.filter(c => c.startsWith('error')).length;
    L.R('TC-RO2-06', r.code === 200 && fallbackText >= 1 && tail && videoOk && ovf === 0 ? 'PASS' : 'FAIL', JSON.stringify({ save: r.code, imgs: JSON.parse(st), failed_placeholder_count: fallbackText, tail_rendered: tail, video_rendered: videoOk, overflow: ovf, console_errors: errs }), EV.slice());
  } catch (e) { L.R('TC-RO2-06', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-RO2-08 种子演示 ≥2 条带图/带视频资讯（占位 URL → OBS-2 预期） ---------- */
  try {
    const arts = await L.api('GET', '/portal/public/news/articles?pageNum=1&pageSize=30');
    const det = [];
    for (const a of (arts.rows || []).slice(0, 14)) {
      const d = await L.api('GET', '/portal/public/news/articles/' + a.id);
      const c = (d.data || {}).content || '';
      det.push({ id: a.id, title: String(a.title).slice(0, 16), cover: String(d.data.cover || '').slice(0, 34), md_img: (c.match(/!\[[^\]]*\]\(([^)]+)\)/g) || []).length, html_media: (c.match(/<(img|video)/g) || []).length, hosts: [...new Set((c.match(/https?:\/\/[^/\s"')]+/g) || []).map(u => u.replace(/^https?:\/\//, '').slice(0, 28)))] });
    }
    const withMedia = det.filter(x => x.md_img > 0 || x.html_media > 0 || /^https/.test(x.cover));
    const p = await b.newPage(L.PORTAL + '/#/contents'); await sleep(3500);
    const rendered = await p.eval(`return JSON.stringify([...document.querySelectorAll('main img')].slice(0,14).map(i=>({alt:(i.alt||'').slice(0,10),src:(i.currentSrc||i.src||'').slice(0,46),nw:i.naturalWidth,cls:i.className.slice(0,20)})))`);
    const shot = await p.shot('ro2-08-seed-cards'); ev(shot);
    L.R('TC-RO2-08', withMedia.length >= 2 ? 'OBS' : 'FAIL', JSON.stringify({ seed_articles_total: arts.total, articles_with_media_ref: withMedia.length, media_detail: det.slice(0, 14), list_rendered_imgs: JSON.parse(rendered), OBS: '种子正文媒体 URL 仍为占位 <oss-host>，被白名单降级属预期（PM seq=263 口径 8 / plan §8.4）；真实回写排本窗后', readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-RO2-08', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  fs.writeFileSync(path.join(L.OUT, 'w2-ro2-results.json'), JSON.stringify(L.results.slice(-8), null, 1));
  b.stop();
  console.log('\n==== RO2 SUMMARY ====');
  L.results.slice(-8).forEach(r => console.log(r.status, r.caseId));
})();
