// 套件 65：WP-02 内容域后台接口真机断言（03-api-admin §3.1/§4/§5/§6.1/§7/§9/§10）
// 由 BE-1 的一次性验证脚本迁移而来，纳入 run.js 统一编排；凭据仍只走环境变量，报告不打印口令。
// 读侧用例默认可跑；写侧/破坏性用例需 QA1_RUN_WP02_WRITE=1（会新建并清理 qa1_ 前缀数据）。
// 收口三修回归锚点：WPC-22（候选值取 portal_agent_field.options_json）、WPC-49（/mcp/tool 删除守卫查 agent_info.mcp_tool_ids）、WPC-50（发布守卫只查 agent_info.status）。
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

const WRITE = process.env.QA1_RUN_WP02_WRITE === '1';
const SEED = { sites: 44, agents: 26, published: 24, articles: 12, courses: 6, outlines: 29, categories: 8, toolbox: 128, accounts: 5 };
const MODEL_ID = process.env.QA1_WP02_MODEL;

let H = null;

async function admin(ctx) {
  if (H) return H;
  if (!cfg.admin) blocked('后台联调账号未注入（QA1_ADMIN_USER/_PASSWORD，V3.35 走本机未跟踪凭据文件）——环境阻塞，不折算为通过或失败');
  const r = await d.adminLogin();
  if (!r || !r.r || r.r.code !== 200) blocked(`基线登录未通：${r && r.redacted}`);
  const token = r.r.data.access_token || r.r.data.token;
  H = { token, clientid: cfg.admin.clientId };
  ctx.tokens.wp02 = token;
  return H;
}

/** R 体业务码：HTTP 401/403 与 body.code 同权处理 */
function biz(res) {
  const code = (res.http === 401 || res.http === 403) ? res.http : (res.r && res.r.code);
  return { code, msg: (res.r && res.r.msg) || res.text || '', data: res.r && res.r.data };
}
function rows(res) {
  const r = res.r || {};
  return Array.isArray(r.rows) ? r.rows : (Array.isArray(r.data) ? r.data : []);
}
function total(res) { return (res.r || {}).total; }
function num(res, key) { return ((res.r || {}).data || {})[key]; }
function gated() { if (!WRITE) skip('写侧用例需 QA1_RUN_WP02_WRITE=1（会在共享种子库新建 qa1_ 数据）'); }
/** 窄修 DEF-QA1-WP02-MODEL-FALLBACK-01（属主 QA-2）：模型 ID 不吃写死兜底。
 *  缺注入 ⇒ blocked（形制同本件 :19「账号未注入——环境阻塞，不折算为通过或失败」），
 *  不再让用例拿一枚未经确认的 id 打后台——其中 WPC-46 是 DELETE /system/model/{id}（写端点坐标必须来自注入面）。
 *  ⚠ 兜底值本体一律不复述（C6）：本件只报「长度＋字符类」。 */
function modelId() {
  if (!MODEL_ID) blocked('QA1_WP02_MODEL 未注入——模型 ID 不写死兜底（写端点坐标须来自注入面）');
  return MODEL_ID;
}
const stamp = () => `${Date.now() % 1000000}`;

/**
 * POST /portal/admin/agent 的契约出参是 R<Void>（03 §5「组合保存（事务，见下）」，控制器返回 R.ok()），
 * 不回新建 id；且雪花 id 经 JSON.parse 会丢精度。故写侧用例统一按**当轮唯一名称**回查列表取字符串 id。
 */
async function agentIdByName(name) {
  const r = await http.get('/portal/admin/agent/list?agentName=' + encodeURIComponent(name) + '&pageSize=20', H);
  const hit = rows(r).find((x) => x.agentName === name);
  if (!hit) blocked(`新建智能体「${name}」在 agent/list 回查不到（POST 出参为 R<Void>，本套件依赖名称检索取 id）`);
  return String(hit.id);
}

// ---------------- 就绪与鉴权 ----------------
test('WPC-01', '未登录访问后台一律 401（取令牌之前探测）', '03 §2 · docs/03 §5.2', async () => {
  const a = await http.get('/portal/admin/dashboard/overview');
  const b = await http.get('/portal/admin/category/list');
  assert(biz(a).code === 401, `overview 应 401：${a.redacted}`);
  assert(biz(b).code === 401, `category/list 应 401：${b.redacted}`);
  return '2/2 401';
});

