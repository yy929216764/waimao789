// 套件 20：公开只读 /portal/public/**（contracts/02 §3；docs/03 §5.1 前台验收接口侧 + §5.4 P95）
'use strict';
const http = require('../lib/http');
const d = require('../lib/domain');
const { test, assert, eq, skip, blocked } = require('../lib/testkit');
const { cfg } = require('../lib/config');

async function probe(path, opts) {
  const r = await http.get(path, opts);
  if (http.endpointMissing(r)) blocked(`${path} 未实现（等 WP-03）`);
  return r;
}

test('PUB-01', 'home 游客版：结构完整 + 固定位 agents4/sites10/courses3 + hotKeywords 6 词含「报价」', 'contracts/02 §3.1 · docs/03 §5.1(首页/资讯首屏)', async () => {
  const r = await probe('/portal/public/home');
  assert(r.r && r.r.code === 200, `期望 200：${r.redacted}`);
  const v = r.r.data;
  assert(v.announcement && typeof v.announcement.enabled === 'boolean', 'announcement 缺失');
  assert(Array.isArray(v.newsPanel.items) && v.newsPanel.mode === 'featured', '游客资讯面板应为 featured');
  assert(v.agents.length === 4, `在线智能体应填满 4（种子 24 在线）：实际 ${v.agents.length}`);
  eq(v.sites.length, 10);
  eq(v.courses.length, 3);
  eq(v.hotKeywords.length, 6);
  assert(v.hotKeywords.includes('报价'), `hotKeywords 应含「报价」：${JSON.stringify(v.hotKeywords)}`);
  assert(!v.hotKeywords.includes('报价单'), '不应残留「报价单」');
  return `agentTotal=${v.agentTotal} siteTotal=${v.siteTotal} courseTotal=${v.courseTotal}`;
});

test('PUB-02', 'home 登录版推荐：有调用记录用户 newsPanel.mode=recommend（无偏好回退 featured）', 'contracts/02 §3.1 newsPanel · docs/06 §4.7', async (ctx) => {
  const token = ctx.tokens.portal || null;
  if (!token) skip('缺门户登录态');
  const r = await http.get('/portal/public/home', { token });
  if (http.endpointMissing(r)) blocked('home 未实现（等 WP-03）');
  assert(r.r && r.r.code === 200);
  const mode = r.r.data.newsPanel.mode;
  // 恒真锚自纠（PM seq=306 三.2 入册判据：值域覆盖被测分支全部出口即恒真，必须改写或删除）。
  // 契约 §3.1:142 把登录态的合法输出定义为 recommend（近 30 天有调用且偏好命中）与 featured（无偏好命中回退）
  // **两态皆合法** ⇒ 我这条 `recommend || featured` 不可能失败，它验不到任何东西。
  // 不改成断单值的理由不是偷懒：夹具账号虽有 1019 调用记录，但「该智能体 category_code 下是否有已发布文章」
  // 我在公开接口侧判不出来（news 列表只按 channelCode 过滤，无 categoryCode 入口）⇒ 断单值会造出假 FAIL。
  // 因此本例**降为读数记录**（记 SKIP，不算通过证据），闭合条件登记进未覆盖面：需 ① 偏好造数 ② 库侧 category 读数。
  skip(`恒真锚（已降为读数，不作 PASS 证据）：mode=${mode}｜契约 §3.1:142 双态皆合法 ⇒ 断言无判别力；`
    + '闭合需「偏好造数 + 库侧 category 命中读数」，已列入未覆盖面');
});

test('PUB-03', 'nav/categories：仅启用分类、sort_order 升序、siteCount 数值', 'contracts/02 §3.2 · docs/03 §5.2(8 分类)', async () => {
  const r = await probe('/portal/public/nav/categories');
  assert(r.r && r.r.code === 200);
  const rows = r.r.data;
  assert(Array.isArray(rows) && rows.length >= 1, '分类为空');
  for (let i = 1; i < rows.length; i += 1) assert(rows[i].sortOrder >= rows[i - 1].sortOrder, '未按 sortOrder 升序');
  assert(rows.every((x) => typeof x.siteCount === 'number'), 'siteCount 缺失');
  return `categories=${rows.length}`;
});

