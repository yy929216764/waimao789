'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const { page: ad, hash } = await U.adminLoginUi(b, process.env.QA2_U, process.env.QA2_P);
  console.log('login_hash', hash);
  await U.adminGoto(ad, '#/courses');
  await sleep2(1800);
  const rows = await ad.eval('return JSON.stringify([...document.querySelectorAll("tbody tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,60)))');
  console.log('ROWS', rows);
  const dr = await U.openLessonDrawer(ad, '12', 'qa2-课时链路验证课');
  console.log('DRAWER', JSON.stringify(dr));
  const dlg = await ad.eval('return JSON.stringify([...document.querySelectorAll("[role=dialog]")].map(d=>({cls:d.className.slice(0,50),title:(d.querySelector(".el-drawer__title,.el-dialog__title,[class*=title]")||{}).textContent,hdr:[...d.querySelectorAll("button")].map(x=>x.textContent.trim()).slice(0,6)})))');
  console.log('DIALOGS', dlg);
  const lab = await ad.eval('return JSON.stringify([...document.querySelectorAll("[role=dialog] label")].map(l=>l.textContent.trim()).slice(0,20))');
  console.log('LABELS', lab);
  await ad.shot('dbg-drawer');
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
function sleep2(ms) { return new Promise(r => setTimeout(r, ms)); }
