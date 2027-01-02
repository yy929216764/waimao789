// 复验小窗（R-QA1-reverify，6039@559ca32 fix2＋OSS 注入）：EVICT-01/FIELDSWIPE-01 关闭判定＋OSS 探针解 BLOCK
// 前缀 RO3-；本窗零真调（F14 已兑现，22/500 封账）。
'use strict';
const { spawnSync } = require('child_process');
const http = require('../lib/http');
const { cfg } = require('../lib/config');
const { test, live, gate, assert, eq, blocked } = require('../lib/testkit');
const domain = require('../lib/domain');

const MYSQL = 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe';
function dbq(sql) {
  const r = spawnSync(MYSQL, ['--default-character-set=utf8mb4', '-h', cfg.db.host, '-u', cfg.db.user, '-D', cfg.db.database, '-N', '-B', '-e', sql], {
    env: Object.assign({}, process.env, { MYSQL_PWD: cfg.db.password }), encoding: 'utf8', timeout: 30000,
  });
  if (r.status !== 0) throw new Error(`DB 查询失败: ${(r.stderr || '').split('\n')[0]}`);
  return (r.stdout || '').replace(/\r/g, '').split('\n');
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secretScan = (s) => /LTAI[A-Za-z0-9]{8,}|sk-[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{20,}/.test(String(s).replace(/Bearer\s+<[^>]*>/g, ''));
let _admin = null;
async function adm() {
  if (_admin) return _admin;
  const r = await domain.adminLogin();
  assert(r && r.r && r.r.code === 200, `后台登录失败: ${r && r.redacted}`);
  _admin = { token: r.r.data.access_token || r.r.data.token, cid: cfg.admin.clientId };
  return _admin;
}
async function areq(method, path, opts = {}) {
  const a = await adm();
  return http.call(method, path, Object.assign({ clientid: a.cid }, opts, { token: a.token }));
}
async function lowToken() {
  if (!process.env.QA1_LOW_USER) return null;
  const r = await domain.loginAs(process.env.QA1_LOW_USER, process.env.QA1_LOW_PASS, cfg.admin.clientId, '000000');
  return r && r.token;
}
async function opsToken() {
  if (!process.env.QA1_OPS_USER) return null;
  const r = await domain.loginAs(process.env.QA1_OPS_USER, process.env.QA1_OPS_PASS, cfg.admin.clientId, '000000');
  return r && r.token;
}
let _policy = null;
async function policy() {
  if (!_policy) {
    const r = await http.get('/portal/public/media/policy');
    assert(r.http === 200 && r.r && r.r.code === 200, `policy 拉取失败: ${r.redacted}`);
    _policy = r.r.data;
  }
  return _policy;
}
const APPID = '2f443439df1c4c4ca07d2ae322b13a2a';
const QM = '2110000000000000001';
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const _ossIds = [];
async function upload(token, bizType, filename, buf, ctype) {
  const fd = new FormData();
  if (bizType !== null) fd.append('bizType', bizType);
  if (buf !== null) fd.append('file', new Blob([buf], { type: ctype || 'application/octet-stream' }), filename);
  const a = await adm();
  const res = await fetch(cfg.baseUrl + '/portal/admin/media/upload', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, clientid: a.cid }, body: fd,
  });
  const text = await res.text();
  let r = null; try { r = JSON.parse(text); } catch (e) { /* ignore */ }
  return { http: res.status, r, text };
}
async function setCfg(key, val, note) {
  const list = await areq('GET', `/system/config/list?configKey=${key}&pageNum=1&pageSize=5`);
  const row = (list.r.rows || []).find((x) => x.configKey === key);
  assert(row, `参数行缺失 ${key}`);
  await sleep(3300);
  const put = await areq('PUT', '/system/config', { body: Object.assign({}, row, { configValue: val }) });
  const ok = put.r && put.r.code === 200;
  const now = dbq(`select concat('v=',ifnull(config_value,'NULL')) from sys_config where config_key='${key}'`)[0];
  if (ok) assert(now === `v=${val}`, `${note}：保存后库值不符: ${now}`);
  return { ok, msg: (put.r && put.r.msg) || '', orig: row.configValue };
}
async function agentDetail() {
  const r = await areq('GET', '/portal/admin/agent/20010');
  eq(r.r && r.r.code, 200, `detail: ${r.redacted}`);
  return r.r.data;
}
function agentBody(d, mut) {
  return Object.assign({
    id: '20010', agentName: d.agentName, slug: d.slug, categoryCode: d.categoryCode,
    modelId: d.modelId != null ? String(d.modelId) : QM, providerCode: d.providerCode || 'qianwen',
    platformAppCode: d.platformAppCode || '', accessMode: d.accessMode || '0', timeoutSeconds: d.timeoutSeconds || 120,
    systemPrompt: d.systemPrompt || '', pointsPerCall: d.pointsPerCall, quotaType: d.quotaType, quotaCount: d.quotaCount,
    publishStatus: d.publishStatus, outputFormat: d.outputFormat,
  }, mut);
}
const fieldRows = () => dbq("select concat(field_key,'/',field_label,'/',ifnull(required,'-'),'/',del_flag) from portal_agent_field where agent_id=20010").filter((x) => x !== '');
async function fieldsPut(body, label) {
  await sleep(3600);
  let f = await areq('PUT', '/portal/admin/agent/20010/fields', { body });
  if (!(f.r && f.r.code === 200)) { await sleep(4000); f = await areq('PUT', '/portal/admin/agent/20010/fields', { body }); }
  eq(f.r && f.r.code, 200, `${label}: ${f.redacted}`);
  return f;
}

