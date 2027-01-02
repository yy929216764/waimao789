// 套件 50：管理后台接口面（03-api-admin §6/§7/§9/§10；docs/03 §5.2 后台验收 + §5.4 密钥/审计/隔离）
// 依赖：WP-01 合入（菜单/字典/守卫扩展）与 WP-02/05 接口；未实现一律 BLOCKED。
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

async function adminToken(ctx) {
  if (ctx.tokens.admin) return ctx.tokens.admin;
  if (!cfg.admin) blocked('后台联调账号未注入（QA1_ADMIN_USER/_PASSWORD，V3.35 走本机未跟踪凭据文件）——环境阻塞，不计入通过，也不放宽断言');
  const r = await d.adminLogin();
  if (!r || !r.r || r.r.code !== 200) blocked(`基线登录未通：${r && r.redacted}`);
  ctx.tokens.admin = r.r.data.access_token || r.r.data.token;
  return ctx.tokens.admin;
}

test('ADM-01', '后台登录（/auth/login + clientid:pc + Bearer）与门户令牌互斥复核', '03 §1/§12.4 · contracts/02 §1.2', async (ctx) => {
  const t = await adminToken(ctx);
  const me = await http.get('/system/user/getInfo', { token: t, clientid: cfg.admin.clientId });
  assert(me.r && me.r.code === 200, `getInfo 失败：${me.redacted}`);
  const bad = await http.get('/auth/portal/me', { token: t });
  const code = bad.http === 401 || bad.http === 403 ? bad.http : (bad.r && bad.r.code);
  assert(code === 401 || code === 403, `后台令牌访问门户账户接口应 401/403：HTTP ${bad.http} ${bad.redacted}`);
  return `roles=${((me.r.data || {}).roles || []).length} 反向隔离=${code}`;
});

test('ADM-02', '积分调账：reason 必填/边界/负余额拦截；成功写 admin_adjust 流水与审计', '03 §6.3 · docs/03 §5.2(积分调整必填原因)', async (ctx) => {
  const t = await adminToken(ctx);
  const uid = ctx.users.portalId;
  if (!uid) skip('需门户主账号 userId（AUTH 套件后注入）');
  const H = { token: t, clientid: cfg.admin.clientId };
  const bad = await http.post('/portal/admin/credit/adjust', { userId: uid, points: 10, reason: '' }, H);
  if (http.endpointMissing(bad)) blocked('调账接口未实现（等 WP-05）');
  assert(bad.r && bad.r.code === 500 && bad.r.msg === '调整原因不能为空', `原因必填：${bad.redacted}`);
  const over = await http.post('/portal/admin/credit/adjust', { userId: uid, points: -10000000, reason: 'qa1 越界' }, H);
  assert(over.r && over.r.code === 500, `越界应 500：${over.redacted}`);
  const ok = await http.post('/portal/admin/credit/adjust', { userId: uid, points: 7, reason: 'qa1 自测调账' }, H);
  assert(ok.r && ok.r.code === 200 && ok.r.data.recordId, `调账成功路径：${ok.redacted}`);
  assert(Number(ok.r.data.points) >= 0, '调账后余额非负');
  return `record=${ok.r.data.recordId}`;
});

