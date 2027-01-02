'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.ADMIN + '/#/login');
  await p.waitFor('input[aria-label="后台账号"]', 15000);
  await p.fill('input[aria-label="后台账号"]', process.env.QA2_U);
  await p.fill('input[aria-label="登录密码"]', process.env.QA2_P);
  await U.sleep(400);
  const before = p.reqs.length;
  await p.eval(`
    const f=document.querySelector('form');
    let c=f.__vueParentComponent, ss=null;
    for(let i=0;i<10&&c;i++){ if(c.setupState&&('onSubmit' in c.setupState)){ss=c.setupState;break;} c=c.parent; }
    window.__v=ss; ss.onSubmit();
    return 1;`);
  for (let i = 0; i < 20; i++) {
    await U.sleep(250);
    const t = await p.eval('const n=document.querySelector(".toast,[class*=toast],[role=status],[role=alert]");return n?n.className+" :: "+n.innerText.slice(0,120):null');
    if (t) { console.log('TOAST@' + (i * 250) + 'ms', t); break; }
  }
  console.log('new_reqs', JSON.stringify(p.reqs.slice(before).map(r => r.url).filter(u => !/assets|\.js|\.css|\.svg|woff/.test(u))));
  const vr = await p.eval(`return window.__v.formRef.value.validate().then(ok=>'VALID_'+ok).catch(e=>'REJECT:'+JSON.stringify(Object.keys(e||{})))`);
  console.log('validate', vr);
  console.log('errs_now', await p.eval('return [...document.querySelectorAll(".el-form-item__error")].map(e=>e.textContent)'));
  console.log('mock_flag', await p.eval('return JSON.stringify({ls:Object.keys(localStorage)})'));
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
