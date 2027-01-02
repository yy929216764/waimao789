'use strict';
// 预检：三端可达 + admin 登录态 + 内容域行数快照(G7) + qa2- 门户账号 + 低权限后台账号(TC-ROSEC-05)
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

(async () => {
  const out = {};
  out.startedAt = new Date().toISOString();
  const { api, adminLogin, portalRegister, portalLogin, makeFixtures, OUT, PORTAL, ADMIN, API, CLIENT_ID, PREFIX } = L;

  // 1. admin token
  const lg = await adminLogin(process.env.QA2_U, process.env.QA2_P);
  out.adminLogin = { code: lg.code, msg: lg.msg, has_token: !!lg.token };
  if (!lg.token) { fs.writeFileSync(path.join(OUT, 'preflight.json'), JSON.stringify(out, null, 1)); console.log('ADMIN LOGIN FAIL'); process.exit(2); }
  const T = lg.token;
  L.secret('admin_token', T);

  // 2. 内容域行数快照（G7.2 前置）——用后台列表 total 作可观测量
  const snap = {};
  const courseList = await api('GET', '/portal/admin/course/list?pageNum=1&pageSize=200', { token: T });
  snap.courses_admin_total = courseList.total !== undefined ? courseList.total : (courseList.data && courseList.data.total);
  snap.courses_rows = (courseList.rows || []).map(r => ({ id: r.id, name: r.courseName, status: r.status, lessonCount: r.lessonCount }));
  const artList = await api('GET', '/portal/admin/news/article/list?pageNum=1&pageSize=200', { token: T });
  snap.articles_admin_total = artList.total;
  snap.articles_rows = (artList.rows || []).map(r => ({ id: r.id, title: (r.title || '').slice(0, 20), status: r.status }));
  const agList = await api('GET', '/portal/admin/agent/list?pageNum=1&pageSize=300', { token: T });
  snap.agents_admin_total = agList.total;
  snap.lessonCounts = {};
  for (const c of (courseList.rows || []).slice(0, 20)) {
    const ll = await api('GET', `/portal/admin/course/${c.id}/lesson/list`, { token: T });
    snap.lessonCounts[c.id] = (ll.data || []).length;
  }
  const inv = await api('GET', '/portal/admin/invocation/list?pageNum=1&pageSize=1', { token: T });
  snap.invocations_total = inv.total;
  const usr = await api('GET', '/portal/admin/user/portal/list?pageNum=1&pageSize=1', { token: T });
  snap.portal_users_total = usr.total;
  out.snapshot = snap;

  // 3. 媒体策略 + OSS 配置（零回显：只记字段名与形态，不记值）
  const pol = await api('GET', '/portal/public/media/policy');
  out.policy = { code: pol.code, keys: pol.data ? Object.keys(pol.data) : null, data: pol.data };
  const oss = await api('GET', '/resource/oss/config/list?pageNum=1&pageSize=10', { token: T });
  out.oss_config = {
    code: oss.code, total: oss.total,
    rows: (oss.rows || []).map(r => ({ ossConfigId: r.ossConfigId, configKey: r.configKey, bucketName: r.bucketName, prefix: r.prefix, endpoint: r.endpoint, accessPolicy: r.accessPolicy, domain: r.domain, accessKey_shape: shape(r.accessKey), secretKey_shape: shape(r.secretKey), remark: r.remark })),
  };

  // 4. 20010 种子态（G7/V3.160 基线）
  const ag = await api('GET', '/portal/admin/agent/20010', { token: T });
  out.agent20010 = ag.data;
  out.agent20010_fields = await api('GET', '/portal/admin/agent/20010/fields', { token: T });

  // 5. 门户 qa2- 账号
  const email = PREFIX + 'e2e-01@eztravia.com';
  // 口令＝算法派生（种子只来自本机环境变量，仓库/文档/消息里不出现任何口令）
  const mkPw = (s) => require('crypto').createHash('sha256').update((process.env.QA2_PW_SEED || 'no-seed') + '|' + s).digest('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) + 'aA1!';
  const pw = mkPw(email);
  const reg = await portalRegister(email, pw);
  out.portal_register = { code: reg.code, msg: reg.msg };
  const li = await portalLogin(email, pw);
  out.portal_login = { code: li.code, msg: li.msg, has_token: !!li.token };
  if (li.token) L.secret('portal_token', li.token);
  L.secret('portal_acct.json', { email, pw });

  // 6. 低权限后台账号（角色=auditor，无 portal:course:edit / portal:article:edit）
  const roles = await api('GET', '/system/role/list?pageNum=1&pageSize=50', { token: T });
  out.roles = (roles.rows || []).map(r => ({ roleId: r.roleId, roleKey: r.roleKey, roleName: r.roleName, dataScope: r.dataScope, status: r.status }));
  const lpUser = 'qa2-lowpriv';
  const lpPass = mkPw(lpUser);
  const exists = await api('GET', '/system/user/list?pageNum=1&pageSize=5&userName=' + lpUser, { token: T });
  out.lowpriv_pre = { total: exists.total };
  const targetRole = (roles.rows || []).find(r => r.roleKey === 'auditor') || (roles.rows || []).find(r => r.roleKey === 'service_agent') || (roles.rows || []).find(r => !r.superAdmin && r.roleKey !== 'superadmin');
  const add = await api('POST', '/system/user', {
    token: T,
    body: { userName: lpUser, nickName: 'QA2低权限', password: lpPass, deptId: 103, status: '0', roleIds: [targetRole.roleId], postIds: [] },
  });
  out.lowpriv_add = { code: add.code, msg: add.msg, role: targetRole.roleKey };
  const lpLogin = await adminLogin(lpUser, lpPass);
  out.lowpriv_login = { code: lpLogin.code, msg: lpLogin.msg, has_token: !!lpLogin.token };
  if (lpLogin.token) {
    L.secret('lowpriv_token', lpLogin.token); L.secret('lowpriv_acct.json', { userName: lpUser, password: lpPass, roleId: targetRole.roleId, roleKey: targetRole.roleKey });
    const gi = await api('GET', '/system/user/getInfo', { token: lpLogin.token });
    out.lowpriv_perms = { roles: gi.data && gi.data.roles, hasCourseEdit: !!(gi.data && gi.data.permissions && gi.data.permissions.includes('portal:course:edit')), hasArticleEdit: !!(gi.data && gi.data.permissions && gi.data.permissions.includes('portal:article:edit')), permCount: gi.data && gi.data.permissions && gi.data.permissions.length, isSuper: !!(gi.data && gi.data.user && gi.data.user.admin) };
  }
  out.fixtures = (() => { const f = makeFixtures(); const o = {}; for (const k of Object.keys(f)) o[k] = { size: fs.statSync(f[k]).size }; return o; })();
  out.targets = { PORTAL, ADMIN, API, head_sha: process.env.QA2_SHA || 'unknown' };

  function shape(v) { if (v === null || v === undefined) return 'null'; const s = String(v); if (/^LTAI/i.test(s)) return 'LTAI***(len' + s.length + ')'; if (/\*/.test(s)) return 'masked:' + s; return 'len' + s.length + '_nonstd'; }
  fs.writeFileSync(path.join(OUT, 'preflight.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ admin: out.adminLogin, snap: { courses: snap.courses_admin_total, articles: snap.articles_admin_total, agents: snap.agents_admin_total, inv: snap.invocations_total, users: snap.portal_users_total, lessons: snap.lessonCounts }, policy_keys: out.policy.keys, oss: out.oss_config.rows, a20010: pick(out.agent20010), portal: out.portal_login, lowpriv: out.lowpriv_add && out.lowpriv_perms, fx: Object.keys(out.fixtures).length }, null, 1));
  function pick(o) { if (!o) return null; const k = ['id', 'agentId', 'slug', 'agentName', 'accessMode', 'platformAppCode', 'timeoutSeconds', 'providerCode', 'providerId', 'modelId', 'modelCode', 'status', 'publishStatus', 'outputFormat', 'pointsPerCall']; const r = {}; for (const x of k) if (o[x] !== undefined) r[x] = o[x]; r.__keys = Object.keys(o); return r; }
})();
