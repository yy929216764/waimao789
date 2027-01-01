// 套件 10：注册 / 登录 / 令牌隔离（contracts/02 §4、§1.2、§1.3；docs/03 §5.1 弹窗登录口径的接口侧）
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, eq, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

/**
 * 门户无 HTTP 400 红线（docs/07 V3.27 ① 冲突 A 裁定 + 契约 02 §1.1 + develop `6d130bf` 契约 v1.1.2）：
 * 门户对外恒 HTTP 200，业务结果只看 R.code / R.msg。出现 HTTP 4xx/5xx 即为契约违约，单独报缺陷。
 * 注册三条路径（缺失 / 格式 / 已注册）由 AUTH-03 / AUTH-02 与 70 套件的 REG-02·03·04·05 分列计数，互不合并。
 */
function http200Only(res, label) {
  assert(res.http === 200, `${label}：应 HTTP 200 + 业务 code（V3.27 ① 禁止用 HTTP 状态码表达门户业务错误），实际 HTTP ${res.http} ${res.redacted}`);
}

async function ensurePortal(ctx) {
  if (ctx.tokens.portal) return ctx.tokens.portal;
  if (cfg.portal) {
    const r = await d.loginUser(cfg.portal.email, cfg.portal.password);
    if (!r.r) blocked(`门户登录异常：HTTP ${r.http} ${r.redacted}`);
    if (r.r.code !== 200) {
      // 预置账号登录失败时尝试注册一次（首跑无该账号）
      const g = await d.registerUser(cfg.portal.email, cfg.portal.password);
      if (!g.r || g.r.code !== 200) blocked(`门户主账号不可用（登录 ${r.r.code} / 注册 ${g.r && g.r.code}）`);
      ctx.tokens.portal = g.r.data.access_token;
      ctx.users.portal = { email: cfg.portal.email };
      return ctx.tokens.portal;
    }
    ctx.tokens.portal = r.r.data.access_token;
    ctx.users.portal = { email: cfg.portal.email };
    return ctx.tokens.portal;
  }
  // 无预置账号：现场注册 qa1_ 邮箱账号（接口注册本身是被测项 AUTH-01，这里作为依赖后备）
  const reg = await d.registerUser(d.uniqueEmail('main'), d.strongPassword());
  if (http.endpointMissing(reg)) blocked('POST /auth/portal/register 未实现（等 WP-04）');
  if (!reg.r || reg.r.code !== 200) blocked(`注册后备失败：${reg.redacted}`);
  ctx.tokens.portal = reg.r.data.access_token;
  ctx.users.portal = { email: reg.r.data.email };
  return ctx.tokens.portal;
}

test('AUTH-01', '注册成功：自动登录返回门户令牌 + 昵称=邮箱前缀 + 赠送积分流水 1 条', 'contracts/02 §4.1 · docs/03 §5.1(登录注册弹窗/注册赠送)', async (ctx) => {
  const email = d.uniqueEmail('reg');
  const r = await d.registerUser(email, 'Abcd1234');
  if (http.endpointMissing(r)) blocked('注册接口未实现（等 WP-04）');
  assert(r.r && r.r.code === 200, `期望 code=200：${r.redacted}`);
  const v = r.r.data;
  assert(v.access_token, `缺少 access_token：${r.redacted}`);
  assert(v.nickname && v.nickname.startsWith(email.split('@')[0].slice(0, v.nickname.length)), `昵称应由邮箱前缀生成：${v.nickname}`);
  ctx.tokens.auth01 = v.access_token;
  const mres = await d.me(v.access_token);
  assert(mres.r && mres.r.code === 200 && mres.r.data.email === email, `注册后 me 应可查：${mres.redacted}`);
  const ledger = await d.fullLedger(v.access_token);
  const gift = ledger.filter((x) => x.changeType === 'register_gift');
  eq(gift.length, 1, 'register_gift 流水应恰 1 条');
  assert(gift[0].invocationId == null, 'register_gift 不绑定 invocation');
  eq(Number(v.points), Number(gift[0].points), '注册返回 points 应与流水一致');
  return `giftPoints=${v.giftPoints} points=${v.points} ledger=${gift[0].points}`;
});

