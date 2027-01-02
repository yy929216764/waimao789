// 门户域通用动作：注册/登录/查额度/查流水/取在线智能体等（全部走契约接口，不触库）。
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('./http');
const { cfg } = require('./config');
const { Blocked } = require('./errors');

// 夹具账号落位（仅本机，.gitignore:63 的 .local-creds/ 已忽略，绝不出现在仓库/群消息/文档 —— 红线 C6）
const FIXTURE_DIR = path.join(__dirname, '..', '..', '..', '..', '.local-creds');
const FIXTURE_LEGACY = path.join(FIXTURE_DIR, 'portal-fixture.json');

/**
 * PM seq=399 批准的修法①：**夹具凭据按会话分文件**。
 * 事故形态（赵飞燕 seq=395 六.2）：同机并行写者把 `portal-fixture.json` 覆盖成自己的账号，
 * 于是本会话「复用夹具」复用到的是**别人的属主**；一旦登录失败又触发下面的静默新建，
 * 上一批 invocation 的 §5.5 逐 id 侧证就永久不可回查（属主换了，行还在但读不到）。
 * `QA1_SESSION_ID` 缺省落 `default`，读时兼容旧名（见 `fixtureRead`），写时只写自己这一份。
 */
function fixtureFile() {
  const tag = String(process.env.QA1_SESSION_ID || 'default').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40) || 'default';
  return path.join(FIXTURE_DIR, `portal-fixture-${tag}.json`);
}

let seq = 0;
let nonce = null;
function emailNonce() {
  // 防撞号（2027-01-02 06:16 实测自伤）：stamp 只到分钟，同一分钟内的两条会话/探针脚本
  // 会取到同一个邮箱，注册恒回「该邮箱已注册」，把 QUO-/INV- 整组推成假 BLOCKED。
  if (!nonce) nonce = Math.random().toString(36).slice(2, 6);
  return nonce;
}
function uniqueEmail(base) {
  seq += 1;
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12);
  return `${cfg.prefix}${base || 'u'}${stamp}${emailNonce()}${seq}@qa.example.com`;
}

function strongPassword() {
  // 满足契约 02 §4.1：8-32 位、含字母与数字。随机生成，仅存在于内存/环境变量注入的账号才复用。
  return 'Qa1' + Math.random().toString(36).slice(2, 10) + Math.floor(Math.random() * 90 + 10);
}

async function registerUser(email, password) {
  // M4 实证 DEF-REG-01：后端 register 强制 passwordConfirm（PortalAccountServiceImpl.java:82-85），
  // 与冻结契约 02 §4.1 入参口径不符，且 portal-web/src/api/auth.ts:10 不提交该字段。
  // 默认仍按契约形态发（缺陷保持可见）；QA1_REGISTER_CONFIRM=1 只用于让后续用例能建档，
  // 契约形态由 70-m4-regressions.js REG-01 持续断言，不在其它用例里放宽。
  const body = { email, password };
  if (process.env.QA1_REGISTER_CONFIRM === '1') body.passwordConfirm = password;
  const r = await http.post('/auth/portal/register', body);
  return r;
}

/**
 * 套件共享的门户夹具账号。
 * M4 实证：注册入口有 IP 限流（契约 02 §4.1，10 次/分钟），各套件各自注册会在一分钟内互相打满，
 * 把 QUO-/INV-/BILL- 整组推成「前置不可用」的假信号。这里全程只建一个账号并复用令牌。
 * 需要「全新账号」的用例（AUTH-01/02、REG-*）仍自行注册，不受此缓存影响。
 */
