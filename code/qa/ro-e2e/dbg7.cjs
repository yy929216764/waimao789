'use strict';
const L = require('./lib.cjs');
(async () => {
  const b = new L.Browser();
  await b.start();
  const p = await b.newPage(L.PORTAL + '/#/course/12');
  await new Promise(r => setTimeout(r, 5000));
  console.log('total_events', b.events.length);
  console.log('methods', JSON.stringify([...new Set(b.events.map(e => e.method))]));
  console.log('page_reqs', p.reqs.length, 'sess', p.s);
  console.log('event_sess_sample', JSON.stringify(b.events.slice(0, 6).map(e => ({ m: e.method, s: e.sessionId ? e.sessionId.slice(0, 6) : null }))));
  const perf = await p.eval('return JSON.stringify(performance.getEntriesByType("resource").map(e=>e.name).filter(u=>!/\\.(js|css|png|svg|woff)/.test(u)).slice(0,20))');
  console.log('PERF_REQS', perf);
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
