'use strict';
// 台架冒烟：Chrome CDP 可用性 + 后台 UI 真实登录 + 首屏截图
const L = require('./lib.cjs');
const U = require('./ui.cjs');

(async () => {
  const b = await U.newBrowser();
  try {
    const r = await U.adminLoginUi(b, process.env.QA2_U, process.env.QA2_P);
    const shot = await r.page.shot('smoke-admin-after-login');
    const nav = await r.page.eval('return [...document.querySelectorAll("aside a,nav a,.el-menu-item")].map(e=>e.textContent.trim()).filter(Boolean).slice(0,40)');
    console.log(JSON.stringify({ hash: r.hash, h1: r.title, shot, nav, console: r.page.console.slice(0, 5), ua: await r.page.eval('return navigator.userAgent') }, null, 1));
  } catch (e) {
    console.log('SMOKE ERR', String(e).slice(0, 400));
  } finally { b.stop(); }
})();