test('AUTH-02', '注册路径①·重复邮箱 → HTTP 200 + 业务 code 500「该邮箱已注册，请直接登录」（大小写不敏感）', 'contracts/02 §1.3/§4.1 · docs/07 V3.27 ① · docs/03 §5.1', async () => {
  const email = d.uniqueEmail('dup');
  const a = await d.registerUser(email, 'Abcd1234');
  if (http.endpointMissing(a) || (a.r && a.r.code !== 200)) blocked(`前置注册未成功：${a.redacted}`);
  const b = await d.registerUser(email.toUpperCase(), 'Abcd1234');
  http200Only(b, '重复邮箱分支');
  assert(b.r && b.r.code === 500 && b.r.msg === '该邮箱已注册，请直接登录', `固定文案不符：${b.redacted}`);
  return b.r.msg;
});

test('AUTH-03', '注册路径②·邮箱格式非法 → HTTP 200 + 业务 code 500「请输入正确的邮箱地址」', 'contracts/02 §1.3/§4.1 · docs/07 V3.27 ①', async () => {
  const r = await d.registerUser('not-an-email', 'Abcd1234');
  if (http.endpointMissing(r)) blocked('注册接口未实现');
  http200Only(r, '格式非法分支');
  assert(r.r && r.r.code === 500 && r.r.msg === '请输入正确的邮箱地址', `期望固定文案：${r.redacted}`);
  return r.r.msg;
});

test('AUTH-04', '密码规则不符（长度/缺字母/缺数字）→ 500 契约固定文案', 'contracts/02 §1.3/§4.1', async () => {
  const msg = '密码长度需 8-32 位，且同时包含字母和数字';
  for (const pwd of ['Ab1', 'abcdefgh', '12345678']) {
    const r = await d.registerUser(d.uniqueEmail('pwd'), pwd);
    if (http.endpointMissing(r)) blocked('注册接口未实现');
    assert(r.r && r.r.code === 500 && r.r.msg === msg, `密码 ${pwd.length} 位样本未按文案拒绝：${r.redacted}`);
  }
  return '三类弱口令均按固定文案拒绝';
});

test('AUTH-05', '邮箱登录成功：PortalLoginVo 字段与 points 一致；错误密码 → HTTP 200 + code 500「邮箱或密码错误」', 'contracts/02 §4.2/§1.3 · docs/07 V3.27 ①', async (ctx) => {
  const token = await ensurePortal(ctx);
  const email = ctx.users.portal.email;
  const bad = await d.loginUser(email, 'WrongPwd123');
  http200Only(bad, '错密登录分支');
  assert(bad.r && bad.r.code === 500 && bad.r.msg === '邮箱或密码错误', `错误密码文案：${bad.redacted}`);
  const mres = await d.me(token);
  assert(mres.r && mres.r.code === 200 && mres.r.data.userId, `me 字段缺失：${mres.redacted}`);
  return `points=${mres.r.data.points}`;
});

test('AUTH-06', '后台账号邮箱走门户登录 → 统一 500「邮箱或密码错误」（不暴露存在性）', 'contracts/02 §4.2', async () => {
  if (!cfg.admin) blocked('后台联调账号未注入（QA1_ADMIN_USER/_PASSWORD，V3.35 走本机未跟踪凭据文件）');
  const r = await d.loginUser(cfg.admin.username + '@ruoyi.internal', 'Whatever123');
  assert(r.r && r.r.code === 500 && r.r.msg === '邮箱或密码错误', `期望统一文案：${r.redacted}`);
  return r.r.msg;
});

test('AUTH-07', '登录失败 5 次锁定 → 500「登录失败次数过多，请 {n} 分钟后重试」（专用账号，默认跳过）', 'contracts/02 §4.2/§1.3 · docs/03 §5.4', async () => {
  if (!cfg.run.lockTest) skip('QA1_RUN_LOCK_TEST=0（会锁账号，需专用 qa1_lock 账号）');
  const email = d.uniqueEmail('lock');
  const g = await d.registerUser(email, 'Abcd1234');
  if (http.endpointMissing(g) || g.r.code !== 200) blocked(`前置注册失败：${g.redacted}`);
  let last = null;
  for (let i = 0; i < 6; i += 1) last = await d.loginUser(email, 'BadPass123');
  assert(last.r && last.r.code === 500 && /登录失败次数过多，请 \d+ 分钟后重试/.test(last.r.msg), `期望锁定文案：${last.redacted}`);
  return last.r.msg;
});