// ---------- 门禁 ----------
gate('RO3-G01', '环境基线：登录/policy 200/ossHosts=R-08 域形=DB domain', 'V3.173 · R-08', async () => {
  const p = await policy();
  const dom = dbq("select concat(ifnull(domain,'-'),'|',ifnull(bucket_name,'-')) from sys_oss_config where status='0'");
  assert(dom.length >= 1, `sys_oss_config 未见启用行（只读列权受限则报）: ${dom}`);
  const host = (p.ossHosts || [])[0] || '';
  eq(host, 'super-trade-fat.oss-cn-beijing.aliyuncs.com', 'policy.ossHosts=R-08 bucket 子域');
  assert(dom.some((x) => x.split('|')[0] === host), `sys_oss_config.domain(${dom.join(',')}) 与 policy.ossHosts(${host}) 同值`);
  const l = await areq('GET', '/system/config/list?configKey=portal.media&pageNum=1&pageSize=10');
  eq(l.r && l.r.code, 200, 'config list 200');
});

// ---------- ① EVICT-01 关闭判定 ----------
test('RO3-V01', 'maxSizeMb 5→8 policy 即时＋上传层同刻一致→复位即拒', '01 §11.6 · EVICT-01', async () => {
  const o = await setCfg('portal.media.image.maxSizeMb', '8', 'V01改8');
  _policy = null;
  const p = await policy();
  eq(Number(p.image.maxSizeMb), 8, '保存→公开 policy 即时=8');
  const a = await adm();
  const up = await upload(a.token, 'course', 'qa1rv-v01.png', Buffer.alloc(6 * 1024 * 1024, 1), 'image/png');
  if (up.r && up.r.code === 200 && up.r.data && up.r.data.ossId) _ossIds.push(String(up.r.data.ossId));
  eq(up.r && up.r.code, 200, `8 档下 6MB 应过限入 OSS: ${up.text.slice(0, 160)}`);
  await setCfg('portal.media.image.maxSizeMb', o.orig, 'V01回5');
  _policy = null;
  const p2 = await policy();
  eq(Number(p2.image.maxSizeMb), 5, '复位即时=5');
  const up2 = await upload(a.token, 'course', 'qa1rv-v01b.png', Buffer.alloc(6 * 1024 * 1024, 1), 'image/png');
  eq(up2.r && up2.r.msg, '文件大小超过图片上限 5MB', `复位后上传层应同步收紧: ${up2.text.slice(0, 140)}`);
});
test('RO3-V02', 'allowedDomains 加白拆分即时→空串即时 []', '02 §9.4 · B03', async () => {
  const o = await setCfg('portal.media.allowedDomains', 'qa1-a.example.com,qa1-b.example.org', 'V02加白');
  _policy = null;
  const p = await policy();
  assert(p.allowedImageHosts.includes('qa1-a.example.com') && p.allowedImageHosts.includes('qa1-b.example.org'), `拆分: ${JSON.stringify(p.allowedImageHosts)}`);
  await setCfg('portal.media.allowedDomains', o.orig, 'V02清空');
  _policy = null;
  const p2 = await policy();
  eq(p2.allowedImageHosts.length, 0, '清空即时 []');
});
test('RO3-V03', 'video.maxSizeMb 200→1 即时拒 2MB（全键覆盖）', '03 §13.2 ⑤', async () => {
  const o = await setCfg('portal.media.video.maxSizeMb', '1', 'V03调 1MB');
  _policy = null;
  const p = await policy();
  eq(Number(p.video.maxSizeMb), 1, 'policy 即时=1');
  const a = await adm();
  const up = await upload(a.token, 'course', 'qa1rv-v03.mp4', Buffer.alloc(2 * 1024 * 1024, 2), 'video/mp4');
  eq(up.r && up.r.msg, '文件大小超过视频上限 1MB', `文案随新值: ${up.text.slice(0, 140)}`);
  await setCfg('portal.media.video.maxSizeMb', o.orig, 'V03回200');
  _policy = null;
  const p2 = await policy();
  eq(Number(p2.video.maxSizeMb), 200, '复位即时=200');
});
test('RO3-V04', 'policy 出参零凭据+域形复核', '02 §9.4 · B05/B06 族', async () => {
  _policy = null;
  const p = await policy();
  assert(!secretScan(JSON.stringify(p)), 'policy 扫出凭据形态');
  eq(p.ossHosts[0], 'super-trade-fat.oss-cn-beijing.aliyuncs.com', 'ossHosts 域形稳定');
});

