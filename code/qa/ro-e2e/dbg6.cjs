'use strict';
const L = require('./lib.cjs');
const U = require('./ui.cjs');
(async () => {
  const b = await U.newBrowser();
  const p = await b.newPage(L.PORTAL + '/#/course/12');
  await U.sleep(4000);
  console.log('ALL_REQS', JSON.stringify(p.reqs.filter(r => !/\.(js|css|map|svg|woff2?|png|ico)/.test(r.url)).map(r => ({ m: r.method, u: r.url.slice(0, 110), s: r.status })), null, 1));
  console.log('lessons_section', await p.count('section.course-lessons-section'), 'items', await p.count('.lesson-list button.lesson-item'), 'viewer', await p.count('section.lesson-viewer'));
  console.log('h1', await p.eval('return (document.querySelector("h1")||{}).textContent'));
  console.log('body_snip', (await p.eval('return document.body.innerText')).replace(/\s+/g, ' ').slice(0, 300));
  await p.shot('dbg-portal-course12');
  b.stop();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
