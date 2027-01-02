'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.PORTAL + '/#/courses');
  await U.sleep(2500);
  const a = await p.eval(`return fetch('/api/portal/public/courses?pageNum=1&pageSize=5').then(r=>r.text().then(t=>JSON.stringify({status:r.status,body:t.slice(0,110)}))).catch(e=>'ERR:'+e.message)`);
  console.log('PORTAL_PROXY /api/portal/public/courses =>', a);
  const c = await p.eval('return (document.querySelectorAll(".course-card, [class*=course-card], main a").length)');
  console.log('cards_rendered', c, 'hash', await p.eval('return location.hash'), 'h1', await p.eval('return (document.querySelector("h1")||{}).textContent'));
  console.log('api_reqs_seen', JSON.stringify(p.reqs.filter(r => /\/api\//.test(r.url)).map(r => ({ u: r.url.replace(L.PORTAL, ''), s: r.status }))));
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
