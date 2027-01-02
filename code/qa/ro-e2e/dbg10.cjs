'use strict';
const L = require('./lib.cjs');
(async () => {
  const b = new L.Browser(); await b.start();
  const probe = async (origin, paths) => {
    const p = await b.newPage(origin + '/');
    await new Promise(r => setTimeout(r, 1200));
    const out = {};
    for (const path of paths) {
      out[path] = await p.eval(`return fetch(${JSON.stringify(path)},{headers:{accept:'application/json'}}).then(async r=>r.text().then(t=>({s:r.status,ct:r.headers.get('content-type'),b:t.slice(0,90)}))).catch(e=>({err:e.message}))`);
    }
    console.log(origin, JSON.stringify(out, null, 1));
  };
  await probe(L.PORTAL, ['/prod-api/portal/public/courses/12', '/prod-api/auth/code', '/prod-api/portal/public/media/policy']);
  await probe(L.ADMIN, ['/api/portal/public/media/policy', '/api/auth/code', '/api/system/dict/data/type/portal_agent_access_mode']);
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
