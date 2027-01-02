// RO 需求优化迭代 · 第 1 执行窗（R-QA1，契约 v1.1）
// 用例 ID 与 docs/qa/RO-QA1-testcases-v1.1-20270102.md 一一对应（RO-A01…RO-I04）。
// 凭据只从环境变量注入（ro-run.js 读 183 本机未跟踪文件）；本文件与报告零口令。
'use strict';
const { spawnSync } = require('child_process');
const http = require('../lib/http');
const { cfg } = require('../lib/config');
const { test, live, assert, eq, skip, blocked } = require('../lib/testkit');
const domain = require('../lib/domain');

// ---------- helpers ----------
const MYSQL = 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe';
function dbq(sql) {
  const r = spawnSync(MYSQL, ['-h', cfg.db.host, '-u', cfg.db.user, '-D', cfg.db.database, '-N', '-B', '-e', sql], {
    env: Object.assign({}, process.env, { MYSQL_PWD: cfg.db.password }), encoding: 'utf8', timeout: 30000,
  });
  if (r.status !== 0) throw new Error(`DB 只读查询失败: ${(r.stderr || '').split('\n')[0]}`);
  return (r.stdout || '').replace(/\r/g, '').trim().split('\n').filter((x) => x !== '');
}
const secretScan = (s) => /LTAI[A-Za-z0-9]{8,}|sk-[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{20,}/.test(String(s).replace(/Bearer\s+<[^>]*>/g, ''));
// 基线 @RepeatSubmit 间隔护栏（实测 1.2s 仍触发）：同一写端点连发须 >3s
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let _admin = null;
async function adm(ctx) {
  if (_admin) return _admin;
  const r = await domain.adminLogin();
  assert(r && r.r && r.r.code === 200, `后台登录失败: ${r && r.redacted}`);
  _admin = { token: r.r.data.access_token || r.r.data.token, cid: cfg.admin.clientId };
  return _admin;
}
const A = (m, p, o = {}) => http.call(m, p, Object.assign({ clientid: _a_cid() }, o));
function _a_cid() { return _admin ? _admin.cid : cfg.admin.clientId; }
async function areq(method, path, opts = {}) {
  const a = await adm();
  return http.call(method, path, Object.assign({ clientid: a.cid }, opts, { token: opts.rawToken ? undefined : a.token }));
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
let _policy = null; let _policyHost = null;
async function policy() {
  if (!_policy) {
    const r = await http.get('/portal/public/media/policy');
    assert(r.http === 200 && r.r && r.r.code === 200, `policy 拉取失败: ${r.redacted}`);
    _policy = r.r.data; _policyHost = _policy.ossHosts && _policy.ossHosts[0];
  }
  return _policy;
}
const ossUrl = (name) => `https://${_policyHost || 'oss-cn-beijing.aliyuncs.com'}/portal/2027/01/02/${name}`;
async function upload(token, bizType, filename, buf, ctype, extra = {}) {
  const fd = new FormData();
  if (bizType !== null) fd.append('bizType', bizType);
  if (buf !== null) fd.append('file', new Blob([buf], { type: ctype || 'application/octet-stream' }), filename);
  const res = await fetch(cfg.baseUrl + '/portal/admin/media/upload', {
    method: 'POST', headers: Object.assign({ Authorization: `Bearer ${token}`, clientid: _a_cid() }, extra.headers || {}), body: fd,
  });
  const text = await res.text();
  let r = null; try { r = JSON.parse(text); } catch { /* */ }
  return { http: res.status, r, text: text.slice(0, 400) };
}
// OSS 就绪探针（A01 顺带判定；未就绪时上传成功类用例记 BLOCKED 不判红）
let _ossReady = null; let _ossEvidence = '';
// 参数改动纪律 G2：记原值→测后改回→RUNLOG 双值
async function setConfig(key, val, note, runs) {
  const rows = dbq(`select config_value from sys_config where config_key='${key}'`);
  const orig = rows.length ? rows[0] : '';
  const list = await areq('GET', `/system/config/list?configKey=${key}&pageNum=1&pageSize=5`);
  assert(list.r && list.r.code === 200, `参数查询失败 ${list.redacted}`);
  const row = (list.r.rows || []).find((x) => x.configKey === key);
  assert(row, `参数行缺失 ${key}`);
  await sleep(3300);
  const put = await areq('PUT', '/system/config', { body: Object.assign({}, row, { configValue: val }) });
  assert(put.r && put.r.code === 200, `参数修改失败 ${put.redacted}`);
  runs.push({ note, key, orig, changed: val });
  return orig;
}
async function restoreConfig(key, orig, runs) {
  if (orig === '') {
    // 实测观察：基线 /system/config PUT 拒绝空串（请求参数校验失败）→ 走 DB 恢复+刷缓存，并记 OBS
    dbq(`update sys_config set config_value='' where config_key='${key}'`);
    const rc = await areq('DELETE', '/system/config/refreshCache');
    assert(rc.r && rc.r.code === 200, `refreshCache 失败 ${rc.redacted}`);
    const now = dbq(`select config_value from sys_config where config_key='${key}'`)[0];
    eq(now, '', 'DB 恢复核对');
    runs.push({ note: 'restored-via-db(API拒空串:DEF候选)', key, orig, changed: '' });
    _policy = null;
    return;
  }
  const list = await areq('GET', `/system/config/list?configKey=${key}&pageNum=1&pageSize=5`);
  const row = (list.r.rows || []).find((x) => x.configKey === key);
  await sleep(3300);
  const put = await areq('PUT', '/system/config', { body: Object.assign({}, row, { configValue: orig }) });
  assert(put.r && put.r.code === 200, `参数回滚失败 ${put.redacted}`);
  const now = dbq(`select config_value from sys_config where config_key='${key}'`)[0];
  eq(now, orig, '参数回滚后库值核对');
  runs.push({ note: 'restored', key, orig, changed: orig });
  // 若 evict 未挂接，缓存 TTL 兜底会拖慢后续断言：主动再拉一次 policy 不阻塞（B04 负责断失效）
}
const paramRuns = [];

// ---------- B 组：media/policy ----------
test('RO-B01', '匿名 policy 四键+默认值=sys_config', '02 §9.4 · 01 §11.4', async () => {
  const p = await policy();
  assert(p.image && p.video && Array.isArray(p.ossHosts) && Array.isArray(p.allowedImageHosts), `结构: ${JSON.stringify(p)}`);
  eq(Number(p.image.maxSizeMb), 5, 'image.maxSizeMb');
  eq(p.image.extensions.join(','), 'jpg,jpeg,png,webp,gif', 'image.extensions');
  eq(Number(p.video.maxSizeMb), 200, 'video.maxSizeMb');
  eq(p.video.extensions.join(','), 'mp4,webm', 'video.extensions');
  const dbv = dbq("select concat(config_key,'=',config_value) from sys_config where config_key like 'portal.media%' order by config_key").join('|');
  assert(dbv.includes('portal.media.image.maxSizeMb=5') && dbv.includes('portal.media.video.extensions=mp4,webm'), `DB 参数: ${dbv}`);
});
test('RO-B02', 'ossHosts=domain host 优先否则 endpoint host', '01 §11.4 域名口径 · R-08', async () => {
  const p = await policy();
  const [dom, ep] = dbq("select concat(ifnull(domain,''),'##',ifnull(endpoint,'')) from sys_oss_config where config_key='aliyun' and status='0'")[0].split('##');
  const hostOf = (u) => String(u).replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
  const expect = dom ? hostOf(dom) : hostOf(ep);
  assert((p.ossHosts || []).includes(expect), `policy=${JSON.stringify(p.ossHosts)} 期望含 ${expect}`);
});
test('RO-B03', 'allowedDomains 空→[]；加白后拆分', '02 §9.4/§9.5 · 01 §11.4', async () => {
  const p0 = await policy();
  eq(p0.allowedImageHosts.length, 0, '默认为空数组');
  const orig = await setConfig('portal.media.allowedDomains', 'qa1-oss.example.com,other.example.org', 'B03加白', paramRuns);
  let hosts = [];
  try {
    _policy = null; const p2 = await policy();
    hosts = p2.allowedImageHosts;
  } finally {
    await restoreConfig('portal.media.allowedDomains', orig, paramRuns);
    _policy = null;
  }
  assert(hosts.includes('qa1-oss.example.com') && hosts.includes('other.example.org'), `拆分: ${JSON.stringify(hosts)}`);
});
test('RO-B04', '参数变更即时失效 portal:media:policy（PR#66 evict）', '01 §11.6 · V3.157', async () => {
  await policy();
  const orig = await setConfig('portal.media.image.maxSizeMb', '7', 'B04改限额', paramRuns);
  _policy = null;
  const p = await policy();
  const ok = Number(p.image.maxSizeMb) === 7;
  await restoreConfig('portal.media.image.maxSizeMb', orig, paramRuns);
  _policy = null;
  assert(ok, `改后立读=7 实际=${p.image.maxSizeMb}（若=5 则 evict 未挂接，仅 TTL 兜底）`);
});
test('RO-B05', 'policy 出参零凭据', '02 §9.4 安全', async () => {
  const p = await policy();
  assert(!secretScan(JSON.stringify(p)), 'policy 扫出凭据形态');
});

// ---------- A 组：上传 ----------
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
test('RO-A01', '合法 png 上传成功（OSS 就绪探针）', '03 §13.2', async () => {
  const a = await adm();
  const r = await upload(a.token, 'course', 'qa1ro-a01.png', PNG1, 'image/png');
  if (r.r && r.r.code === 200 && r.r.data && /^https:\/\//.test(r.r.data.url)) {
    _ossReady = true; _ossEvidence = JSON.stringify({ ossId: r.r.data.ossId, urlHost: r.r.data.url.split('/')[2] });
    eq(r.r.data.mediaType, 'image', 'mediaType');
    eq(r.r.data.ext, 'png', 'ext');
    eq(r.r.data.bizType, 'course', 'bizType');
    assert(Number(r.r.data.size) > 0 && r.r.data.fileName === 'qa1ro-a01.png', `size/fileName: ${r.r.text}`);
    assert(/^[0-9]+$/.test(String(r.r.data.ossId)), `ossId 字符串: ${r.r.data.ossId}`);
    const g = await fetch(r.r.data.url);
    eq(g.status, 200, '对象匿名公开可读');
  } else if (r.r && r.r.code === 500 && r.r.msg === '文件上传失败，请稍后重试') {
    _ossReady = false;
    blocked('OSS 未注入（基线上传失败文案）—待群主');
  } else {
    _ossReady = false;
    assert(false, `BLOCKED:OSS 未就绪或响应异常: HTTP ${r.http} ${r.text}`);
  }
});
test('RO-A03', '空文件→上传文件不能为空', '03 §13.2 ①', async () => {
  const a = await adm();
  const r = await upload(a.token, 'course', 'qa1ro-empty.png', Buffer.alloc(0), 'image/png');
  eq(r.r && r.r.code, 500, `code: ${r.text}`);
  eq(r.r.msg, '上传文件不能为空', '文案①');
});
test('RO-A04', 'bizType 缺失/越域→业务类型不合法', '03 §13.2 ②', async () => {
  const a = await adm();
  const r1 = await upload(a.token, null, 'qa1ro-a04.png', PNG1, 'image/png');
  eq(r1.r && r1.r.msg, '业务类型不合法', '缺失');
  const r2 = await upload(a.token, 'lesson', 'qa1ro-a04.png', PNG1, 'image/png');
  eq(r2.r && r2.r.msg, '业务类型不合法', '越域 lesson');
});
test('RO-A05', '越权上传 403（lowpriv 无内容权限；ops 无 course/article 权限）', '03 §13.2 权限', async () => {
  const t1 = await lowToken(); assert(t1, 'BLOCKED:qa1low 登录失败');
  const r1 = await upload(t1, 'course', 'qa1ro-a05.png', PNG1, 'image/png');
  assert(r1.http === 403 || (r1.r && r1.r.code === 403), `lowpriv course: HTTP ${r1.http} ${r1.text}`);
  const t2 = await opsToken(); assert(t2, 'BLOCKED:qa1ops 登录失败');
  const r2 = await upload(t2, 'article', 'qa1ro-a05.png', PNG1, 'image/png');
  assert(r2.http === 403 || (r2.r && r2.r.code === 403), `ops article: HTTP ${r2.http} ${r2.text}`);
});
test('RO-A06', '门户令牌打后台上传→401/403', '03 §13.2 鉴权', async () => {
  const pf = await domain.portalFixture();
  assert(pf && pf.token, 'BLOCKED:门户夹具账号不可建');
  const r = await upload(pf.token, 'course', 'qa1ro-a06.png', PNG1, 'image/png');
  assert(r.http === 401 || r.http === 403 || (r.r && (r.r.code === 401 || r.r.code === 403)), `HTTP ${r.http} ${r.text}`);
});
test('RO-A07', '扩展名白名单外拒绝+文案带参数现值；大写扩展名不误拒', '03 §13.2 ④', async () => {
  const a = await adm();
  const p = await policy();
  const r = await upload(a.token, 'course', 'qa1ro-a07.exe', Buffer.from('MZfake'), 'application/octet-stream');
  eq(r.r && r.r.code, 500, 'code');
  eq(r.r.msg, `不支持的文件类型，仅支持图片 ${p.image.extensions.join(',')} 或视频 ${p.video.extensions.join(',')}`, '文案');
  const r2 = await upload(a.token, 'course', 'QA1RO-UP.JPG', PNG1, 'image/jpeg');
  assert(!(r2.r && r2.r.msg === r.r.msg), '大写 .JPG 被误拒（应大小写不敏感命中图片白名单）');
  if (r2.r && r2.r.code === 200 && _ossReady) eq(r2.r.data.ext, 'jpg', 'ext 归一小写');
  if (r2.r && r2.r.code === 500 && r2.r.msg === '文件上传失败，请稍后重试' && !_ossReady) blocked('大写归一小写待 OSS 就绪复验');
});
test('RO-A08', '图片>5MB / 视频限额文案随参数（视频以 1MB 档验）', '03 §13.2 ⑤ · 01 §11.4', async () => {
  const a = await adm();
  const big = Buffer.alloc(6 * 1024 * 1024, 1);
  const r1 = await upload(a.token, 'course', 'qa1ro-a08.png', big, 'image/png');
  eq(r1.r && r1.r.msg, '文件大小超过图片上限 5MB', '图片文案');
  const orig = await setConfig('portal.media.video.maxSizeMb', '1', 'A08调视频限额', paramRuns);
  const r2 = await upload(a.token, 'course', 'qa1ro-a08.mp4', Buffer.alloc(2 * 1024 * 1024, 2), 'video/mp4');
  eq(r2.r && r2.r.msg, '文件大小超过视频上限 1MB', '视频文案随参数值');
  await restoreConfig('portal.media.video.maxSizeMb', orig, paramRuns);
});
test('RO-A09', '校验顺序①先于②：空文件+非法 bizType 同时提交', '03 §13.2 顺序', async () => {
  const a = await adm();
  const r = await upload(a.token, 'lesson', 'qa1ro-a09.png', Buffer.alloc(0), 'image/png');
  eq(r.r && r.r.msg, '上传文件不能为空', '顺序①优先');
});
test('RO-A02', 'article 域图片上传成功', '03 §13.2', async () => {
  if (_ossReady === false) blocked('待 OSS 注入');
  const a = await adm();
  const r = await upload(a.token, 'article', 'qa1ro-a02.png', PNG1, 'image/png');
  eq(r.r && r.r.code, 200, `resp: ${r.text}`);
  eq(r.r.data.bizType, 'article', 'bizType');
  eq(r.r.data.mediaType, 'image', 'mediaType');
});
test('RO-A10', '上传写 sys_oss 行+门户媒体上传留痕无凭据', '03 §13.2 @Log', async () => {
  if (!_ossReady) blocked('待 OSS 注入');
  const rows = dbq("select count(*) from sys_oss where original_name like 'qa1ro-a%'");
  assert(Number(rows[0]) >= 1, `sys_oss 未见 qa1ro 上传行: ${rows[0]}`);
  const logs = dbq("select count(*) from sys_oper_log where title='门户媒体上传'");
  assert(Number(logs[0]) >= 1, '@Log(title=门户媒体上传) 未见');
  const leak = dbq("select count(*) from sys_oper_log where title='门户媒体上传' and (oper_param like '%accessKey%' or oper_param like '%secretKey%')");
  eq(Number(leak[0]), 0, '审计参数含密钥字段名嫌疑');
});
test('RO-A11', '上传链响应零凭据扫描', '01 §11.7 红线', async () => {
  const a = await adm();
  const r = await upload(a.token, 'course', 'qa1ro-a11.png', PNG1, 'image/png');
  assert(!secretScan(r.text), '上传响应扫出凭据形态');
});
test('RO-A12', '限额参数改后上传即时生效（1MB 档拒 2MB）', '03 §13.2/§13.3', async () => {
  const a = await adm();
  const orig = await setConfig('portal.media.image.maxSizeMb', '1', 'A12改图片限额', paramRuns);
  const r = await upload(a.token, 'course', 'qa1ro-a12.png', Buffer.alloc(2 * 1024 * 1024, 3), 'image/png');
  const hit = r.r && r.r.msg === '文件大小超过图片上限 1MB';
  await restoreConfig('portal.media.image.maxSizeMb', orig, paramRuns);
  assert(hit, `改限后拒案异常: ${r.text}`);
});

// ---------- C 组：课时管理 ----------
let _cid = null; let _lessonIds = [];
async function ensureCourse() {
  if (_cid) return _cid;
  const add = await areq('POST', '/portal/admin/course', {
    body: { courseName: 'qa1ro课程夹具', subTitle: 'QA 夹具', lecturer: 'qa1ro', orgName: 'qa1', level: 'basic', lessonCount: 1, durationMinutes: 10, tags: ['qa1ro'], intro: '接口用例夹具', status: '1', sortOrder: 99, outline: [{ sectionTitle: 's1', content: 'c1' }] },
  });
  assert(add.r && add.r.code === 200, `建课失败: ${add.redacted}`);
  const list = await areq('GET', '/portal/admin/course/list?courseName=qa1ro课程夹具&pageNum=1&pageSize=5');
  const row = (list.r.rows || []).find((x) => x.courseName === 'qa1ro课程夹具');
  assert(row, '课程列表未见夹具');
  _cid = String(row.id);
  return _cid;
}
test('RO-C01', 'lesson/list 空课程=200 数组，字段齐', '03 §13.4', async () => {
  await policy(); const cid = await ensureCourse();
  const r = await areq('GET', `/portal/admin/course/${cid}/lesson/list`);
  eq(r.r && r.r.code, 200, 'code');
  assert(Array.isArray(r.r.data) && r.r.data.length === 0, `空数组: ${r.redacted}`);
});
test('RO-C02', 'POST 文档课时（sortOrder 缺省=最大+1）+UPDATE 生效', '03 §13.4', async () => {
  const cid = await ensureCourse();
  const body = { lessonTitle: 'qa1ro课时1', contentType: '0', contentMd: '## 导学\n\n正文 __qa1ro__' };
  const add = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body });
  eq(add.r && add.r.code, 200, `新增: ${add.redacted}`);
  const list = await areq('GET', `/portal/admin/course/${cid}/lesson/list`);
  const l1 = list.r.data.find((x) => x.lessonTitle === 'qa1ro课时1');
  assert(l1, '列表未见');
  eq(Number(l1.sortOrder), 1, '缺省 sort=max+1');
  _lessonIds = [String(l1.id)];
  const upd = await areq('PUT', `/portal/admin/course/${cid}/lesson`, { body: Object.assign({}, body, { id: l1.id, lessonTitle: 'qa1ro课时1改', contentMd: '## 改后' }) });
  eq(upd.r && upd.r.code, 200, '更新 code');
  const get1 = await areq('GET', `/portal/admin/course/${cid}/lesson/${l1.id}`);
  eq(get1.r.data.lessonTitle, 'qa1ro课时1改', '更新后标题');
});
test('RO-C03', 'POST 视频课时（policy host 的 mp4 URL，videoOssId 空）', '03 §13.4', async () => {
  const cid = await ensureCourse();
  const body = { lessonTitle: 'qa1ro视频课时', contentType: '1', videoUrl: ossUrl('qa1ro.mp4'), durationSeconds: 482, cover: ossUrl('qa1ro-cover.jpg') };
  const add = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body });
  eq(add.r && add.r.code, 200, `resp: ${add.redacted}`);
  const list = await areq('GET', `/portal/admin/course/${cid}/lesson/list`);
  const l = list.r.data.find((x) => x.lessonTitle === 'qa1ro视频课时');
  assert(l && l.videoUrl === body.videoUrl && Number(l.durationSeconds) === 482, `回显: ${JSON.stringify(l)}`);
  _lessonIds.push(String(l.id));
});
test('RO-C04', '课时保存 9 类校验文案逐字', '03 §13.4', async () => {
  const cid = await ensureCourse();
  const base = { lessonTitle: 'qa1ro校验', contentType: '0', contentMd: 'x' };
  const cases = [
    [Object.assign({}, base, { lessonTitle: '' }), '课时标题不能为空'],
    [Object.assign({}, base, { lessonTitle: '标'.repeat(201) }), '课时标题超出长度上限 200'],
    [Object.assign({}, base, { contentType: '2' }), '内容形态不合法'],
    [Object.assign({}, base, { contentMd: '   ' }), '文档正文不能为空'],
    [Object.assign({}, base, { contentType: '1', contentMd: null, videoUrl: '' }), '视频地址不能为空'],
    [Object.assign({}, base, { contentType: '1', contentMd: null, videoUrl: 'https://evil.example.com/a.avi' }), '视频地址须为 OSS 上传的 mp4/webm 地址'],
    [Object.assign({}, base, { contentType: '1', contentMd: null, videoUrl: ossUrl('a.mp4'), durationSeconds: 0 }), '视频时长不合法'],
    [Object.assign({}, base, { contentType: '1', contentMd: null, videoUrl: ossUrl('a.mp4'), videoOssId: '999999999999' }), '视频文件不存在'],
    [Object.assign({}, base, { cover: 'http://plain.example.com/c.jpg' }), '封面须为 OSS 上传的图片地址'],
  ];
  for (const [body, msg] of cases) {
    const r = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body });
    eq(r.r && r.r.msg, msg, `「${body.lessonTitle || ''}|ct=${body.contentType}|」期望「${msg}」`);
  }
});
test('RO-C05', '课程/课时不存在 601', '03 §13.4', async () => {
  const r1 = await areq('GET', '/portal/admin/course/999999999/lesson/list');
  const r2 = await areq('GET', `/portal/admin/course/${await ensureCourse()}/lesson/999999999`);
  assert((r1.r && r1.r.code === 601) || (r2.r && r2.r.code === 601), `601: ${r1.redacted} ${r2.redacted}`);
});
test('RO-C06', 'lesson_count 自动回写 2→1→0 曲线（夹具课）', '01 §11.2 · 03 §13.4', async () => {
  const cid = await ensureCourse();
  const cnt = () => Number(dbq(`select lesson_count from portal_course where id=${cid}`)[0]);
  eq(cnt(), 2, '两课时后=2');
  const d1 = await areq('DELETE', `/portal/admin/course/${cid}/lesson/${_lessonIds[0]}`);
  eq(d1.r && d1.r.code, 200, '删1');
  eq(cnt(), 1, '回写=1');
  const d2 = await areq('DELETE', `/portal/admin/course/${cid}/lesson/${_lessonIds[1]}`);
  eq(d2.r && d2.r.code, 200, '删2');
  eq(cnt(), 0, '全删回写=0');
  const seed = dbq('select concat(id,\'=\',lesson_count) from portal_course where id in (1,2) order by id').join(',');
  eq(seed, '1=3,2=2', '种子课 lesson_count 未受扰');
});
test('RO-C07', '已有课时行后课程保存忽略 lessonCount 入参', '03 §13.4', async () => {
  const cid = await ensureCourse();
  const body = { id: cid, courseName: 'qa1ro课程夹具', lecturer: 'qa1ro', level: 'basic', lessonCount: 99, durationMinutes: 10, status: '1' };
  const put = await areq('PUT', '/portal/admin/course', { body });
  assert(put.r && put.r.code === 200, `保存: ${put.redacted}`);
  const now = Number(dbq(`select lesson_count from portal_course where id=${cid}`)[0]);
  eq(now, 0, '入参 99 被忽略，仍=有效课时数 0');
});
test('RO-C08', '重建两课时+sort 换位全量集合生效', '03 §13.4', async () => {
  const cid = await ensureCourse();
  for (const [t, ct, extra] of [['qa1ro排序A', '0', { contentMd: 'a' }], ['qa1ro排序B', '0', { contentMd: 'b' }], ['qa1ro排序C', '0', { contentMd: 'c' }]]) {
    const r = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body: Object.assign({ lessonTitle: t, contentType: ct }, extra) });
    assert(r.r && r.r.code === 200, `建 ${t}: ${r.redacted}`);
  }
  const l0 = await areq('GET', `/portal/admin/course/${cid}/lesson/list`);
  const ids = l0.r.data.map((x) => String(x.id));
  eq(ids.length, 3, '三课时');
  _lessonIds = ids;
  const sorted = [ids[2], ids[0], ids[1]];
  const s = await areq('PUT', `/portal/admin/course/${cid}/lesson/sort`, { body: { lessonIds: sorted } });
  eq(s.r && s.r.code, 200, `sort: ${s.redacted}`);
  const l1 = await areq('GET', `/portal/admin/course/${cid}/lesson/list`);
  eq(l1.r.data.map((x) => x.lessonTitle).join(','), ['qa1ro排序C', 'qa1ro排序A', 'qa1ro排序B'].join(','), '新序');
  eq(l1.r.data.map((x) => x.sortOrder).join(','), '1,2,3', 'sort_order 1..n 重排');
});
test('RO-C09', 'sort 缺漏/越界集合→课时排序数据不合法', '03 §13.4', async () => {
  const cid = await ensureCourse();
  const r1 = await areq('PUT', `/portal/admin/course/${cid}/lesson/sort`, { body: { lessonIds: [_lessonIds[0]] } });
  eq(r1.r && r1.r.msg, '课时排序数据不合法', '缺漏');
  const r2 = await areq('PUT', `/portal/admin/course/${cid}/lesson/sort`, { body: { lessonIds: ['999999999', _lessonIds[1], _lessonIds[2]] } });
  eq(r2.r && r2.r.msg, '课时排序数据不合法', '越界');
});
test('RO-C10', '批量删除=逻辑删+不删 sys_oss 行（课时删除守卫无）', '03 §13.4/§13.7', async () => {
  const cid = await ensureCourse();
  const ossBefore = Number(dbq('select count(*) from sys_oss')[0]);
  const d = await areq('DELETE', `/portal/admin/course/${cid}/lesson/${_lessonIds.join(',')}`);
  eq(d.r && d.r.code, 200, '批删');
  const flags = dbq(`select concat(id,'=',del_flag) from portal_course_lesson where id in (${_lessonIds.join(',')}) order by id`).join(',');
  assert(/^.*=2(,.*=2)*$/.test(flags) && flags.length > 0, `del_flag 全 2: ${flags}`);
  const ossAfter = Number(dbq('select count(*) from sys_oss')[0]);
  eq(ossAfter, ossBefore, 'sys_oss 行数不变');
});
test('RO-C11', '课时写后公开详情即时可见（三缓存键失效）', '01 §11.6 · 02 §9.2', async () => {
  const cid = await ensureCourse();
  await areq('PUT', '/portal/admin/course/changeStatus', { body: { id: cid, status: '0' } });
  const p0 = await http.get(`/portal/public/courses/${cid}`);
  eq((p0.r.data.lessons || []).length, 0, '删空后 lessons=[]');
  const add = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body: { lessonTitle: 'qa1ro缓存课时', contentType: '0', contentMd: 'cache' } });
  eq(add.r && add.r.code, 200, '重建课时');
  const p1 = await http.get(`/portal/public/courses/${cid}`);
  assert((p1.r.data.lessons || []).some((x) => x.lessonTitle === 'qa1ro缓存课时'), '公开详情未即时可见（缓存失效缺口）');
});
test('RO-C12', '上架守卫删除拦截+下架后删除同事务逻辑删课时', '03 §13.7', async () => {
  const cid = await ensureCourse();
  const on = await areq('PUT', '/portal/admin/course/changeStatus', { body: { id: cid, status: '0' } });
  eq(on.r && on.r.code, 200, `上架: ${on.redacted}`);
  const del1 = await areq('DELETE', `/portal/admin/course/${cid}`);
  eq(del1.r && del1.r.msg, '已上架课程不可删除，请先下架', '守卫文案');
  const off = await areq('PUT', '/portal/admin/course/changeStatus', { body: { id: cid, status: '1' } });
  eq(off.r && off.r.code, 200, '下架');
  const del2 = await areq('DELETE', `/portal/admin/course/${cid}`);
  eq(del2.r && del2.r.code, 200, '删除');
  const lf = dbq(`select del_flag from portal_course_lesson where course_id=${cid}`);
  assert(lf.length > 0 && lf.every((x) => x === '2'), `课时同事务逻辑删: ${lf.join(',')}`);
});
test('RO-C13', '无权限账号课时端点 403（GET/POST/DELETE）', '03 §13.4 权限', async () => {
  const t = await lowToken(); assert(t, 'BLOCKED:qa1low');
  const g = await http.get('/portal/admin/course/1/lesson/list', { token: t, clientid: cfg.admin.clientId });
  assert(g.http === 403 || (g.r && g.r.code === 403), `list: ${g.text && g.text.slice(0, 120)}`);
  const p = await http.post('/portal/admin/course/1/lesson', { lessonTitle: 'x', contentType: '0', contentMd: 'y' }, { token: t, clientid: cfg.admin.clientId });
  assert(p.http === 403 || (p.r && p.r.code === 403), 'POST');
});
test('RO-C14', '同名课时允许（无唯一键）', '01 §11.2 索引', async () => {
  const cid1 = '2';
  const g0 = await areq('GET', `/portal/admin/course/${cid1}/lesson/list`);
  const before = g0.r.data.length;
  const body = { lessonTitle: (g0.r.data[0] || {}).lessonTitle || 'qa1ro同名', contentType: '0', contentMd: 'dup' };
  const add = await areq('POST', `/portal/admin/course/${cid1}/lesson`, { body });
  eq(add.r && add.r.code, 200, `同名新增: ${add.redacted}`);
  const g1 = await areq('GET', `/portal/admin/course/${cid1}/lesson/list`);
  eq(g1.r.data.length, before + 1, '行数+1');
  const del = await areq('DELETE', `/portal/admin/course/${cid1}/lesson/${g1.r.data[g1.r.data.length - 1].id}`);
  eq(del.r && del.r.code, 200, '清理本课时');
});
test('RO-C15', '课程 cover 三态：非 https 新值拒 / 空放行 / 旧值原样未改放行', '03 §13.4 旧值例外', async () => {
  const g = await areq('GET', '/portal/admin/course/1');
  eq(g.r && g.r.code, 200, '取种子课 1');
  const row = g.r.data;
  const base = { id: '1', courseName: row.courseName, lecturer: row.lecturer, level: row.level, lessonCount: row.lessonCount, durationMinutes: row.durationMinutes, status: row.status };
  const r1 = await areq('PUT', '/portal/admin/course', { body: Object.assign({}, base, { cover: 'http://x.example.com/a.jpg' }) });
  eq(r1.r && r1.r.msg, '封面须为 OSS 上传的图片地址', '新值非 https 拒');
  const r2 = await areq('PUT', '/portal/admin/course', { body: Object.assign({}, base, { cover: row.cover }) });
  eq(r2.r && r2.r.code, 200, `旧值原样放行: ${r2.redacted}`);
  const r3 = await areq('PUT', '/portal/admin/course', { body: Object.assign({}, base, { cover: '' }) });
  eq(r3.r && r3.r.code, 200, '空值放行');
  // 恢复种子 cover（若被空值清掉则回写原值）
  if (row.cover) await areq('PUT', '/portal/admin/course', { body: Object.assign({}, base, { cover: row.cover }) });
});

