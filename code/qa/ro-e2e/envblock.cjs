'use strict';
// 环境阻断取证：真后端有数据 vs 门户页面数据（mock 证明）+ 后台登录失败取证 + 截图
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');

(async () => {
  const ev = { at: new Date().toISOString(), PORTAL: L.PORTAL, ADMIN: L.ADMIN, API: L.API };

  /* A. 真后端事实 */
  const real = await L.api('GET', '/portal/public/courses?pageNum=1&pageSize=50');
  ev.real_backend = {
    courses_total: real.total,
    courses: (real.rows || []).map(r => r.id + ':' + r.courseName),
    course12: (await L.api('GET', '/portal/public/courses/12')).data ? 'exists(lessons=' + ((await L.api('GET', '/portal/public/courses/12')).data.lessons || []).length + ')' : 'MISSING',
  };
  const ra = await L.api('GET', '/portal/public/news/articles?pageNum=1&pageSize=50');
  ev.real_backend.articles_total = ra.total;
  ev.real_backend.article17 = !!((await L.api('GET', '/portal/public/news/articles/17')).data);

  /* B. 门户页面事实 */
  const b = await U.newBrowser();
  const p1 = await b.newPage(L.PORTAL + '/#/courses');
  await U.sleep(3500);
  ev.portal_page = {
    hash: await p1.eval('return location.hash'),
    card_titles: await p1.eval('return [...document.querySelectorAll("main a, .card, article, li")].map(e=>e.textContent.trim()).filter(t=>/课程|出海|报价|经销|结算|单证|AI 工具/.test(t)).slice(0,14)'),
    xhr: p1.reqs.filter(r => /prod-api|\/api\//.test(r.url)).map(r => ({ u: r.url.slice(0, 90), s: r.status })),
    mock_flag: await p1.eval(`return import('/src/api/http.ts').then(m=>String(m.MOCK_ENABLED))`),
    api_base: await p1.eval(`return import('/src/api/http.ts').then(m=>String(m.API_BASE_URL))`),
  };
  await p1.shot('env-01-portal-courses-mock');
  const p2 = await b.newPage(L.PORTAL + '/#/course/12');
  await U.sleep(3500);
  ev.portal_course12 = {
    text: (await p2.eval('return document.body.innerText')).replace(/\s+/g, ' ').match(/未找到这门课程|课程课时|共 .*课时|该课程已下线或不存在/g),
    lessons_section: await p2.count('section.course-lessons-section'),
    xhr: p2.reqs.filter(r => /prod-api/.test(r.url)).map(r => ({ u: r.url.slice(0, 90), s: r.status })),
  };
  await p2.shot('env-02-portal-course12-not-found');

  /* C. 后台登录失败取证 */
  const p3 = await b.newPage(L.ADMIN + '/#/login');
  await p3.waitFor('input[aria-label="后台账号"]', 15000);
  await p3.fill('input[aria-label="后台账号"]', process.env.QA2_U);
  await p3.fill('input[aria-label="登录密码"]', process.env.QA2_P);
  await p3.eval('const b=[...document.querySelectorAll("button")].find(x=>/登/.test(x.textContent));b.click();return 1');
  await U.sleep(700);
  ev.admin_login = {
    toast: await p3.eval('const n=document.querySelector(".app-toast,.toast,[class*=toast]");return n?n.innerText.trim():null'),
    login_reqs: p3.reqs.filter(r => /\/api\//.test(r.url)).map(r => ({ u: r.url.replace(L.ADMIN, ''), s: r.status, ct: r.ctype })),
    hash: await p3.eval('return location.hash'),
    mock_flag: await p3.eval(`return import('/src/api/mock.ts').then(m=>m.isMockEnabled?String(m.isMockEnabled()):'n/a').catch(()=>'no_mock_module')`),
  };
  await p3.shot('env-03-admin-login-500');
  ev.admin_proxy = {};
  for (const u of ['/api/auth/login', '/api/portal/public/media/policy']) {
    ev.admin_proxy[u] = await p3.eval(`return fetch(${JSON.stringify(u)},{method:'POST',headers:{'content-type':'application/json'}}).then(r=>r.text().then(t=>({s:r.status,b:t.slice(0,60)})))`);
  }
  b.stop();

  fs.writeFileSync(path.join(L.OUT, 'env-block-evidence.json'), JSON.stringify(ev, null, 1));
  console.log(JSON.stringify(ev, null, 1));
})();
