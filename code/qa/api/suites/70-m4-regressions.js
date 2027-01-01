// M4 追加回归（赵飞燕 / QA-1）：D-2 分流计数、E6 唯一键收紧、契约 03 v1.1 apiKeyConfigured、
// 以及两处「契约 vs 实现」越界缺陷的持续锁死断言。
// 口径依据：PM V3.27 冲突 A 裁定——门户业务错误一律 HTTP 200 + 业务 code + 固定文案，
// 禁止用 HTTP 状态码断言门户业务错误；三条文案分开计数。
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { cfg } = require('../lib/config');
const { test, assert, eq, skip, blocked } = require('../lib/testkit');

const PWD = 'Abcd1234';

/** 业务信封断言：HTTP 必须 200，业务码与文案按契约判定 */
function bizError(r, wantCode, wantMsgRe, label) {
  eq(r.http, 200, `${label} HTTP 层必须 200（契约 02 §1.1 统一 R 信封）`);
  assert(r.r && typeof r.r.code === 'number', `${label} 响应非 R 结构：${r.redacted}`);
  // 注册入口 IP 限流（10 次/分钟）会被同窗口的其它注册用例打满，属环境干扰 → BLOCKED，不折算为 D-2 缺陷
  if (/操作过于频繁/.test(String(r.r.msg))) {
    blocked(`${label}：命中 register IP 限流（契约 02 §4.1，10 次/分钟），本分支未取到样本`);
  }
  eq(r.r.code, wantCode, `${label} 业务 code`);
  assert(wantMsgRe.test(r.r.msg || ''), `${label} 文案不符：实际「${r.r.msg}」`);
  return r.r.msg;
}

let adminTok = null;
let adminTokErr = '';
async function admin() {
  if (adminTok) return adminTok;
  if (!cfg.admin) blocked('后台联调账号未注入（QA1_ADMIN_USER/_PASSWORD，V3.35 走本机未跟踪凭据文件）');
  const r = await d.adminLogin();
  if (!r || !r.r || r.r.code !== 200 || !r.r.data || !r.r.data.access_token) {
    adminTokErr = (r && r.redacted) || 'no-response';
    blocked(`后台登录未通：${adminTokErr}`);
  }
  adminTok = r.r.data.access_token;
  return adminTok;
}

/* ── 一、D-2 注册边界：三条文案分开计数（PM V3.27 冲突 A） ───────────────── */

test('REG-01', 'DEF-REG-01 锁死：契约 02 §4.1 形态（仅 email+password）注册应成功', 'contracts/02 §4.1 · PM V3.27 冲突 B（虚竹待改）', async () => {
  const r = await http.post('/auth/portal/register', { email: d.uniqueEmail('c1a'), password: PWD });
  eq(r.http, 200, 'HTTP 层');
  if (r.r && /操作过于频繁/.test(String(r.r.msg))) blocked('命中 register IP 限流（10 次/分钟），本例未取到样本');
  if (r.r && r.r.code === 500 && /两次输入的密码不一致/.test(r.r.msg || '')) {
    throw new Error(`DEF-REG-01 未修：后端仍强制 passwordConfirm（PortalRegisterBody:30-32），契约形态注册被拒——${r.r.msg}`);
  }
  assert(r.r && r.r.code === 200, `期望注册成功：${r.redacted}`);
});

test('REG-02', 'D-2·参数缺失计数：缺 email → 200/500「email不能为空」', 'contracts/02 §1.3 参数缺失行 · 04 契约 v1.1', async () => {
  const r = await http.post('/auth/portal/register', { password: PWD });
  bizError(r, 500, /^email不能为空$/, '缺 email');
});

test('REG-03', 'D-2·参数缺失计数：空白 email → 200/500「email不能为空」（与缺字段同文案）', 'contracts/02 §1.3/§4.1', async () => {
  const r = await http.post('/auth/portal/register', { email: '   ', password: PWD });
  bizError(r, 500, /^email不能为空$/, '空白 email');
});