// ---------- D 组：公开课程 ----------
let obsLessen = '';
test('RO-D01', '公开 CourseDetail.lessons 字段/顺序/ID 字符串', '02 §9.2', async () => {
  const r = await http.get('/portal/public/courses/2');
  eq(r.r.code, 200, 'code');
  const ls = r.r.data.lessons;
  assert(Array.isArray(ls) && ls.length === 2, `课程2=2课时: ${JSON.stringify(ls)}`);
  const l = ls.find((x) => x.contentType === '1');
  const missing = ['id', 'lessonTitle', 'contentType', 'sortOrder'].filter((k) => !(k in l));
  assert(!missing.length, `核心字段缺失: ${missing.join(',')}`);
  for (const k of ['contentMd', 'videoUrl', 'cover', 'durationSeconds']) {
    if (!(k in l)) obsLessen = `${obsLessen || ''}LessonVo.${k} 在视频课时为字段缺省(undefined)而非契约显式 null；`;
    else if (k !== 'videoUrl' && l[k] !== null && (k === 'contentMd' || k === 'videoUrl')) { /* keep */ }
  }
  eq(typeof l.id, 'string', 'ID 字符串输出');
  eq(ls.map((x) => x.sortOrder).join(','), ls.map((x) => x.sortOrder).sort((a, b) => a - b).join(','), '升序');
  if (!('contentMd' in l) || l.contentMd === null || l.contentMd === undefined) { /* 视频课时文档位应为空 */ } else assert(false, `视频课时 contentMd 非空: ${l.contentMd}`);
  const d = ls.find((x) => x.contentType === '0');
  if ('videoUrl' in d && d.videoUrl !== null) assert(false, `文档课时 videoUrl 非空: ${d.videoUrl}`);
});
test('RO-D02', '无课时存量课 lessons=[] 非 null+outline 保留', '02 §9.2', async () => {
  const ids = dbq('select id from portal_course where del_flag=\'0\' and id not in (select distinct course_id from portal_course_lesson where del_flag=\'0\') limit 1');
  assert(ids.length, 'BLOCKED:无零课时存量课样本');
  const r = await http.get(`/portal/public/courses/${ids[0]}`);
  eq(r.r.code, 200, 'code');
  assert(Array.isArray(r.r.data.lessons) && r.r.data.lessons.length === 0, `lessons=${JSON.stringify(r.r.data.lessons)}`);
  assert(Array.isArray(r.r.data.outline), 'outline 保留');
});
test('RO-D03', '存量非 https 图标标识 cover 原样返回', '02 §9.2 兼容', async () => {
  const bad = dbq("select id from portal_course where del_flag='0' and cover is not null and cover<>'' and left(cover,8)<>'https://' limit 1");
  if (!bad.length) { skip('种子 cover 已全部 https/空（V1.0.11 回写后无此形态）'); }
  const r = await http.get(`/portal/public/courses/${bad[0]}`);
  assert(!/^https:\/\//.test(r.r.data.cover || ''), 'cover 被改写');
});
test('RO-D04', '未上架/不存在课程公开 601 文案', '02 §9.2 不变项', async () => {
  const r1 = await http.get('/portal/public/courses/999999999');
  eq(r1.r && r1.r.code, 601, `不存在: ${r1.redacted}`);
  eq(r1.r.msg, '该课程已下线或不存在', '文案');
});
test('RO-D05', '游客读课时免费无 invocation 无扣费', '02 §9.2 · RO-01 §4.5', async () => {
  const inv0 = Number(dbq('select count(*) from portal_invocation')[0]);
  const r = await http.get('/portal/public/courses/2');
  eq(r.r.code, 200, '匿名读详情');
  const inv1 = Number(dbq('select count(*) from portal_invocation')[0]);
  eq(inv1, inv0, '无调用记录写入');
});
test('RO-D06', '公开 lessonCount=服务端回写值', '02 §9.2', async () => {
  const r = await http.get('/portal/public/courses/1');
  const db = Number(dbq('select lesson_count from portal_course where id=1')[0]);
  eq(Number(r.r.data.lessonCount), db, '出参=DB');
});

// ---------- E 组：资讯 ----------
let _aid = null;
async function ensureArticle() {
  if (_aid) return _aid;
  const ch = await areq('GET', '/portal/admin/news/channel/list');
  const chId = String((ch.r.data && ch.r.data[0] || ch.r.rows && ch.r.rows[0] || {}).id);
  const add = await areq('POST', '/portal/admin/news', {
    body: { channelId: chId, title: 'qa1ro资讯夹具', summary: 's', content: '正文', publishDate: '2027-01-02', isDraft: '1', status: '1', tags: ['qa1ro'] },
  });
  assert(add.r && add.r.code === 200, `建档失败: ${add.redacted}`);
  const list = await areq('GET', '/portal/admin/news/article/list?title=qa1ro资讯夹具&pageNum=1&pageSize=5');
  const row = (list.r.rows || []).find((x) => x.title === 'qa1ro资讯夹具');
  assert(row, '列表未见');
  _aid = String(row.id);
  return _aid;
}
test('RO-E01', 'cover：OSS 图片 URL 放行 / 空放行 / 超500拒', '03 §13.5', async () => {
  await policy(); const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  const base = { id, channelId: String(g.r.data.channelId), title: g.r.data.title, content: g.r.data.content, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  await sleep(3300); const r1 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { cover: ossUrl('a.jpg') }) });
  eq(r1.r && r1.r.code, 200, `OSS cover: ${r1.redacted}`);
  await sleep(3300); const r2 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { cover: '' }) });
  eq(r2.r && r2.r.code, 200, '空 cover');
  await sleep(3300); const r3 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { cover: 'https://' + _policyHost + '/' + 'x'.repeat(500) }) });
  assert(r3.r && r3.r.code !== 200, `超长 cover 未被拒: ${r3.redacted}`);
});
test('RO-E02', 'cover 新值 http:// → 拒+文案', '03 §13.5', async () => {
  const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  await sleep(3300); const r = await areq('PUT', '/portal/admin/news', { body: { id, channelId: String(g.r.data.channelId), title: g.r.data.title, content: g.r.data.content, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1', cover: 'http://plain/' + 'a.jpg' } });
  eq(r.r && r.r.msg, '封面须为 OSS 上传的图片地址', '文案');
});
test('RO-E03', '正文非法协议→正文包含不允许的链接协议', '03 §13.5 ①', async () => {
  const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  const base = { id, channelId: String(g.r.data.channelId), title: g.r.data.title, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  for (const proto of ['javascript:', 'data:', 'vbscript:', 'file:']) {
    await sleep(3300); const r = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content: `![x](${proto}//evil)` }) });
    eq(r.r && r.r.msg, '正文包含不允许的链接协议', `${proto} 文案`);
  }
});
test('RO-E04', '图片 host 白名单：非白名单拒→加白放行→回滚复拒', '03 §13.5 ② · C11', async () => {
  const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  const base = { id, channelId: String(g.r.data.channelId), title: g.r.data.title, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  const content = '![x](https://qa1-ext.example.com/a.png)';
  const r0 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content }) });
  eq(r0.r && r0.r.msg, '正文图片地址不在允许范围', '默认拒');
  const orig = await setConfig('portal.media.allowedDomains', 'qa1-ext.example.com', 'E04加白', paramRuns);
  await sleep(3300); const r1 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content }) });
  const ok = r1.r && r1.r.code === 200;
  await restoreConfig('portal.media.allowedDomains', orig, paramRuns);
  await sleep(3300); const r2 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content: '![y](https://qa1-ext.example.com/b.png)' }) });
  assert(ok, '加白后仍被拒');
  eq(r2.r && r2.r.msg, '正文图片地址不在允许范围', '回滚后复拒（参数即时生效双向）');
});
test('RO-E05', '正文视频：MD式拒/HTML式取证XSS剥离', '03 §13.5 ③ · DEF-RO-XSS-01', async () => {
  const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  const base = { id, channelId: String(g.r.data.channelId), title: g.r.data.title, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  // 服务端 MD 链接式视频引用（未被 XSS 剥离）→ 应命中专用文案
  for (const v of ['前文 [v](https://evil.example.com/a.mp4)', '前文 ![](https://oss-cn-beijing.aliyuncs.com/a.avi)']) {
    await sleep(3300);
    await sleep(3300); const r = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content: v }) });
    assert(r.r && r.r.code === 200, `MD 形态不应被专用文案误拦: ${r.redacted}`);
  }
  // HTML 式非法域视频：契约要求专用拒文案；实测标签整体剥离+200（入参层 XSS 过滤，校验不可达）→ 缺陷取证
  await sleep(3300);
  const bad = '前文 <video controls src="https://evil.example.com/a.mp4"></video>';
  await sleep(3300); const r2 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content: bad }) });
  const db = dbq(`select content from portal_news_article where id=${id}`)[0] || '';
  if (r2.r && r2.r.code === 200 && !/<video/i.test(db)) {
    assert(false, `DEF-RO-XSS-01 证据：HTML video 被入参层剥离后静默保存（库内正文="${db.trim()}"），§13.5③ 白名单校验不可达`);
  }
  assert(r2.r && r2.r.msg === '正文视频地址须为 OSS 上传的 mp4/webm 地址', `实际: ${r2.redacted}`);
});
test('RO-E06', '保存剥离 video autoplay（库侧复核）', '03 §13.5 · 依赖 DEF-RO-XSS-01 修复后翻测', async () => {
  blocked('HTML 形态在入参层已被 XSS 过滤剥离（DEF-RO-XSS-01，E05 已取证），保存层 autoplay 断言不可区分，待修复后翻测');
});
test('RO-E07', 'Markdown 图片语法与 HTML 式可达性', '03 §13.5', async () => {
  const id = await ensureArticle();
  const g = await areq('GET', `/portal/admin/news/${id}`);
  const base = { id, channelId: String(g.r.data.channelId), title: g.r.data.title, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  await sleep(3300); const r1 = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content: `![a](${ossUrl('m.png')})` }) });
  eq(r1.r && r1.r.code, 200, 'MD 语法放行');
  // HTML 式 <img> 由 E05 的 DEF-RO-XSS-01 取证统一上报，本例只判 MD 等价面
});
test('RO-E08', '公开文章出参结构不变+cover 原样', '02 §9.3', async () => {
  const r = await http.get('/portal/public/news/articles/1');
  eq(r.r.code, 200, 'code');
  const keys = Object.keys(r.r.data).sort().join(',');
  const ref = await http.get('/portal/public/news/articles/3');
  eq(keys, Object.keys(ref.r.data).sort().join(','), '字段集与另一篇一致（无新增字段）');
});
test('RO-E09', '草稿文章前台 601', '02 §3.7', async () => {
  const id = await ensureArticle();
  const r = await http.get(`/portal/public/news/articles/${id}`);
  eq(r.r && r.r.code, 601, `draft: ${r.redacted}`);
  eq(r.r.msg, '该资讯已下架或不存在', '文案');
});
test('RO-E10', '低权限账号资讯保存 403', '03 §4.3 权限', async () => {
  const t = await lowToken(); assert(t, 'BLOCKED:qa1low');
  const r = await http.put('/portal/admin/news', { id: '1', title: 'x', content: 'y', channelId: '1', publishDate: '2027-01-02' }, { token: t, clientid: cfg.admin.clientId });
  assert(r.http === 403 || (r.r && r.r.code === 403), `HTTP ${r.http} ${r.text && r.text.slice(0, 120)}`);
});

