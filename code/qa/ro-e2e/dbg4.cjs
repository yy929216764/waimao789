'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.ADMIN + '/#/login');
  await p.waitFor('input[aria-label="后台账号"]', 15000);
  const direct = await p.eval(`
    return fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json','clientid':${JSON.stringify(L.CLIENT_ID)}},body:JSON.stringify({tenantId:'000000',username:${JSON.stringify(process.env.QA2_U)},password:${JSON.stringify(process.env.QA2_P)},clientId:${JSON.stringify(L.CLIENT_ID)},grantType:'password'})})
      .then(r=>r.text().then(t=>JSON.stringify({status:r.status,body:t.slice(0,180)}))).catch(e=>'FETCH_ERR:'+e.message);`);
  console.log('PROXY_/api/auth/login =>', direct);
  const root = await p.eval(`return fetch('/api/portal/public/media/policy').then(r=>r.text().then(t=>JSON.stringify({status:r.status,body:t.slice(0,120)}))).catch(e=>'ERR:'+e.message)`);
  console.log('PROXY_/api/portal/public/media/policy =>', root);
  console.log('origin', await p.eval('return location.origin'));
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