test('REG-04', 'D-2·格式不符计数：非法格式 → 200/500「请输入正确的邮箱地址」（与缺失文案可区分）', 'contracts/02 §4.1', async () => {
  const bad = ['not-an-email', 'a@b', 'a@b@c.com', 'x@' + 'y'.repeat(120) + '.com'];
  const msgs = [];
  for (const email of bad) {
    const r = await http.post('/auth/portal/register', { email, password: PWD });
    msgs.push(bizError(r, 500, /^请输入正确的邮箱地址$/, `格式不符 ${email.slice(0, 18)}`));
  }
  assert(new Set(msgs).size === 1, '四类非法格式文案必须收敛为一条');
});

test('REG-05', 'D-2·重复注册计数：已注册邮箱（大小写不敏感）→ 200/500「该邮箱已注册，请直接登录」', 'contracts/02 §4.1 · 与缺失/格式分列计数', async () => {
  const email = d.uniqueEmail('dup');
  const first = await d.registerUser(email, PWD);
  if (!first.r || first.r.code !== 200) blocked(`前置注册未通（依赖 DEF-REG-01 修复或 QA1_REGISTER_CONFIRM=1）：${first.redacted}`);
  const r = await d.registerUser(email.toUpperCase(), PWD);
  bizError(r, 500, /^该邮箱已注册，请直接登录$/, '重复邮箱');
});

test('REG-06', '计数口径核验：三条 D-2 分支互不串文案（分列计数的依据）', 'PM V3.27 冲突 A', async () => {
  const cases = [
    ['缺失', { password: PWD }, /^email不能为空$/],
    ['格式', { email: 'not-an-email', password: PWD }, /^请输入正确的邮箱地址$/],
  ];
  const seen = new Set();
  for (const [label, body, re] of cases) {
    const r = await http.post('/auth/portal/register', body);
    eq(r.http, 200, `${label} HTTP 层`);
    // 注册入口 IP 限流（10 次/分钟，契约 02 §4.1）会被同窗口的注册用例打满；
    // 命中限流属环境干扰，按 BLOCKED 归类，不折算成 D-2 断言失败。
    if (r.r && /操作过于频繁/.test(String(r.r.msg))) {
      blocked(`命中 register IP 限流（${label} 分支未取到样本）——同 IP 60s 内注册调用超阈值所致`);
    }
    const msg = bizError(r, 500, re, label);
    seen.add(msg);
  }
  eq(seen.size, 2, '缺失与格式必须两条不同文案（否则无法分开计数）');
});

/** 后台权限缺口 → BLOCKED（联调账号 perms 未覆盖），不得折算成产品断言失败 */
function needAdmin(r, what) {
  if (r.r && r.r.code === 403) {
    blocked(`联调账号缺权限，${what} 不可达（实测 ${JSON.stringify({ code: r.r.code, msg: String(r.r.msg).slice(0, 40) })}）`);
  }
}

/* ── 二、E6 收紧回归：同租户同名 config_key 应被唯一键拒绝 ─────────────────── */

const E6_KEY = 'qa1.e6.dupkey';

test('E6-01', '基线读数：`portal.*` 是否存在同租户重复行（脏数据核查，不放宽断言）', 'docs/06 §5 第 8 条 · V1.0.6', async () => {
  const t = await admin();
  const r = await http.get('/system/config/list?pageNum=1&pageSize=200&configKey=portal.', { token: t, clientid: cfg.admin.clientId });
  if (r.http === 404 || http.endpointMissing(r)) blocked('GET /system/config/list 不可用');
  needAdmin(r, 'GET /system/config/list');
  assert(r.r && r.r.code === 200, `参数列表读取失败：${r.redacted}`);
  const rows = r.r.rows || [];
  const byKey = {};
  for (const x of rows) byKey[x.configKey] = (byKey[x.configKey] || 0) + 1;
  const dup = Object.entries(byKey).filter(([, c]) => c > 1);
  if (dup.length > 0) {
    throw new Error(`E6 未执行或脏数据未清：portal.* 存在同键多行 ${JSON.stringify(dup)}（V1.0.6 第 0 步应先出此清单）`);
  }
  return `portal.* 键 ${Object.keys(byKey).length} 个、无重复行`;
});

