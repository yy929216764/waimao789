'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const { page: ad } = await U.adminLoginUi(b, process.env.QA2_U, process.env.QA2_P);
  await U.adminGoto(ad, '#/courses');
  await new Promise(r => setTimeout(r, 2000));
  console.log('COURSE_ROW_BUTTONS', await ad.eval(`
    const rows=[...document.querySelectorAll('tbody tr')];
    const row=rows.find(r=>r.textContent.includes('qa2-课时链路验证课'));
    return JSON.stringify({found:!!row,btns:row?[...row.querySelectorAll('button,a')].map(x=>x.textContent.trim()+'|'+x.className.slice(0,26)+'|dis='+x.disabled):null,cells:row?[...row.querySelectorAll('td')].map(t=>t.innerText.replace(/\\s+/g,' ').slice(0,24)):null})`));
  const dr = await U.openLessonDrawer(ad, '12', 'qa2-课时链路验证课');
  console.log('DRAWER', JSON.stringify(dr));
  console.log('OVERLAYS', await ad.eval('return JSON.stringify([...document.querySelectorAll(".el-overlay,.el-drawer,.el-dialog,.el-message-box")].map(e=>({c:e.className.slice(0,40),vis:getComputedStyle(e).display,title:(e.querySelector(".el-drawer__title,.el-dialog__title,.el-message-box__title")||{}).textContent})))'));
  console.log('LESSON_ROWS', await ad.eval(`const d=document.querySelector('.el-drawer');return d?JSON.stringify([...d.querySelectorAll('tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,50))):'NO_DRAWER'`));
  console.log('COUNT_TEXT', await ad.eval(`const d=document.querySelector('.el-drawer');return d?([...d.querySelectorAll('span')].map(s=>s.textContent.trim()).find(t=>/^共 \\d+ 个有效课时/.test(t))):null`));
  /* 删除确认框形态 */
  const delClick = await ad.eval(`const d=document.querySelector('.el-drawer');const rows=[...d.querySelectorAll('tbody tr')];const row=rows.find(r=>r.textContent.includes('待删'));if(!row)return 'NO_ROW';const b=[...row.querySelectorAll('button')].find(x=>x.textContent.trim()==='删除');b.click();return 'CLICKED'`);
  console.log('DEL_CLICK', delClick);
  await new Promise(r => setTimeout(r, 1800));
  console.log('AFTER_DEL_OVERLAYS', await ad.eval('return JSON.stringify([...document.querySelectorAll(".el-overlay,.el-message-box,.el-dialog,.el-popconfirm,.el-popper")].map(e=>({c:e.className.slice(0,34),txt:e.innerText.replace(/\\s+/g," ").slice(0,90),btns:[...e.querySelectorAll("button")].map(x=>x.textContent.trim())})).filter(x=>x.txt||x.btns.length))'));
  await ad.shot('dbg-del-confirm');
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