// ---------- ② FIELDSWIPE-01 关闭判定 ----------
test('RO3-W01', 'B 态 PUT 不含 fields→字段保留（缺陷关闭判定）', '§13.6 · FIELDSWIPE-01', async () => {
  let d = await agentDetail();
  const ra = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { accessMode: '0', modelId: QM, providerCode: 'qianwen' }) });
  eq(ra.r && ra.r.code, 200, `A 绑 qianwen: ${ra.redacted}`);
  await sleep(3300);
  d = await agentDetail();
  const rb = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { accessMode: '1', platformAppCode: APPID, providerCode: 'qianwen', timeoutSeconds: 600 }) });
  eq(rb.r && rb.r.code, 200, `切 B: ${rb.redacted}`);
  await fieldsPut([{ fieldKey: 'prompt', fieldLabel: '公司名称', fieldType: 'text', required: true, placeholder: '例如：易运盈', sortOrder: 1 }], '单字段');
  let rows = fieldRows();
  eq(rows.filter((x) => x.endsWith('/0')).length, 1, `前置 1 活字段: ${rows.join(',')}`);
  await sleep(3300);
  d = await agentDetail();
  const r2 = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { subTitle: '复验改副标题', agentName: d.agentName }) });
  eq(r2.r && r2.r.code, 200, `B 态 PUT(无 fields): ${r2.redacted}`);
  rows = fieldRows();
  eq(rows.filter((x) => x.endsWith('/0')).join(','), 'prompt/公司名称/1/0', '字段保留（未软删）= FIELDSWIPE-01 关闭');
  const mid = dbq('select model_id from agent_info where id=20010')[0];
  eq(String(mid), QM, '置灰 model_id 保原值（F06 同源）');
});
test('RO3-W02', '显式 [] 清空 / 显式非空覆盖 / PUT fields 正常', '§13.6 语义三态', async () => {
  await sleep(1200);
  const d = await agentDetail();
  const r1 = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { fields: [] }) });
  eq(r1.r && r1.r.code, 200, `显式 []: ${r1.redacted}`);
  eq(fieldRows().filter((x) => x.endsWith('/0')).length, 0, '显式 [] 清空生效');
  const r2 = await areq('PUT', '/portal/admin/agent', {
    body: agentBody(d, { fields: [{ fieldKey: 'prompt', fieldLabel: '公司名称', fieldType: 'text', required: true, sortOrder: 1 }, { fieldKey: 'note', fieldLabel: '备注', fieldType: 'text', required: false, sortOrder: 2 }] }),
  });
  eq(r2.r && r2.r.code, 200, `显式 2 字段: ${r2.redacted}`);
  const rows2 = fieldRows().filter((x) => x.endsWith('/0'));
  eq(rows2.length, 2, `覆盖=2 行: ${rows2.join(',')}`);
  const f = await areq('PUT', '/portal/admin/agent/20010/fields', { body: [{ fieldKey: 'prompt', fieldLabel: '公司名称', fieldType: 'text', required: true, placeholder: '例如：易运盈', sortOrder: 1 }] });
  eq(f.r && f.r.code, 200, 'PUT fields 恢复单字段');
  eq(fieldRows().filter((x) => x.endsWith('/0')).join(','), 'prompt/公司名称/1/0', 'fields 端点语义不变');
});
test('RO3-W03', 'A 态 PUT 不含 fields 也保留（回归护栏）', '修法门界外', async () => {
  await sleep(3300);
  const d = await agentDetail();
  const r = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { accessMode: '0' }) });
  eq(r.r && r.r.code, 200, `切 A: ${r.redacted}`);
  const rows = fieldRows().filter((x) => x.endsWith('/0'));
  eq(rows.join(','), 'prompt/公司名称/1/0', 'A 态缺省 fields 保留');
});
test('RO3-W04', 'F08/F09 同源回归：列表筛选+公开无泄', '03 §13.6/02 §9.5', async () => {
  const l = await areq('GET', '/portal/admin/agent/list?accessMode=0&pageNum=1&pageSize=50');
  eq(l.r && l.r.code, 200, 'list A 筛');
  assert((l.r.rows || []).some((x) => String(x.id) === '20010'), 'A 态含 20010');
  const p = await http.get('/portal/public/agents/linkedin-prospect');
  eq(p.r && p.r.code, 200, '公开 slug 可读');
  assert(!/accessMode|platformAppCode/i.test(JSON.stringify(p.r.data)), '公开出参泄字段');
});