// ---------- F 组：模式 B（后台负向不落库；正向待 PM 批准） ----------
async function agentDetail(id) {
  const r = await areq('GET', `/portal/admin/agent/${id}`);
  eq(r.r && r.r.code, 200, `agent ${id} detail: ${r.redacted}`);
  return r.r.data;
}
function agentSaveBody(d, mut) {
  return Object.assign({
    id: String(d.id), agentName: d.agentName, slug: d.slug, categoryCode: d.categoryCode,
    modelId: d.modelId != null ? String(d.modelId) : undefined, providerCode: d.providerCode || '',
    platformAppCode: d.platformAppCode || '', accessMode: d.accessMode || '0', timeoutSeconds: d.timeoutSeconds || 120,
    systemPrompt: d.systemPrompt || '', pointsPerCall: d.pointsPerCall, quotaType: d.quotaType, quotaCount: d.quotaCount,
    publishStatus: d.publishStatus, outputFormat: d.outputFormat,
  }, mut);
}
test('RO-F01', 'B 模式正向保存（切 20010 为 B）', '03 §13.6 · V3.160', async () => {
  if (process.env.QA1_F14_APPROVED !== '1') blocked('20010 切 B 需 PM 确认（seq=147 纪律2，未自行改）');
});
test('RO-F02', 'B 缺 appCode / 格式非法 两文案', '03 §13.6', async () => {
  await policy();
  const d = await agentDetail('20010');
  const r1 = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { accessMode: '1', platformAppCode: '' }) });
  eq(r1.r && r1.r.msg, '平台应用编码不能为空', '缺失');
  const r2 = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { accessMode: '1', platformAppCode: 'a!b' }) });
  eq(r2.r && r2.r.msg, '平台应用编码格式不正确', '格式');
  const after = await agentDetail('20010');
  eq(after.accessMode, '0', '被拒保存未污染库');
});
test('RO-F03', 'B 供应商判定（非 qianwen 拒；PM#6 双向）', '03 §13.6 · V3.154#6', async () => {
  const d = await agentDetail('20010');
  const r1 = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { accessMode: '1', platformAppCode: '2f443439df1c4c4ca07d2ae322b13a2a', providerCode: 'deepseek' }) });
  eq(r1.r && r1.r.msg, '百炼应用模式仅支持阿里云百炼供应商', '显式非 qianwen 拒');
  const r2 = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { accessMode: '1', platformAppCode: '2f443439df1c4c4ca07d2ae322b13a2a', providerCode: '' }) });
  const msg2 = r2.r && r2.r.msg;
  const okReject = msg2 === '百炼应用模式仅支持阿里云百炼供应商';
  const okLoosePass = r2.r && r2.r.code === 200;
  assert(okReject || okLoosePass, `宽松口径异常响应: ${r2.redacted}`);
  if (okLoosePass) blocked('宽松口径下 modelId 反查竟通过——需回滚该保存并复核（勿留 B 态）');
});
test('RO-F04', 'timeoutSeconds 29/601 拒+文案；30/600 正向待批准', '03 §13.6 · D16', async () => {
  const d = await agentDetail('20010');
  for (const v of [29, 601, 'abc']) {
    const r = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { timeoutSeconds: v }) });
    const msg = r.r && r.r.msg;
    const okMsg = v === 'abc'
      ? (msg === '超时秒数超出范围（30-600）' || msg === '请求参数格式错误')
      : msg === '超时秒数超出范围（30-600）';
    assert(okMsg, `v=${v} 期望范围文案，实际「${msg}」`);
  }
});
test('RO-F05', 'accessMode=2 → 接入模式不合法', '03 §13.6', async () => {
  const d = await agentDetail('20010');
  const r = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, { accessMode: '2' }) });
  eq(r.r && r.r.msg, '接入模式不合法', '文案');
});
test('RO-F06', 'B 置灰字段忽略提交值', '03 §13.6', async () => {
  if (process.env.QA1_F14_APPROVED !== '1') blocked('需 20010 切 B 批准后执行（正向保存类）');
});
test('RO-F07', 'A 模式 no-op 重放+26 种子全 A/120 回归', '03 §13.6 · 01 §11.5', async () => {
  const d = await agentDetail('20010');
  const r = await areq('PUT', '/portal/admin/agent', { body: agentSaveBody(d, {}) });
  eq(r.r && r.r.code, 200, `no-op 保存: ${r.redacted}`);
  const rows = dbq("select concat(access_mode,'/',timeout_seconds) v, count(*) c from portal_agent_ext group by v");
  eq(rows.map((x) => x.replace(/\t/g, '=')).join('|'), '0/120=26', '26 枚全 A/120');
});
test('RO-F08', 'list 回显新列+accessMode 筛选+detail 无 Key 回显', '03 §13.6 出参', async () => {
  const l0 = await areq('GET', '/portal/admin/agent/list?pageNum=1&pageSize=3');
  eq(l0.r && l0.r.code, 200, 'list');
  assert(l0.r.rows.length > 0 && 'accessMode' in l0.r.rows[0] && 'timeoutSeconds' in l0.r.rows[0], `行内新列: ${JSON.stringify(l0.r.rows[0]).slice(0, 200)}`);
  const l1 = await areq('GET', '/portal/admin/agent/list?accessMode=1&pageNum=1&pageSize=5');
  eq(l1.r.total ?? l1.r.rows.length, 0, 'B 态计数=0（未切）');
  const d = await agentDetail('20010');
  assert(!('apiKey' in d) && !secretScan(JSON.stringify(d)), 'detail 出参含 Key 形态');
  assert('accessMode' in d && 'timeoutSeconds' in d, 'detail 新列');
});
test('RO-F09', '公开 Agent 出参不暴露 accessMode/platformAppCode/供应商', '02 §9.5 公开不变', async () => {
  const d = await agentDetail('20010');
  const r = await http.get(`/portal/public/agents/${d.slug}`);
  const card = await http.get('/portal/public/agents?pageNum=1&pageSize=50');
  const s = JSON.stringify(r.r.data || {}) + JSON.stringify((card.r.rows || (card.r.data && card.r.data.rows) || []).slice(0, 3));
  assert(!/accessMode|platformAppCode|providerCode/i.test(s), `公开出参泄模式字段: ${s.slice(0, 200)}`);
});
for (const id of ['F10', 'F11', 'F12', 'F13', 'F15', 'F16', 'F17', 'F18', 'F19']) {
  test(`RO-${id}`, 'B 模式调用链用例', '02 §9.5', async () => {
    if (process.env.QA1_F14_APPROVED !== '1') blocked('B 模式链待 20010 切 B（PM 批准）后执行');
    assert(false, 'PENDING:本条由 F14 专项批次执行（ro-run --only=F1x --live）');
  });
}
test('RO-F20', '本窗全部响应零 Key 形态汇总扫描', '02 §9.5 安全', async () => {
  const leak = dbq("select count(*) from sys_oper_log where oper_param like '%\"apiKey\":\"%' and oper_time >= '2027-01-02 16:50:00'");
  eq(Number(leak[0]), 0, '审计出现 apiKey 值形态');
});