test('ADM-03', '积分流水检索（后台）：changeType/userId/time 过滤；operatorName 仅 admin_adjust', '03 §6.3 record/list', async (ctx) => {
  const t = await adminToken(ctx);
  const r = await http.get('/portal/admin/credit/record/list?changeType=admin_adjust&pageSize=10', { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(r)) blocked('流水接口未实现');
  assert(r.r && r.r.code === 200, `${r.redacted}`);
  assert((r.r.rows || []).every((x) => x.changeType === 'admin_adjust'), 'changeType 过滤失效');
  return `rows=${r.r.total}`;
});

test('ADM-04', '调用记录：status/outputFormat/keyword 跨用户检索；详情 records 配对与 contentOmitted 截断', '03 §6.4 · docs/03 §5.2(调用记录查询)', async (ctx) => {
  const t = await adminToken(ctx);
  const H = { token: t, clientid: cfg.admin.clientId };
  const l = await http.get('/portal/admin/invocation/list?status=1&outputFormat=0&pageSize=5', H);
  if (http.endpointMissing(l)) blocked('调用记录接口未实现');
  assert(l.r && l.r.code === 200, `${l.redacted}`);
  const row = (l.r.rows || [])[0];
  if (row) {
    assert(row.outputFormat !== undefined && row.requestNo, '行缺 outputFormat/requestNo（v1.0 增量④⑤）');
    const det = await http.get('/portal/admin/invocation/' + row.id, H);
    assert(det.r.code === 200 && Array.isArray(det.r.data.records), '详情 records 缺失');
    assert(typeof det.r.data.contentOmitted === 'boolean', 'contentOmitted 缺失');
  }
  const kw = await http.get('/portal/admin/invocation/list?keyword=' + encodeURIComponent('qa1'), H);
  assert(kw.r && kw.r.code === 200, 'keyword 入参未生效');
  return `list=${l.r.total} detail=${row ? row.id : '-'}`;
});

test('ADM-05', '重置演示数据：dev/test 成功且 counts 与 §9 全量口径一致；重置后门户用户 90 积分自洽；prod 禁用以代码评审佐证', '03 §9 · docs/03 §5.2 末条', async (ctx) => {
  if (!cfg.run.demoReset) skip('QA1_RUN_DEMO_RESET=0（整库级危险操作，仅在 PM 指定窗口执行）');
  const t = await adminToken(ctx);
  const r = await http.post('/portal/admin/demo/reset', {}, { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(r)) blocked('重置接口未实现（等 WP-05/02）');
  assert(r.r && r.r.code === 200, `${r.redacted}`);
  const c = r.r.data.counts;
  const expect = { categories: 8, sites: 44, agents: 26, articles: 12, courses: 6, toolbox: 128, accounts: 5, depts: 9, roles: 6, menus: 81, tenants: 3, packages: 3, providers: 3, models: 8, mcpTools: 4, dictTypes: 15, configs: 17, invocations: 4, loginLogs: 7, operLogs: 5 };
  for (const [k, v] of Object.entries(expect)) assert(Number(c[k]) === v, `counts.${k} 期望 ${v} 实际 ${c[k]}`);
  return `counts ${Object.keys(expect).length} 键逐项已断言`;
});

test('ADM-06', '数据守卫文案组：分类/文章/课程/智能体/模型/供应商/MCP/部门(601)/内置参数/角色/字典', '03 §7/§12.1 · docs/03 §5.2(引用拦截)', async (ctx) => {
  const t = await adminToken(ctx);
  const H = { token: t, clientid: cfg.admin.clientId };
  const checks = [
    ['DELETE', '/portal/admin/category/1', /该分类下有 \d+ 个站点/],
    ['DELETE', '/portal/admin/news/article/1', /已发布文章不可删除/],
    ['DELETE', '/portal/admin/course/1', /已上架课程不可删除/],
    ['DELETE', '/portal/admin/agent/1', /已有 \d+ 条调用记录/],
    ['DELETE', '/system/model/1', /已被 \d+ 个智能体绑定/],
    ['DELETE', '/system/provider/1', /存在 \d+ 个模型、\d+ 个智能体/],
    ['DELETE', '/mcp/tool/1', /已被 \d+ 个智能体引用/],
    ['DELETE', '/system/dept/100', /不允许删除/],
    ['DELETE', '/system/config/1', /内置参数【.+】不能删除/],
    ['DELETE', '/system/role/1', /已分配，不能删除|内置/],
    ['DELETE', '/system/dict/type/1', /已分配,不能删除/],
  ];
  const done = [];
  for (const [m, p, re] of checks) {
    const r = await http.call(m, p, H);
    if (http.endpointMissing(r)) { done.push(`${p}:BLOCKED`); continue; }
    const code = r.r && r.r.code;
    assert(code === 500 || code === 601, `${p} 期望守卫拦截，实际 ${r.redacted}`);
    if (re) assert(re.test(r.r.msg), `${p} 文案不符契约：${r.r.msg}`);
    done.push(`${p}:${code}`);
  }
  if (done.every((x) => x.endsWith('BLOCKED'))) blocked('守卫接口全部未实现（等 WP-02 门面补丁）');
  return done.join(' ');
});

test('ADM-07', '供应商列表：modelCount/agentCount 实时出参、无任何密钥字段', '03 §10 供应商行(增量②) · docs/03 §5.2(7 列无密钥)', async (ctx) => {
  const t = await adminToken(ctx);
  const r = await http.get('/system/provider/list?pageSize=10', { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(r)) blocked('基线供应商接口未连通');
  assert(r.r && r.r.code === 200, `${r.redacted}`);
  const row = (r.r.rows || r.r.data || [])[0];
  if (row) {
    assert(row.modelCount !== undefined && row.agentCount !== undefined, `缺 modelCount/agentCount：${JSON.stringify(row)}`);
    assert(!/api_?key|apiKey|secret/i.test(JSON.stringify(row)), '出参出现密钥形态字段');
  }
  return `rows=${(r.r.rows || []).length}`;
});

test('ADM-08', '模型管理：modelList?providerCode 过滤生效、agentCount 出参、apiKey 不回显', '03 §10 模型行(增量③/§12.2)', async (ctx) => {
  const t = await adminToken(ctx);
  const all = await http.get('/system/model/modelList?category=chat', { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(all)) blocked('modelList 未连通');
  assert(all.r && all.r.code === 200, `${all.redacted}`);
  const rows = all.r.data || all.r.rows || [];
  if (rows[0]) {
    assert(rows[0].providerCode, '缺 providerCode（过滤键）');
    assert(!/apiKey/i.test(JSON.stringify(rows[0])), '列表回显 apiKey');
    const p = rows[0].providerCode;
    const f = await http.get('/system/model/modelList?category=chat&providerCode=' + p, { token: t, clientid: cfg.admin.clientId });
    assert((f.r.data || []).every((x) => x.providerCode === p), 'providerCode 过滤未生效');
  }
  return `models=${rows.length}`;
});

test('ADM-09', '用户管理两 Tab：userType=sys_user 不混门户用户；门户列表含 lastLoginIp/freeQuotaSummary', '03 §6.1/§10(增量⑧) · docs/03 §5.2(同表两 Tab)', async (ctx) => {
  const t = await adminToken(ctx);
  const H = { token: t, clientid: cfg.admin.clientId };
  const l = await http.get('/system/user/list?userType=sys_user&pageSize=100', H);
  if (http.endpointMissing(l) || (l.r && l.r.code === 500)) blocked('userType 过滤未实现（WP-02 门面补丁）');
  assert((l.r.rows || []).every((x) => x.userType !== 'app_user'), '后台 Tab 混入门户用户');
  const p = await http.get('/portal/admin/user/portal/list?pageSize=10', H);
  if (!http.endpointMissing(p) && p.r.code === 200) {
    const row = (p.r.rows || [])[0];
    if (row) assert(row.lastLoginIp !== undefined && row.freeQuotaSummary, `门户行缺增量字段：${JSON.stringify(row).slice(0, 120)}`);
  }
  return `sys=${(l.r.rows || []).length}`;
});

test('ADM-10', '权限集合：getInfo 返回 portal:* 权限；低权角色越权 403', '03 §8 · docs/03 §5.2(权限矩阵)', async (ctx) => {
  const t = await adminToken(ctx);
  const g = await http.get('/system/user/getInfo', { token: t, clientid: cfg.admin.clientId });
  assert(g.r && g.r.code === 200, `${g.redacted}`);
  skip('低权角色 403 用例需专建 qa1 只读角色（WP-01 菜单种子合并后执行）；超管 portal:* 全集断言同步启用');
});

test('ADM-11', '审计日志：调账/发布/上下架等关键操作可在 /monitor/operlog/list 检索', '03 §6/§9 @Log · docs/03 §5.2(审计检索)', async (ctx) => {
  const t = await adminToken(ctx);
  const r = await http.get('/monitor/operlog/list?pageSize=20', { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(r)) blocked('operlog 未连通');
  assert(r.r && r.r.code === 200, `${r.redacted}`);
  skip('按 title 检索「积分规则/积分调整」在 WP-07 页面操作后复核');
});

test('ADM-12', 'AI 工具组合保存守卫：供应商停用/模型跨供应商/类别不符/MCP 停用 → 保存拦截含具体原因', '03 §5(组合保存) · docs/03 §5.2(AI 接入配置)', async () => {
  blocked('依赖 WP-02 /portal/admin/agent 组合保存接口落地后执行（用例已设计，见 11a 文档 ADM-12）');
});

test('ADM-13', '课程首页固定位只读：course 无 home_flag 写入口', '03 §4.4(增量⑥) · docs/03 §5.2(固定位不可配置)', async (ctx) => {
  const t = await adminToken(ctx);
  const r = await http.get('/portal/admin/course/list?pageSize=5', { token: t, clientid: cfg.admin.clientId });
  if (http.endpointMissing(r)) blocked('课程接口未实现（等 WP-02）');
  const row = JSON.stringify((r.r.rows || [])[0] || {});
  assert(!/homeFlag/.test(row), '课程行不应出现 homeFlag 可配置字段');
  return '只读口径初验';
});

test('ADM-14', '密钥安全扫描：本轮全部接口响应与日志抽样无明文 API Key/口令', 'docs/03 §5.4(密钥安全) · contracts/02 §7', async () => {
  skip('M4 回归时对 report/*.json 与后端 logs/ 跑正则扫描（sk-|Bearer [A-Za-z0-9]{20,}|password=）');
});

test('ADM-15', '参数即时生效：后台改 portal.rate.user.perMinute/portal.invoke.timeout → 短 TTL 后新阈值生效', '03 §6.2 注 · docs/03 §5.4(限流即时)', async () => {
  blocked('依赖 WP-02 sys_config 写路径与 INV-11/INV-06 复跑（联调窗口执行）');
});

test('ADM-16', '初始化脚本可重复执行复核：V1.0.0–V1.0.5 复跑幂等、表数 85→98、关键表行数=§9 口径', 'docs/03 §5.4(脚本可重复) · 03-api-admin §9/§8 · WP-01 交付验收', async () => {
  skip('WP-01 合入后由 QA 用只读账号连 114 MySQL 复核（information_schema 计数 + 二次执行无报错），脚本在 tools/db-check 补位');
});