// ---------- ③ OSS 探针（解 BLOCK） ----------
test('RO3-O01', 'A01 面：course 域 png 上传成功+host=R-08 域+公开可读', '03 §13.2', async () => {
  const a = await adm();
  const r = await upload(a.token, 'course', 'qa1rv-a01.png', PNG1, 'image/png');
  eq(r.r && r.r.code, 200, `上传: ${r.text.slice(0, 200)}`);
  const d = r.r.data;
  eq(d.bizType, 'course', 'bizType');
  eq(d.mediaType, 'image', 'mediaType');
  eq(d.ext, 'png', 'ext');
  assert(String(d.ossId).match(/^[0-9]+$/), `ossId 数值串: ${d.ossId}`);
  const u = new URL(d.url);
  eq(u.host, 'super-trade-fat.oss-cn-beijing.aliyuncs.com', 'URL host=R-08 域');
  assert(u.pathname.startsWith('/portal'), `prefix=portal 键路径: ${u.pathname}`);
  _ossIds.push(String(d.ossId));
  globalThis.__ro3url = d.url;
  const g = await fetch(d.url);
  eq(g.status, 200, '匿名公开可读');
  const ab = Buffer.from(await g.arrayBuffer());
  eq(ab.length, PNG1.length, '字节一致');
});
test('RO3-O02', 'A02 面：article 域上传成功', '03 §13.2', async () => {
  const a = await adm();
  const r = await upload(a.token, 'article', 'qa1rv-a02.png', PNG1, 'image/png');
  eq(r.r && r.r.code, 200, `上传: ${r.text.slice(0, 160)}`);
  eq(r.r.data.bizType, 'article', 'bizType');
  _ossIds.push(String(r.r.data.ossId));
});
test('RO3-O03', '视频 mp4 上传成功（限额内 6MB）', '03 §13.2', async () => {
  const a = await adm();
  const r = await upload(a.token, 'course', 'qa1rv-vid.mp4', Buffer.alloc(6 * 1024 * 1024, 7), 'video/mp4');
  eq(r.r && r.r.code, 200, `上传: ${r.text.slice(0, 160)}`);
  eq(r.r.data.mediaType, 'video', 'mediaType');
  _ossIds.push(String(r.r.data.ossId));
  const g = await fetch(r.r.data.url);
  eq(g.status, 200, '视频对象公开可读');
});
test('RO3-O04', 'A10/I04/H04 前置面：sys_oss 行+审计留痕零凭据+链响应零密钥', '03 §13.2 @Log · 01 §11.7', async () => {
  const rows = dbq("select count(*) from sys_oss where original_name like 'qa1rv-%'")[0];
  assert(Number(rows) >= 3, `sys_oss qa1rv 行数=${rows}`);
  const logs = dbq("select count(*) from sys_oper_log where title='门户媒体上传'")[0];
  assert(Number(logs) >= 3, `@Log 门户媒体上传=${logs}`);
  const leak = dbq("select count(*) from sys_oper_log where title='门户媒体上传' and (oper_param like '%accessKey%' or oper_param like '%secretKey%' or oper_param like '%LTAI%')")[0];
  eq(Number(leak), 0, '审计参数泄密钥字段');
});
test('RO3-O05', '拒案族复核（空/bizType/越权/扩展名/顺序）', '03 §13.2 ①–⑤', async () => {
  const a = await adm();
  const r1 = await upload(a.token, 'course', 'qa1rv-x.png', Buffer.alloc(0), 'image/png');
  eq(r1.r && r1.r.msg, '上传文件不能为空', '空文件');
  const r2 = await upload(a.token, 'lesson', 'qa1rv-x.png', PNG1, 'image/png');
  eq(r2.r && r2.r.msg, '业务类型不合法', '越域 lesson');
  const r3 = await upload(a.token, null, 'qa1rv-x.png', PNG1, 'image/png');
  eq(r3.r && r3.r.msg, '业务类型不合法', '缺失');
  const r4 = await upload(a.token, 'course', 'qa1rv-x.exe', Buffer.from('MZ'), 'application/octet-stream');
  const p = await policy();
  eq(r4.r && r4.r.msg, `不支持的文件类型，仅支持图片 ${p.image.extensions.join(',')} 或视频 ${p.video.extensions.join(',')}`, '扩展名文案');
  const r5 = await upload(a.token, 'lesson', 'qa1rv-x.png', Buffer.alloc(0), 'image/png');
  eq(r5.r && r5.r.msg, '上传文件不能为空', '顺序①先于②');
  const t1 = await lowToken(); assert(t1, 'qa1low 登录不可得');
  const r6 = await upload(t1, 'course', 'qa1rv-x.png', PNG1, 'image/png');
  assert(r6.http === 403 || (r6.r && r6.r.code === 403), `lowpriv 403: HTTP ${r6.http}`);
  const t2 = await opsToken(); assert(t2, 'qa1ops 登录不可得');
  const r7 = await upload(t2, 'article', 'qa1rv-x.png', PNG1, 'image/png');
  assert(r7.http === 403 || (r7.r && r7.r.code === 403), `ops article 403: HTTP ${r7.http}`);
  const pf = await domain.portalFixture();
  const r8 = await upload(pf.token, 'course', 'qa1rv-x.png', PNG1, 'image/png');
  assert(r8.http === 401 || r8.http === 403 || (r8.r && (r8.r.code === 401 || r8.r.code === 403)), `门户令牌拒: HTTP ${r8.http}`);
  const r9 = await upload(a.token, 'course', 'QA1RV-UP.JPG', PNG1, 'image/jpeg');
  eq(r9.r && r9.r.code, 200, `大写 JPG 不误拒: ${r9.text.slice(0, 140)}`);
  if (r9.r && r9.r.data) { eq(r9.r.data.ext, 'jpg', 'ext 归一'); _ossIds.push(String(r9.r.data.ossId)); }
});