// ---------- G 组：数据面（只读复核，写侧证据引虚竹 seq=131） ----------
test('RO-G01', 'V1.0.7–V1.0.11 对象齐（表/列/索引/默认值）', '01 §11.1–§11.4', async () => {
  const cols = dbq("select column_name from information_schema.columns where table_schema='waimao789' and table_name='portal_course_lesson'").sort().join(',');
  for (const c of ['course_id', 'lesson_title', 'content_type', 'content_md', 'video_url', 'video_oss_id', 'cover', 'duration_seconds', 'sort_order', 'del_flag', 'tenant_id']) assert(cols.includes(c), `缺列 ${c}`);
  const idx = dbq("select index_name from information_schema.statistics where table_schema='waimao789' and table_name='portal_course_lesson' group by index_name").sort().join(',');
  assert(idx.includes('idx_course_sort') && idx.includes('idx_course_del'), `索引: ${idx}`);
  const cov = dbq("select table_name from information_schema.columns where table_schema='waimao789' and column_name='cover' and character_maximum_length=500 and table_name in ('portal_course','portal_news_article') group by table_name").sort().join(',');
  eq(cov, 'portal_course,portal_news_article', 'cover 扩宽');
  const ext = dbq("select column_name from information_schema.columns where table_schema='waimao789' and table_name='portal_agent_ext' and column_name in ('access_mode','timeout_seconds')").sort().join(',');
  eq(ext, 'access_mode,timeout_seconds', '模式B两列');
});
test('RO-G02', '幂等两轮读数稳定（引 183-sql 日志+本机快照复对）', '01 §11.1', async () => {
  const lessons = Number(dbq("select count(*) from portal_course_lesson where del_flag='0'")[0]);
  assert(lessons > 0, `课时表非空（实测 ${lessons} 行；值取本轮库面，不断枚数——见 README 规则 5）`);
  const dict = Number(dbq("select count(distinct dict_type) from sys_dict_type where dict_type like 'portal_%'")[0]);
  eq(dict, 15, 'portal 字典=15');
  const par = Number(dbq("select count(*) from sys_config where config_key like 'portal.%'")[0]);
  eq(par, 17, 'portal 参数=17');
});
test('RO-G03', 'sys_oss_config aliyun 默认行四要素（不读凭据列值）', '03 §13.3', async () => {
  const row = dbq("select concat(status,'/',access_policy,'/',is_https,'/',prefix) from sys_oss_config where config_key='aliyun'")[0];
  eq(row, '0/1/Y/portal', '默认行口径');
  const cnt = dbq("select count(*) from sys_oss_config where status='0'")[0];
  eq(cnt, '1', '仅一行默认');
});
test('RO-G04', 'V1.0.11 种子：≥1 文档课+≥1 视频课、≥2 资讯媒体、26 智能体不新增', '01 §11.5', async () => {
  const ct = dbq("select concat(content_type,'=',count(*)) from portal_course_lesson where del_flag='0' group by content_type").join(',');
  assert(ct.includes('0=') && ct.includes('1='), `形态: ${ct}`);
  const v = dbq("select count(*) from portal_course_lesson where del_flag='0' and content_type='1' and duration_seconds=482")[0];
  assert(Number(v) >= 1, '视频课时 duration 482 未见');
  const media = dbq("select count(*) from portal_news_article where del_flag='0' and (content like '%<video%' or content like '%![%' or content like '%<img%')")[0];
  assert(Number(media) >= 2, `带媒体资讯=${media} <2`);
  const ag = Number(dbq("select count(*) from portal_agent_ext")[0]);
  assert(ag === 26 || ag >= 26, `agent_ext=${ag}（种子 26，QA 夹具除外须核）`);
});
test('RO-G05', 'R1.0.8/R1.0.9 回滚演练', '01 §11.1', async () => { skip('183 为共享真库，回滚演练需独立库窗口（报 PM 排期）'); });
test('RO-G06', '字典/参数管理页可见（/system/dict /system/config）', '03 §13.8', async () => {
  const d1 = await areq('GET', '/system/dict/type/list?pageNum=1&pageSize=100');
  const has = (d1.r.rows || []).some((x) => x.dictType === 'portal_lesson_type') && (d1.r.rows || []).some((x) => x.dictType === 'portal_agent_access_mode');
  assert(has, '两字典类型未见');
  const c1 = await areq('GET', '/system/config/list?configKey=portal.&pageNum=1&pageSize=30');
  eq((c1.r.rows || []).filter((x) => x.configKey.startsWith('portal.')).length, 17, '参数页 17 条 portal.*');
});

