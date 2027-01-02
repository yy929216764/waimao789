// F-2 专项小窗（R-QA1，6039@8d9b7b9）：P0 修复验证 + 上窗 FAIL 翻测 + F 链 + F14 唯一真调 + 窗末 reset 复验
// 用例前缀 RO2-；真调仅 RO2-F14 一条（live 门），其余链上用例均不再触达真实网关（源码旁证 PortalBailianChannel 守卫先行）。
'use strict';
const { spawnSync } = require('child_process');
const http = require('../lib/http');
const { cfg } = require('../lib/config');
const { test, live, gate, assert, eq, skip, blocked } = require('../lib/testkit');
const domain = require('../lib/domain');

const MYSQL = 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe';
function dbq(sql) {
  const r = spawnSync(MYSQL, ['--default-character-set=utf8mb4', '-h', cfg.db.host, '-u', cfg.db.user, '-D', cfg.db.database, '-N', '-B', '-e', sql], {
    env: Object.assign({}, process.env, { MYSQL_PWD: cfg.db.password }), encoding: 'utf8', timeout: 30000,
  });
  if (r.status !== 0) throw new Error(`DB 查询失败: ${(r.stderr || '').split('\n')[0]}`);
  return (r.stdout || '').replace(/\r/g, '').trim().split('\n').filter((x) => x !== '');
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
const APPID = '2f443439df1c4c4ca07d2ae322b13a2a';
const QM = '2110000000000000001';
async function agentDetail() {
  const r = await areq('GET', '/portal/admin/agent/20010');
  eq(r.r && r.r.code, 200, `detail: ${r.redacted}`);
  return r.r.data;
}
let _policy = null;
async function policy() {
  if (!_policy) {
    const r = await http.get('/portal/public/media/policy');
    eq(r.http, 200, 'policy http');
    _policy = r.r.data;
  }
  return _policy;
}
const hostOf = () => (_policy && _policy.ossHosts && _policy.ossHosts[0]) || 'oss-cn-beijing.aliyuncs.com';

// ---------- ① 首步：reset 验 P0（V3.169 裁定：models=9；20010 回种子 app_code=NULL；作 GATE 断批） ----------
gate('RO2-H01', '首步 reset 200+counts+种子恢复+20010 回种子（NULL/0/120/4 字段）+models=9', '03 §13.7 · DEF-RO-RESET-01 · V3.169', async () => {
  const r = await areq('POST', '/portal/admin/demo/reset', { body: {} });
  eq(r.r && r.r.code, 200, `reset: ${r.redacted}`);
  eq(Object.keys(r.r.data.counts || {}).length, 20, 'counts 20 键');
  eq(Number(r.r.data.counts.courses), 6, 'courses=6');
  eq(Number(r.r.data.counts.articles), 12, 'articles=12');
  eq(Number(r.r.data.counts.models), 9, `models 种子段=9（V3.169 裁定：101–108＋110；qianwen 行段外不计，实际 ${r.r.data.counts.models}）`);
  assert(Number(dbq("select count(*) from portal_course_lesson where del_flag='0'")[0]) > 0, 'reset 后课时表非空（V1.0.11 已重播；不断枚数——见 README 规则 5）');
  const st = dbq("select concat(access_mode,'/',timeout_seconds,'/',ifnull(platform_app_code,'NULL')) from portal_agent_ext where id=20010")[0];
  eq(st, '0/120/NULL', '20010 回种子态（V3.169：app_code 复位 NULL，库面残留清除）');
  const fld = Number(dbq("select count(*) from portal_agent_field where agent_id=20010 and del_flag='0'")[0]);
  eq(fld, 4, '原 4 字段恢复（2001001–04，reset 重放 V1.0.3；仍缺=新缺陷）');
  const ag = await agentDetail();
  eq(ag.slug, 'linkedin-prospect', '原 slug 恢复');
  const qm = dbq(`select count(*) from chat_model where id=${QM} and status='0'`)[0];
  eq(qm, '1', 'qianwen 模型行 reset 后保留');
});

// ---------- ② 上窗 FAIL 翻测 ----------
test('RO2-B01', 'policy 四键+默认值=sys_config 一致', '02 §9.4', async () => {
  const p = await policy();
  eq(Number(p.image.maxSizeMb), 5, 'image 5');
  eq(Number(p.video.maxSizeMb), 200, 'video 200');
  const dbv = dbq("select concat(config_key,'=',config_value) from sys_config where config_key like 'portal.media%' order by config_key").join('|');
  assert(dbv.includes('portal.media.image.maxSizeMb=5') && dbv.includes('portal.media.allowedDomains='), `DB: ${dbv}`);
});
test('RO2-B04', 'portal.media.* 保存→policy 即时（EVICT-01 翻绿）', '01 §11.6', async () => {
  const o1 = await setCfg('portal.media.image.maxSizeMb', '8', 'B04');
  _policy = null;
  const p = await policy();
  const hit0 = Number(p.image.maxSizeMb) === 8;
  await sleep(10000);
  _policy = null;
  const pd = await policy();
  const hitd = Number(pd.image.maxSizeMb) === 8;
  await setCfg('portal.media.image.maxSizeMb', o1, 'B04回');
  await sleep(4000);
  _policy = null;
  const p2 = await policy();
  assert(hit0, `改8立读=${p.image.maxSizeMb}；10s后=${pd.image.maxSizeMb}${hitd ? '（最终一致但非即时→EVICT-01 半修：驱逐未触达 policy 依赖的 sys_config 缓存层）' : '（300s TTL 内仍不收敛）'}｜回滚后=${p2.image.maxSizeMb}`);
  eq(Number(p2.image.maxSizeMb), 5, '回滚后读数复位');
});
test('RO2-B03', 'allowedDomains 加白拆分+空串经 API 复位（GAP-CFG-EMPTY P2）', '02 §9.4', async () => {
  const o = await setCfg('portal.media.allowedDomains', 'qa1-a.example.com,qa1-b.example.org', 'B03加白');
  _policy = null;
  const p = await policy();
  const okSplit = p.allowedImageHosts.includes('qa1-a.example.com') && p.allowedImageHosts.includes('qa1-b.example.org');
  const back = await setCfg('portal.media.allowedDomains', '', 'B03清空');
  _policy = null;
  const p2 = await policy();
  assert(okSplit, `加白拆分: ${JSON.stringify(p.allowedImageHosts)}`);
  assert(back.ok, `空串经 API 保存失败（P2 未修）: ${back.msg}`);
  eq(p2.allowedImageHosts.length, 0, '清空即时');
});
async function setCfg(key, val, note) {
  const list = await areq('GET', `/system/config/list?configKey=${key}&pageNum=1&pageSize=5`);
  const row = (list.r.rows || []).find((x) => x.configKey === key);
  assert(row, `参数行缺失 ${key}`);
  await sleep(3300);
  const put = await areq('PUT', '/system/config', { body: Object.assign({}, row, { configValue: val }) });
  const ok = put.r && put.r.code === 200;
  const now = dbq(`select concat('v=',ifnull(config_value,'NULL')) from sys_config where config_key='${key}'`)[0];
  if (ok) assert(now === `v=${val}`, `保存后库值不符: ${now}`);
  return { ok, msg: (put.r && put.r.msg) || '', orig: row.configValue, note };
}
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
test('RO2-A08', '图片 6MB>5MB 拒于白名单层（EVICT-01 修后不再误放行）', '03 §13.2 ⑤', async () => {
  const a = await adm();
  const fd = new FormData();
  fd.append('bizType', 'course');
  fd.append('file', new Blob([Buffer.alloc(6 * 1024 * 1024, 1)], { type: 'image/png' }), 'qa1ro-a08.png');
  const res = await fetch(cfg.baseUrl + '/portal/admin/media/upload', { method: 'POST', headers: { Authorization: `Bearer ${a.token}`, clientid: a.cid }, body: fd });
  const r = await res.json().catch(() => null);
  eq(r && r.msg, '文件大小超过图片上限 5MB', `实际: ${JSON.stringify(r).slice(0, 150)}`);
});
test('RO2-C02r', '重建课时夹具（翻测前置）', '03 §13.4', async () => {
  const add = await areq('POST', '/portal/admin/course', {
    body: { courseName: 'qa1roF2课程', subTitle: 'f2', lecturer: 'qa1f2', orgName: 'qa1', level: 'basic', lessonCount: 1, durationMinutes: 8, tags: ['qa1f2'], intro: 'f2', status: '0', sortOrder: 98, outline: [{ sectionTitle: 's', content: 'c' }] },
  });
  eq(add.r && add.r.code, 200, `建课: ${add.redacted}`);
  const list = await areq('GET', '/portal/admin/course/list?courseName=qa1roF2课程&pageNum=1&pageSize=5');
  const row = (list.r.rows || []).find((x) => x.courseName === 'qa1roF2课程');
  assert(row, '未见课程');
  globalThis.__f2cid = String(row.id);
});
test('RO2-C11', '课时新增后公开详情即时（EVICT-02 翻绿）', '01 §11.6 · 02 §9.2', async () => {
  const cid = globalThis.__f2cid;
  const add = await areq('POST', `/portal/admin/course/${cid}/lesson`, { body: { lessonTitle: 'qa1f2课时1', contentType: '0', contentMd: 'f2 cache' } });
  eq(add.r && add.r.code, 200, `建课时: ${add.redacted}`);
  const p = await http.get(`/portal/public/courses/${cid}`);
  eq(p.r && p.r.code, 200, `公开读: ${p.redacted}`);
  assert((p.r.data.lessons || []).some((x) => x.lessonTitle === 'qa1f2课时1'), '公开详情未即时含新课时（EVICT-02 未修好）');
});
test('RO2-E01r', '资讯夹具建档（翻测前置）', '03 §4.3', async () => {
  const ch = await areq('GET', '/portal/admin/news/channel/list');
  const chId = String(((ch.r.data || ch.r.rows || [])[0] || {}).id);
  const add = await areq('POST', '/portal/admin/news', { body: { channelId: chId, title: 'qa1roF2资讯', summary: 's', content: '正文', publishDate: '2027-01-02', isDraft: '1', status: '1' } });
  eq(add.r && add.r.code, 200, `建档: ${add.redacted}`);
  const list = await areq('GET', '/portal/admin/news/article/list?title=qa1roF2资讯&pageNum=1&pageSize=5');
  globalThis.__f2aid = String((list.r.rows || []).find((x) => x.title === 'qa1roF2资讯').id);
});
async function artPut(content) {
  const g = await areq('GET', `/portal/admin/news/${globalThis.__f2aid}`);
  const base = { id: globalThis.__f2aid, channelId: String(g.r.data.channelId), title: g.r.data.title, publishDate: String(g.r.data.publishDate).slice(0, 10), isDraft: '1', status: '1' };
  await sleep(3300);
  const r = await areq('PUT', '/portal/admin/news', { body: Object.assign({}, base, { content }) });
  return r;
}
test('RO2-E05', 'XSS 修复后 HTML 媒体可达白名单：非法拒/合法放行', '03 §13.5 ③', async () => {
  const bad = '前文 <video controls src="https://evil.example.com/a.mp4"></video>';
  const r1 = await artPut(bad);
  eq(r1.r && r1.r.msg, '正文视频地址须为 OSS 上传的 mp4/webm 地址', `非法域应拒: ${r1.redacted}`);
  const r2 = await artPut('前文 <video controls src="https://oss-cn-beijing.aliyuncs.com/a.avi"></video>');
  eq(r2.r && r2.r.msg, '正文视频地址须为 OSS 上传的 mp4/webm 地址', '坏扩展应拒');
  const r3 = await artPut(`前文 <video controls playsinline preload="metadata" src="https://${hostOf()}/portal/2027/01/02/qa1f2.mp4"></video>`);
  eq(r3.r && r3.r.code, 200, `合法 OSS mp4 应放行: ${r3.redacted}`);
  const db = dbq(`select content from portal_news_article where id=${globalThis.__f2aid}`)[0] || '';
  assert(/<video/i.test(db), `合法 video 标签未入库（XSS 剥离残留？）: ${db.slice(0, 120)}`);
});
test('RO2-E06', 'autoplay 保存层剥离（库侧复核）', '03 §13.5 · 02 §9.3', async () => {
  const r = await artPut(`前文 <video autoplay controls src="https://${hostOf()}/portal/qa1f2-ap.mp4"></video>`);
  eq(r.r && r.r.code, 200, `保存: ${r.redacted}`);
  const db = dbq(`select content from portal_news_article where id=${globalThis.__f2aid}`)[0] || '';
  assert(/<video/i.test(db), '标签被剥离（excludeUrls 未生效？）');
  assert(!/autoplay/i.test(db), `库内仍含 autoplay: ${db.slice(0, 160)}`);
});
test('RO2-E03r', '非法协议仍拒+img 白名单不误伤', '03 §13.5 ①②', async () => {
  const r1 = await artPut('前文 <img src="javascript:alert(1)">');
  eq(r1.r && r1.r.msg, '正文包含不允许的链接协议', `js 协议: ${r1.redacted}`);
  const r2 = await artPut(`前文 <img src="https://${hostOf()}/portal/qa1f2.png" alt="a" onclick="x" style="y">`);
  eq(r2.r && r2.r.code, 200, `合法 img 放行: ${r2.redacted}`);
});

// ---------- ③ 20010 先 A 绑 qianwen → 切 B（V3.160 + R-10 授权） ----------
test('RO2-F01a', 'A 态保存绑定 qianwen 模型（R-10 第 1 级 Key 前置）', '03 §13.6 · V3.166', async () => {
  const d = await agentDetail();
  const body = agentBody(d, { accessMode: '0', modelId: QM, providerCode: 'qianwen' });
  const r = await areq('PUT', '/portal/admin/agent', { body });
  eq(r.r && r.r.code, 200, `A 态绑 qianwen: ${r.redacted}`);
  const dbm = dbq("select model_id from agent_info where id=20010")[0];
  eq(String(dbm), QM, '库中绑定=qianwen 行');
});
function agentBody(d, mut) {
  return Object.assign({
    id: '20010', agentName: d.agentName, slug: d.slug, categoryCode: d.categoryCode,
    modelId: d.modelId != null ? String(d.modelId) : QM, providerCode: d.providerCode || 'qianwen',
    platformAppCode: d.platformAppCode || '', accessMode: d.accessMode || '0', timeoutSeconds: d.timeoutSeconds || 120,
    systemPrompt: d.systemPrompt || '', pointsPerCall: d.pointsPerCall, quotaType: d.quotaType, quotaCount: d.quotaCount,
    publishStatus: d.publishStatus, outputFormat: d.outputFormat,
  }, mut);
}
test('RO2-F01b', '切 B 全量配置（客户背调/V3.160 清单）', '03 §13.6 · V3.160', async () => {
  const d = await agentDetail();
  const r = await areq('PUT', '/portal/admin/agent', {
    body: agentBody(d, {
      accessMode: '1', platformAppCode: APPID, providerCode: 'qianwen', timeoutSeconds: 600,
      agentName: '客户背调', slug: 'customer-background-check',
      subTitle: '输入公司名称，自动检索公开信息并汇总客户背景调查要点',
      summary: '输入公司名称，由百炼平台智能体检索并汇总公开信息，输出客户背景调查概览与关注要点，供业务决策参考。',
      tags: ['客户背调', '背调', '客户开发'], outputFormat: '0',
    }),
  });
  eq(r.r && r.r.code, 200, `B 保存: ${r.redacted}`);
  const st = dbq("select concat(access_mode,'/',timeout_seconds,'/',platform_app_code) from portal_agent_ext where id=20010")[0];
  eq(st, `1/600/${APPID}`, '库面三列');
  const f = await areq('PUT', '/portal/admin/agent/20010/fields', { body: [{ fieldKey: 'prompt', fieldLabel: '公司名称', fieldType: 'text', required: true, placeholder: '例如：易运盈', sortOrder: 1 }] });
  eq(f.r && f.r.code, 200, `单字段保存: ${f.redacted}`);
  const fl = dbq("select concat(field_key,'/',field_label,'/',required) from portal_agent_field where agent_id=20010 and del_flag='0'");
  eq(fl.join(','), 'prompt/公司名称/1', '仅 1 字段 prompt=公司名称 必填');
});
test('RO2-F06', 'B 态置灰字段提交被忽略保原值', '03 §13.6', async () => {
  const d = await agentDetail();
  const before = dbq("select concat(model_id,'|',ifnull(system_prompt,'')) from agent_info a join portal_agent_ext e on e.id=a.id where a.id=20010")[0];
  const r = await areq('PUT', '/portal/admin/agent', { body: agentBody(d, { modelId: '1', systemPrompt: '不应生效', enableThinking: true, mcpToolIds: ['999999'] }) });
  eq(r.r && r.r.code, 200, `B 态保存: ${r.redacted}`);
  const after = dbq("select concat(model_id,'|',ifnull(system_prompt,'')) from agent_info a join portal_agent_ext e on e.id=a.id where a.id=20010")[0];
  eq(after, before, '置灰字段保原值');
});
test('RO2-F08', '列表 accessMode=1 计数=1+回显新列', '03 §13.6 出参', async () => {
  const l = await areq('GET', '/portal/admin/agent/list?accessMode=1&pageNum=1&pageSize=10');
  eq(l.r && l.r.code, 200, 'list');
  eq(Number(l.r.total), 1, 'B 态唯一=20010');
  eq(String(l.r.rows[0].id), '20010', '行=20010');
});
test('RO2-F09', '公开出参不暴露模式字段（B 态复验）', '02 §9.5 公开不变', async () => {
  const r = await http.get('/portal/public/agents/customer-background-check');
  eq(r.r && r.r.code, 200, 'slug 详情可读');
  const s = JSON.stringify(r.r.data);
  assert(!/accessMode|platformAppCode|providerCode/i.test(s), `公开出参泄字段: ${s.slice(0, 180)}`);
});

// ---------- ④ F 链（不再触达真实网关者执行；触达者 BLOCK 报 PM） ----------
test('RO2-F11', 'B 模式缺必填 prompt → 前置拒绝不建调用', '02 §9.5 前置 · §5.2', async () => {
  const pf = await domain.portalFixture();
  const inv0 = Number(dbq('select count(*) from portal_invocation')[0]);
  const r = await http.post('/portal/tool/invoke', { agentId: '20010', requestNo: `qa1-f2-f11-${Date.now()}`, inputs: {} }, { token: pf.token, headers: { Accept: 'application/json' } });
  assert(r.r && r.r.code === 500 && /公司名称/.test(r.r.msg || ''), `文案应含必填标签: ${r.redacted}`);
  eq(Number(dbq('select count(*) from portal_invocation')[0]), inv0, '未建调用记录');
});
test('RO2-F18', 'B 脏配置（appCode 置空）→ 模型失败退回，未派网关', '03 §13.6 · 乔峰口径(1) · PortalBailianChannel 守卫前置', async () => {
  const pf = await domain.portalFixture();
  const before = Number(dbq('select count(*) from portal_invocation')[0]);
  dbq("update portal_agent_ext set platform_app_code='' where id=20010");
  const rq = `qa1-f2-f18-${Date.now()}`;
  const r = await http.post('/portal/tool/invoke', { agentId: '20010', requestNo: rq, inputs: { prompt: '测试脏配置' } }, { token: pf.token, headers: { Accept: 'application/json' } });
  dbq(`update portal_agent_ext set platform_app_code='${APPID}' where id=20010`);
  const rows = dbq(`select concat(status,'|',ifnull(refund_flag,''),'|',duration_ms,'|',left(ifnull(fail_reason,''),20)) from portal_invocation where request_no='${rq}'`);
  assert(rows.length === 1, `记录: ${rows.join(',')}`);
  const [status, refund, dur, fr] = rows[0].split('|');
  eq(status, '2', '失败终态');
  assert(Number(dur) < 10000, `耗时 ${dur}ms 过大，疑似真派网关`);
  const ref = dbq(`select count(*) from portal_credit_record where invocation_id=(select id from portal_invocation where request_no='${rq}') and change_type='refund'`)[0];
  const rf = dbq(`select refund_flag from portal_invocation where request_no='${rq}'`)[0];
  assert(String(rf) === '1' || Number(ref) >= 1, `失败未见退回标记/退款流水（rf=${rf}, credit=${ref}）`);
  eq(Number(dbq('select count(*) from portal_invocation')[0]), before + 1, '仅本条记录新增');
});
test('RO2-F19', '脏配置固定文案+审计零密钥', '02 §9.5 固定文案', async () => {
  const last = dbq("select concat(ifnull(fail_reason,''),'|',left(ifnull(result_content,''),0)) from portal_invocation order by id desc limit 1")[0];
  assert(/^模型调用失败/.test(last) || last.startsWith('|'), `fail_reason: ${last}`);
  const leak = dbq("select count(*) from portal_invocation where request_no like 'qa1-f2-%' and (result_content like '%Bearer %' or result_content regexp 'sk-[A-Za-z0-9]{16,}')");
  eq(Number(leak[0]), 0, 'invocation 扫出 Key 形态');
});
test('RO2-F15', 'B 取消/手动退款', '02 §9.5 取消', async () => { blocked('真调签发仅 1 次归 F14；取消需二次生成中调用，等 PM 加签或 stub 通道窗复测'); });
test('RO2-F16', '单智能体超时 600 生效', '02 §9.5 有效超时', async () => {
  const dur = dbq("select duration_ms from portal_invocation where request_no like 'qa1-ro-bailian-%' and status='1' order by id desc limit 1");
  if (!dur.length) blocked('F14 未成功，无从判定');
  if (Number(dur[0]) > 120000) return; // 观测：时长>120s 即证 600s 档生效（记 PASS 于 F14 附注）
  assert(false, `OBS: F14 duration=${dur[0]}ms ≤120s，超时 600 vs 全局 120 无差异样本，判定挂 BLOCK（报 PM）`);
});
test('RO2-F17', '脏超时回退全局 120', '01 §11.3 生效口径', async () => { blocked('需再触网关的长时观测（601/NULL 脏值+真实等待），预算内不可行，等 stub 窗'); });
live('RO2-F14', '唯一真调：quote→invoke(SSE)→done→对账（18/500→19/500）', '02 §9.5 · V3.160 · 签发 1 次', async () => {
  const pf = await domain.portalFixture();
  const q = await http.get('/portal/tool/agents/20010/quote', { token: pf.token });
  eq(q.r && q.r.code, 200, `quote: ${q.redacted}`);
  const inv0 = Number(dbq('select count(*) from portal_invocation')[0]);
  const pts0 = dbq(`select ifnull(sum(points),0) from portal_credit_record where user_id=(select user_id from sys_user where login_email='${pf.email}')`)[0];
  const rq = `qa1-ro-bailian-${Date.now()}`;
  const h = http.sseLive('/portal/tool/invoke', { agentId: '20010', requestNo: rq, inputs: { prompt: '易运盈' } }, { token: pf.token, timeoutMs: 660000 });
  const out = await h.started;
  const events = out.events || [];
  const names = events.map((e) => e.event);
  assert(names.includes('meta'), `SSE 无 meta（kind=${out.kind}）: ${JSON.stringify(out.r || out.text || out.error || '').slice(0, 200)}`);
  assert(names.includes('done') || names.includes('error'), `事件集: ${names.join(',')}`);
  const row = dbq(`select concat(id,'|',status,'|',duration_ms) from portal_invocation where request_no='${rq}'`);
  eq(row.length, 1, '调用记录 1 行');
  const [invId, status, dur] = row[0].split('|');
  eq(status, '1', `F14 终态应成功（失败则不重跑，如实记录）：${row[0]}`);
  const sm = dbq(`select concat(ifnull(session_id,'NULL'),'/',ifnull(message_id,'NULL')) from portal_invocation where id=${invId}`)[0];
  eq(sm, 'NULL/NULL', 'B 模式不写 chat_session/message（F12）');
  const rc = dbq(`select left(ifnull(result_content,''),400) from portal_invocation where id=${invId}`)[0] || '';
  assert(rc.trim().length > 0, 'result_content 为空');
  const ij = dbq(`select input_json from portal_invocation where id=${invId}`)[0] || '';
  assert(/"prompt"/.test(ij) && /易运盈/.test(ij), `入参快照应为 prompt=易运盈: ${ij.slice(0, 120)}`);
  eq(Number(dbq('select count(*) from portal_invocation')[0]), inv0 + 1, '本窗真调仅 +1（F18 为守卫前失败另计，F14 唯一触达）');
  const refund = dbq(`select count(*) from portal_credit_record where invocation_id=${invId} and change_type='refund'`)[0];
  eq(Number(refund), 0, '成功样本不应有退款');
  const leak = secretScan(JSON.stringify(events).slice(0, 20000) + rc);
  assert(!leak, 'F14 链上扫出 Key 形态');
  globalThis.__f14 = { invId, dur, rq, shape: /[#*]|^\d+\./m.test(rc) ? 'markdown' : 'plain', head: rc.slice(0, 60), pts0 };
});
live('RO2-F13', '同 requestNo 重放=幂等三分支，不重复扣费不新增记录', '02 §5.4 · §9.5', async () => {
  const f = globalThis.__f14 || {};
  if (!f.rq) blocked('F14 未成功，无重放母记录');
  const pf = await domain.portalFixture();
  const inv0 = Number(dbq('select count(*) from portal_invocation')[0]);
  const h = http.sseLive('/portal/tool/invoke', { agentId: '20010', requestNo: f.rq, inputs: { prompt: '易运盈' } }, { token: pf.token, timeoutMs: 60000 });
  const out = await h.started;
  const doneEv = (out.events || []).find((e) => e.event === 'done');
  assert(doneEv, `重放应回放 done：${JSON.stringify(out).slice(0, 200)}`);
  eq(Number(dbq('select count(*) from portal_invocation')[0]), inv0, '重放不新增记录');
});

// ---------- ⑤ 窗末复验（切 B 回种子 + 卫生） ----------
live('RO2-Z01', '窗末 reset：20010 切 B 后回种子态(NULL/0/120/4 字段)+qianwen 行保留+媒体参数种子态', '03 §13.7 · V3.169 判点', async () => {
  const r = await areq('POST', '/portal/admin/demo/reset', { body: {} });
  eq(r.r && r.r.code, 200, `reset: ${r.redacted}`);
  eq(Number(r.r.data.counts.models), 9, 'models 种子段=9（V3.169）');
  const st = dbq("select concat(access_mode,'/',timeout_seconds,'/',ifnull(platform_app_code,'NULL')) from portal_agent_ext where id=20010")[0];
  eq(st, '0/120/NULL', '切 B 后重置回种子态（含 app_code 复位 NULL）');
  const ag = await agentDetail();
  eq(ag.slug, 'linkedin-prospect', 'slug/name 回种子');
  eq(ag.agentName, '领英潜客画像与开场白', '名称回种子');
  const fld = Number(dbq("select count(*) from portal_agent_field where agent_id=20010 and del_flag='0'")[0]);
  eq(fld, 4, '4 字段恢复');
  eq(dbq(`select count(*) from chat_model where id=${QM}`)[0], '1', 'qianwen 模型行保留（reset 不删）');
  const key = dbq(`select case when api_key is null or api_key='' then 'EMPTY' else 'SET' end from chat_model where id=${QM}`)[0];
  eq(key, 'SET', 'api_key 状态 SET（不报值）');
  // 卫生核对：F2 夹具与参数归种子
  const cid = globalThis.__f2cid;
  if (cid) eq(dbq(`select count(*) from portal_course where id=${cid} and del_flag='0'`)[0], '0', 'f2 夹具课被内容域清空（G7.1）');
  eq(dbq("select config_value from sys_config where config_key='portal.media.image.maxSizeMb'")[0], '5', 'V1.0.10 重放参数=5');
});
live('RO2-Z02', 'F2 资讯夹具随重置清除', 'G7.1', async () => {
  const id = globalThis.__f2aid;
  if (!id) blocked('无夹具');
  eq(dbq(`select count(*) from portal_news_article where id=${id} and del_flag='0'`)[0], '0', 'f2 资讯已清');
});

module.exports = {};