let sharedAccount = null;
async function portalFixture() {
  if (sharedAccount && sharedAccount.token) return sharedAccount;
  // ① 优先复用已落盘的夹具账号：让跨进程复跑用同一属主，成功/超时的 invocation 事后仍能按本人查询复核
  //    （06:16 实测反例：夹具口令只存内存 → 进程一退，invocationId=1017 成孤儿记录，超时侧证无法回查）。
  const cached = fixtureRead();
  if (cached) {
    const lg = await loginUser(cached.email, cached.password);
    if (lg && lg.r && lg.r.code === 200 && lg.r.data && lg.r.data.access_token) {
      sharedAccount = { email: cached.email, password: cached.password, token: lg.r.data.access_token, reused: true };
      return sharedAccount;
    }
    // PM seq=399 批准的修法②：**缓存夹具登录失败一律 BLOCKED，禁止静默新建**。
    // 原逻辑「登录失败 → 换号重试 → 落盘覆盖」= 失败即自动改身份：账面看起来一切正常，
    // 但属主已经换了，上一批 invocation / 额度行 / 积分流水在 QA 这一侧永久不可复核。
    // 这与「不带 stubScenario 静默打真实网关」是同一味药，只是这里烧的是可追溯性而不是额度。
    const why = lg && lg.r ? `code=${lg.r.code} msg=${String(lg.r.msg).slice(0, 60)}` : `HTTP ${lg && lg.http}`;
    const envish = lg && lg.r && /系统异常|数据|连接|超时/.test(String(lg.r.msg || ''));
    throw new Blocked(`缓存夹具登录失败（**已按纪律停止，未新建账号、未覆盖凭据文件**）：${why}`
      + `｜email=${cached.email}｜file=${path.relative(path.join(__dirname, '..', '..', '..', '..'), fixtureFile())}`
      + (envish
        ? '｜msg 形如服务端通用异常 ⇒ 先跑 GATE-00 / 确认 6039 触库通路再判，不要动夹具'
        : '｜若确属口令失效或账号已清理，请人工确认后删该缓存文件再重跑（换属主必须是显式动作，并报 WP-15 挂账）'));
  }
  // ② 新建：命中「该邮箱已注册」按跨进程撞号处理 → 换号重试；限流/其它原因不硬试，照旧抛 BLOCKED
  let msg = '';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const email = uniqueEmail('fx');
    const password = strongPassword();
    const r = await registerUser(email, password);
    if (r && r.r && r.r.code === 200 && r.r.data && r.r.data.access_token) {
      fixtureWrite({ email, password, createdAt: new Date().toISOString() });
      sharedAccount = { email, password, token: r.r.data.access_token };
      return sharedAccount;
    }
    msg = r && r.r ? String(r.r.msg) : `HTTP ${r && r.http}`;
    if (!/该邮箱已注册/.test(msg)) break;
  }
  const err = new Blocked(/操作过于频繁/.test(msg)
    ? `命中 register IP 限流（10 次/分钟），共享夹具未建成——请等 60s 或与注册类用例错窗复跑`
    : `门户注册夹具不可用（非接口缺失，WP-04 已入库）：${msg}`);
  err.rateLimited = /操作过于频繁/.test(msg);
  throw err;
}

/**
 * 夹具账号只落本机 .local-creds/（.gitignore:63 已忽略）；写失败不阻断测试，只丢跨进程可复核性。
 * 读序：本会话文件 → 旧共用文件（只读兼容，**不再回写旧名**，避免继续互相覆盖）。
 */
function fixtureRead() {
  for (const f of [fixtureFile(), FIXTURE_LEGACY]) {
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (j && j.email && j.password) return j;
    } catch (e) {
      // 文件不存在/损坏：继续试下一个来源
    }
  }
  return null;
}

function fixtureWrite(v) {
  try {
    const file = fixtureFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(v));
  } catch (e) {
    console.log(`  [夹具落盘失败，不阻断] ${e.message}`);
  }
}

async function loginUser(email, password) {
  const r = await http.post('/auth/portal/login', { email, password });
  return r;
}

async function adminLogin() {
  if (!cfg.admin) return null;
  const body = {
    username: cfg.admin.username,
    password: cfg.admin.password,
    clientId: cfg.admin.clientId,
    grantType: 'password',
  };
  // M4 实证 DEF-ADM-01：基线 /auth/login 不带 tenantId 返回 500「请求处理失败」，
  // 而契约 02 §1.1 反向锚定行的 PasswordLoginBody 清单未列 tenantId。
  // QA1_ADMIN_TENANT 仅用于让后台用例能建会话；口径差由 ADM-90 断言留痕。
  if (process.env.QA1_ADMIN_TENANT) body.tenantId = process.env.QA1_ADMIN_TENANT;
  const r = await http.post('/auth/login', body, { clientid: cfg.admin.clientId });
  return r;
}

/**
 * 以指定后台账号建会话（QA-1 越权组取证用）。
 * 口径：越权类断言必须用非超管账号跑——超管跑通不能证明守卫存在（PM V3.40 §四）。
 * 凭据只从仓库外文件注入的环境变量读取，绝不进消息 / 仓库 / 报告。
 */
async function loginAs(username, password, clientId, tenantId) {
  if (!username) return null;
  const body = { username, password, clientId, grantType: 'password' };
  if (tenantId) body.tenantId = tenantId;
  else if (process.env.QA1_ADMIN_TENANT) body.tenantId = process.env.QA1_ADMIN_TENANT;
  const r = await http.post('/auth/login', body, { clientid: clientId });
  const token = r && r.r && r.r.code === 200 && r.r.data ? r.r.data.access_token : null;
  return { r, token, clientId };
}

/** 拉全部积分流水（分页聚合），用于账本一致性断言 */
async function fullLedger(token) {
  const rows = [];
  let pageNum = 1;
  for (;;) {
    const r = await http.get(`/auth/portal/me/ledger?pageNum=${pageNum}&pageSize=100`, { token });
    if (!r.r || r.r.code !== 200) break;
    rows.push(...(r.r.rows || []));
    if (rows.length >= (r.r.total || 0) || (r.r.rows || []).length === 0) break;
    pageNum += 1;
    if (pageNum > 20) break;
  }
  return rows;
}