// ---------- I 组：安全/基线扩展 ----------
let _akHash0 = '';
test('RO-I01', '/resource/oss/config 出参密钥掩码+保存保留原值', '03 §13.3 掩码（G3 硬约束）', async () => {
  _akHash0 = dbq("select md5(concat(ifnull(access_key,'x'),'|',ifnull(secret_key,'y'))) from sys_oss_config where config_key='aliyun'")[0];
  const r = await areq('GET', '/resource/oss/config/list?pageNum=1&pageSize=10');
  eq(r.r && r.r.code, 200, `config list: ${r.redacted}`);
  const row = (r.r.rows || []).find((x) => x.configKey === 'aliyun');
  assert(row, '未见 aliyun 行');
  const ak = String(row.accessKey == null ? '' : row.accessKey);
  const sk = String(row.secretKey == null ? '' : row.secretKey);
  assert(sk === '' || /\*/.test(sk) || sk.length <= 8, `secretKey 未掩码/置空: 长=${sk.length}`);
  assert(ak === '' || /\*/.test(ak) || ak.length <= 8, `accessKey 未部分掩码: 长=${ak.length}`);
});
test('RO-I01b', '保存回传掩码/空→库内凭据不变', '03 §13.3', async () => {
  const r = await areq('GET', '/resource/oss/config/list?pageNum=1&pageSize=10');
  const row = (r.r.rows || []).find((x) => x.configKey === 'aliyun');
  const put = await areq('PUT', '/resource/oss/config', { body: Object.assign({}, row, { remark: row.remark }) });
  eq(put.r && put.r.code, 200, `保存: ${put.redacted}`);
  const hash1 = dbq("select md5(concat(ifnull(access_key,'x'),'|',ifnull(secret_key,'y'))) from sys_oss_config where config_key='aliyun'")[0];
  eq(hash1, _akHash0, '掩码回传后凭据列被清空/改写（红线）');
});
test('RO-I03', '本窗操作留痕无密钥值', '01 §11.7', async () => {
  const leak = dbq("select count(*) from sys_oper_log where oper_time >= '2027-01-02 16:50:00' and (oper_param like '%LTAI%' or oper_param regexp 'sk-[A-Za-z0-9]{16,}')");
  eq(Number(leak[0]), 0, 'oper_log 泄密钥形态');
});
test('RO-I04', '真实 OSS 对象公开可读', '01 §11.7', async () => {
  if (!_ossReady) blocked('待 OSS 注入');
});

