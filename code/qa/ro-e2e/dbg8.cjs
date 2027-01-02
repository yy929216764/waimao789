'use strict';
const L = require('./lib.cjs');
(async () => {
  const b = new L.Browser(); await b.start();
  const p = await b.newPage(L.PORTAL + '/#/course/12');
  await new Promise(r => setTimeout(r, 3500));
  const r1 = await p.eval(`return import('/src/api/mock/index.ts').then(m=>JSON.stringify({keys:Object.keys(m),enabled:m.isMockEnabled?m.isMockEnabled():'no_fn'})).catch(e=>'ERR:'+e.message)`);
  console.log('MOCK_MODULE', r1);
  const r2 = await p.eval(`return import('/src/api/http.ts').then(m=>JSON.stringify(Object.keys(m))).catch(e=>'ERR:'+e.message)`);
  console.log('HTTP_MODULE_KEYS', r2);
  const r3 = await p.eval(`return import('/src/api/http.ts').then(m=>{const o={};for(const k of Object.keys(m)){try{o[k]=typeof m[k]==='function'?'fn':String(m[k]).slice(0,120)}catch(e){}}return JSON.stringify(o)}).catch(e=>'ERR:'+e.message)`);
  console.log('HTTP_EXPORTS', r3);
  // 直接从页面上下文打真实接口，看 SPA 侧是否可用
  const r4 = await p.eval(`return fetch('/api/portal/public/courses/12',{headers:{accept:'application/json'}}).then(r=>r.text().then(t=>JSON.stringify({s:r.status,ct:r.headers.get('content-type'),b:t.slice(0,120)})))`);
  console.log('FETCH_/api/portal/public/courses/12', r4);
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