async function me(token) {
  return http.get('/auth/portal/me', { token });
}

/** 契约 02 §3.13：在线智能体（列表口径即在线） */
async function listAgents(params = '') {
  return http.get(`/portal/public/agents?pageSize=100${params ? '&' + params : ''}`);
}

/** 找一个满足条件的智能体：free=有可用免费额度 / points=需积分可调用 / free_tool / shortage=余额不足 */
async function pickAgent(token, mode) {
  const r = await listAgents();
  if (!r.r || r.r.code !== 200) return null;
  const rows = r.r.rows || [];
  let fallback = null;
  const finite = [];
  for (const a of rows) {
    const q = await http.get(`/portal/tool/agents/${a.id}/quote`, { token });
    if (!q.r || q.r.code !== 200) return { probe: q, agents: rows };
    const v = q.r.data || {};
    // 增量⑥（我 06:25 扫 24 例 + BE-2 seq=148 库侧实锤 + PM V3.54 三 定案）：mode='free' 只认 quota_type=1。
    // 三态口径按 contracts/02 第 20/89/274/292/299 行：`0=每日(period=yyyyMMdd，读取时惰性重置)`、
    // `1=总量(period=ALL)`、`2=不限(remaining:-1)` —— 所以排除 0 的理由不是「契约没写」，而是
    // **每日额度跨日惰性重置会把 usedCount 增量抹平**，扣费侧证留不住（PM 给的黑名单同此：20002/20008）；
    // 排除 2 的理由是 quota_type=2 结构上不参与计量（实测 20003：points_per_call=0、quota_count=0，
    // 调用成功也是 costQuota=0/costPoints=0、usedCount 不涨 → INV-02 会退化成恒真空断言）。
    // 首选样本按 PM 采纳的实扫：20021 cs-email-reply（5/3 点）、20012 expo-invite（5/3 点）。
    const fq = v.freeQuota || {};
    const isFinite = String(v.quotaType) === '1' && Number(fq.totalCount) > 0;
    if (mode === 'free' && v.costPreview === 'free') {
      if (isFinite) finite.push({ agent: a, quote: v, rem: Number(fq.remaining) || 0, ppc: Number(v.pointsPerCall) || 0 });
      else if (!fallback) fallback = { agent: a, quote: v };
      continue;
    }
    if (mode === 'free_tool' && v.costPreview === 'free_tool') return { agent: a, quote: v };
    if (mode === 'points' && v.costPreview === 'points' && v.canInvoke) return { agent: a, quote: v };
    if (mode === 'shortage' && v.costPreview === 'points' && !v.canInvoke) return { agent: a, quote: v };
  }
  if (mode === 'free') {
    // 排序取「余量宽 + 单次点数低」：余量宽 → usedCount 0→1 一眼可证且不会被别的用例吃光；
    // 点数低/短产出 → 撞 120s 超时线的概率小，一笔同时回答「扣费」与「时长」（BE-2 建议同此）。
    if (finite.length) {
      finite.sort((x, y) => (y.rem - x.rem) || (x.ppc - y.ppc));
      return { agent: finite[0].agent, quote: finite[0].quote };
    }
    if (fallback) return fallback;
  }
  return { agent: null, agents: rows };
}

/** 用智能体详情 form 构造合法 inputs */
async function buildInputs(slug) {
  const r = await http.get(`/portal/public/agents/${slug}`);
  if (!r.r || r.r.code !== 200) return null;
  const fields = (r.r.data && r.r.data.form) || [];
  const inputs = {};
  for (const f of fields) {
    if (!f.required) continue;
    if (f.fieldType === 'number') inputs[f.fieldKey] = f.minValue != null ? f.minValue : 1;
    else if (f.fieldType === 'select') inputs[f.fieldKey] = f.options && f.options[0] ? f.options[0].value : '';
    else if (f.fieldType === 'textarea') inputs[f.fieldKey] = 'QA1 自动化测试输入 ' + Date.now();
    else inputs[f.fieldKey] = (f.defaultValue && String(f.defaultValue)) || '易运盈';
  }
  return { inputs, fields, detail: r.r.data };
}

function uuid() {
  // 客户端 requestNo：UUID v4（契约 02 §1.1）
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const sum = (rows) => rows.reduce((a, x) => a + Number(x.points || 0), 0);

module.exports = { uniqueEmail, strongPassword, registerUser, loginUser, portalFixture, adminLogin, loginAs, fullLedger, me, listAgents, pickAgent, buildInputs, uuid, sum };