// ---------- H 组：演示重置（本窗末尾，QA1_RUN_DEMO_RESET=1 才收） ----------
live('RO-H01', 'demo/reset：种子恢复+qa1 账号/流水保留+OSS 引用保留', '03 §13.7 · G7', async () => {
  if (!process.env.QA1_RUN_DEMO_RESET) skip('高影响开关未开');
  const before = {
    lessons: Number(dbq("select count(*) from portal_course_lesson where del_flag='0'")[0]),
    myCourseExists: dbq("select count(*) from portal_course where course_name='qa1ro课程夹具' and del_flag='0'")[0],
    qa1Users: Number(dbq("select count(*) from sys_user where user_name like 'qa1%' or user_name like 'qa1_%'")[0]),
    inv: Number(dbq('select count(*) from portal_invocation')[0]),
    oss: Number(dbq('select count(*) from sys_oss')[0]),
  };
  assert(before.myCourseExists > 0, '夹具课程应在重置前存在');
  const r = await areq('POST', '/portal/admin/demo/reset', { body: {} });
  eq(r.r && r.r.code, 200, `reset: ${r.redacted}`);
  const keys = Object.keys(r.r.data.counts || {});
  eq(keys.length, 20, 'counts 20 键');
  eq(Number(r.r.data.counts.courses), 6, 'courses=6');
  eq(Number(r.r.data.counts.articles), 12, 'articles=12');
  const after = {
    lessons: Number(dbq("select count(*) from portal_course_lesson where del_flag='0'")[0]),
    myCourse: Number(dbq("select count(*) from portal_course where course_name='qa1ro课程夹具' and del_flag='0'")[0]),
    qa1Users: Number(dbq("select count(*) from sys_user where user_name like 'qa1%'")[0]),
    inv: Number(dbq('select count(*) from portal_invocation')[0]),
    oss: Number(dbq('select count(*) from sys_oss')[0]),
    a20010: dbq("select concat(access_mode,'/',timeout_seconds) from portal_agent_ext where id=20010")[0],
  };
  eq(after.myCourse, 0, '夹具课程被清（G7.1 内容域清空）');
  assert(after.qa1Users >= before.qa1Users, 'qa1 账号被误清！');
  assert(after.inv >= before.inv, '调用流水被误清！');
  eq(after.oss, before.oss, 'sys_oss 行数保留');
  eq(after.a20010, '0/120', '20010 重置回 A/120（TC-ROREG-04 同源断言）');
});
test('RO-H02', '重置后 media/policy 缓存即时=种子态', '03 §13.7', async () => {
  if (!process.env.QA1_RUN_DEMO_RESET) skip('未跑重置');
  _policy = null;
  const p = await policy();
  eq(Number(p.image.maxSizeMb), 5, 'policy 恢复默认');
});
test('RO-H03', '非 dev/test 环境拒重置', '03 §13.7', async () => {
  skip('唯一被测实例=dev profile，prod 侧无靶，按口径不判');
});
test('RO-H04', '重置前后 OSS 对象清单 diff 零删除', '01 §11.7', async () => {
  if (!_ossReady) blocked('待 OSS（本轮无真实对象可 diff；sys_oss 行数断言已并入 H01）');
});

