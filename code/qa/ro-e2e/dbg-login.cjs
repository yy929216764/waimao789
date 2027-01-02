'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;

(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.ADMIN + '/#/login');
  await p.waitFor('input[aria-label="后台账号"]', 15000);
  console.log('inputs', await p.eval('return [...document.querySelectorAll("input")].map(i=>({al:i.getAttribute("aria-label"),ph:i.placeholder,type:i.type}))'));
  console.log('buttons', await p.eval('return [...document.querySelectorAll("button")].map(x=>x.textContent.trim())'));
  await p.fill('input[aria-label="后台账号"]', process.env.QA2_U);
  await p.fill('input[aria-label="登录密码"]', process.env.QA2_P);
  console.log('after_fill', await p.eval('return [...document.querySelectorAll("input")].map(i=>i.getAttribute("aria-label")+"="+ (i.value?i.value.length+"ch":"EMPTY"))'));
  const c = await p.eval('const b=[...document.querySelectorAll("button")].find(x=>/登\\s*录/.test(x.textContent));if(b){b.click();return "CLICKED:"+b.textContent.trim()+" type="+b.getAttribute("type")}return "NO_BTN"');
  console.log('click', c);
  await sleep(4000);
  console.log('reqs', p.reqs.filter(r => !/\.(js|css|png|svg|woff)/.test(r.url)).map(r => r.url.replace(/^http:\/\/192.168.31.114:5178/, 'ADMIN')));
  console.log('hash', await p.eval('return location.hash'));
  console.log('errs', await p.eval('return [...document.querySelectorAll(".el-form-item__error,.el-message,[role=alert]")].map(e=>e.textContent.trim())'));
  await p.shot('debug-login');
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
