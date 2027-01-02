'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.ADMIN + '/#/login');
  await p.waitFor('input[aria-label="后台账号"]', 15000);
  await p.fill('input[aria-label="后台账号"]', process.env.QA2_U);
  await p.fill('input[aria-label="登录密码"]', process.env.QA2_P);
  await U.sleep(800);
  const probe = await p.eval(`
    const f=document.querySelector('form');
    let c=f.__vueParentComponent, hops=0, ss=null;
    while(c&&hops<10){ if(c.setupState && ('form' in c.setupState)){ ss=c.setupState; break;} c=c.parent; hops++; }
    if(!ss) return JSON.stringify({found:false});
    return JSON.stringify({found:true,hops,form:Object.assign({},ss.form),keys:Object.keys(ss),hasFormRef:!!ss.formRef,loading:String(ss.loading&&ss.loading.value)});
  `);
  console.log('PROBE', probe);
  // 直接调用组件方法 onSubmit
  const direct = await p.eval(`
    const f=document.querySelector('form');
    let c=f.__vueParentComponent, hops=0, ss=null;
    while(c&&hops<10){ if(c.setupState && ('onSubmit' in c.setupState)){ ss=c.setupState; break;} c=c.parent; hops++; }
    if(!ss) return 'NO.onSubmit';
    try{ ss.onSubmit(); return 'CALLED'; }catch(e){ return 'THROW:'+e.message; }
  `);
  console.log('DIRECT', direct);
  await U.sleep(5000);
  console.log('hash', await p.eval('return location.hash'), 'reqs', JSON.stringify(p.reqs.filter(r => /api|login/.test(r.url)).map(r => r.url)));
  console.log('LS', await p.eval('return Object.keys(localStorage).join(",")'));
  console.log('BODY', (await p.eval('return document.body.innerText')).replace(/\s+/g, ' ').slice(0, 220));
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