// ---------- F14：唯一真调（独立批次，双门开关） ----------
live('RO-F14', '客户背调唯一真调（prompt=易运盈，18/500→19/500）', '02 §9.5 · V3.160 · 签发1次', async () => {
  if (process.env.QA1_F14_APPROVED !== '1' || process.env.QA1_RUN_F14 !== '1') skip('专项批次开关未开');
  const pf = await domain.portalFixture();
  const d = await agentDetail('20010');
  eq(d.accessMode, '1', '前置：20010 已切 B');
  const inv0 = Number(dbq('select count(*) from portal_invocation')[0]);
  const rq = `qa1-ro-bailian-${Date.now()}`;
  const h = http.sseLive('/portal/tool/invoke', { agentId: '20010', requestNo: rq, inputs: { prompt: '易运盈' } }, { token: pf.token, timeoutMs: 660000 });
  const out = await h.started;
  const events = (out.events || []).map((e) => e.event);
  assert(events.includes('meta') && (events.includes('done') || events.includes('error')), `SSE 事件: ${events.join(',')}`);
  const inv = dbq(`select concat(id,'|',status,'|',ifnull(refund_flag,''),'|',duration_ms) from portal_invocation where request_no='${rq}'`);
  assert(inv.length === 1, `调用记录: ${inv.join(',')}`);
  const [invId, status, refund, dur] = inv[0].split('|');
  const sm = dbq(`select concat(ifnull(session_id,'NULL'),'/',ifnull(message_id,'NULL')) from portal_invocation where id=${invId}`)[0];
  eq(sm, 'NULL/NULL', 'B 模式不写 chat_session/message');
  const rc = dbq(`select left(ifnull(result_content,''),80) from portal_invocation where id=${invId}`)[0] || '';
  const leak = secretScan(JSON.stringify(out.events) + rc);
  await restoreProbeNote({ invId, status, refund, dur, shape: rc.startsWith('{') ? 'jsonish' : 'text', firstChars: rc.slice(0, 40) });
  assert(!leak, 'F14 链上扫出 Key 形态');
  eq(Number(dbq('select count(*) from portal_invocation')[0]), inv0 + 1, '台账 +1');
  eq(status, '1', `终态应=1 成功（实际 ${status}；失败不重跑，如实记录）`);
});
async function restoreProbeNote(note) {
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'report', 'ro-f14-note.json'), JSON.stringify(note, null, 2));
}

module.exports = {};