test('PUB-04', 'nav/sites：总数 44、q/categoryId 筛选、siteUrl 仅 http(s)、official/hot 为 boolean；visit 计数匿名可调', 'contracts/02 §3.3/§3.4 · docs/03 §5.1(44 站点免登录)', async () => {
  const r = await probe('/portal/public/nav/sites');
  assert(r.r && r.r.code === 200);
  const v = r.r.data;
  eq(v.total, 44, '一期种子 44 站点全在线');
  assert(v.items.every((x) => /^https?:\/\//.test(x.siteUrl)), 'siteUrl 必须 http(s)');
  assert(v.items.every((x) => typeof x.official === 'boolean' && typeof x.hot === 'boolean'), '标记字段应为 boolean');
  const q = await http.get('/portal/public/nav/sites?q=' + encodeURIComponent(v.items[0].siteName.slice(0, 4)));
  assert(q.r && q.r.code === 200 && q.r.data.total >= 1, '关键词检索应命中');
  const vis = await http.post(`/portal/public/nav/sites/${v.items[0].id}/visit`, {});
  // 双值不是我的容错：契约 §3.4:165 明写「超限静默返回 500 文案或 200 空操作均可」⇒ 值域由契约定义，
  // 不属 PM seq=306 三.2 那类恒真（该判据针对的是「我把全部出口放行以保绿」）。
  // 但同一用例名义上的「计数生效」侧**不可即时观测**：`INCR portal:counter:visit:site:{id}` 走 Redis，
  // 回写 `visit_count` 是定时/读时动作 ⇒ 我不在此断增量（断了下一个人必然写出假断言）。登记为残余。
  assert(vis.r && (vis.r.code === 200 || vis.r.code === 500), `visit 异常：${vis.redacted}`);
  return `total=44 visit=${vis.r.code}｜计数增量不可即时观测（Redis 回写异步），列为残余`;
});

test('PUB-05', 'nav/sites?categoryId=停用/不存在 → 601「该场景分类暂未开放」', 'contracts/02 §3.3/§1.3 · docs/ui/02 §2(#/navs)', async () => {
  const r = await probe('/portal/public/nav/sites?categoryId=999999999');
  assert(r.r && r.r.code === 601 && r.r.msg === '该场景分类暂未开放', `期望 601 固定文案：${r.redacted}`);
  return r.r.msg;
});

test('PUB-06', 'news/channels：3 个启用频道 + articleCount 与列表一致', 'contracts/02 §3.5/§3.6 · docs/03 §5.1(三子频道)', async () => {
  const r = await probe('/portal/public/news/channels');
  const rows = r.r.data;
  eq(rows.length, 3, '资讯/政策/全球市场');
  for (const c of rows) {
    const l = await http.get(`/portal/public/news/articles?channelCode=${c.channelCode}&pageSize=100`);
    assert(l.r && l.r.code === 200 && Number(l.r.total) === Number(c.articleCount), `${c.channelName} articleCount=${c.articleCount} 列表 total=${l.r && l.r.total}`);
  }
  return rows.map((c) => `${c.channelCode}:${c.articleCount}`).join(' ');
});

test('PUB-07', 'news 列表/详情：仅已发布可见；详情含 content/related≤3；未发布 → 601 固定文案', 'contracts/02 §3.6/§3.7 · docs/03 §5.1(12 条/字段)', async () => {
  const l = await probe('/portal/public/news/articles?pageSize=100');
  assert(Number(l.r.total) === 12, `一期种子 12 条已发布：实际 ${l.r.total}`);
  assert(l.r.rows.every((x) => x.title && x.publishDate), '列表字段缺失');
  const first = l.r.rows[0];
  const det = await http.get(`/portal/public/news/articles/${first.id}`);
  assert(det.r && det.r.code === 200 && det.r.data.content, '详情 content 缺失');
  assert((det.r.data.related || []).length <= 3, 'related 上限 3');
  // V3.34 ⑤ 出参口径第 1 条：null 字段被 NON_NULL 序列化省略 → 断「存在即等值、缺省按 null」，禁止断键必须存在。
  // 实测：列表 10/10、详情均无 sourceUrl 键（种子 source_url=NULL），故「缺键/null/空串」判为「无原文链接」，仅在确有取值时校验协议。
  const su = det.r.data.sourceUrl;
  const absent = su === undefined || su === null || su === '';
  assert(absent || /^https?:\/\//.test(su), `sourceUrl 非空时必须 http(s)（契约 02 §3.7），实际 ${JSON.stringify(su)}`);
  assert(det.r.data.disclaimer === undefined, '免责声明应由前端固定文案下发，接口不应带');
  const nf = await http.get('/portal/public/news/articles/999999999');
  assert(nf.r && nf.r.code === 601 && nf.r.msg === '该资讯已下架或不存在', `601 文案：${nf.redacted}`);
  return `total=12 detail/601 OK`;
});

test('PUB-08', 'courses 列表/详情/601：6 门在线、outline 有序、level/q 过滤', 'contracts/02 §3.8/§3.9 · docs/03 §5.1(6 门/简介+大纲)', async () => {
  const l = await probe('/portal/public/courses?pageSize=100');
  eq(Number(l.r.total), 6);
  const c = l.r.rows[0];
  const det = await http.get('/portal/public/courses/' + c.id);
  assert(det.r.code === 200 && Array.isArray(det.r.data.outline), 'outline 缺失');
  for (let i = 1; i < det.r.data.outline.length; i += 1) assert(det.r.data.outline[i].sortOrder >= det.r.data.outline[i - 1].sortOrder, 'outline 未按 sortOrder');
  const nf = await http.get('/portal/public/courses/999999999');
  assert(nf.r && nf.r.code === 601 && nf.r.msg === '该课程已下线或不存在', `601 文案：${nf.redacted}`);
  return `courses=6 outline=${det.r.data.outline.length}`;
});

test('PUB-09', 'toolbox：facets 计数与列表一致（128 项/16 环节/5 形态/P0=15）、详情 usage/agentSuggestion、不存在 → 601', 'contracts/02 §3.10–§3.12 · docs/03 §5.1(128 项筛选)', async () => {
  const f = await probe('/portal/public/toolbox/facets');
  const v = f.r.data;
  eq(v.total, 128);
  eq(v.stages.length, 16);
  eq(v.forms.length, 5);
  const p0 = v.priorities.find((x) => x.code === 'P0');
  eq(p0 && p0.count, 15, 'P0 首发 15 项（docs/03 §6 风险表）');
  const l = await http.get('/portal/public/toolbox?stage=' + v.stages[0].code + '&pageSize=100');
  assert(l.r.code === 200 && Number(l.r.total) === v.stages[0].count, `stage 计数与列表不一致 ${l.r.total} vs ${v.stages[0].count}`);
  const item = l.r.rows[0];
  const det = await http.get('/portal/public/toolbox/' + item.itemCode);
  assert(det.r.code === 200 && det.r.data.usage && det.r.data.usage.role !== undefined, 'usage 结构缺失');
  const nf = await http.get('/portal/public/toolbox/ZZZZ');
  assert(nf.r && nf.r.code === 601 && nf.r.msg === '该工具不存在', `601 文案：${nf.redacted}`);
  return `128/16/5/P0=15 detail OK`;
});

test('PUB-10', 'agents 列表：在线=24（status0+publish0+del0+分类启用）；cost/sort 过滤；isFree 口径', 'contracts/02 §3.13 · docs/03 §5.1(24 在线)', async () => {
  const r = await probe('/portal/public/agents?pageSize=100');
  eq(Number(r.r.total), 24, '在线智能体 24（26 总=24 上架+1 草稿+1 下架）');
  const free = r.r.rows.filter((x) => x.isFree);
  assert(free.length >= 1, '应存在免费/有额度工具');
  assert(free.every((x) => x.pointsPerCall === 0 || x.quotaCount > 0), 'isFree 口径：pointsPerCall=0 或 quotaCount>0');
  const f1 = await http.get('/portal/public/agents?cost=free&pageSize=100');
  assert(f1.r.code === 200 && f1.r.rows.every((x) => x.isFree), 'cost=free 过滤口径');
  const sorted = await http.get('/portal/public/agents?sort=priceAsc&pageSize=10');
  const pts = sorted.r.rows.map((x) => Number(x.pointsPerCall));
  assert(pts.every((p, i) => i === 0 || p >= pts[i - 1]), 'priceAsc 应升序');
  return `total=24 free=${free.length}`;
});

test('PUB-11', 'agent 详情：form 字段类型仅 4 类、options 仅 select、invokeHint 文案；草稿/下架 slug → 601', 'contracts/02 §3.14 · docs/03 §5.1(详情字段完整)', async () => {
  const l = await probe('/portal/public/agents?pageSize=100');
  const a = (l.r.rows || [])[0];
  if (!a) blocked('agents 列表为空（种子未导入，等 WP-01）');
  const det = await http.get(`/portal/public/agents/${a.slug}`);
  assert(det.r && det.r.code === 200, `详情失败：${det.redacted}`);
  const form = det.r.data.form || [];
  assert(form.length >= 1, 'form 字段缺失');
  const types = new Set(['text', 'textarea', 'number', 'select']);
  assert(form.every((f) => types.has(f.fieldType)), 'fieldType 超出口径');
  assert(form.filter((f) => f.fieldType !== 'select').every((f) => !f.options || f.options.length === 0), 'options 应仅 select 非空');
  assert(typeof det.r.data.invokeHint === 'string' && det.r.data.invokeHint.length > 0, 'invokeHint 缺失');
  const nf = await http.get('/portal/public/agents/qa1-not-exist-slug');
  assert(nf.r && nf.r.code === 601 && nf.r.msg === '该工具已下架或不存在', `601 文案：${nf.redacted}`);
  return `form=${form.length} types OK`;
});

test('PUB-12', 'search：五组结构、上限 10/6/8/6/6、group.total 全量、items 截断、空 q=200 空结果、type 单组', 'contracts/02 §3.15 · docs/03 §5.1(五类命中)', async () => {
  const r = await probe('/portal/public/search?q=' + encodeURIComponent('关税'));
  const g = r.r.data.groups;
  for (const [k, cap] of [['sites', 10], ['agents', 6], ['toolbox', 8], ['articles', 6], ['courses', 6]]) {
    assert(g[k], `缺分组 ${k}`);
    assert(g[k].items.length <= cap, `${k} items 超上限`);
    assert(typeof g[k].failed === 'boolean', `${k} 缺 failed`);
    assert(typeof g[k].total === 'number', `${k} 缺 total`);
  }
  const empty = await http.get('/portal/public/search?q=');
  assert(empty.r && empty.r.code === 200, `空 q 应 200：${empty.redacted}`);
  const one = await http.get('/portal/public/search?q=' + encodeURIComponent('关税') + '&type=courses');
  assert(one.r.code === 200 && Object.keys(one.r.data.groups).length === 1, 'type 单组返回');
  return '五组口径 OK';
});

test('PUB-13', 'legal 三类型返回新口径内容；非法 type → 601', 'contracts/02 §3.16 · docs/03 §5.1(协议新口径)', async () => {
  for (const t of ['user-agreement', 'privacy', 'help']) {
    const r = await probe(`/portal/public/legal/${t}`);
    assert(r.r.code === 200 && r.r.data.content && r.r.data.title, `${t} 内容缺失`);
    assert(!/两项服务|旧双轨/.test(r.r.data.content), `${t} 残留旧口径表述`);
  }
  const nf = await http.get('/portal/public/legal/xxx');
  assert(nf.r && nf.r.code === 601, '非法 type 应 601');
  return '3 类型 OK';
});

test('PUB-14', '无效/后台令牌访问 public → 按游客 200，不得 401 阻断', 'contracts/02 §1.2 public 行 · docs/ui/02 §1', async () => {
  const r = await http.get('/portal/public/home', { token: 'qa1-invalid-token' });
  if (http.endpointMissing(r)) blocked('home 未实现（等 WP-03）');
  assert(r.r && r.r.code === 200, `期望游客化处理：HTTP ${r.http} ${r.redacted}`);
  return '无效令牌未阻断';
});

test('PUB-15', '只读接口 P95 ≤ 300ms（采样 nav/categories + agents）', 'docs/03 §5.4(P95) · contracts/02 §7', async () => {
  if (!cfg.run.perf) skip('QA1_RUN_PERF=0（性能回归在 M4 执行）');
  const times = [];
  for (let i = 0; i < cfg.perfSamples; i += 1) {
    const t0 = Date.now();
    await http.get('/portal/public/nav/categories');
    times.push(Date.now() - t0);
  }
  times.sort((a, b) => a - b);
  const p95 = times[Math.floor(times.length * 0.95)];
  assert(p95 <= cfg.perfP95Ms, `P95=${p95}ms > ${cfg.perfP95Ms}ms`);
  return `P95=${p95}ms n=${times.length}`;
});

test('PUB-16', '后台写操作 → 前台缓存失效同步（下架即隐藏）', 'contracts/02 §3 引言/§1.2 · docs/03 §5.1(停用同步隐藏)/§5.2(实时同步)', async (ctx) => {
  if (!ctx.tokens.admin) skip('依赖后台登录（ADM-01，等 WP-02）与内容写接口（WP-02）');
  blocked('待 WP-02 内容 CRUD 合入后启用：delist 站点/文章/课程/分类停用 → 对应 public 列表与 home 计数变化');
});

// PUB-17（2027-01-02 07:16 新增，起因：QA-2 seq=226 报「首屏 12 卡 vs 全部 12 / 加载更多抖动」）
// 根因不在前端也不在「数据变更」：`PortalPublicServiceImpl.java:175` 的缓存键
//   `portal:news:list:<channelKey>:<pageNum>` **含 pageNum 但不含 pageSize**（TTL 300s），
// 于是同一键在 5 分钟窗口内的行数由**第一个到达的请求**决定，后续不同 pageSize 全部读到别人的切片。
// 我的一手双向实验（23:16:28Z，同实例、间隔 14ms、纯只读 GET）：
//   键 A(news)：先 pageSize=3 → 3 行；再 pageSize=100 → **仍 3 行**（应 4）
//   键 B(policy)：先 pageSize=100 → 4 行；再 pageSize=3 → **仍 4 行**（应 3）
// 相反顺序给出相反结果 ⇒ 与实例重启/数据变更无关，是键缺维度导致的请求顺序依赖。
// 这条也一次性解释了 QA-2 的 10→12→3 三个读数：不是「3 分钟里发生了什么」，是「谁先打到这个键」。
test('PUB-17', '分页语义：news/articles 首屏 rows 必须 = min(pageSize,total)，且按 pageNum 翻页可覆盖 total', 'contracts/02 §1.4 分页口径 · §3.6 · QA-1 根因复现（缓存键缺 pageSize 维度）', async () => {
  // 对照链路先行：agents 的 limit 实测生效（pageSize=5 → 5 行），用来把本用例的 FAIL 精确归到
  // news/articles 这一条链路，而不是笼统判「分页组件坏了」。courses/toolbox 同验（3/5 行均生效）。
  const ctl = await http.get('/portal/public/agents?pageNum=1&pageSize=5');
  assert(ctl.r && (ctl.r.rows || []).length === 5, `对照失效：agents?pageSize=5 实回 ${(ctl.r && ctl.r.rows || []).length} 行——若对照也坏，本用例的归因要升级为组件级缺陷`);
  const base = await http.get('/portal/public/news/articles?pageNum=1&pageSize=100');
  const total = Number(base.r && base.r.total);
  assert(total > 3, `样本不足（total=${total}）无法判分页语义：需要 >3 条已发布资讯`);
  // 1/3/10 三种 pageSize 同键连发：只要键不含 pageSize，单一带宽不可能同时满足三者，
  // 因此该组断言**与历史预热状态无关**——缺陷存在必 FAIL，修复后三次全等必 PASS（可复跑、不靠运气）。
  for (const ps of [1, 3, 10]) {
    const r = await http.get(`/portal/public/news/articles?pageNum=1&pageSize=${ps}`);
    const want = Math.min(ps, total);
    const got = ((r.r && r.r.rows) || []).length;
    assert(got === want, `pageSize=${ps} 期望 ${want} 行，实际 ${got} 行 → 首屏行数由「该键 300s 窗口内第一个请求」决定（键 portal:news:list:<ck>:<pageNum> 缺 pageSize 维度）`);
  }
  // 客户端语义可达性：按 pageNum=1..ceil(total/pageSize) 翻页必须能取完 total 条。
  const seen = new Set();
  const pages = Math.ceil(total / 10);
  for (let p = 1; p <= pages; p += 1) {
    const r = await http.get(`/portal/public/news/articles?pageNum=${p}&pageSize=10`);
    for (const x of ((r.r && r.r.rows) || [])) seen.add(String(x.id));
  }
  assert(seen.size === total, `按 pageSize=10 翻 ${pages} 页只取到 ${seen.size}/${total} 条 → 有 ${total - seen.size} 条经分页不可达（limit 取缓存里的旧带宽、offset 取本次 pageSize，两者不自洽）`);
  return `total=${total}｜对照 agents=5 生效｜news 三档 pageSize 行数一致`;
});