// ---------------- §3.1 概览 ----------------
test('WPC-02', 'overview 卡片口径：站点 44 / 智能体 26', '03 §3.1 · V1.0.x 种子', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/dashboard/overview', H);
  assert(biz(r).code === 200, `overview 非 200：${r.redacted}`);
  const cards = (r.r.data || {}).cards || {};
  assert(cards.siteTotal === SEED.sites, `siteTotal 期望 44，实际 ${cards.siteTotal}`);
  assert(cards.agentTotal === SEED.agents, `agentTotal 期望 26，实际 ${cards.agentTotal}`);
  return `site=${cards.siteTotal} agent=${cards.agentTotal}`;
});

test('WPC-03', 'overview trend 三序列等长 30 且缺日补 0', '03 §3.1 trend', async (ctx) => {
  await admin(ctx);
  const t = ((await http.get('/portal/admin/dashboard/overview', H)).r.data || {}).trend || {};
  const len = (x) => (Array.isArray(x) ? x.length : 0);
  assert(len(t.dates) === 30 && len(t.invocations) === 30 && len(t.pointsConsumed) === 30,
    `等长失败：dates=${len(t.dates)} inv=${len(t.invocations)} pts=${len(t.pointsConsumed)}`);
  assert((t.invocations || []).every((v) => typeof v === 'number'), '趋势值必须为数值（缺日补 0，不得为 null）');
  return '30/30/30';
});

test('WPC-04', 'overview days 越界收敛为 7 日窗', '03 §3.1 days', async (ctx) => {
  await admin(ctx);
  const t = ((await http.get('/portal/admin/dashboard/overview?days=3', H)).r.data || {}).trend || {};
  assert((t.dates || []).length === 7, `期望 7 天，实际 ${(t.dates || []).length}`);
  return '7';
});

// ---------------- §4.1 分类 ----------------
let catRows = null;
test('WPC-05', 'category/list 返回 8 个启用分类', '03 §4.1 · 字典 portal_nav_category_code', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/category/list', H);
  catRows = rows(r);
  assert(total(r) === SEED.categories && catRows.length === SEED.categories, `期望 8，实际 total=${total(r)} rows=${catRows.length}`);
  return `rows=${catRows.length}`;
});

test('WPC-06', 'category/list 的 siteCount 合计等于上架站点数 44', '03 §4.1 siteCount', async () => {
  if (!catRows) skip('依赖 WPC-05');
  const sum = catRows.reduce((n, c) => n + (c.siteCount || 0), 0);
  assert(sum === SEED.sites, `siteCount 合计期望 44，实际 ${sum}`);
  return `sum=${sum}`;
});

test('WPC-07', 'category/{id} 详情出参 categoryCode', '03 §4.1', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/category/1', H);
  assert(biz(r).code === 200 && num(r, 'categoryCode') === 'market', `详情失败：${r.redacted}`);
  return 'market';
});

// ---------------- §4.2 站点 ----------------
test('WPC-08', 'nav/list 上架站点 44 条', '03 §4.2', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/nav/list?pageSize=50', H);
  assert(total(r) === SEED.sites, `期望 44，实际 ${total(r)}`);
  return `total=${total(r)}`;
});

test('WPC-09', 'nav/list?categoryId 过滤数与分类 siteCount 一致', '03 §4.2 过滤', async (ctx) => {
  await admin(ctx);
  if (!catRows) skip('依赖 WPC-05');
  const c1 = catRows.find((c) => String(c.id) === '1') || {};
  const r = await http.get('/portal/admin/nav/list?categoryId=1&pageSize=50', H);
  assert(total(r) === c1.siteCount, `期望 ${c1.siteCount}，实际 ${total(r)}`);
  return `categoryId=1 → ${total(r)}`;
});

test('WPC-10', 'nav/{id} 布尔与标签数组型别（official/hot 为 bool，tags 为数组）', '03 §4.2 出参', async (ctx) => {
  await admin(ctx);
  const data = (await http.get('/portal/admin/nav/1', H)).r.data || {};
  assert(typeof data.official === 'boolean' && typeof data.hot === 'boolean', `布尔型别失败：official=${typeof data.official} hot=${typeof data.hot}`);
  assert(Array.isArray(data.tags), `tags 应为数组：${typeof data.tags}`);
  return `official=${data.official} tags=${(data.tags || []).length}`;
});

