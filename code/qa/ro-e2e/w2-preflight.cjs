'use strict';
// 第 2 窗强制前置：靶运行态实证（5185/5188）＋缓存新鲜度预检＋G7 开窗行数快照＋后台 UI 真登录
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');

(async () => {
  const out = { at: new Date().toISOString(), PORTAL: L.PORTAL, ADMIN: L.ADMIN, API: L.API, head: process.env.QA2_SHA };

  /* 0a. 直连后端的列表读数（新鲜度基线） */
  const direct = await L.api('GET', '/portal/public/courses?pageNum=1&pageSize=50');
  out.direct_courses = (direct.rows || []).map(r => r.id + '→' + r.lessonCount).join(' ');
  out.direct_total = direct.total;
  const d3 = await L.api('GET', '/portal/public/courses/3');
  out.direct_course3 = { lessonCount: d3.data && d3.data.lessonCount, lessons: ((d3.data || {}).lessons || []).length };

  /* 0b. 经 5185 代理的同端点读数（应逐值同） */
  const b = await U.newBrowser();
  const pp = await b.newPage(L.PORTAL + '/');
  await U.sleep(1500);
  out.portal_runtime = {
    MOCK_ENABLED: await pp.eval(`return import('/src/api/http.ts').then(m=>String(m.MOCK_ENABLED))`),
    API_BASE_URL: await pp.eval(`return import('/src/api/http.ts').then(m=>String(m.API_BASE_URL))`),
    via_proxy: await pp.eval(`return fetch('/prod-api/portal/public/courses?pageNum=1&pageSize=50').then(r=>r.json()).then(j=>JSON.stringify({http:200,code:j.code,total:j.total,lc:(j.rows||[]).map(x=>x.id+String(x.lessonCount)).join(',')})).catch(e=>'ERR:'+e.message)`),
  };
  out.portal_course_page_12 = await (async () => {
    const p2 = await b.newPage(L.PORTAL + '/#/course/12');
    await U.sleep(3500);
    return {
      lessons_section: await p2.count('section.course-lessons-section'),
      lesson_items: await p2.count('.lesson-list button.lesson-item'),
      viewer: await p2.count('section.lesson-viewer'),
      xhr: p2.reqs.filter(r => /prod-api\/portal\/public\/courses/.test(r.url)).map(r => r.url.replace(L.PORTAL, '') + ' ' + r.status),
    };
  })();

  /* 0c. 5188 运行态 + 真登录 */
  const ap = await b.newPage(L.ADMIN + '/#/login');
  await ap.waitFor('input[aria-label="后台账号"]', 20000);
  out.admin_runtime = {
    isMockEnabled: await ap.eval(`return import('/src/api/mock.ts').then(m=>String(m.isMockEnabled())).catch(e=>'ERR:'+e.message)`),
    policy_via_proxy: await ap.eval(`return fetch('/api/portal/public/media/policy').then(r=>r.text().then(t=>JSON.stringify({s:r.status,head:t.slice(0,70)})))`),
  };
  await ap.fill('input[aria-label="后台账号"]', process.env.QA2_U);
  await ap.fill('input[aria-label="登录密码"]', process.env.QA2_P);
  await ap.eval('const b=[...document.querySelectorAll("button")].find(x=>/登/.test(x.textContent));b.click();return 1');
  for (let i = 0; i < 40; i++) { await U.sleep(400); const h = await ap.eval('return location.hash'); if (h && !h.startsWith('#/login')) break; }
  await U.sleep(2000);
  out.admin_ui_login = {
    hash: await ap.eval('return location.hash'),
    h1: await ap.eval('return (document.querySelector("h1#page-title")||document.querySelector("h1")||{}).textContent'),
    ls_keys: await ap.eval('return Object.keys(localStorage).join(",")'),
    menu: await ap.eval('return [...document.querySelectorAll("aside a,nav a,.el-menu-item,[class*=menu-item]")].map(e=>e.textContent.trim()).filter(Boolean).slice(0,30)'),
    login_xhr: ap.reqs.filter(r => /\/api\/auth\/login/.test(r.url)).map(r => r.status + ' ' + r.url.replace(L.ADMIN, '')),
    console_err: ap.console.filter(c => c.startsWith('error')).length,
  };
  await ap.shot('w2-00-admin-logged-in');
  b.stop();

  /* 1. G7 内容域行数快照（后台面 total）——6039 已重启，token 重登 */
  const lg = await L.adminLogin(process.env.QA2_U, process.env.QA2_P);
  if (!lg.token) { console.log('ADMIN API LOGIN FAIL', lg.code, lg.msg); process.exit(2); }
  const T = lg.token; L.secret('admin_token', T);
  const snap = {};
  snap.courses = (await L.api('GET', '/portal/admin/course/list?pageNum=1&pageSize=100', { token: T })).total;
  snap.articles = (await L.api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=100', { token: T })).total;
  snap.agents = (await L.api('GET', '/portal/admin/agent/list?pageNum=1&pageSize=300', { token: T })).total;
  snap.invocations = (await L.api('GET', '/portal/admin/invocation/list?pageNum=1&pageSize=1', { token: T })).total;
  snap.portal_users = (await L.api('GET', '/portal/admin/user/portal/list?pageNum=1&pageSize=1', { token: T })).total;
  const cl = await L.api('GET', '/portal/admin/course/list?pageNum=1&pageSize=100', { token: T });
  snap.admin_lessonCounts = (cl.rows || []).map(r => r.id + '→' + r.lessonCount).join(' ');
  snap.seed_lesson_rows = {};
  for (const c of (cl.rows || []).slice(0, 10)) {
    const ll = await L.api('GET', `/portal/admin/course/${c.id}/lesson/list`, { token: T });
    snap.seed_lesson_rows[c.id] = (ll.data || []).length;
  }
  const oss = await L.api('GET', '/resource/oss/config/list?pageNum=1&pageSize=10', { token: T });
  snap.oss_rows = oss.total;
  snap.models_chat = (await L.api('GET', '/system/chat/model/list?pageNum=1&pageSize=1', { token: T })).total;
  out.snapshot = snap;

  /* 2. 20010 现态（应为种子态） */
  const ag = await L.api('GET', '/portal/admin/agent/20010', { token: T });
  out.agent20010_now = { accessMode: ag.data.accessMode, timeoutSeconds: ag.data.timeoutSeconds, platformAppCode: ag.data.platformAppCode === undefined ? 'ABSENT(NULL)' : ag.data.platformAppCode, slug: ag.data.slug, fields: (ag.data.fields || []).length, modelId: ag.data.modelId, providerCode: ag.data.providerCode, pointsPerCall: ag.data.pointsPerCall, outputFormat: ag.data.outputFormat };

  fs.writeFileSync(path.join(L.OUT, 'w2-preflight.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.log('FATAL', String(e).slice(0, 400)); process.exit(1); });
