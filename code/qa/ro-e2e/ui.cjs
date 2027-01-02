'use strict';
// 浏览器侧公共流程（登录 / 打开课时抽屉 / 打开文章弹窗 / 智能体编辑弹窗）
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function newBrowser() {
  const b = new L.Browser();
  await b.start();
  return b;
}

async function adminLoginUi(b, user, pass) {
  const p = await b.newPage(L.ADMIN + '/#/login');
  await p.waitFor('input[aria-label="后台账号"]', 15000);
  await p.fill('input[aria-label="后台账号"]', user);
  await p.fill('input[aria-label="登录密码"]', pass);
  await p.click('button', '登 录').catch(() => { });
  let r = await p.click('button', '登');
  if (r === 'NOT_FOUND') r = await p.eval('const b=[...document.querySelectorAll("button")].find(x=>/登\\s*录/.test(x.textContent));if(b){b.click();return "OK"}return "NO_BTN"');
  for (let i = 0; i < 40; i++) { await sleep(400); const h = await p.eval('return location.hash'); if (h && !h.startsWith('#/login')) break; }
  await sleep(1500);
  return { page: p, hash: await p.eval('return location.hash'), title: await p.eval('return (document.querySelector("h1#page-title")||{}).textContent||null') };
}

async function adminGoto(p, hash) {
  await p.eval(`location.hash=${JSON.stringify(hash)}`);
  await sleep(1800);
  return p;
}

/** 打开某课程的「课时管理」抽屉 */
async function openLessonDrawer(p, courseId, courseName) {
  await adminGoto(p, '#/courses');
  await sleep(1200);
  const clicked = await p.eval(`
    const rows=[...document.querySelectorAll('tbody tr')];
    const row=rows.find(r=>r.textContent.includes(${JSON.stringify(courseName)}));
    if(!row) return 'NO_ROW:'+rows.length;
    const btn=[...row.querySelectorAll('button,a')].find(b=>b.textContent.trim()==='课时');
    if(!btn) return 'NO_BTN:'+row.innerText.slice(0,80);
    btn.click(); return 'OK';`);
  if (clicked !== 'OK') return { ok: false, at: clicked };
  const ok = await p.waitFor('[role="dialog"]', 8000);
  await sleep(1200);
  const title = await p.eval(`const d=[...document.querySelectorAll('[role="dialog"]')].pop();return d?(d.querySelector('.el-drawer__title,.el-dialog__title,[class*=title]')||{}).textContent:null:null`);
  return { ok: ok && !!title, drawerTitle: title && title.trim(), at: 'drawer' };
}

/** 打开文章列表第 n 行的编辑弹窗（或直接新增） */
async function openArticleDialog(p, { mode = 'add', keyword } = {}) {
  await adminGoto(p, '#/contents');
  await sleep(1500);
  if (mode === 'add') {
    const r = await p.eval(`const b=[...document.querySelectorAll('button')].find(x=>/新增文章|新 增|新增/.test(x.textContent.trim()));if(!b)return 'NO_ADD';b.click();return 'OK:'+b.textContent.trim()`);
    if (r !== 'OK' && !String(r).startsWith('OK')) return { ok: false, at: r };
    await sleep(1500);
  } else {
    const r = await p.eval(`
      const rows=[...document.querySelectorAll('tbody tr')];
      const row=rows.find(r=>r.textContent.includes(${JSON.stringify(keyword || '')}));
      if(!row) return 'NO_ROW';
      const b=[...row.querySelectorAll('button,a')].find(x=>x.textContent.trim()==='编辑');
      if(!b) return 'NO_EDIT'; b.click(); return 'OK';`);
    if (r !== 'OK') return { ok: false, at: r };
    await sleep(1500);
  }
  const dlg = await p.eval(`const d=[...document.querySelectorAll('[role="dialog"]')].pop();return d?((d.querySelector('.el-dialog__title,.el-drawer__title,[class*=title]')||{}).textContent||'').trim():null`);
  return { ok: !!dlg, dialogTitle: dlg };
}

/** 打开 AI 工具（智能体）编辑弹窗 */
async function openAgentDialog(p, { keyword = '领英' } = {}) {
  await adminGoto(p, '#/items');
  await sleep(1800);
  const r = await p.eval(`
    const rows=[...document.querySelectorAll('tbody tr')];
    const row=rows.find(r=>r.textContent.includes(${JSON.stringify(keyword)}));
    if(!row) return 'NO_ROW:'+rows.length;
    const b=[...row.querySelectorAll('button,a')].find(x=>x.textContent.trim()==='编辑');
    if(!b) return 'NO_EDIT:'+row.innerText.slice(0,60);
    b.click(); return 'OK';`);
  if (r !== 'OK') return { ok: false, at: r };
  for (let i = 0; i < 20; i++) { await sleep(400); const d = await p.count('[role="dialog"]'); if (d > 0) break; }
  await sleep(1200);
  const dlg = await p.eval(`const d=[...document.querySelectorAll('[role="dialog"]')].pop();return d?((d.querySelector('.el-dialog__title,.el-drawer__title,[class*=title]')||{}).textContent||'').trim():null`);
  return { ok: !!dlg, dialogTitle: dlg };
}

module.exports = { newBrowser, adminLoginUi, adminGoto, openLessonDrawer, openArticleDialog, openAgentDialog, sleep };
