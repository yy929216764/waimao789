'use strict';
const L = require('./lib.cjs');
(async () => {
  const b = new L.Browser(); await b.start();
  const ports = [5173, 5174, 5175, 5176, 5177, 5178];
  for (const port of ports) {
    const origin = 'http://192.168.31.114:' + port;
    let alive = 'no';
    try { const r = await fetch(origin + '/', { signal: AbortSignal.timeout(4000) }); alive = r.status; } catch (e) { alive = 'ERR'; }
    if (alive === 'no' || alive === 'ERR') { console.log(port, 'DOWN'); continue; }
    const p = await b.newPage(origin + '/');
    await new Promise(r => setTimeout(r, 2500));
    const info = await p.eval(`
      const t=(document.title||'')+' | '+(document.querySelector('h1')||{}).textContent;
      return (async()=>{
        const out={title:t.trim().slice(0,60)};
        for(const mod of ['/src/api/http.ts','/src/api/mock/index.ts']){
          try{ const m=await import(mod); const o={}; for(const k of ['API_BASE_URL','MOCK_ENABLED','BASE_URL','USE_MOCK']) if(m[k]!==undefined) o[k]=String(m[k]); if(m.isMockEnabled) o.isMockEnabled=String(m.isMockEnabled()); if(Object.keys(o).length) out[mod]=o; }catch(e){}
        }
        return JSON.stringify(out);
      })()`);
    console.log(port, info);
  }
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