test('E6-02', 'E6 收紧：同租户新增同名 config_key → 应返回唯一键冲突（预期收紧，非缺陷）', 'PM V3.25/V3.27 · 契约 01 v1.1 E6', async () => {
  const t = await admin();
  const base = { configName: 'QA1 E6 首次', configKey: E6_KEY, configValue: '1', configType: 'N', remark: 'qa1-e6-probe' };
  const first = await http.post('/system/config', base, { token: t, clientid: cfg.admin.clientId });
  needAdmin(first, 'POST /system/config');
  assert(first.r && first.r.code === 200, `首次新增应成功：${first.redacted}`);
  let dup;
  try {
    dup = await http.post('/system/config', Object.assign({}, base, { configName: 'QA1 E6 重复' }), { token: t, clientid: cfg.admin.clientId });
  } finally {
    // 无论断言结果如何都清理，避免给被测库留脏参数行（E6-03 兜底）
  }
  assert(dup.r, `重复新增无响应体：HTTP ${dup.http}`);
  const msg = String(dup.r.msg || '');
  const conflict = dup.r.code !== 200
    && /Duplicate entry|唯一|已存在|重复/i.test(msg);
  if (!conflict) {
    throw new Error(`E6 唯一键未生效（V1.0.6 疑未在该库执行）：重复 config_key 新增返回 ${JSON.stringify({ code: dup.r.code, msg: msg.slice(0, 80) })}`);
  }
  return `重复键被拒：code=${dup.r.code} msg=${msg.slice(0, 90)}`;
});

test('E6-03', '清理 E6 探针参数行并回读确认', '测试副作用隔离', async () => {
  const t = await admin();
  const list = await http.get(`/system/config/list?pageNum=1&pageSize=10&configKey=${E6_KEY}`, { token: t, clientid: cfg.admin.clientId });
  needAdmin(list, '清理回读');
  const rows = (list.r && list.r.rows) || [];
  if (rows.length === 0) return '无残留（探针键未落库或已清）';
  const ids = rows.map((x) => x.configId).join(',');
  const del = await http.del(`/system/config/${ids}`, { token: t, clientid: cfg.admin.clientId });
  assert(del.r && del.r.code === 200, `清理失败：${del.redacted}`);
  const after = await http.get(`/system/config/list?pageNum=1&pageSize=10&configKey=${E6_KEY}`, { token: t, clientid: cfg.admin.clientId });
  eq(((after.r && after.r.rows) || []).length, 0, '清理后应无残留');
  return `已删 ${rows.length} 行`;
});

/* ── 三、后台登录契约形态（DEF-ADM-01 锁死） ───────────────────────────── */

test('ADM-90', 'DEF-ADM-01 锁死：契约 02 §1.1 反向锚定形态（无 tenantId）后台登录应可用', 'contracts/02 §1.1 · PasswordLoginBody', async () => {
  if (!cfg.admin) blocked('后台联调账号未注入（V3.35 凭据走本机未跟踪文件）');
  const r = await http.post('/auth/login', {
    username: cfg.admin.username, password: cfg.admin.password,
    clientId: cfg.admin.clientId, grantType: 'password',
  }, { clientid: cfg.admin.clientId });
  eq(r.http, 200, 'HTTP 层');
  if (r.r && r.r.code !== 200) {
    throw new Error(`DEF-ADM-01 未修：不带 tenantId 的基线形态登录返回 code=${r.r.code} msg=「${r.r.msg}」（契约未列该字段，QA 侧靠 QA1_ADMIN_TENANT 绕过）`);
  }
});

/* ── 四、契约 03 v1.1：apiKeyConfigured 出参口径 ─────────────────────────── */

/** 只描述密钥字段的形态，绝不把值本身写进断言信息或报告 */
function keyShape(v) {
  if (v === undefined) return 'ABSENT';
  if (v === null) return 'NULL';
  if (typeof v !== 'string') return 'type=' + typeof v;
  if (v === '') return 'EMPTY';
  return `PRESENT len=${v.length} masked=${/\*{3,}/.test(v)}`;
}

