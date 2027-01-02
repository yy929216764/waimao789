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

/** 打开某课程的「课时管理」抽屉（Element Plus drawer 落 .el-drawer；[role=dialog] 会命中隐藏 overlay，故不用它） */
async function openLessonDrawer(p, courseId, courseName) {
  await adminGoto(p, '#/courses');
  await sleep(1500);
  const clicked = await p.eval(`
    const rows=[...document.querySelectorAll('tbody tr')];
    const row=rows.find(r=>r.textContent.includes(${JSON.stringify(courseName)}));
    if(!row) return 'NO_ROW:'+rows.length;
    const btn=[...row.querySelectorAll('button,a')].find(b=>b.textContent.trim()==='课时');
    if(!btn) return 'NO_BTN:'+row.innerText.slice(0,80);
    btn.click(); return 'OK';`);
  if (clicked !== 'OK') return { ok: false, at: clicked };
  const ok = await p.waitFor('.el-drawer', 10000);
  await sleep(1500);
  const title = await p.eval(`const d=document.querySelector('.el-drawer');return d?((d.querySelector('.el-drawer__title')||{}).textContent||'').trim():''`);
  return { ok: ok && /^课时管理/.test(title), drawerTitle: title, at: 'drawer' };
}

/** 在指定作用域内执行 JS（d 绑定根节点） */
function scope(rootSel) {
  return `const d=[...document.querySelectorAll(${JSON.stringify(rootSel)})].filter(x=>x.offsetParent!==null).pop();if(!d) return 'NO_ROOT:${rootSel}';`;
}
async function inDrawer(p, body) { return p.eval(scope('.el-drawer') + body); }
async function inDialog(p, body) { return p.eval(scope('.el-dialog') + body); }
/** 在作用域内按 label 填值（input/textarea） */
async function fillIn(p, rootSel, label, value) {
  return p.eval(scope(rootSel) + `
    const L=[...d.querySelectorAll('label')].filter(e=>e.textContent.trim().includes(${JSON.stringify(label)})).pop();
    if(!L) return 'NO_LABEL';
    let el=L.parentElement.querySelector('input,textarea')||document.getElementById(L.getAttribute('for')||'x');
    if(!el) return 'NO_INPUT';
    const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement:window.HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype,'value').set.call(el, ${JSON.stringify(String(value))});
    el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));
    return 'OK:'+el.tagName;`);
}
/** 在作用域内按可见文本点击（radio/按钮/选项） */
async function clickIn(p, rootSel, text, { tag } = {}) {
  return p.eval(scope(rootSel) + `
    const els=[...d.querySelectorAll(${JSON.stringify(tag || 'button,label,span,div,a')})];
    const el=els.filter(e=>e.textContent.trim()===${JSON.stringify(text)}||(e.children.length===0&&e.textContent.trim().includes(${JSON.stringify(text)}))).pop();
    if(!el) return 'NOT_FOUND';
    el.scrollIntoView({block:'center'}); el.click(); return 'OK:'+el.tagName+':'+el.textContent.trim().slice(0,20);`);
}
/** 在作用域内找文件输入并注入文件 */
async function fileIn(p, rootSel, ariaLabel, file) {
  const sel = rootSel + ' input[aria-label="' + ariaLabel + '"]';
  return p.setFile(sel, file);
}
/** 确认框（ElMessageBox）点按钮 */
async function clickMessageBox(p, text) {
  return p.eval(`
    const box=[...document.querySelectorAll('.el-message-box')].filter(x=>x.offsetParent!==null).pop();
    if(!box) return 'NO_BOX';
    const b=[...box.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});
    if(!b) return 'NO_BTN:'+ [...box.querySelectorAll('button')].map(x=>x.textContent.trim()).join(',');
    const t=box.innerText.replace(/\\s+/g,' ').trim();
    b.click(); return 'OK::'+t.slice(0,140);`);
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
  const dlg = await p.eval("const ds=[...document.querySelectorAll('.el-dialog')].filter(x=>x.offsetParent!==null);const d=ds[ds.length-1];return d?((d.querySelector('.el-dialog__title')||{}).textContent||'').trim():'NO_VISIBLE_DIALOG'");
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
  const dlg = await p.eval("const ds=[...document.querySelectorAll('.el-dialog')].filter(x=>x.offsetParent!==null);const d=ds[ds.length-1];return d?((d.querySelector('.el-dialog__title')||{}).textContent||'').trim():'NO_VISIBLE_DIALOG'");
  return { ok: !!dlg, dialogTitle: dlg };
}

module.exports = { newBrowser, adminLoginUi, adminGoto, openLessonDrawer, openArticleDialog, openAgentDialog, inDrawer, inDialog, fillIn, clickIn, fileIn, clickMessageBox, scope, sleep };