// ---------------- §4.3 资讯 ----------------
test('WPC-11', 'news/channel/list 三频道且 articleCount 合计 12', '03 §4.3', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/news/channel/list', H);
  const list = (r.r.data || []);
  assert(list.length === 3, `期望 3 频道，实际 ${list.length}`);
  const sum = list.reduce((n, c) => n + (c.articleCount || 0), 0);
  assert(sum === SEED.articles, `articleCount 合计期望 12，实际 ${sum}`);
  return `channels=3 sum=${sum}`;
});

test('WPC-12', 'article/list 12 条且不回显正文 content', '03 §4.3 列表瘦身', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/news/article/list?pageSize=20', H);
  assert(total(r) === SEED.articles, `期望 12，实际 ${total(r)}`);
  assert(!('content' in (rows(r)[0] || {})), '列表行不应返回 content');
  return `total=${total(r)}`;
});

test('WPC-13', 'article/{id} 详情返回 content', '03 §4.3', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/news/1', H);
  assert(biz(r).code === 200 && !!(r.r.data || {}).content, `详情缺 content：${r.redacted}`);
  return `len=${((r.r.data || {}).content || '').length}`;
});

// ---------------- §4.4 课程 ----------------
test('WPC-14', 'course/list 6 门且 outlineCount 合计 29', '03 §4.4', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/course/list?pageSize=20', H);
  assert(total(r) === SEED.courses, `期望 6，实际 ${total(r)}`);
  const sum = rows(r).reduce((n, c) => n + (c.outlineCount || 0), 0);
  assert(sum === SEED.outlines, `outlineCount 合计期望 29，实际 ${sum}`);
  return `total=6 sum=${sum}`;
});

test('WPC-15', 'course/{id} 大纲 6 节按 sortOrder 升序', '03 §4.4', async (ctx) => {
  await admin(ctx);
  const o = ((await http.get('/portal/admin/course/1', H)).r.data || {}).outline || [];
  assert(o.length === 6, `期望 6 节，实际 ${o.length}`);
  assert(JSON.stringify(o.map((x) => x.sortOrder)) === JSON.stringify([1, 2, 3, 4, 5, 6]), `排序失败：${o.map((x) => x.sortOrder)}`);
  return '1..6';
});

// ---------------- §5 智能体读侧 ----------------
let agentRows = null;
test('WPC-16', 'agent/list 26 条', '03 §5', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/agent/list?pageSize=40', H);
  agentRows = rows(r);
  assert(total(r) === SEED.agents, `期望 26，实际 ${total(r)}`);
  return `total=${total(r)}`;
});

test('WPC-17', 'agent/list?publishStatus=0 命中 24 条上架', '03 §5 publishStatus', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/agent/list?publishStatus=0&pageSize=40', H);
  assert(total(r) === SEED.published, `期望 24，实际 ${total(r)}`);
  return `total=${total(r)}`;
});

test('WPC-18', 'agent/list?providerCode 过滤有效（按绑定模型反查供应商）', '03 §5 providerCode', async (ctx) => {
  await admin(ctx);
  if (!agentRows) skip('依赖 WPC-16');
  const prov = agentRows.find((x) => x.providerCode);
  if (!prov) skip('种子中无带 providerCode 的智能体');
  const r = await http.get(`/portal/admin/agent/list?providerCode=${prov.providerCode}&pageSize=40`, H);
  assert(total(r) >= 1 && rows(r).every((x) => x.providerCode === prov.providerCode), `过滤失效：total=${total(r)}`);
  return `${prov.providerCode} → ${total(r)}`;
});

test('WPC-19', 'agent/list 行字段型别：mcpToolIds 数组 / homeFlag 布尔 / rating 数值', '03 §5 出参', async (ctx) => {
  await admin(ctx);
  if (!agentRows) skip('依赖 WPC-16');
  const bad = (agentRows || []).find((x) => !Array.isArray(x.mcpToolIds) || typeof x.homeFlag !== 'boolean' || typeof x.rating !== 'number');
  // 断言失败时 bad 一定有值；但要防「全部合格」走进这条消息（JSON.stringify(undefined) 会抛）。
  assert(!bad, `型别不符：${bad ? JSON.stringify(bad).slice(0, 160) : '不可达分支'}`);
  return `${agentRows.length} 行型别一致`;
});

test('WPC-20', 'agent/{id} 详情含 fields 与 highlights', '03 §5 详情', async (ctx) => {
  await admin(ctx);
  const data = (await http.get('/portal/admin/agent/20001', H)).r.data || {};
  assert((data.fields || []).length >= 1, `fields 为空：${(data.fields || []).length}`);
  assert((data.highlights || []).length >= 1, 'highlights 为空');
  return `fields=${data.fields.length} highlights=${data.highlights.length}`;
});