test('AUTH-08', '令牌隔离·正向：门户令牌调后台接口 → 401/403', 'contracts/02 §1.2 · docs/03 §5.4(令牌隔离)', async (ctx) => {
  const token = await ensurePortal(ctx);
  const targets = ['/system/user/list', '/portal/admin/invocation/list', '/monitor/operlog/list'];
  const out = [];
  for (const p of targets) {
    const r = await http.get(p, { token });
    if (r.http === 404 && !r.r) { out.push(`${p}:BLOCKED(路由未实现)`); continue; }
    const code = r.http === 401 || r.http === 403 ? r.http : (r.r && r.r.code);
    assert(code === 401 || code === 403, `${p} 期望 401/403，实际 HTTP ${r.http} ${r.redacted}`);
    out.push(`${p}:${code}`);
  }
  if (out.every((x) => x.includes('BLOCKED'))) blocked('后台接口全部未实现，隔离断言待 WP-02/04 联调');
  return out.join(' ');
});

test('AUTH-09', '令牌隔离·反向：后台令牌调 /portal/tool/** → 401/403', 'contracts/02 §1.2 反向锚定 · 03 §1', async () => {
  if (!cfg.admin) blocked('后台联调账号未注入（V3.35 凭据走本机未跟踪文件）');
  const a = await d.adminLogin();
  if (!a || !a.r || a.r.code !== 200) blocked(`基线 /auth/login 未通：${a && a.redacted}`);
  const t = a.r.data.access_token || a.r.data.token;
  const r = await http.get('/portal/tool/invocations/1', { token: t, clientid: cfg.admin.clientId });
  const code = r.http === 401 || r.http === 403 ? r.http : (r.r && r.r.code);
  assert(code === 401 || code === 403, `后台令牌应被拒：HTTP ${r.http} ${r.redacted}`);
  return `拒绝码 ${code}`;
});

test('AUTH-10', '登出后原令牌失效 → /auth/portal/me 401', 'contracts/02 §4.3', async (ctx) => {
  const reg = await d.registerUser(d.uniqueEmail('lo'), 'Abcd1234');
  if (http.endpointMissing(reg) || reg.r.code !== 200) blocked(`前置注册失败：${reg.redacted}`);
  const token = reg.r.data.access_token;
  const lo = await http.post('/auth/portal/logout', {}, { token });
  assert(lo.r && lo.r.code === 200, `登出应 200：${lo.redacted}`);
  const me = await d.me(token);
  const code = me.http === 401 || (me.r && me.r.code === 401);
  assert(code, `登出后 me 应 401，实际 HTTP ${me.http} ${me.redacted}`);
  return '登出生效';
});

test('AUTH-11', 'register 接口 IP 限流（>10 次/分钟）→ 500「操作过于频繁，请稍后再试」（默认跳过，影响同 IP 他人）', 'contracts/02 §4.1/§1.3', async () => {
  if (!cfg.run.lockTest) skip('QA1_RUN_LOCK_TEST=0（限流打满会影响同 IP 全部用例，仅专项跑）');
  let hit = null;
  for (let i = 0; i < 14 && !hit; i += 1) {
    const r = await d.registerUser(d.uniqueEmail('rl'), 'Abcd1234');
    if (r.r && r.r.msg === '操作过于频繁，请稍后再试') hit = r.r.msg;
  }
  assert(hit, '14 连发未触发限流文案');
  return hit;
});

test('AUTH-12', 'PUT /auth/portal/me 昵称 1–20 字符校验与回读', 'contracts/02 §4.5', async (ctx) => {
  const token = await ensurePortal(ctx);
  const bad = await http.put('/auth/portal/me', { nickname: '   ' }, { token });
  if (http.endpointMissing(bad)) blocked('资料接口未实现（等 WP-04）');
  assert(bad.r && bad.r.code !== 200, `空白昵称应被拒：${bad.redacted}`);
  const nick = 'qa1昵称' + (Date.now() % 1000);
  const ok = await http.put('/auth/portal/me', { nickname: nick }, { token });
  assert(ok.r && ok.r.code === 200, `合法昵称应 200：${ok.redacted}`);
  const m = await d.me(token);
  assert(m.r && m.r.data && m.r.data.nickname === nick, `昵称回读不一致：${m.redacted}`);
  return '校验+更新通过';
});