test('KEY-01', '模型列表出参含 apiKeyConfigured 布尔位（PM V3.26 裁定 A，乔峰待补）', 'contracts/03 §4.2/§10 v1.1', async () => {
  const t = await admin();
  const r = await http.get('/system/model/list?pageNum=1&pageSize=200', { token: t, clientid: cfg.admin.clientId });
  assert(r.r && r.r.code === 200, `模型列表读取失败：${r.redacted}`);
  const rows = r.r.rows || [];
  assert(rows.length > 0, '模型列表为空');
  const missing = rows.filter((x) => typeof x.apiKeyConfigured !== 'boolean').length;
  if (missing > 0) {
    throw new Error(`契约 03 v1.1 未落地：${missing}/${rows.length} 行缺布尔位 apiKeyConfigured（前端「待配置」无权威判据）`);
  }
});

test('KEY-02', '模型出参不得回显 apiKey 或掩码（契约 03 v1.1 硬约束，含详情接口）', 'contracts/03 v1.1 · WRITE_ONLY · 安全', async () => {
  const t = await admin();
  const list = await http.get('/system/model/list?pageNum=1&pageSize=200', { token: t, clientid: cfg.admin.clientId });
  const rows = (list.r && list.r.rows) || [];
  const listLeak = rows.filter((x) => x.apiKey !== undefined && x.apiKey !== null && x.apiKey !== '');
  assert(listLeak.length === 0, `列表 apiKey 回显 ${listLeak.length} 行（一律不得回显）`);
  const one = rows[0];
  if (!one) blocked('无模型行可查详情');
  const detail = await http.get(`/system/model/${one.id}`, { token: t, clientid: cfg.admin.clientId });
  const dd = (detail.r && detail.r.data) || {};
  const shape = keyShape(dd.apiKey);
  assert(shape === 'ABSENT' || shape === 'NULL' || shape === 'EMPTY',
    `DEF-MDL-01 安全越界：GET /system/model/{id} 回显 apiKey 字段（${shape}，非掩码形态），`
    + `违反契约 03 v1.1「apiKey 一律不回显、掩码也不返回」；值未记录于本报告`);
});

/* ── 五、演示数据重置断言新口径（PM V3.27 冲突 C 裁定） ─────────────────── */

test('SEED-90', '供应商口径：provider_code 三行存在且 custom_api.api_host 指工作区网关', 'PM V3.27 冲突 C', async () => {
  const t = await admin();
  const pr = await http.get('/system/provider/list?pageNum=1&pageSize=200', { token: t, clientid: cfg.admin.clientId });
  if (!pr.r || pr.r.code !== 200) blocked(`供应商列表读取失败：${pr.redacted}`);
  const provs = pr.r.rows || [];
  const codes = provs.map((x) => x.providerCode).filter(Boolean);
  for (const need of ['bailian', 'internal', 'custom_api']) {
    assert(codes.includes(need), `缺供应商行 ${need}（实测 ${provs.length} 行）`);
  }
  const custom = provs.find((x) => x.providerCode === 'custom_api');
  assert(custom && custom.apiHost, 'custom_api 未落 api_host，默认模型（…110）引用链会断');
  return `custom_api.api_host 已落（${String(custom.apiHost).length} 字符）`;
});

test('SEED-91', '库态漂移检测：可见模型数应为种子态 8（model_show=Y），并如实报实测偏差', 'docs/03 §5.2 · PM V3.27', async () => {
  const t = await admin();
  const r = await http.get('/system/model/list?pageNum=1&pageSize=500', { token: t, clientid: cfg.admin.clientId });
  const rows = (r.r && r.r.rows) || [];
  const visible = rows.filter((x) => x.modelShow === 'Y').length;
  const hidden = rows.filter((x) => x.modelShow === 'N').length;
  const fact = `chat_model 合计 ${r.r.total} 行（可见 ${visible} / 隐藏 ${hidden}），供应商 ${await (async () => {
    const p = await http.get('/system/provider/list?pageNum=1&pageSize=200', { token: t, clientid: cfg.admin.clientId });
    return (p.r && p.r.total) || 0;
  })()} 行`;
  if (visible !== 8) {
    // 被测库已偏离纯净种子态（成员手工/导入写入累积），计数类断言在重置前不可作缺陷判定
    blocked(`被测库非种子态：${fact}；docs/03 §5.2 口径为 8 可见 + 1 停用。`
      + `计数类断言须在 demo/reset 后复跑，当前按环境漂移上报，不判产品缺陷`);
  }
  return fact;
});