test('WPC-21', 'agent/{id}/fields 按 sortOrder 非空返回', '03 §5 fields', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/agent/20001/fields', H);
  const list = (r.r.data || []);
  assert(list.length >= 1, 'fields 为空');
  const orders = list.map((x) => x.sortOrder);
  assert(JSON.stringify(orders) === JSON.stringify([...orders].sort((a, b) => a - b)), `未按 sortOrder 升序：${orders}`);
  return `n=${list.length}`;
});

test('WPC-22', '【收口②】公开字段候选值实取 portal_agent_field.options_json，且前后台同源', '03 §5 fields · 02 §3.4 FieldDef', async (ctx) => {
  await admin(ctx);
  const back = (await http.get('/portal/admin/agent/20001/fields', H)).r.data || [];
  const sel = back.find((f) => f.fieldType === 'select' && (f.options || []).length);
  if (!sel) skip('该智能体无 select 字段，改由 WPC-53 覆盖');
  const slug = ((await http.get('/portal/admin/agent/20001', H)).r.data || {}).slug;
  // 公开详情路由是 /portal/public/agents/{slug}（复数）；先确认接口可达，
  // 否则 404 的空 data 会被下面的断言误读成「产品没下发字段」。
  const pr = await http.get(`/portal/public/agents/${slug}`);
  if (!pr.r || pr.r.code !== 200) blocked(`公开详情不可达：${pr.redacted}`);
  const pub = pr.r.data || {};
  const pubSel = (pub.form || []).find((f) => f.fieldKey === sel.fieldKey);
  assert(pubSel, `公开详情缺字段 ${sel.fieldKey}`);
  assert((pubSel.options || []).length === sel.options.length, `候选值数量不一致：后台 ${sel.options.length} / 公开 ${(pubSel.options || []).length}`);
  assert(sel.options.every((o) => (pubSel.options || []).some((p) => p.value === o.value && p.label === o.label)),
    `候选值内容不一致：后台 ${JSON.stringify(sel.options).slice(0, 120)}`);
  return `${sel.fieldKey} options=${sel.options.length} 前后台一致`;
});

// ---------------- §6.1 门户用户 ----------------
let portalUserId = null;
test('WPC-23', 'user/portal/list 仅 app_user 且带额度汇总', '03 §6.1', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/portal/admin/user/portal/list?pageSize=20', H);
  const list = rows(r);
  assert(list.length >= 1, `门户用户列表为空：${r.redacted}`);
  assert(list.every((x) => x.userType !== 'sys_user'), '列表混入后台账号');
  assert(list.every((x) => x.freeQuotaSummary && typeof x.freeQuotaSummary === 'object'), '缺 freeQuotaSummary 汇总');
  portalUserId = list[0].userId;
  return `rows=${list.length}`;
});

test('WPC-24', 'user/portal/{id} 返回 quotas 与 recentRecords 数组', '03 §6.1 详情', async (ctx) => {
  await admin(ctx);
  if (!portalUserId) skip('依赖 WPC-23');
  const data = (await http.get('/portal/admin/user/portal/' + portalUserId, H)).r.data || {};
  assert(Array.isArray(data.quotas) && Array.isArray(data.recentRecords), `型别失败：${Object.keys(data)}`);
  return `quotas=${data.quotas.length} records=${data.recentRecords.length}`;
});

// ---------------- §10 基线门面补丁出参 ----------------
test('WPC-25', '/system/user/list?userType=sys_user 过滤生效且不少于 4 个后台账号', '03 §10 门面补丁', async (ctx) => {
  await admin(ctx);
  const r = await http.get('/system/user/list?userType=sys_user&pageSize=50', H);
  assert(biz(r).code === 200 && total(r) >= 4, `过滤失败：code=${biz(r).code} total=${total(r)}`);
  assert(rows(r).every((x) => !x.userType || x.userType === 'sys_user'), '混入非后台账号');
  return `total=${total(r)}`;
});

test('WPC-26', '/system/model/list 出参补 status/maxOutput/agentCount', '03 §10 · §12.2', async (ctx) => {
  await admin(ctx);
  const row = rows(await http.get('/system/model/list?pageSize=20', H))[0] || {};
  for (const k of ['status', 'maxOutput', 'agentCount']) assert(k in row, `缺字段 ${k}：${Object.keys(row).slice(0, 12)}`);
  return '3/3';
});