// ---------- ④ 窗末：H04 重置 diff＋清理＋种子复位 ----------
live('RO3-H04', 'reset 前后 sys_oss 清单零删除（OSS 对象引用保留）', '01 §11.7 · H04 解 BLOCK', async () => {
  const before = Number(dbq("select count(*) from sys_oss")[0]);
  const qaBefore = dbq("select group_concat(oss_id order by oss_id) from sys_oss where original_name like 'qa1rv-%'")[0] || '';
  const r = await areq('POST', '/portal/admin/demo/reset', { body: {} });
  eq(r.r && r.r.code, 200, `reset: ${r.redacted}`);
  const after = Number(dbq("select count(*) from sys_oss")[0]);
  eq(after, before, 'sys_oss 行数保留（不物理删/不清行）');
  const qaAfter = dbq("select group_concat(oss_id order by oss_id) from sys_oss where original_name like 'qa1rv-%'")[0] || '';
  eq(qaAfter, qaBefore, 'qa1rv 上传行零删除');
  globalThis.__ro3oss = { before, qa: qaBefore.split(',').filter(Boolean) };
});
live('RO3-Z01', '窗末清理：产品路径删 sys_oss 行→对象仍可读；20010/参数回种子', 'G7.1 · §13.7', async () => {
  const o = globalThis.__ro3oss || { qa: [] };
  const ids = (o.qa.length ? o.qa : (dbq("select group_concat(oss_id) from sys_oss where original_name like 'qa1rv-%'")[0] || '').split(',')).filter(Boolean);
  assert(ids.length >= 4, `待清理 oss 行 ${ids.length} 条`);
  const del = await areq('DELETE', `/resource/oss/${ids.join(',')}`);
  eq(del.r && del.r.code, 200, `删行: ${del.redacted}`);
  eq(dbq("select count(*) from sys_oss where original_name like 'qa1rv-%'")[0], '0', '行已清');
  const u = globalThis.__ro3url || '';
  if (u) { const g = await fetch(u); eq(g.status, 200, '对象未物理删（契约 §11.7）'); }
  const st = dbq("select concat(access_mode,'/',timeout_seconds,'/',ifnull(platform_app_code,'NULL')) from portal_agent_ext where id=20010")[0];
  eq(st, '0/120/NULL', '20010 种子态（复验期 B/A 痕迹清零）');
  eq(dbq("select count(*) from portal_agent_field where agent_id=20010 and del_flag='0'")[0], '4', '4 种子字段（末次 reset 重放）');
  eq(dbq("select config_value from sys_config where config_key='portal.media.image.maxSizeMb'")[0], '5', 'G2 双值终态：5');
  eq(dbq("select concat('v=',ifnull(config_value,'NULL')) from sys_config where config_key='portal.media.allowedDomains'")[0], 'v=', 'G2 双值终态：空');
  eq(dbq("select config_value from sys_config where config_key='portal.media.video.maxSizeMb'")[0], '200', 'G2 双值终态：200');
});