let providerId = null;
test('WPC-27', '/system/provider/list 出参补 modelCount/agentCount', '03 §10 · §12.1', async (ctx) => {
  await admin(ctx);
  const row = rows(await http.get('/system/provider/list?pageSize=20', H))[0] || {};
  for (const k of ['modelCount', 'agentCount']) assert(k in row, `缺字段 ${k}：${Object.keys(row).slice(0, 12)}`);
  providerId = row.id;
  return `provider=${row.code || row.providerCode || row.id}`;
});

// ---------------- §4/§5 写侧守卫（不落库的校验拦截） ----------------
test('WPC-28', '分类重复编码 → 「已存在」', '03 §4.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/category', { categoryCode: 'market', categoryName: '重复' }, H));
  assert(r.code !== 200 && /已存在/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-29', '分类非法编码 → 「不在允许范围」', '03 §4.1 字典白名单', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/category', { categoryCode: 'nope', categoryName: '非法' }, H));
  assert(r.code !== 200 && /不在允许范围/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-30', '§7 分类删除守卫 → 含被引用站点数 {n}', '03 §7 · §12.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.del('/portal/admin/category/1', H));
  assert(r.code !== 200 && /个站点/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-31', '分类编码被站点引用时不可修改', '03 §4.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.put('/portal/admin/category', { id: 1, categoryCode: 'finance', categoryName: '市场与国别', status: '0' }, H));
  assert(r.code !== 200 && /已被站点引用/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-32', '站点非法链接 → http(s) 协议文案', '03 §4.2', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/nav', { categoryId: 1, siteName: '非法链接', siteUrl: 'ftp://x' }, H));
  assert(r.code !== 200 && /http\(s\)/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-33', '站点分类不存在 → 「分类不存在或已停用」', '03 §4.2', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/nav', { categoryId: 999, siteName: '无分类', siteUrl: 'https://x.com' }, H));
  assert(r.code !== 200 && /分类不存在/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-34', '文章发布缺来源 → 「发布必须填写来源」', '03 §4.3', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/news', { channelId: 1, title: '缺来源', content: '正文', publishDate: '2027-01-02', status: '0' }, H));
  assert(r.code !== 200 && /发布必须填写来源/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-35', '文章日期格式校验提示含 yyyy-MM-dd', '03 §4.3', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/news', { channelId: 1, title: '坏日期', content: '正文', publishDate: '2027/01/02', sourceName: '来源' }, H));
  assert(r.code !== 200 && /yyyy-MM-dd/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-36', '§7 已发布文章须先下架才可删除', '03 §7 · §12.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.del('/portal/admin/news/article/1', H));
  assert(r.code !== 200 && /已发布文章不可删除/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-37', '课程缺讲师拦截', '03 §4.4', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/course', { courseName: '缺讲师', lessonCount: 1, durationMinutes: 1 }, H));
  assert(r.code !== 200 && /讲师不能为空/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-38', '§7 已上架课程须先下架才可删除', '03 §7 · §12.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.del('/portal/admin/course/1', H));
  assert(r.code !== 200 && /已上架课程不可删除/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-39', '智能体 slug 格式校验', '03 §5 SLUG 正则', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/agent', { slug: 'Bad_Slug', agentName: 'x', categoryCode: 'market', modelId: modelId() }, H));
  assert(r.code !== 200 && /平台调用编码格式不正确/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-40', '智能体 slug 唯一校验', '03 §5', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/agent', { slug: 'tariff-lookup', agentName: '重复编码', categoryCode: 'market', modelId: modelId(), publishStatus: '1' }, H));
  assert(r.code !== 200 && /已存在/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-41', '智能体计费参数越界拦截', '03 §5 计费', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/agent', { slug: 'wp02-probe', agentName: '计费越界', categoryCode: 'market', modelId: modelId(), pointsPerCall: 20000 }, H));
  assert(r.code !== 200 && /计费参数不合法/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-42', '智能体绑定不存在模型拦截', '03 §5 模型守卫', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.post('/portal/admin/agent', { slug: 'wp02-probe', agentName: '坏模型', categoryCode: 'market', modelId: 999999 }, H));
  assert(r.code !== 200 && /模型/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-43', '§7 智能体删除守卫：含调用记录条数 {n}', '03 §5 DELETE · §12.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.del('/portal/admin/agent/20001', H));
  assert(r.code !== 200 && /条调用记录/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-44', '发布状态枚举校验（非 0/1/2 拒绝）', '03 §5 publishStatus', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.put('/portal/admin/agent/publishStatus', { id: 20001, publishStatus: '9' }, H));
  assert(r.code !== 200 && /发布状态不合法/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-45', 'select 字段无候选值拦截「必须提供选项」', '03 §5 fields', async (ctx) => {
  await admin(ctx);
  gated();
  const r = biz(await http.put('/portal/admin/agent/20001/fields', [{ fieldKey: 'lang2', fieldLabel: '无选项', fieldType: 'select', options: [] }], H));
  assert(r.code !== 200 && /必须提供选项/.test(r.msg), `未按文案拦截：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-46', '§7 模型删除守卫：含被智能体绑定数 {n}（基线门面补丁）', '03 §7 · §12.1', async (ctx) => {
  await admin(ctx);
  const r = biz(await http.del('/system/model/' + modelId(), H));
  assert(r.code !== 200 && /个智能体绑定/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 120)}`);
  return r.msg;
});

test('WPC-47', '§7 供应商删除守卫：同时返回模型数与智能体数', '03 §7 · §12.1', async (ctx) => {
  await admin(ctx);
  if (!providerId) skip('依赖 WPC-27');
  const r = biz(await http.del('/system/provider/' + providerId, H));
  assert(r.code !== 200 && /个模型/.test(r.msg) && /个智能体/.test(r.msg), `守卫缺失：${JSON.stringify(r).slice(0, 160)}`);
  return r.msg;
});

test('WPC-48', '§7 门户用户基线删除被拦截 + 非法启停状态拒绝', '03 §6.1 · §12.1', async (ctx) => {
  await admin(ctx);
  if (!portalUserId) skip('依赖 WPC-23');
  const del = biz(await http.del('/system/user/' + portalUserId, H));
  assert(del.code !== 200 && /门户用户不支持删除/.test(del.msg), `删除守卫缺失：${JSON.stringify(del).slice(0, 120)}`);
  const bad = await http.put('/portal/admin/user/portal/1/status', { status: '9' }, H);
  assert(biz(bad).code !== 200, `非法状态未被拒绝：${bad.redacted}`);
  return '删除拦截 + 启停校验';
});

// ---------------- 收口三修回归锚点 ----------------
test('WPC-49', '【收口③】/mcp/tool 删除守卫查 agent_info.mcp_tool_ids 引用', '03 §7 · §12.1 MCP 工具', async (ctx) => {
  await admin(ctx);
  gated();
  const tools = rows(await http.get('/mcp/tool/list?pageSize=50', H));
  if (!tools.length) skip('无 MCP 工具数据');
  const tool = tools.find((t) => !/BUILTIN/i.test(t.type || '')) || tools[0];
  const toolId = String(tool.id);
  const slug = `qa1-mcp-ref-${stamp()}`;
  const nm = `qa1_MCP引用守卫-${stamp()}`;
  const created = biz(await http.post('/portal/admin/agent', {
    slug, agentName: nm, categoryCode: 'market', modelId: modelId(),
    publishStatus: '1', mcpToolIds: [toolId],
  }, H));
  if (created.code !== 200) blocked(`引用智能体创建失败：${JSON.stringify(created).slice(0, 160)}`);
  const agentId = await agentIdByName(nm);
  // 先确认引用真的落库（mcp_tool_ids 含该 id），否则本例根本没执行到守卫；
  // 并留一份工具快照，万一守卫回归失败被真删，还能按原行重建、不污染共享种子。
  const ref = biz(await http.get('/portal/admin/agent/' + agentId, H));
  const refs = ((ref.data || {}).mcpToolIds || []).map(String);
  if (!refs.includes(toolId)) {
    await http.del('/portal/admin/agent/' + agentId, H);
    blocked(`智能体未落 mcp_tool_ids 引用（实际 ${JSON.stringify(refs)}），守卫未被执行到`);
  }
  const snapshot = biz(await http.get('/mcp/tool/' + toolId, H));
  const del = biz(await http.del('/mcp/tool/' + toolId, H));
  const rejected = del.code !== 200 && /个智能体引用/.test(del.msg);
  await http.del('/portal/admin/agent/' + agentId, H);
  if (!rejected && snapshot.code === 200 && snapshot.data) {
    const s = snapshot.data;
    await http.post('/mcp/tool', { name: s.name, type: s.type, configJson: s.configJson, description: s.description }, H);
  }
  assert(rejected, `删除未被 agent_info.mcp_tool_ids 守卫拦截：${JSON.stringify(del).slice(0, 200)}`);
  return `tool=${toolId} → ${del.msg}`;
});

test('WPC-50', '【收口①】发布守卫只查 agent_info.status=0、不查 publish_status', '03 §5 PUT /publishStatus · PM V3.22 ①', async (ctx) => {
  await admin(ctx);
  gated();
  const slug = `qa1-pub-guard-${stamp()}`;
  const nm = `qa1_发布守卫-${stamp()}`;
  const created = biz(await http.post('/portal/admin/agent', {
    slug, agentName: nm, categoryCode: 'market', modelId: modelId(), publishStatus: '1',
  }, H));
  if (created.code !== 200) blocked(`守卫用例智能体创建失败：${JSON.stringify(created).slice(0, 160)}`);
  const id = await agentIdByName(nm);
  const pub = async (publishStatus) => biz(await http.put('/portal/admin/agent/publishStatus', { id, publishStatus }, H));

  const first = await pub('0');
  assert(first.code === 200, `首次上架应 200：${JSON.stringify(first).slice(0, 160)}`);
  const again = await pub('0');
  assert(again.code === 200, `同态重复上架被拒（守卫错误地读了 publish_status）：${JSON.stringify(again).slice(0, 160)}`);

  const detail = biz(await http.get('/agent/agent/' + id, H));
  const base = detail.data || {};
  const disabled = biz(await http.put('/agent/agent', Object.assign({}, base, { id, status: '1' }), H));
  if (disabled.code !== 200) {
    skip(`基线停用未生效，无法构造 status='1' 场景：${disabled.msg.slice(0, 80)}`);
  }
  const blockedPublish = await pub('0');
  await http.del('/portal/admin/agent/' + id, H);
  assert(blockedPublish.code !== 200 && /智能体已停用，无法上架/.test(blockedPublish.msg),
    `停用智能体仍被允许上架：${JSON.stringify(blockedPublish).slice(0, 160)}`);

  // ADM-06 同族断言：门户域不存在的 id 走上架必须被拒，不得静默成功
  const ghost = biz(await http.put('/portal/admin/agent/publishStatus', { id: '999999999999999999', publishStatus: '0' }, H));
  assert(ghost.code !== 200 && /智能体不存在或已删除/.test(ghost.msg),
    `不存在 id 上架未被拒：${JSON.stringify(ghost).slice(0, 160)}`);
  return '停用拒绝 + 同态幂等 + 不存在 id 被拒';
});

// ---------------- 缓存失效与破坏性用例 ----------------
test('WPC-51', '§3.3 前台可见站点=44（后台增删后缓存已失效）', '02 §3.3 · 03 §3.3', async (ctx) => {
  await admin(ctx);
  const pub = await http.get('/portal/public/nav/sites');
  const data = (pub.r && pub.r.data) || pub.r || {};
  const items = data.items || [];
  assert((data.total || 0) === SEED.sites && items.length === SEED.sites,
    `期望 44/44，实际 total=${data.total} items=${items.length}`);
  return `total=${data.total}`;
});

test('WPC-52', '站点新增→检索→下架→删除闭环可用', '03 §4.2', async (ctx) => {
  await admin(ctx);
  gated();
  const name = `qa1_WP02站点${stamp()}`;
  const created = biz(await http.post('/portal/admin/nav', {
    categoryId: 1, siteName: name, siteUrl: 'https://qa1.local.test', summary: '临时',
    tags: ['验证'], official: true, hot: false, sortOrder: 99, status: '0',
  }, H));
  assert(created.code === 200, `新增失败：${JSON.stringify(created).slice(0, 160)}`);
  const found = rows(await http.get('/portal/admin/nav/list?siteName=' + encodeURIComponent(name), H));
  const id = found.length && String(found[0].id);
  assert(id, `新增后检索不到：total=${found.length}`);
  const off = biz(await http.put('/portal/admin/nav/changeStatus', { id, status: '1' }, H));
  const gone = biz(await http.del('/portal/admin/nav/' + id, H));
  assert(off.code === 200 && gone.code === 200, `下架/删除失败：off=${off.code} del=${gone.code}`);
  return `id=${id} 已清理`;
});

test('WPC-53', '字段整体覆盖保存后回读顺序与 select 候选值保真', '03 §5 PUT /{id}/fields', async (ctx) => {
  await admin(ctx);
  gated();
  const slug = `qa1-fields-${stamp()}`;
  const nm = `qa1_字段覆盖-${stamp()}`;
  const created = biz(await http.post('/portal/admin/agent', {
    slug, agentName: nm, categoryCode: 'market', modelId: modelId(), publishStatus: '1',
    fields: [{ fieldKey: 'country', fieldLabel: '目标国家', fieldType: 'text', required: true, placeholder: '如：哈萨克斯坦', maxValue: 100, sortOrder: 1 }],
  }, H));
  if (created.code !== 200) blocked(`字段用例智能体创建失败：${JSON.stringify(created).slice(0, 160)}`);
  const id = await agentIdByName(nm);
  const saved = biz(await http.put(`/portal/admin/agent/${id}/fields`, [
    { fieldKey: 'country', fieldLabel: '目标国家', fieldType: 'text', required: true, placeholder: '如：哈萨克斯坦', maxValue: 100, sortOrder: 1 },
    { fieldKey: 'lang', fieldLabel: '语言', fieldType: 'select', required: false, options: [{ label: '英文', value: 'en' }], sortOrder: 2 },
  ], H));
  assert(saved.code === 200, `覆盖保存失败：${JSON.stringify(saved).slice(0, 160)}`);
  const back = (await http.get(`/portal/admin/agent/${id}/fields`, H)).r.data || [];
  assert(JSON.stringify(back.map((f) => f.fieldKey)) === JSON.stringify(['country', 'lang']), `顺序/内容不符：${back.map((f) => f.fieldKey)}`);
  const sel = back[1].options || [];
  assert(sel.length === 1 && sel[0].value === 'en' && sel[0].label === '英文', `候选值丢失：${JSON.stringify(sel)}`);
  await http.del('/portal/admin/agent/' + id, H);
  return '2 字段回读一致（已清理）';
});

test('WPC-54', '首页固定位保存生效（homeFlag/homeSort）', '03 §5 PUT /home', async (ctx) => {
  await admin(ctx);
  gated();
  const r = biz(await http.put('/portal/admin/agent/home', { id: 20001, homeFlag: true, homeSort: 3 }, H));
  assert(r.code === 200, `保存失败：${JSON.stringify(r).slice(0, 160)}`);
  return 'homeFlag=true homeSort=3';
});

test('WPC-55', '门户用户启停可生效并回滚', '03 §6.1 status', async (ctx) => {
  await admin(ctx);
  gated();
  if (!portalUserId) skip('依赖 WPC-23');
  const off = biz(await http.put(`/portal/admin/user/portal/${portalUserId}/status`, { status: '1' }, H));
  const mid = biz(await http.get('/portal/admin/user/portal/' + portalUserId, H));
  const on = biz(await http.put(`/portal/admin/user/portal/${portalUserId}/status`, { status: '0' }, H));
  assert(off.code === 200 && (mid.data || {}).status === '1' && on.code === 200,
    `启停链路异常：off=${off.code} status=${(mid.data || {}).status} on=${on.code}`);
  return '1→0 回滚完成';
});

test('WPC-56', '§9 demo/reset 计数与 V1.0.x 种子一致且重置后前台仍 44', '03 §9 · docs/07 V3.5 ③', async (ctx) => {
  await admin(ctx);
  if (!cfg.run.demoReset) skip('整库级重置需 QA1_RUN_DEMO_RESET=1 且 PM 许可');
  const r = biz(await http.post('/portal/admin/demo/reset', {}, H));
  assert(r.code === 200, `reset 失败：${JSON.stringify(r).slice(0, 160)}`);
  const counts = (r.data || {}).counts || {};
  const expect = { categories: 8, sites: 44, agents: 26, articles: 12, courses: 6, toolbox: 128, accounts: 5 };
  const bad = Object.keys(expect).filter((k) => counts[k] !== expect[k]);
  assert(!bad.length, `与种子口径不一致：${bad.map((k) => `${k}=${counts[k]}`).join(' ')}`);
  assert(!!(r.data || {}).resetAt, 'resetAt 为空');
  const pub = await http.get('/portal/public/nav/sites');
  const items = ((pub.r || {}).data || {}).items || [];
  assert(items.length === SEED.sites, `重置后前台站点=${items.length}`);
  return `counts OK, visible=${items.length}`;
});
