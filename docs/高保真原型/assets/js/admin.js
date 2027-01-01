(function () {
  'use strict';

  var EZ = window.EZ_STORE;
  var STORE_KEY = 'eztravia_proto_v2';
  var TICK_KEY = 'eztravia_proto_v2_tick';
  var st = null;
  var lastTick = null;
  var ADMIN_DEMO_PASSWORD = 'admin2026';

  var ui = {
    modal: null, loginError: '', loginUser: 'admin', loginPass: '',
    itemSearch: '', itemCat: '', itemStatus: '', itemProvider: '',
    navSearch: '', navCat: '', navStatus: '',
    contentSearch: '', contentChannel: '', contentStatus: '',
    courseSearch: '', courseLevel: '', courseStatus: '',
    userSearch: '', userDept: '', userRole: '', userStatus: '', userType: '',
    invSearch: '', invStatus: '', invFormat: '',
    logSearch: '', loginLogSearch: '', loginLogStatus: '', loginLogClient: '',
    providerSearch: '', modelSearch: '', modelProvider: '', modelCategory: '', mcpSearch: '',
    deptSearch: '', roleSearch: '', roleScope: '', roleStatus: '', menuSearch: '', tenantSearch: '', tenantStatus: '', configSearch: '', dictSearch: '',
    dictActive: 'dt_001', collapsed: {}, treeOpen: {}
  };

  /* ---------- utils ---------- */
  function ic(name, size) { if (!window.EZ_ICONS || !window.EZ_ICONS[name]) name = 'sparkles'; return window.icon(name, '', size || 18); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function fmtCount(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function initial(name) { var s = String(name || '管').trim(); return s ? s.charAt(0).toUpperCase() : '管'; }
  function formatLabel(item) { return item.renderType === 'html' ? 'HTML 看板' : 'Markdown 报告'; }
  function providerLabel(item) {
    var p = providerByCode(item.provider);
    return p ? p.name : (item.provider === 'internal' ? '自建 AI 中台' : '阿里云百炼');
  }
  function modelLabel(item) {
    var m = modelByCode(item.modelCode);
    return m ? m.name + '（' + m.code + '）' : (item.modelCode || '未绑定模型');
  }
  function priceInfo(item) {
    var price = Number(item.price) || 0;
    if (item.freeQuotaType === 'first_n_total' && item.freeQuotaCount > 0) return { main: '首 ' + item.freeQuotaCount + ' 次免费', sub: price > 0 ? '之后 ' + price + ' 积分/次' : '之后仍免费' };
    if (item.freeQuotaType === 'daily' && item.freeQuotaCount > 0) return { main: '每日 ' + item.freeQuotaCount + ' 次免费', sub: price > 0 ? '超出后 ' + price + ' 积分/次' : '超出后仍免费' };
    if (price === 0) return { main: '免费使用', sub: '0 积分 / 次' };
    return { main: price + ' 积分/次', sub: '失败自动退回' };
  }
  function durationText(rec) {
    if (!rec.durationMs) return '—';
    if (rec.durationMs < 1000) return rec.durationMs + ' 毫秒';
    return (rec.durationMs / 1000).toFixed(1) + ' 秒';
  }
  function inputsSummary(rec) {
    var inputs = rec.inputs || {};
    var keys = Object.keys(inputs);
    if (!keys.length) return '—';
    return keys.slice(0, 3).map(function (k) {
      var v = String(inputs[k] === undefined || inputs[k] === null ? '' : inputs[k]).trim();
      if (v.length > 18) v = v.slice(0, 18) + '…';
      return k + '：' + v;
    }).join(' / ');
  }
  function statusMeta(status) {
    if (status === 'online') return { label: '已上架', cls: 'green' };
    if (status === 'offline') return { label: '已下架', cls: 'red' };
    return { label: '草稿', cls: 'warn' };
  }
  function invStatusMeta(status) {
    if (status === 'running') return { label: '生成中', cls: 'warn' };
    if (status === 'failed') return { label: '调用失败', cls: 'red' };
    return { label: '已完成', cls: 'green' };
  }
  function invCost(rec) {
    if (rec.status === 'failed' && rec.pointsRefunded > 0) return '已退回 ' + rec.pointsRefunded + ' 积分';
    if (rec.pointsCost > 0) return rec.pointsCost + ' 积分';
    if (rec.itemSnapshot && rec.itemSnapshot.freeQuotaType && rec.itemSnapshot.freeQuotaType !== 'none') return '免费额度 1 次';
    return '免费';
  }
  function readTick() { try { return window.localStorage.getItem(TICK_KEY) || ''; } catch (e) { return ''; } }
  function bumpTick() {
    try { window.localStorage.setItem(TICK_KEY, Date.now().toString(36) + Math.random().toString(36).slice(2, 6)); } catch (e) {}
    lastTick = readTick();
  }
  function refreshFromStore() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 3 && parsed.items && parsed.users && parsed.navs) return EZ.replace(parsed);
      }
    } catch (e) {}
    return EZ.load();
  }
  function commit(action, targetType, targetId, detail) {
    st.updatedAt = EZ.now();
    EZ.save();
    if (action) EZ.logAdmin(action, targetType, targetId, detail || '');
    bumpTick();
    st = EZ.load();
  }
  function toast(msg, type) {
    var layer = document.getElementById('adminToast');
    if (!layer) return;
    while (layer.children.length >= 3) layer.removeChild(layer.firstChild);
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.innerHTML = ic(type === 'error' ? 'info' : 'check-circle', 16) + '<span>' + esc(msg) + '</span>';
    layer.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2600);
  }

  /* ---------- data helpers ---------- */
  function catById(id) { return st.categories.find(function (c) { return c.id === id; }); }
  function itemById(id) { return st.items.find(function (i) { return i.id === id; }); }
  function contentById(id) { return (st.contents || []).find(function (c) { return c.id === id; }); }
  function courseById(id) { return (st.courses || []).find(function (c) { return c.id === id; }); }
  function userById(id) { return st.users.find(function (u) { return u.id === id; }) || null; }
  function providerByCode(code) { return (st.providers || []).find(function (p) { return p.code === code; }) || null; }
  function providerById(id) { return (st.providers || []).find(function (p) { return p.id === id; }) || null; }
  function modelByCode(code) { return (st.models || []).find(function (m) { return m.code === code; }) || null; }
  function modelById(id) { return (st.models || []).find(function (m) { return m.id === id; }) || null; }
  function mcpById(id) { return (st.mcpTools || []).find(function (t) { return t.id === id; }) || null; }
  function deptById(id) { return (st.depts || []).find(function (d) { return d.id === id; }) || null; }
  function roleById(id) { return (st.roles || []).find(function (r) { return r.id === id; }) || null; }
  function menuById(id) { return (st.menus || []).find(function (m) { return m.id === id; }) || null; }
  function tenantById(id) { return (st.tenants || []).find(function (t) { return t.id === id; }) || null; }
  function packageById(id) { return (st.tenantPackages || []).find(function (p) { return p.id === id; }) || null; }
  function dictTypeById(id) { return (st.dictTypes || []).find(function (d) { return d.id === id; }) || null; }
  function roleNames(user) {
    return (user.roleIds || []).map(function (id) { var r = roleById(id); return r ? r.name : null; }).filter(Boolean);
  }
  function deptPath(id) {
    var names = [];
    var guard = 0;
    while (id && guard < 12) {
      var d = deptById(id);
      if (!d) break;
      names.unshift(d.name);
      id = d.parentId;
      guard++;
    }
    return names.join(' / ');
  }
  function userTypeName(u) { return u.userType === 'staff' ? '后台账号' : '门户用户'; }
  var DATA_SCOPES = [
    { v: 'all', l: '全部数据权限' },
    { v: 'dept_and_child', l: '本部门及以下数据' },
    { v: 'dept', l: '本部门数据权限' },
    { v: 'custom', l: '自定义数据权限' },
    { v: 'self', l: '仅本人数据权限' }
  ];
  var MODEL_CATEGORIES = [
    { v: 'chat', l: '对话大模型' }, { v: 'vector', l: '向量模型' }, { v: 'rerank', l: '重排序模型' },
    { v: 'image', l: '图像模型' }, { v: 'video', l: '视频模型' }, { v: 'audio', l: '语音模型' }
  ];
  var TRANSPORTS = [{ v: 'sse', l: 'SSE 远程服务' }, { v: 'stdio', l: 'stdio 本地进程' }, { v: 'streamableHttp', l: 'Streamable HTTP' }];
  function categoryLabel(v) { var c = MODEL_CATEGORIES.find(function (x) { return x.v === v; }); return c ? c.l : v || '—'; }
  function dataScopeLabel(v) { var c = DATA_SCOPES.find(function (x) { return x.v === v; }); return c ? c.l : v || '—'; }
  function transportLabel(v) { var c = TRANSPORTS.find(function (x) { return x.v === v; }); return c ? c.l : v || '—'; }
  function agentsOfProvider(code) { return st.items.filter(function (i) { return i.provider === code; }); }
  function agentsOfModel(code) { return st.items.filter(function (i) { return i.modelCode === code; }); }
  function agentsOfMcp(id) { return st.items.filter(function (i) { return (i.mcpToolIds || []).indexOf(id) >= 0; }); }
  function usersOfRole(id) { return st.users.filter(function (u) { return (u.roleIds || []).indexOf(id) >= 0; }); }
  function usersOfDept(id) { return st.users.filter(function (u) { return u.deptId === id; }); }
  function deptChildCount(id) { return (st.depts || []).filter(function (d) { return d.parentId === id; }).length; }
  function menuChildCount(id) { return (st.menus || []).filter(function (m) { return m.parentId === id; }).length; }
  function configValue(key, fallback) {
    var c = (st.configs || []).find(function (x) { return x.key === key; });
    return c && c.value !== '' ? c.value : (fallback === undefined ? '' : fallback);
  }
  function enabledDict(type) {
    var d = (st.dictTypes || []).find(function (x) { return x.type === type; });
    if (!d) return [];
    return d.items.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }).map(function (x) { return { v: x.value, l: x.label }; });
  }
  var CHANNELS = [
    { v: 'news', l: '资讯', icon: 'megaphone', color: 'blue' },
    { v: 'policy', l: '政策', icon: 'shieldCheck', color: 'emerald' },
    { v: 'market', l: '全球市场', icon: 'globe', color: 'amber' }
  ];
  function channelLabel(key) { var c = CHANNELS.find(function (x) { return x.v === key; }); return c ? c.l : '资讯'; }
  function channelIcon(key) { var c = CHANNELS.find(function (x) { return x.v === key; }); return c ? c.icon : 'megaphone'; }
  function catsSorted() { return st.categories.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }); }
  function allInvocations() {
    var list = [];
    st.users.forEach(function (u) {
      (u.invocations || []).forEach(function (r) { list.push({ user: u, rec: r }); });
    });
    return list.sort(function (a, b) { return String(b.rec.createdAt || '').localeCompare(String(a.rec.createdAt || '')); });
  }
  function findInvocation(recId) {
    var all = allInvocations();
    return all.find(function (x) { return x.rec.id === recId; }) || null;
  }
  var COLORS = ['blue', 'violet', 'rose', 'cyan', 'amber', 'emerald', 'indigo', 'teal'];
  var FIELD_TYPES = [
    { v: 'text', l: '单行文本' },
    { v: 'textarea', l: '多行文本' },
    { v: 'number', l: '数字' },
    { v: 'select', l: '下拉选择' }
  ];
  var CATEGORY_ICONS = ['globe', 'box', 'megaphone', 'users', 'truck', 'shield', 'store', 'calculator', 'radar', 'sparkles', 'wallet', 'layers', 'compass', 'chart', 'target', 'folder', 'zap', 'trend', 'activity', 'route', 'ship', 'receipt', 'video', 'languages', 'award'];
  function iconOptions(selected, list) {
    var keys = list || Object.keys(window.EZ_ICONS || {});
    if (keys.indexOf(selected) === -1 && selected) keys = [selected].concat(keys);
    return keys.map(function (k) { return '<option value="' + esc(k) + '"' + (k === selected ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
  }
  function optionsHtml(list, current) {
    return list.map(function (o) {
      var v = o.v !== undefined ? o.v : o;
      var l = o.l !== undefined ? o.l : o;
      return '<option value="' + esc(v) + '"' + (String(current) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }

  function providerOpts() {
    var list = (st.providers || []).map(function (p) {
      return { v: p.code, l: p.name + (p.status === 'enabled' ? '' : '（已停用）') };
    });
    if (!list.length) list = [{ v: 'bailian', l: '阿里云百炼' }, { v: 'internal', l: '自建 AI 中台' }];
    return list;
  }
  function modelOpts(provider, current) {
    var list = (st.models || []).filter(function (m) {
      return (!provider || m.providerCode === provider) && m.category === 'chat';
    }).map(function (m) { return { v: m.code, l: m.name + '（' + m.code + '）' }; });
    return [{ v: '', l: '使用该供应商默认对话模型' }].concat(list).concat(
      current && !list.some(function (o) { return o.v === current; }) ? [{ v: current, l: current + '（已停用 / 已删除）' }] : []);
  }
  function mcpOptsHtml(selected) {
    var ids = Array.isArray(selected) ? selected : [];
    var list = st.mcpTools || [];
    if (!list.length) return '<span class="muted small">后台暂未登记 MCP 工具，可在「MCP 工具」中新增。</span>';
    return list.map(function (t) {
      return '<label class="check-row' + (t.status === 'enabled' ? '' : ' is-off') + '">' +
        '<input type="checkbox" name="mcpToolIds" value="' + esc(t.id) + '"' + (ids.indexOf(t.id) >= 0 ? ' checked' : '') + '>' +
        esc(t.name) + '<span class="muted">' + esc(t.code) + '</span></label>';
    }).join('');
  }
  function readMcpChecks(form) {
    var out = [];
    var nodes = form.querySelectorAll('input[name="mcpToolIds"]:checked');
    Array.prototype.forEach.call(nodes, function (n) { out.push(n.value); });
    return out;
  }

  /* ---------- routing ---------- */
  var PAGE_META = {
    dashboard: { title: '运营概览', sub: '平台运行状态与近期动态' },
    categories: { title: '分类管理', sub: '维护场景分类、排序与启用状态' },
    navs: { title: '资源导航', sub: '维护资源导航收录的常用站点、分类、热度与上下架' },
    items: { title: 'AI 工具管理', sub: '智能体上下架、定价、免费额度、输入字段与模型接入' },
    providers: { title: '模型供应商', sub: 'AI 接入渠道、网关地址与密钥状态' },
    models: { title: '模型管理', sub: '对话 / 向量 / 重排序 / 图像 / 视频 / 语音模型' },
    mcp: { title: 'MCP 工具', sub: '智能体可引用的外部工具服务' },
    contents: { title: '资讯内容', sub: '维护资讯、政策、全球市场频道的文章、来源与上下架' },
    courses: { title: '公开课程', sub: '维护公开课程的基础展示信息与上下架' },
    users: { title: '用户管理', sub: '门户用户与后台账号、部门角色与积分' },
    rules: { title: '积分规则', sub: '配置注册赠送、每日登录赠送与前台公告' },
    invocations: { title: '调用记录', sub: '跨用户查询 AI 工具调用明细' },
    depts: { title: '组织架构', sub: '部门层级、负责人与启用状态' },
    roles: { title: '角色权限', sub: '角色菜单权限与数据范围' },
    menus: { title: '菜单权限', sub: '目录、菜单与按钮级权限标识' },
    tenants: { title: '企业管理', sub: '企业租户、套餐与账号配额' },
    dict: { title: '字典管理', sub: '系统字典类型与字典数据' },
    configs: { title: '参数设置', sub: '门户与平台运行参数' },
    loginlogs: { title: '登录日志', sub: '前后台登录、退出与注册记录' },
    logs: { title: '审计日志', sub: '后台关键操作留痕' }
  };
  var NAV_GROUPS = [
    { key: 'work', label: '工作台', items: ['dashboard'] },
    { key: 'portal', label: '门户内容', items: ['categories', 'navs', 'contents', 'courses'] },
    { key: 'ai', label: 'AI 能力', items: ['items', 'providers', 'models', 'mcp'] },
    { key: 'billing', label: '用户与计费', items: ['users', 'rules', 'invocations'] },
    { key: 'system', label: '系统管理', items: ['depts', 'roles', 'menus', 'tenants', 'dict', 'configs', 'loginlogs', 'logs'] }
  ];
  var NAV_ICONS = {
    dashboard: 'dashboard', categories: 'tag', navs: 'compass', items: 'grid', providers: 'route',
    models: 'zap', mcp: 'activity', contents: 'megaphone', courses: 'video', users: 'users',
    rules: 'sliders', invocations: 'history', depts: 'menu', roles: 'shieldCheck', menus: 'layers',
    tenants: 'store', dict: 'doc', configs: 'settings', loginlogs: 'lock', logs: 'clock'
  };
  function currentPage() {
    var raw = (window.location.hash || '#/dashboard').replace(/^#\/?/, '');
    var p = raw.split('?')[0] || 'dashboard';
    return PAGE_META[p] ? p : 'dashboard';
  }
  function navigate(path) {
    path = path || '/dashboard';
    if (path.charAt(0) === '#') path = path.slice(1);
    var target = '#' + path;
    if (window.location.hash === target) render();
    else window.location.hash = target;
  }

  /* ============================================================
     Shell
  ============================================================ */
  function sidebarCounts() {
    return {
      items: st.items.length, navs: (st.navs || []).length, contents: (st.contents || []).length,
      courses: (st.courses || []).length, users: st.users.length,
      providers: (st.providers || []).length, models: (st.models || []).length, mcp: (st.mcpTools || []).length,
      depts: (st.depts || []).length, roles: (st.roles || []).length, menus: (st.menus || []).length,
      tenants: (st.tenants || []).length, dict: (st.dictTypes || []).length, configs: (st.configs || []).length,
      invocations: allInvocations().length, loginlogs: (st.loginLogs || []).length, logs: (st.auditLogs || []).length
    };
  }
  function sidebarHtml(page) {
    var admin = st.admin || {};
    var counts = sidebarCounts();
    var me = userById(admin.userId || 'u_admin') || st.users.find(function (u) { return u.email === 'admin@eztravia.com'; }) || {};
    var navHtml = NAV_GROUPS.map(function (g) {
      var collapsed = !!ui.collapsed[g.key];
      var links = g.items.map(function (key) {
        var meta = PAGE_META[key];
        var badge = counts[key] !== undefined && ['items', 'navs', 'contents', 'courses', 'users', 'providers', 'models', 'mcp', 'depts', 'roles', 'dict', 'tenants'].indexOf(key) >= 0
          ? '<span class="side-badge">' + counts[key] + '</span>' : '';
        return '<a href="#/' + key + '" class="' + (page === key ? 'active' : '') + '">' + ic(NAV_ICONS[key] || 'grid', 17) + ' ' + meta.title + badge + '</a>';
      }).join('');
      return '<div class="side-group' + (collapsed ? ' collapsed' : '') + '">' +
        '<button type="button" class="side-group-head" data-action="toggle-nav-group" data-group="' + g.key + '" aria-expanded="' + (!collapsed ? 'true' : 'false') + '">' +
          '<span>' + esc(g.label) + '</span><span class="side-group-arrow">' + ic('chevron-down', 14) + '</span>' +
        '</button>' +
        '<nav class="side-nav">' + links + '</nav>' +
      '</div>';
    }).join('');
    return '<aside class="admin-side">' +
      '<div class="admin-brand">' +
        '<span class="logo-mark">' + ic('compass', 20) + '</span>' +
        '<span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span>' +
        '<span class="admin-brand-tag">管理后台</span>' +
      '</div>' +
      '<nav class="side-scroll" aria-label="后台导航">' + navHtml + '</nav>' +
      '<div class="side-foot">' +
        '<a href="index.html" target="_blank" rel="noopener">' + ic('external-link', 17) + ' 查看前台站点</a>' +
        '<button type="button" data-action="reset-demo">' + ic('refresh', 17) + ' 重置演示数据</button>' +
        '<div class="side-admin">' +
          '<span class="avatar" style="background:' + esc(me.avatarColor || admin.avatarColor || '#045cf2') + '">' + esc(initial(admin.name)) + '</span>' +
          '<div class="side-admin-info"><b>' + esc(admin.name || '管理员') + '</b><span>' + esc(deptPath(me.deptId) || '默认租户') + '</span><span class="side-admin-role">' + esc(roleNames(me).join('、') || '超级管理员') + '</span></div>' +
          '<button type="button" data-action="admin-logout" title="退出登录" aria-label="退出登录">' + ic('logout', 17) + '</button>' +
        '</div>' +
      '</div>' +
    '</aside>';
  }

  function topbarHtml(page) {
    var admin = st.admin || {};
    var meta = PAGE_META[page];
    var tenant = tenantById((st.admin && st.admin.tenantId) || 't_000') || (st.tenants || [])[0] || {};
    return '<header class="admin-topbar">' +
      '<div class="topbar-left"><span class="topbar-title">' + esc(meta.title) + '</span><span class="topbar-sep">/</span><span class="topbar-sub">' + esc(meta.sub) + '</span></div>' +
      '<div class="topbar-right">' +
        '<span class="topbar-chip">' + ic('store', 14) + ' ' + esc(tenant.name || '默认租户') + ' · ' + esc(tenant.code || '000000') + '</span>' +
        '<div class="topbar-admin"><span class="avatar avatar-32" style="background:' + esc(admin.avatarColor || '#045cf2') + '">' + esc(initial(admin.name)) + '</span><span class="admin-name">' + esc(admin.name || '管理员') + '</span></div>' +
      '</div>' +
    '</header>';
  }

  var PAGE_RENDER = {
    dashboard: pageDashboard, categories: pageCategories, navs: pageNavs, items: pageItems,
    providers: pageProviders, models: pageModels, mcp: pageMcp,
    contents: pageContents, courses: pageCourses, users: pageUsers, rules: pageRules,
    invocations: pageInvocations, depts: pageDepts, roles: pageRoles, menus: pageMenus,
    tenants: pageTenants, dict: pageDict, configs: pageConfigs, loginlogs: pageLoginLogs, logs: pageLogs
  };

  function render() {
    st = refreshFromStore();
    if (!st.admin || !st.admin.loggedIn) { renderLogin(); return; }
    var page = currentPage();
    document.title = PAGE_META[page].title + ' · EZTRAVIA 管理后台';
    var content = (PAGE_RENDER[page] || pageDashboard)();
    document.getElementById('adminApp').innerHTML = '<div class="admin-shell">' + sidebarHtml(page) + '<div class="admin-main">' + topbarHtml(page) + '<div class="admin-content">' + content + '</div></div></div>';
    renderOverlay();
  }

  /* ============================================================
     Dashboard
  ============================================================ */
  function pageDashboard() {
    var items = st.items;
    var navs = st.navs || [];
    var online = items.filter(function (i) { return i.status === 'online'; });
    var draftCount = items.filter(function (i) { return i.status === 'draft'; }).length;
    var offlineCount = items.filter(function (i) { return i.status === 'offline'; }).length;
    var navsOnline = navs.filter(function (n) { return n.status === 'online'; });
    var navsOffline = navs.filter(function (n) { return n.status !== 'online'; }).length;
    var navsFeatured = navsOnline.filter(function (n) { return n.featured; }).length;
    var invs = allInvocations();
    var failed = invs.filter(function (x) { return x.rec.status === 'failed'; }).length;
    var running = invs.filter(function (x) { return x.rec.status === 'running'; }).length;
    var success = invs.filter(function (x) { return x.rec.status === 'success'; }).length;
    var activeUsers = st.users.filter(function (u) { return u.status === 'active'; }).length;
    var pointsSpent = st.users.reduce(function (a, u) { return a + (Number(u.pointsSpent) || 0); }, 0);
    var pointsBalance = st.users.reduce(function (a, u) { return a + (Number(u.points) || 0); }, 0);
    var catsEnabled = st.categories.filter(function (c) { return c.status === 'enabled'; }).length;

    var stats = '<div class="stat-grid">' +
      '<div class="stat-card cat-blue"><div class="stat-top"><span class="stat-ico">' + ic('sparkles', 20) + '</span></div><div class="stat-label">在线 AI 智能体</div><div class="stat-value">' + online.length + '<small>/ ' + items.length + ' 个</small></div><div class="stat-hint"><b>' + draftCount + '</b> 个草稿 · <b>' + offlineCount + '</b> 个已下架</div></div>' +
      '<div class="stat-card cat-cyan"><div class="stat-top"><span class="stat-ico">' + ic('compass', 20) + '</span></div><div class="stat-label">资源导航站点</div><div class="stat-value">' + navsOnline.length + '<small>/ ' + navs.length + ' 个</small></div><div class="stat-hint"><b>' + navsFeatured + '</b> 个首页固定位' + (navsOffline ? ' · <b>' + navsOffline + '</b> 个已下架' : '') + '</div></div>' +
      '<div class="stat-card cat-emerald"><div class="stat-top"><span class="stat-ico">' + ic('activity', 20) + '</span></div><div class="stat-label">累计调用次数</div><div class="stat-value">' + fmtCount(invs.length) + '<small>次</small></div><div class="stat-hint">成功 <b>' + success + '</b> 次 · 失败 <b>' + failed + '</b> 次' + (running ? ' · 生成中 <b>' + running + '</b>' : '') + '</div></div>' +
      '<div class="stat-card cat-violet"><div class="stat-top"><span class="stat-ico">' + ic('users', 20) + '</span></div><div class="stat-label">注册用户</div><div class="stat-value">' + st.users.length + '<small>位</small></div><div class="stat-hint">启用 <b>' + activeUsers + '</b> 位 · 消耗 <b>' + fmtCount(pointsSpent) + '</b> 积分 · 余额 <b>' + fmtCount(pointsBalance) + '</b></div></div>' +
    '</div>';

    var recentInvHtml = invs.length
      ? invs.slice(0, 5).map(function (x) {
          var snap = x.rec.itemSnapshot || {};
          var meta = invStatusMeta(x.rec.status);
          return '<a class="recent-row" href="javascript:void(0)" data-action="view-invocation" data-id="' + esc(x.rec.id) + '">' +
            '<span class="cell-ico cat-' + esc(snap.color || 'blue') + '">' + ic(snap.icon || 'sparkles', 18) + '</span>' +
            '<div class="recent-main"><b>' + esc(snap.name || '智能体调用') + '</b><span>' + esc(x.user.name) + ' · ' + esc(x.rec.createdAt) + '</span></div>' +
            '<div class="recent-side"><span class="badge-soft ' + meta.cls + '">' + meta.label + '</span><span>' + esc(invCost(x.rec)) + '</span></div>' +
          '</a>';
        }).join('')
      : '<div class="adm-empty"><div class="adm-empty-ico">' + ic('history', 22) + '</div><h3>暂无调用记录</h3><p>前台用户调用 AI 智能体后，记录会实时出现在这里。</p></div>';

    var catCounts = catsSorted().map(function (c) {
      var itemCount = st.items.filter(function (i) { return i.categoryId === c.id && i.status === 'online'; }).length;
      var navCount = navs.filter(function (n) { return n.categoryId === c.id && n.status === 'online'; }).length;
      return { cat: c, count: itemCount + navCount };
    });
    var maxCount = Math.max.apply(null, [1].concat(catCounts.map(function (x) { return x.count; })));
    var barsHtml = catCounts.map(function (x) {
      return '<div class="bar-row"><span>' + esc(x.cat.name) + '</span><span class="bar-track"><span class="bar-fill cat-' + esc(x.cat.color) + '" style="width:' + Math.max(4, Math.round(x.count / maxCount * 100)) + '%"></span></span><span class="bar-num">' + x.count + ' 个</span></div>';
    }).join('');

    var logsHtml = (st.auditLogs || []).slice(0, 5).map(function (l) {
      return '<div class="recent-row"><span class="cell-ico" style="background:#f2f5fa;color:#64748b">' + ic('shieldCheck', 17) + '</span>' +
        '<div class="recent-main"><b>' + esc(l.action) + ' · ' + esc(l.adminName) + '</b><span>' + esc(l.detail) + '</span></div>' +
        '<div class="recent-side"><span>' + esc((l.createdAt || '').slice(5)) + '</span></div></div>';
    }).join('');

    return '<div class="adm-page-head"><div><h1>运营概览</h1><p>这里是易运盈 EZTRAVIA 的运行概览。分类启停、AI 工具上下架、导航站点与资讯课程维护、积分规则变更，会实时同步到前台页面。</p></div>' +
      '<div class="adm-page-actions"><a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">' + ic('external-link', 14) + ' 查看前台站点</a><button class="btn btn-ghost btn-sm" type="button" data-action="new-content">' + ic('plus', 15) + ' 新增资讯</button><button class="btn btn-ghost btn-sm" type="button" data-action="new-nav">' + ic('plus', 15) + ' 新增导航站点</button><button class="btn btn-primary btn-sm" type="button" data-action="new-item">' + ic('plus', 15) + ' 新增 AI 工具</button></div></div>' +
      stats +
      '<div class="adm-grid-2">' +
        '<div class="adm-stack">' +
          '<section class="adm-panel"><div class="adm-panel-head"><h2>' + ic('history', 16) + ' 最近调用记录</h2><a class="btn-text" href="#/invocations">全部记录 ' + ic('arrow-right', 14) + '</a></div><div class="adm-panel-body flush">' + recentInvHtml + '</div></section>' +
          '<section class="adm-panel"><div class="adm-panel-head"><h2>' + ic('chart', 16) + ' 分类在线内容分布</h2><span class="adm-hint">已启用 ' + catsEnabled + ' / ' + st.categories.length + ' 个分类 · 含智能体与站点</span></div><div class="adm-panel-body cat-bars">' + barsHtml + '</div></section>' +
        '</div>' +
        '<div class="adm-stack">' +
          '<section class="adm-panel"><div class="adm-panel-head"><h2>' + ic('zap', 16) + ' 快捷操作</h2></div><div class="adm-panel-body"><div class="quick-actions">' +
            '<button class="quick-action" type="button" data-action="new-item">' + ic('plus', 17) + ' 新增 AI 工具</button>' +
            '<button class="quick-action" type="button" data-action="new-nav">' + ic('compass', 17) + ' 新增导航站点</button>' +
            '<button class="quick-action" type="button" data-action="new-content">' + ic('megaphone', 17) + ' 新增资讯文章</button>' +
            '<button class="quick-action" type="button" data-action="new-course">' + ic('video', 17) + ' 新增公开课程</button>' +
            '<a class="quick-action" href="#/categories">' + ic('folder', 17) + ' 管理业务分类</a>' +
            '<a class="quick-action" href="#/rules">' + ic('sliders', 17) + ' 修改积分规则</a>' +
          '</div></div></section>' +
          '<section class="adm-panel"><div class="adm-panel-head"><h2>' + ic('shieldCheck', 16) + ' 最近审计日志</h2><a class="btn-text" href="#/logs">全部日志 ' + ic('arrow-right', 14) + '</a></div><div class="adm-panel-body flush">' + logsHtml + '</div></section>' +
        '</div>' +
      '</div>';
  }

  /* ============================================================
     Categories
  ============================================================ */
  function pageCategories() {
    var rows = catsSorted().map(function (c) {
      var items = st.items.filter(function (i) { return i.categoryId === c.id; });
      var navs = (st.navs || []).filter(function (n) { return n.categoryId === c.id; });
      var online = items.filter(function (i) { return i.status === 'online'; }).length + navs.filter(function (n) { return n.status === 'online'; }).length;
      var total = items.length + navs.length;
      var enabled = c.status === 'enabled';
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(c.color) + '">' + ic(c.icon, 19) + '</span><div class="cell-title"><b>' + esc(c.name) + '</b><span>' + esc(c.en) + ' · ' + esc(c.id) + '</span></div></div></td>' +
        '<td class="small">' + esc(c.desc) + '</td>' +
        '<td class="num">' + online + ' <span class="muted">/ ' + total + '</span></td>' +
        '<td class="num">' + esc(c.sort) + '</td>' +
        '<td><button type="button" class="switch' + (enabled ? ' on' : '') + '" data-action="toggle-category" data-id="' + esc(c.id) + '" aria-pressed="' + enabled + '" aria-label="启用或停用分类 ' + esc(c.name) + '"></button></td>' +
        '<td><span class="badge-soft ' + (enabled ? 'green' : 'red') + '">' + (enabled ? '已启用' : '已停用') + '</span></td>' +
        '<td class="nowrap"><div class="adm-actions"><button type="button" class="adm-act-btn" data-action="edit-category" data-id="' + esc(c.id) + '">' + ic('pen', 13) + ' 编辑</button></div></td>' +
      '</tr>';
    }).join('');
    return '<div class="adm-page-head"><div><h1>分类管理</h1><p>维护前台的业务场景分类。<b>停用分类</b>后，该分类及其下的 AI 智能体与导航站点会在前台自动隐藏，但不会删除历史数据。</p></div>' +
      '<div class="adm-page-actions"><button class="btn btn-primary btn-sm" type="button" data-action="new-category">' + ic('plus', 15) + ' 新增分类</button></div></div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table"><thead><tr>' +
        '<th>分类</th><th>描述</th><th class="num">在线 / 总数</th><th class="num">排序</th><th>前台启用</th><th>状态</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  /* ============================================================
     Items
  ============================================================ */
  function filteredItems() {
    var q = ui.itemSearch.trim().toLowerCase();
    return st.items.filter(function (i) {
      if (ui.itemCat && i.categoryId !== ui.itemCat) return false;
      if (ui.itemStatus && i.status !== ui.itemStatus) return false;
      if (ui.itemProvider && i.provider !== ui.itemProvider) return false;
      if (q) {
        var c = catById(i.categoryId);
        var hay = [i.name, i.subtitle, i.slug, i.id, (i.tags || []).join(' '), c ? c.name : ''].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function pageItems() {
    var list = filteredItems();
    var catFilterOpts = [{ v: '', l: '全部分类' }].concat(catsSorted().map(function (c) { return { v: c.id, l: c.name + (c.status === 'enabled' ? '' : '（已停用）') }; }));
    var rows = list.length ? list.map(function (item) {
      var cat = catById(item.categoryId);
      var meta = statusMeta(item.status);
      var p = priceInfo(item);
      var isOn = item.status === 'online';
      var catDisabled = cat && cat.status !== 'enabled';
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(item.color || 'blue') + '">' + ic(item.icon || 'sparkles', 19) + '</span><div class="cell-title"><b>' + esc(item.name) + '</b><span>' + esc(item.slug) + ' · ' + esc(item.id) + '</span></div></div></td>' +
        '<td class="small">' + (cat ? '<span class="badge-soft ' + (catDisabled ? 'red' : '') + '">' + esc(cat.name) + (catDisabled ? ' · 已停用' : '') + '</span>' : '<span class="muted">未分类</span>') + '</td>' +
        '<td class="small nowrap">' + formatLabel(item) + '</td>' +
        '<td class="small nowrap"><b>' + esc(p.main) + '</b><br><span class="muted">' + esc(p.sub) + '</span></td>' +
        '<td class="small nowrap"><span class="muted">' + providerLabel(item) + '</span><br><span class="muted">' + esc(item.modelCode || '默认对话模型') + '</span></td>' +
        '<td class="small nowrap">' + ((item.mcpToolIds || []).length
          ? '<span class="badge-soft cyan">' + ic('activity', 11) + ' ' + item.mcpToolIds.length + ' 个工具</span>'
          : '<span class="muted">无工具</span>') + (item.enableThinking ? '<br><span class="badge-soft violet">' + ic('sparkles', 11) + ' 深度思考</span>' : '') + '</td>' +
        '<td class="small nowrap"><span class="muted">热度 ' + fmtCount(item.popularity || 0) + '</span><br><span class="muted">' + (item.rating || '-') + ' 分</span></td>' +
        '<td class="small">' + (item.featured ? '<span class="badge-soft violet">' + ic('star', 11) + ' 首页精选</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><button type="button" class="switch' + (isOn ? ' on' : '') + '" data-action="toggle-item" data-id="' + esc(item.id) + '" aria-pressed="' + isOn + '" aria-label="上架或下架 ' + esc(item.name) + '"></button></td>' +
        '<td><span class="badge-soft ' + meta.cls + '">' + meta.label + '</span></td>' +
        '<td class="nowrap"><div class="adm-actions"><button type="button" class="adm-act-btn primary" data-action="edit-item" data-id="' + esc(item.id) + '">' + ic('pen', 13) + ' 编辑</button></div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="11"><div class="adm-empty"><div class="adm-empty-ico">' + ic('sparkles', 22) + '</div><h3>没有符合条件的 AI 工具</h3><p>调整搜索关键词或筛选条件，也可以直接新增一个 AI 工具。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>AI 工具管理</h1><p>维护站内 AI 工具的展示信息、计费与免费额度，并绑定模型供应商、对话模型与可调用的 MCP 工具。点击开关即可上架或下架，变更会立刻同步到前台；规则计算 / 模板类工具可将单次积分价格设为 0，仅使用免费额度。</p></div>' +
      '<div class="adm-page-actions"><button class="btn btn-primary btn-sm" type="button" data-action="new-item">' + ic('plus', 15) + ' 新增 AI 工具</button></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_itemSearch" data-adm-search="itemSearch" type="text" placeholder="搜索名称、slug、标签…" value="' + esc(ui.itemSearch) + '"></div>' +
        '<select class="adm-select" data-adm-filter="itemCat" aria-label="按分类筛选">' + optionsHtml(catFilterOpts, ui.itemCat) + '</select>' +
        '<select class="adm-select" data-adm-filter="itemProvider" aria-label="按供应商筛选">' + optionsHtml([{ v: '', l: '全部供应商' }].concat(providerOpts()), ui.itemProvider) + '</select>' +
        '<select class="adm-select" data-adm-filter="itemStatus" aria-label="按状态筛选">' + optionsHtml([{ v: '', l: '全部状态' }, { v: 'online', l: '已上架' }, { v: 'offline', l: '已下架' }, { v: 'draft', l: '草稿' }], ui.itemStatus) + '</select>' +
        '<span class="adm-toolbar-count">显示 <b>' + list.length + '</b> / ' + st.items.length + ' 个 AI 工具</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table compact" style="min-width:1120px"><thead><tr>' +
        '<th>AI 工具</th><th>分类</th><th>输出格式</th><th>价格与免费额度</th><th>模型接入</th><th>推理与工具</th><th>热度与评分</th><th>首页固定位</th><th>上架</th><th>状态</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function defaultItemDraft() {
    var enabledCat = catsSorted().find(function (c) { return c.status === 'enabled'; }) || st.categories[0];
    return {
      id: '', slug: 'new-agent-' + Math.random().toString(36).slice(2, 6), name: '', subtitle: '', desc: '',
      highlights: [], outputDesc: '', categoryId: enabledCat ? enabledCat.id : 'market',
      renderType: 'markdown', icon: 'sparkles', color: 'blue', provider: 'bailian',
      modelCode: '', mcpToolIds: [], enableThinking: false,
      externalCode: '', price: 8, freeQuotaType: 'none', freeQuotaCount: 0, outputTime: '约 10 秒',
      tags: [], badge: '', featured: false,
      popularity: 0, rating: 4.8, status: 'draft',
      form: [{ key: 'query', label: '补充说明', type: 'textarea', required: true, value: '', placeholder: '', optionsText: '' }],
      highlightsText: '', tagsText: ''
    };
  }

  function openItemModal(item) {
    var isNew = !item;
    var d;
    if (isNew) d = defaultItemDraft();
    else {
      d = clone(item);
      d.modelCode = d.modelCode || '';
      d.mcpToolIds = Array.isArray(d.mcpToolIds) ? d.mcpToolIds : [];
      d.enableThinking = !!d.enableThinking;
      d.highlightsText = (d.highlights || []).join('\n');
      d.tagsText = (d.tags || []).join(', ');
      d.form = editableFields(d.form);
    }
    ui.modal = { type: 'item', mode: isNew ? 'new' : 'edit', draft: d, error: '' };
    renderOverlay();
  }

  function editableFields(list) {
    return (Array.isArray(list) ? list : []).map(function (f) {
      f = f || {};
      return {
        key: f.key ? String(f.key) : '',
        label: f.label ? String(f.label) : '',
        type: FIELD_TYPES.some(function (t) { return t.v === f.type; }) ? f.type : 'text',
        required: !!f.required,
        placeholder: f.placeholder ? String(f.placeholder) : '',
        value: f.value === undefined || f.value === null ? '' : String(f.value),
        optionsText: Array.isArray(f.options) ? f.options.join(', ') : (f.optionsText ? String(f.optionsText) : ''),
        rows: f.rows ? Number(f.rows) : 0
      };
    });
  }

  function fieldBuilderHtml(d) {
    var fields = d.form || [];
    var rows = fields.map(function (f, idx) {
      var typeOpts = FIELD_TYPES.map(function (t) { return '<option value="' + t.v + '"' + (t.v === f.type ? ' selected' : '') + '>' + t.l + '</option>'; }).join('');
      return '<div class="af-row" data-field-row="' + idx + '">' +
        '<div class="af-row-head">' +
          '<span class="af-idx">字段 ' + (idx + 1) + '</span>' +
          '<div class="af-row-ops">' +
            '<button type="button" class="adm-act-btn" data-action="field-move" data-dir="-1" data-idx="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>↑ 上移</button>' +
            '<button type="button" class="adm-act-btn" data-action="field-move" data-dir="1" data-idx="' + idx + '"' + (idx === fields.length - 1 ? ' disabled' : '') + '>↓ 下移</button>' +
            '<button type="button" class="adm-act-btn danger" data-action="field-del" data-idx="' + idx + '">' + ic('trash', 13) + ' 删除</button>' +
          '</div>' +
        '</div>' +
        '<div class="af-row-grid">' +
          '<div class="field"><label class="field-label">字段名称<span class="req">*</span></label><input class="input" type="text" data-fk="label" value="' + esc(f.label) + '" placeholder="例如：目标国家"></div>' +
          '<div class="field"><label class="field-label">输入类型</label><select class="select" data-fk="type">' + typeOpts + '</select></div>' +
          '<div class="field"><label class="field-label">占位提示（选填）</label><input class="input" type="text" data-fk="placeholder" value="' + esc(f.placeholder) + '" placeholder="输入框内的提示文案"></div>' +
          '<div class="field"><label class="field-label">默认值（选填）</label><input class="input" type="text" data-fk="value" value="' + esc(f.value) + '" placeholder="打开表单时的初始值"></div>' +
          (f.type === 'select' ? '<div class="field span-2"><label class="field-label">下拉选项（逗号或换行分隔）<span class="req">*</span></label><input class="input" type="text" data-fk="options" value="' + esc(f.optionsText) + '" placeholder="例如：美国, 德国, 日本"></div>' : '') +
          '<div class="field span-2"><label class="check-row"><input type="checkbox" data-fk="required"' + (f.required ? ' checked' : '') + '> 必填字段</label></div>' +
        '</div>' +
      '</div>';
    }).join('');
    return '<div class="af-builder" data-field-builder>' +
      '<div class="af-builder-head">' +
        '<div><div class="af-builder-title">用户输入字段</div><div class="adm-hint">统一支持 单行文本 / 多行文本 / 数字 / 下拉选择 四种类型，前台按同一套表单渲染与校验。</div></div>' +
        '<button type="button" class="adm-act-btn primary" data-action="field-add">' + ic('plus', 13) + ' 添加字段</button>' +
      '</div>' +
      (rows || '<div class="af-empty">暂未配置输入字段，AI 将直接根据智能体描述与默认提示生成结果。点击「添加字段」为用户增加需要填写的内容。</div>') +
    '</div>';
  }

  function readFieldBuilder(form) {
    var builder = form.querySelector('[data-field-builder]');
    if (!builder) return [];
    var prev = (ui.modal && ui.modal.draft && ui.modal.draft.form) || [];
    var out = [];
    Array.prototype.forEach.call(builder.querySelectorAll('[data-field-row]'), function (row, idx) {
      function get(k) {
        var el = row.querySelector('[data-fk="' + k + '"]');
        if (!el) return '';
        return el.type === 'checkbox' ? el.checked : el.value;
      }
      out.push({
        key: (prev[idx] && prev[idx].key) || '',
        label: String(get('label') || '').trim(),
        type: get('type') || 'text',
        required: !!get('required'),
        placeholder: String(get('placeholder') || '').trim(),
        value: String(get('value') || '').trim(),
        optionsText: String(get('options') || '').trim(),
        rows: (prev[idx] && prev[idx].rows) || 0
      });
    });
    return out;
  }

  function itemModalHtml() {
    var m = ui.modal;
    var d = m.draft;
    var catOpts = catsSorted().map(function (c) { return { v: c.id, l: c.name + (c.status === 'enabled' ? '' : '（已停用）') }; });
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="' + (m.mode === 'new' ? '新增 AI 工具' : '编辑 AI 工具') + '">' +
      '<form id="itemForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + (m.mode === 'new' ? '新增 AI 工具' : '编辑 AI 工具') + '</div><div class="modal-sub">' + (m.mode === 'new' ? '新增的 AI 工具默认为草稿状态，配置完成后再开启上架。' : '修改后将实时同步到前台展示与计费逻辑。') + '</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' +
          '<div class="field"><label class="field-label" for="itName">名称<span class="req">*</span></label><input class="input" id="itName" name="name" type="text" maxlength="40" value="' + esc(d.name) + '" placeholder="例如：国别市场机会雷达"></div>' +
          '<div class="field"><label class="field-label" for="itSlug">Slug（前台链接标识）<span class="req">*</span></label><input class="input" id="itSlug" name="slug" type="text" value="' + esc(d.slug) + '" placeholder="小写字母、数字与短横线"></div>' +
          '<div class="field span-2"><label class="field-label" for="itSubtitle">一句话副标题<span class="req">*</span></label><input class="input" id="itSubtitle" name="subtitle" type="text" maxlength="80" value="' + esc(d.subtitle) + '" placeholder="展示在卡片与详情页标题下方"></div>' +
          '<div class="field"><label class="field-label" for="itCategory">所属分类</label><select class="select" id="itCategory" name="categoryId">' + optionsHtml(catOpts, d.categoryId) + '</select></div>' +
          '<div class="field"><label class="field-label" for="itStatus">状态</label><select class="select" id="itStatus" name="status">' + optionsHtml([{ v: 'online', l: '已上架（online）' }, { v: 'draft', l: '草稿（draft）' }, { v: 'offline', l: '已下架（offline）' }], d.status) + '</select></div>' +
          '<div class="field"><label class="field-label" for="itRender">展示类型（输出格式）</label><select class="select" id="itRender" name="renderType">' + optionsHtml([{ v: 'markdown', l: 'Markdown 报告' }, { v: 'html', l: 'HTML 看板' }], d.renderType) + '</select><div class="adm-hint" style="margin-top:6px">AI 按所选格式自由生成内容，无需维护结果模板；前台统一使用同一套展示结构与样式。</div></div>' +
          '<div class="field"><label class="field-label" for="itIcon">图标</label><select class="select" id="itIcon" name="icon">' + iconOptions(d.icon) + '</select></div>' +
          '<div class="field"><label class="field-label" for="itColor">主题色</label><select class="select" id="itColor" name="color">' + optionsHtml(COLORS, d.color) + '</select></div>' +
          '<div class="field span-2 adm-fieldset-head">' + ic('route', 15) + ' AI 接入配置<span>绑定模型供应商、对话模型与可调用工具，对应后台 agent 配置</span></div>' +
          '<div class="field"><label class="field-label" for="itProvider">能力提供方</label><select class="select" id="itProvider" name="provider" data-adm-provider="1">' + optionsHtml(providerOpts(), d.provider) + '</select></div>' +
          '<div class="field"><label class="field-label" for="itModel">绑定对话模型</label><select class="select" id="itModel" name="modelCode">' + optionsHtml(modelOpts(d.provider, d.modelCode), d.modelCode || '') + '</select><div class="adm-hint" style="margin-top:6px">未指定时使用该供应商的默认对话模型。</div></div>' +
          '<div class="field"><label class="field-label" for="itExternalCode">平台调用编码</label><input class="input" id="itExternalCode" name="externalCode" type="text" value="' + esc(d.externalCode || '') + '" placeholder="外部平台的应用 / 工作流编码"></div>' +
          '<div class="field"><label class="field-label">推理开关</label><label class="check-row" style="height:38px"><input type="checkbox" id="itThinking" name="enableThinking"' + (d.enableThinking ? ' checked' : '') + '> 开启深度思考（更长推理与分步结论）</label></div>' +
          '<div class="field span-2"><label class="field-label">关联 MCP 工具</label><div class="gf-checks inline">' + mcpOptsHtml(d.mcpToolIds) + '</div><div class="adm-hint">工具由外部 MCP 服务提供，此处仅登记引用关系；勾选后调用请求会携带工具清单。</div></div>' +
          '<div class="field"><label class="field-label" for="itPrice">单次积分价格</label><input class="input" id="itPrice" name="price" type="number" min="0" step="1" value="' + esc(d.price) + '"></div>' +
          '<div class="field"><label class="field-label" for="itFreeType">免费额度类型</label><select class="select" id="itFreeType" name="freeQuotaType">' + optionsHtml([{ v: 'none', l: '无免费额度' }, { v: 'first_n_total', l: '新用户前 N 次免费（累计）' }, { v: 'daily', l: '每日 N 次免费' }], d.freeQuotaType) + '</select></div>' +
          '<div class="field"><label class="field-label" for="itFreeCount">免费次数</label><input class="input" id="itFreeCount" name="freeQuotaCount" type="number" min="0" step="1" value="' + esc(d.freeQuotaCount) + '"></div>' +
          '<div class="field"><label class="field-label" for="itOutputTime">预计耗时文案</label><input class="input" id="itOutputTime" name="outputTime" type="text" value="' + esc(d.outputTime || '') + '" placeholder="例如：约 15 秒"></div>' +
          '<div class="field span-2"><label class="field-label" for="itDesc">详细介绍</label><textarea class="textarea" id="itDesc" name="desc" rows="3" placeholder="说明这个智能体能解决什么问题">' + esc(d.desc) + '</textarea></div>' +
          '<div class="field"><label class="field-label" for="itHighlights">核心亮点（每行一条）</label><textarea class="textarea" id="itHighlights" name="highlights" rows="4" placeholder="每行一条亮点">' + esc(d.highlightsText || '') + '</textarea></div>' +
          '<div class="field"><label class="field-label" for="itTags">标签（逗号分隔）</label><textarea class="textarea" id="itTags" name="tags" rows="4" placeholder="例如：市场洞察, 国别研究, 出海">' + esc(d.tagsText || '') + '</textarea></div>' +
          '<div class="field span-2"><label class="field-label" for="itOutputDesc">输出说明（选填）</label><input class="input" id="itOutputDesc" name="outputDesc" type="text" value="' + esc(d.outputDesc || '') + '" placeholder="展示在输出示例预览下方"></div>' +
          '<div class="field"><label class="field-label" for="itBadge">角标（选填）</label><input class="input" id="itBadge" name="badge" type="text" value="' + esc(d.badge || '') + '" placeholder="例如：编辑精选 / 本周热门"></div>' +
          '<div class="field"><label class="field-label" for="itPopularity">热度值（排序用）</label><input class="input" id="itPopularity" name="popularity" type="number" min="0" step="1" value="' + esc(d.popularity) + '"></div>' +
          '<div class="field"><label class="field-label" for="itRating">评分（0–5）</label><input class="input" id="itRating" name="rating" type="number" min="0" max="5" step="0.1" value="' + esc(d.rating) + '"></div>' +
          '<div class="field span-2">' + fieldBuilderHtml(d) + '</div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + (m.mode === 'new' ? '创建工具' : '保存修改') + '</button></div>' +
      '</form>' +
    '</div></div>';
  }

  function readItemForm(form) {
    var m = ui.modal;
    var d = m.draft;
    d.name = form.name.value.trim();
    d.slug = form.slug.value.trim().toLowerCase();
    d.subtitle = form.subtitle.value.trim();
    d.categoryId = form.categoryId.value;
    d.status = form.status.value;
    d.renderType = form.renderType.value;
    d.icon = form.icon.value;
    d.color = form.color.value;
    d.provider = form.provider.value;
    d.modelCode = form.modelCode ? form.modelCode.value : '';
    d.enableThinking = !!(form.enableThinking && form.enableThinking.checked);
    d.mcpToolIds = readMcpChecks(form);
    d.externalCode = form.externalCode.value.trim();
    d.price = form.price.value;
    d.freeQuotaType = form.freeQuotaType.value;
    d.freeQuotaCount = form.freeQuotaCount.value;
    d.outputTime = form.outputTime.value.trim();
    d.desc = form.desc.value.trim();
    d.highlightsText = form.highlights.value;
    d.tagsText = form.tags.value;
    d.outputDesc = form.outputDesc.value.trim();
    d.badge = form.badge.value.trim();
    d.popularity = form.popularity.value;
    d.rating = form.rating.value;
    d.form = readFieldBuilder(form);
  }

  function submitItemForm(form) {
    var m = ui.modal;
    readItemForm(form);
    var d = m.draft;
    function fail(msg) {
      m.error = msg;
      renderOverlay();
      toast(msg, 'error');
    }
    if (!d.name) return fail('请填写工具名称。');
    if (!/^[a-z0-9][a-z0-9-]{1,48}$/.test(d.slug)) return fail('Slug 需为 2–49 位小写字母、数字或短横线，且以字母或数字开头。');
    if (st.items.some(function (i) { return i.slug === d.slug && i.id !== d.id; })) return fail('Slug 已被其他 AI 工具占用，请更换。');
    if (!d.subtitle) return fail('请填写一句话副标题。');
    if (!catById(d.categoryId)) return fail('请选择所属分类。');
    var price = Number(d.price);
    if (!Number.isInteger(price) || price < 0 || price > 100000) return fail('单次积分价格需为 0–100000 的整数。');
    var freeCount = Number(d.freeQuotaCount);
    if (!Number.isInteger(freeCount) || freeCount < 0 || freeCount > 10000) return fail('免费次数需为 0–10000 的整数。');
    if (d.freeQuotaType !== 'none' && freeCount < 1) return fail('开启免费额度时，免费次数至少为 1。');
    var popularity = Number(d.popularity);
    if (!Number.isInteger(popularity) || popularity < 0) return fail('热度值需为不小于 0 的整数。');
    var rating = Number(d.rating);
    if (isNaN(rating) || rating < 0 || rating > 5) return fail('评分需在 0–5 之间。');
    if (!Array.isArray(d.form)) d.form = [];
    var formFields = [];
    var usedKeys = {};
    for (var fi = 0; fi < d.form.length; fi++) {
      var ff = d.form[fi];
      var fLabel = String(ff.label || '').trim();
      if (!fLabel) return fail('第 ' + (fi + 1) + ' 个输入字段缺少字段名称。');
      if (FIELD_TYPES.every(function (t) { return t.v !== ff.type; })) return fail('字段「' + fLabel + '」的输入类型不合法。');
      var opts = [];
      if (ff.type === 'select') {
        var seenOpt = {};
        opts = String(ff.optionsText || '').split(/[\n,，、]/).map(function (x) { return x.trim(); }).filter(function (x) {
          if (!x || seenOpt[x]) return false;
          seenOpt[x] = true;
          return true;
        });
        if (!opts.length) return fail('下拉字段「' + fLabel + '」至少需要一个选项（用逗号或换行分隔）。');
      }
      var fValue = ff.value === undefined || ff.value === null ? '' : String(ff.value).trim();
      if (ff.type === 'number' && fValue !== '' && isNaN(Number(fValue))) return fail('数字字段「' + fLabel + '」的默认值需为数字。');
      var fieldKey = ff.key && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(String(ff.key)) ? String(ff.key) : '';
      if (!fieldKey || usedKeys[fieldKey]) {
        var seq = formFields.length + 1;
        do { fieldKey = 'field_' + seq; seq++; } while (usedKeys[fieldKey]);
      }
      usedKeys[fieldKey] = true;
      var fieldOut = { key: fieldKey, label: fLabel, type: ff.type, required: !!ff.required };
      if (ff.type === 'select') fieldOut.options = opts;
      if (fValue !== '') fieldOut.value = fValue;
      if (ff.placeholder) fieldOut.placeholder = String(ff.placeholder).trim();
      if (ff.type === 'textarea' && Number(ff.rows) > 1) fieldOut.rows = Number(ff.rows);
      formFields.push(fieldOut);
    }
    if (!window.EZ_ICONS || !window.EZ_ICONS[d.icon]) return fail('请选择有效的工具图标。');
    if (COLORS.indexOf(d.color) === -1) return fail('请选择有效的主题色。');
    if (['markdown', 'html'].indexOf(d.renderType) === -1) return fail('输出格式不合法。');
    var provider = providerByCode(d.provider);
    if (!provider && ['bailian', 'internal'].indexOf(d.provider) === -1) return fail('请选择有效的模型供应商。');
    if (provider && provider.status !== 'enabled') return fail('供应商「' + provider.name + '」已停用，请先在模型供应商中启用后再绑定。');
    if (d.modelCode) {
      var model = modelByCode(d.modelCode);
      if (!model) return fail('绑定的对话模型不存在，请重新选择。');
      if (model.providerCode !== d.provider) return fail('对话模型「' + model.name + '」不属于供应商「' + (provider ? provider.name : d.provider) + '」。');
      if (model.category !== 'chat') return fail('「' + model.name + '」不是对话大模型，无法作为智能体的生成模型。');
      if (model.status !== 'enabled') return fail('对话模型「' + model.name + '」已停用，请先启用或更换模型。');
    }
    var mcpIds = Array.isArray(d.mcpToolIds) ? d.mcpToolIds : [];
    for (var mi = 0; mi < mcpIds.length; mi++) {
      var tool = mcpById(mcpIds[mi]);
      if (!tool) return fail('关联的 MCP 工具不存在，请重新选择。');
      if (tool.status !== 'enabled') return fail('MCP 工具「' + tool.name + '」已停用，无法被智能体引用。');
    }
    if (['none', 'first_n_total', 'daily'].indexOf(d.freeQuotaType) === -1) return fail('免费额度类型不合法。');
    if (['online', 'draft', 'offline'].indexOf(d.status) === -1) return fail('工具状态不合法。');
    var highlights = String(d.highlightsText || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var tags = String(d.tagsText || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var payload = {
      name: d.name, subtitle: d.subtitle, desc: d.desc, highlights: highlights, outputDesc: d.outputDesc,
      categoryId: d.categoryId, renderType: d.renderType, icon: d.icon, color: d.color,
      provider: d.provider, modelCode: d.modelCode || '', mcpToolIds: mcpIds, enableThinking: !!d.enableThinking,
      externalCode: d.externalCode, price: price, freeQuotaType: d.freeQuotaType,
      freeQuotaCount: d.freeQuotaType === 'none' ? 0 : freeCount, outputTime: d.outputTime || '约 10 秒',
      tags: tags, badge: d.badge, featured: !!d.featured, popularity: popularity, rating: Math.round(rating * 10) / 10,
      status: d.status, form: formFields
    };
    if (m.mode === 'new') {
      var newItem = Object.assign({ id: EZ.uid('itm'), slug: d.slug }, payload);
      st.items.push(newItem);
      commit('新增 AI 工具', 'item', newItem.id, '新增 AI 工具「' + newItem.name + '」（' + newItem.slug + '），状态：' + statusMeta(newItem.status).label);
      toast('AI 工具已创建' + (newItem.status === 'online' ? '并上架' : ''));
    } else {
      var existing = itemById(d.id);
      if (!existing) return fail('AI 工具不存在，可能已被移除。');
      Object.assign(existing, payload);
      commit('编辑 AI 工具', 'item', existing.id, '编辑 AI 工具「' + existing.name + '」');
      toast('AI 工具已保存');
    }
    ui.modal = null;
    render();
  }

  /* ============================================================
     Navs (navigation sites)
  ============================================================ */
  function navDomain(url) {
    return String(url || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
  }
  function navMono(nav) {
    var m = String(nav.mono || '').trim();
    return (m || String(nav.name || '站').trim().charAt(0) || '站').slice(0, 4);
  }
  function navById(id) { return (st.navs || []).find(function (n) { return n.id === id; }); }
  function filteredNavs() {
    var q = ui.navSearch.trim().toLowerCase();
    return (st.navs || []).filter(function (n) {
      if (ui.navCat && n.categoryId !== ui.navCat) return false;
      if (ui.navStatus && n.status !== ui.navStatus) return false;
      if (q) {
        var c = catById(n.categoryId);
        var hay = [n.name, navDomain(n.url), n.url, n.desc, (n.tags || []).join(' '), c ? c.name : ''].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
  }

  function pageNavs() {
    var list = filteredNavs();
    var all = st.navs || [];
    var catFilterOpts = [{ v: '', l: '全部分类' }].concat(catsSorted().map(function (c) { return { v: c.id, l: c.name + (c.status === 'enabled' ? '' : '（已停用）') }; }));
    var rows = list.length ? list.map(function (nav) {
      var cat = catById(nav.categoryId);
      var meta = statusMeta(nav.status);
      var isOn = nav.status === 'online';
      var catDisabled = cat && cat.status !== 'enabled';
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(nav.color || 'blue') + '" style="font-weight:760;font-size:13px;letter-spacing:-.02em">' + esc(navMono(nav)) + '</span><div class="cell-title"><b>' + esc(nav.name) + '</b><span>' + esc(navDomain(nav.url)) + ' · ' + esc(nav.id) + '</span></div></div></td>' +
        '<td class="small">' + (cat ? '<span class="badge-soft ' + (catDisabled ? 'red' : '') + '">' + esc(cat.name) + (catDisabled ? ' · 已停用' : '') + '</span>' : '<span class="muted">未分类</span>') + '</td>' +
        '<td class="small">' + esc(nav.desc) + '</td>' +
        '<td class="num"><b>' + fmtCount(nav.popularity || 0) + '</b></td>' +
        '<td class="small">' + (nav.featured ? '<span class="badge-soft blue">' + ic('star', 11) + ' 首页固定位</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><button type="button" class="switch' + (isOn ? ' on' : '') + '" data-action="toggle-nav" data-id="' + esc(nav.id) + '" aria-pressed="' + isOn + '" aria-label="上架或下架 ' + esc(nav.name) + '"></button></td>' +
        '<td><span class="badge-soft ' + meta.cls + '">' + meta.label + '</span></td>' +
        '<td class="nowrap"><div class="adm-actions"><a class="adm-act-btn" href="' + esc(nav.url) + '" target="_blank" rel="noopener noreferrer">' + ic('external-link', 13) + ' 访问</a><button type="button" class="adm-act-btn primary" data-action="edit-nav" data-id="' + esc(nav.id) + '">' + ic('pen', 13) + ' 编辑</button></div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="8"><div class="adm-empty"><div class="adm-empty-ico">' + ic('compass', 22) + '</div><h3>没有符合条件的导航站点</h3><p>调整搜索关键词或筛选条件，也可以直接新增一个导航站点。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>资源导航</h1><p>维护资源导航收录的常用站点。站点在前台只做汇总跳转，点击即在新窗口打开官网，<b>不涉及登录、积分与免费额度</b>；下架或所属分类停用后，前台资源导航自动隐藏。</p></div>' +
      '<div class="adm-page-actions"><button class="btn btn-primary btn-sm" type="button" data-action="new-nav">' + ic('plus', 15) + ' 新增导航站点</button></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_navSearch" data-adm-search="navSearch" type="text" placeholder="搜索站点名称、域名、简介、标签…" value="' + esc(ui.navSearch) + '"></div>' +
        '<select class="adm-select" data-adm-filter="navCat" aria-label="按分类筛选">' + optionsHtml(catFilterOpts, ui.navCat) + '</select>' +
        '<select class="adm-select" data-adm-filter="navStatus" aria-label="按状态筛选">' + optionsHtml([{ v: '', l: '全部状态' }, { v: 'online', l: '已上架' }, { v: 'offline', l: '已下架' }], ui.navStatus) + '</select>' +
        '<span class="adm-toolbar-count">显示 <b>' + list.length + '</b> / ' + all.length + ' 个站点</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table compact" style="min-width:1020px"><thead><tr>' +
        '<th>站点</th><th>分类</th><th>简介</th><th class="num">热度</th><th>首页固定位</th><th>上架</th><th>状态</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function defaultNavDraft() {
    var enabledCat = catsSorted().find(function (c) { return c.status === 'enabled'; }) || st.categories[0];
    return {
      id: '', name: '', url: 'https://', mono: '', desc: '', categoryId: enabledCat ? enabledCat.id : 'market',
      color: 'blue', tagsText: '', popularity: 100, featured: false, status: 'online'
    };
  }
  function openNavModal(nav) {
    var isNew = !nav;
    var d;
    if (isNew) d = defaultNavDraft();
    else { d = clone(nav); d.tagsText = (d.tags || []).join(', '); }
    ui.modal = { type: 'nav', mode: isNew ? 'new' : 'edit', draft: d, error: '' };
    renderOverlay();
  }
  function navModalHtml() {
    var m = ui.modal;
    var d = m.draft;
    var catOpts = catsSorted().map(function (c) { return { v: c.id, l: c.name + (c.status === 'enabled' ? '' : '（已停用）') }; });
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="' + (m.mode === 'new' ? '新增导航站点' : '编辑导航站点') + '">' +
      '<form id="navForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + (m.mode === 'new' ? '新增导航站点' : '编辑导航站点') + '</div><div class="modal-sub">站点只作为资源导航的外链汇总，前台点击后在新窗口直达官网，不消耗积分与免费额度。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' +
          '<div class="field"><label class="field-label" for="nvName">站点名称<span class="req">*</span></label><input class="input" id="nvName" name="name" type="text" maxlength="24" value="' + esc(d.name) + '" placeholder="例如：Google Trends"></div>' +
          '<div class="field"><label class="field-label" for="nvUrl">链接 URL<span class="req">*</span></label><input class="input" id="nvUrl" name="url" type="url" value="' + esc(d.url) + '" placeholder="https://example.com"></div>' +
          '<div class="field"><label class="field-label" for="nvCategory">所属分类<span class="req">*</span></label><select class="select" id="nvCategory" name="categoryId">' + optionsHtml(catOpts, d.categoryId) + '</select></div>' +
          '<div class="field"><label class="field-label" for="nvStatus">状态</label><select class="select" id="nvStatus" name="status">' + optionsHtml([{ v: 'online', l: '已上架（online）' }, { v: 'offline', l: '已下架（offline）' }], d.status) + '</select></div>' +
          '<div class="field"><label class="field-label" for="nvMono">图标字符（1–4 个字符）</label><input class="input" id="nvMono" name="mono" type="text" maxlength="4" value="' + esc(d.mono || '') + '" placeholder="例如：GT / 1688 / 精，留空取名称首字"></div>' +
          '<div class="field"><label class="field-label" for="nvColor">主题色</label><select class="select" id="nvColor" name="color">' + optionsHtml(COLORS, d.color) + '</select></div>' +
          '<div class="field"><label class="field-label" for="nvPopularity">热度值（排序用）</label><input class="input" id="nvPopularity" name="popularity" type="number" min="0" step="1" value="' + esc(d.popularity) + '"></div>' +
          '<div class="field"><label class="field-label" for="nvTags">标签（逗号分隔）</label><input class="input" id="nvTags" name="tags" type="text" value="' + esc(d.tagsText || '') + '" placeholder="例如：趋势, 选品, 关键词"></div>' +
          '<div class="field span-2"><label class="field-label" for="nvDesc">站点简介<span class="req">*</span></label><textarea class="textarea" id="nvDesc" name="desc" rows="2" maxlength="80" placeholder="一句话说明这个站点能帮跨境卖家做什么">' + esc(d.desc) + '</textarea></div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + (m.mode === 'new' ? '创建站点' : '保存修改') + '</button></div>' +
      '</form>' +
    '</div></div>';
  }
  function readNavForm(form) {
    var d = ui.modal.draft;
    d.name = form.name.value.trim();
    d.url = form.url.value.trim();
    d.categoryId = form.categoryId.value;
    d.status = form.status.value;
    d.mono = form.mono.value.trim();
    d.color = form.color.value;
    d.popularity = form.popularity.value;
    d.tagsText = form.tags.value;
    d.desc = form.desc.value.trim();
  }
  function submitNavForm(form) {
    var m = ui.modal;
    readNavForm(form);
    var d = m.draft;
    function fail(msg) { m.error = msg; renderOverlay(); toast(msg, 'error'); }
    if (!d.name) return fail('请填写站点名称。');
    if (!/^https?:\/\/[^\s<>"']+$/i.test(d.url)) return fail('链接 URL 需以 http:// 或 https:// 开头，且不能包含空格。');
    try { new window.URL(d.url); } catch (e) { return fail('链接 URL 格式不正确，请检查。'); }
    var normUrl = d.url.replace(/\/+$/, '').toLowerCase();
    if ((st.navs || []).some(function (n) { return n.id !== d.id && String(n.url || '').replace(/\/+$/, '').toLowerCase() === normUrl; })) return fail('该链接已被其他导航站点收录，请勿重复添加。');
    if (!catById(d.categoryId)) return fail('请选择所属分类。');
    if (!d.desc) return fail('请填写站点简介。');
    if (d.mono.length > 4) return fail('图标字符最多 4 个字符。');
    if (COLORS.indexOf(d.color) === -1) return fail('请选择有效的主题色。');
    var popularity = Number(d.popularity);
    if (!Number.isInteger(popularity) || popularity < 0) return fail('热度值需为不小于 0 的整数。');
    if (d.status !== 'online' && d.status !== 'offline') return fail('站点状态不合法。');
    var tags = String(d.tagsText || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var payload = {
      name: d.name, url: d.url, mono: d.mono || d.name.charAt(0), desc: d.desc, categoryId: d.categoryId,
      color: d.color, tags: tags, popularity: popularity, featured: !!d.featured, status: d.status
    };
    if (m.mode === 'new') {
      var newNav = Object.assign({ id: EZ.uid('nav') }, payload);
      st.navs = st.navs || [];
      st.navs.push(newNav);
      commit('新增导航站点', 'nav', newNav.id, '新增导航站点「' + newNav.name + '」（' + navDomain(newNav.url) + '），状态：' + statusMeta(newNav.status).label);
      toast('导航站点已创建' + (newNav.status === 'online' ? '并上架' : ''));
    } else {
      var existing = navById(d.id);
      if (!existing) return fail('导航站点不存在，可能已被移除。');
      Object.assign(existing, payload);
      commit('编辑导航站点', 'nav', existing.id, '编辑导航站点「' + existing.name + '」');
      toast('导航站点已保存');
    }
    ui.modal = null;
    render();
  }

  /* ============================================================
     Contents (news / policy / market)
  ============================================================ */
  function contentStatusLabel(status) { return status === 'published' ? '已发布' : '已下架'; }
  function filteredContents() {
    var q = ui.contentSearch.trim().toLowerCase();
    return (st.contents || []).filter(function (c) {
      if (ui.contentChannel && c.channel !== ui.contentChannel) return false;
      if (ui.contentStatus && c.status !== ui.contentStatus) return false;
      if (q) {
        var hay = [c.title, c.summary, c.source, c.region, c.industry, (c.tags || []).join(' '), channelLabel(c.channel)].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).slice().sort(function (a, b) { return String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')); });
  }

  function pageContents() {
    var list = filteredContents();
    var all = st.contents || [];
    var channelOpts = [{ v: '', l: '全部频道' }].concat(CHANNELS.map(function (c) { return { v: c.v, l: c.l }; }));
    var rows = list.length ? list.map(function (c) {
      var isOn = c.status === 'published';
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(c.color || 'blue') + '">' + ic(c.icon || channelIcon(c.channel), 19) + '</span><div class="cell-title"><b style="max-width:300px">' + esc(c.title) + '</b><span style="max-width:300px">' + esc(c.id) + ' · ' + esc(c.summary) + '</span></div></div></td>' +
        '<td class="small nowrap"><span class="badge-soft ' + (c.channel === 'policy' ? 'green' : c.channel === 'market' ? 'amber' : 'blue') + '">' + esc(channelLabel(c.channel)) + '</span></td>' +
        '<td class="small nowrap"><span class="muted">' + esc(c.source || '—') + '</span><br><span class="muted">' + esc(c.publishedAt || '—') + (c.snapshotAt ? ' · 快照 ' + esc(c.snapshotAt) : '') + '</span></td>' +
        '<td class="small">' + (c.region || c.industry ? esc([c.region, c.industry].filter(Boolean).join(' · ')) : '<span class="muted">—</span>') + '</td>' +
        '<td class="small">' + (c.featured ? '<span class="badge-soft violet">' + ic('star', 11) + ' 首页精选</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><button type="button" class="switch' + (isOn ? ' on' : '') + '" data-action="toggle-content" data-id="' + esc(c.id) + '" aria-pressed="' + isOn + '" aria-label="上架或下架 ' + esc(c.title) + '"></button></td>' +
        '<td><span class="badge-soft ' + (isOn ? 'green' : 'red') + '">' + contentStatusLabel(c.status) + '</span></td>' +
        '<td class="nowrap"><div class="adm-actions"><button type="button" class="adm-act-btn primary" data-action="edit-content" data-id="' + esc(c.id) + '">' + ic('pen', 13) + ' 编辑</button></div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="8"><div class="adm-empty"><div class="adm-empty-ico">' + ic('megaphone', 22) + '</div><h3>没有符合条件的资讯文章</h3><p>调整搜索关键词或筛选条件，也可以直接新增一篇资讯文章。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>资讯内容</h1><p>统一管理资讯、政策与全球市场三个频道的文章。可维护标题、摘要、正文、来源、发布日期与快照日期，并控制首页精选与上下架；下架后前台资讯频道自动隐藏。</p></div>' +
      '<div class="adm-page-actions"><button class="btn btn-primary btn-sm" type="button" data-action="new-content">' + ic('plus', 15) + ' 新增资讯文章</button></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_contentSearch" data-adm-search="contentSearch" type="text" placeholder="搜索标题、摘要、来源、标签…" value="' + esc(ui.contentSearch) + '"></div>' +
        '<select class="adm-select" data-adm-filter="contentChannel" aria-label="按频道筛选">' + optionsHtml(channelOpts, ui.contentChannel) + '</select>' +
        '<select class="adm-select" data-adm-filter="contentStatus" aria-label="按状态筛选">' + optionsHtml([{ v: '', l: '全部状态' }, { v: 'published', l: '已发布' }, { v: 'offline', l: '已下架' }], ui.contentStatus) + '</select>' +
        '<span class="adm-toolbar-count">显示 <b>' + list.length + '</b> / ' + all.length + ' 篇文章</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table compact" style="min-width:1060px"><thead><tr>' +
        '<th>文章</th><th>频道</th><th>来源与日期</th><th>地区 / 行业</th><th>首页固定位</th><th>发布</th><th>状态</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function defaultContentDraft() {
    return {
      id: '', channel: 'news', title: '', summary: '', bodyText: '', source: '易运盈编辑部', sourceUrl: '',
      publishedAt: EZ.todayKey(), snapshotAt: '', tagsText: '', region: '', industry: '',
      featured: false, status: 'offline', color: 'blue', icon: 'megaphone'
    };
  }
  function openContentModal(content) {
    var isNew = !content;
    var d;
    if (isNew) d = defaultContentDraft();
    else {
      d = clone(content);
      d.bodyText = (d.body || []).join('\n');
      d.tagsText = (d.tags || []).join(', ');
    }
    ui.modal = { type: 'content', mode: isNew ? 'new' : 'edit', draft: d, error: '' };
    renderOverlay();
  }
  function contentModalHtml() {
    var m = ui.modal;
    var d = m.draft;
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="' + (m.mode === 'new' ? '新增资讯文章' : '编辑资讯文章') + '">' +
      '<form id="contentForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + (m.mode === 'new' ? '新增资讯文章' : '编辑资讯文章') + '</div><div class="modal-sub">文章归属资讯 / 政策 / 全球市场频道，发布后立即同步到前台资讯中心与首页精选。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' +
          '<div class="field span-2"><label class="field-label" for="ctTitle">标题<span class="req">*</span></label><input class="input" id="ctTitle" name="title" type="text" maxlength="80" value="' + esc(d.title) + '" placeholder="清晰概括文章主题"></div>' +
          '<div class="field"><label class="field-label" for="ctChannel">所属频道<span class="req">*</span></label><select class="select" id="ctChannel" name="channel">' + optionsHtml(CHANNELS.map(function (c) { return { v: c.v, l: c.l }; }), d.channel) + '</select></div>' +
          '<div class="field"><label class="field-label" for="ctStatus">状态</label><select class="select" id="ctStatus" name="status">' + optionsHtml([{ v: 'published', l: '已发布（published）' }, { v: 'offline', l: '已下架（offline）' }], d.status) + '</select></div>' +
          '<div class="field span-2"><label class="field-label" for="ctSummary">摘要<span class="req">*</span></label><textarea class="textarea" id="ctSummary" name="summary" rows="2" maxlength="160" placeholder="展示在卡片与详情页标题下方">' + esc(d.summary) + '</textarea></div>' +
          '<div class="field span-2"><label class="field-label" for="ctBody">正文（每行一个段落）<span class="req">*</span></label><textarea class="textarea" id="ctBody" name="body" rows="8" placeholder="每行一个段落">' + esc(d.bodyText) + '</textarea></div>' +
          '<div class="field"><label class="field-label" for="ctSource">来源<span class="req">*</span></label><input class="input" id="ctSource" name="source" type="text" maxlength="40" value="' + esc(d.source) + '" placeholder="例如：易运盈编辑部"></div>' +
          '<div class="field"><label class="field-label" for="ctSourceUrl">来源链接（选填）</label><input class="input" id="ctSourceUrl" name="sourceUrl" type="url" value="' + esc(d.sourceUrl || '') + '" placeholder="https://…"></div>' +
          '<div class="field"><label class="field-label" for="ctPublishedAt">发布日期<span class="req">*</span></label><input class="input" id="ctPublishedAt" name="publishedAt" type="date" value="' + esc(d.publishedAt || '') + '"></div>' +
          '<div class="field"><label class="field-label" for="ctSnapshotAt">快照日期（选填）</label><input class="input" id="ctSnapshotAt" name="snapshotAt" type="date" value="' + esc(d.snapshotAt || '') + '"></div>' +
          '<div class="field"><label class="field-label" for="ctRegion">地区（选填）</label><input class="input" id="ctRegion" name="region" type="text" maxlength="30" value="' + esc(d.region || '') + '" placeholder="例如：东南亚 / 全球"></div>' +
          '<div class="field"><label class="field-label" for="ctIndustry">行业（选填）</label><input class="input" id="ctIndustry" name="industry" type="text" maxlength="30" value="' + esc(d.industry || '') + '" placeholder="例如：跨境电商"></div>' +
          '<div class="field"><label class="field-label" for="ctTags">标签（逗号分隔）</label><input class="input" id="ctTags" name="tags" type="text" value="' + esc(d.tagsText || '') + '" placeholder="例如：关税, 合规, 市场准入"></div>' +
          '<div class="field"><label class="field-label" for="ctIcon">图标</label><select class="select" id="ctIcon" name="icon">' + iconOptions(d.icon) + '</select></div>' +
          '<div class="field"><label class="field-label" for="ctColor">主题色</label><select class="select" id="ctColor" name="color">' + optionsHtml(COLORS, d.color) + '</select></div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + (m.mode === 'new' ? '创建文章' : '保存修改') + '</button></div>' +
      '</form>' +
    '</div></div>';
  }
  function readContentForm(form) {
    var d = ui.modal.draft;
    d.title = form.title.value.trim();
    d.channel = form.channel.value;
    d.status = form.status.value;
    d.summary = form.summary.value.trim();
    d.bodyText = form.body.value;
    d.source = form.source.value.trim();
    d.sourceUrl = form.sourceUrl.value.trim();
    d.publishedAt = form.publishedAt.value.trim();
    d.snapshotAt = form.snapshotAt.value.trim();
    d.region = form.region.value.trim();
    d.industry = form.industry.value.trim();
    d.tagsText = form.tags.value;
    d.icon = form.icon.value;
    d.color = form.color.value;
  }
  function submitContentForm(form) {
    var m = ui.modal;
    readContentForm(form);
    var d = m.draft;
    function fail(msg) { m.error = msg; renderOverlay(); toast(msg, 'error'); }
    if (!d.title) return fail('请填写文章标题。');
    if (!CHANNELS.some(function (c) { return c.v === d.channel; })) return fail('请选择有效的资讯频道。');
    if (d.status !== 'published' && d.status !== 'offline') return fail('文章状态不合法。');
    if (!d.summary) return fail('请填写文章摘要。');
    var body = String(d.bodyText || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!body.length) return fail('请至少填写一段正文内容。');
    if (!d.source) return fail('请填写内容来源。');
    if (d.sourceUrl && !/^https?:\/\/[^\s<>"']+$/i.test(d.sourceUrl)) return fail('来源链接需以 http:// 或 https:// 开头。');
    if (d.sourceUrl) { try { new window.URL(d.sourceUrl); } catch (e) { return fail('来源链接格式不正确，请检查。'); } }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.publishedAt)) return fail('请选择有效的发布日期。');
    if (d.snapshotAt && !/^\d{4}-\d{2}-\d{2}$/.test(d.snapshotAt)) return fail('快照日期格式不正确（YYYY-MM-DD）。');
    if (!window.EZ_ICONS || !window.EZ_ICONS[d.icon]) return fail('请选择有效的图标。');
    if (COLORS.indexOf(d.color) === -1) return fail('请选择有效的主题色。');
    var tags = String(d.tagsText || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var payload = {
      channel: d.channel, title: d.title, summary: d.summary, body: body, source: d.source,
      sourceUrl: d.sourceUrl, publishedAt: d.publishedAt, snapshotAt: d.snapshotAt,
      tags: tags, region: d.region, industry: d.industry, featured: !!d.featured,
      status: d.status, color: d.color, icon: d.icon
    };
    if (m.mode === 'new') {
      var newContent = Object.assign({ id: EZ.uid('cnt') }, payload);
      st.contents = st.contents || [];
      st.contents.unshift(newContent);
      commit('新增资讯文章', 'content', newContent.id, '新增资讯文章「' + newContent.title + '」，频道：' + channelLabel(newContent.channel) + '，状态：' + contentStatusLabel(newContent.status));
      toast('资讯文章已创建' + (newContent.status === 'published' ? '并发布' : ''));
    } else {
      var existing = contentById(d.id);
      if (!existing) return fail('资讯文章不存在，可能已被移除。');
      Object.assign(existing, payload);
      commit('编辑资讯文章', 'content', existing.id, '编辑资讯文章「' + existing.title + '」');
      toast('资讯文章已保存');
    }
    ui.modal = null;
    render();
  }

  /* ============================================================
     Courses
  ============================================================ */
  function courseStatusLabel(status) { return status === 'online' ? '已上架' : '已下架'; }
  function filteredCourses() {
    var q = ui.courseSearch.trim().toLowerCase();
    return (st.courses || []).filter(function (c) {
      if (ui.courseLevel && c.level !== ui.courseLevel) return false;
      if (ui.courseStatus && c.status !== ui.courseStatus) return false;
      if (q) {
        var hay = [c.title, c.subtitle, c.teacher, (c.tags || []).join(' '), c.level].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }
  function pageCourses() {
    var list = filteredCourses();
    var all = st.courses || [];
    var rows = list.length ? list.map(function (c) {
      var isOn = c.status === 'online';
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(c.color || 'blue') + '">' + ic(c.icon || 'video', 19) + '</span><div class="cell-title"><b style="max-width:280px">' + esc(c.title) + '</b><span style="max-width:280px">' + esc(c.subtitle) + ' · ' + esc(c.id) + '</span></div></div></td>' +
        '<td class="small nowrap">' + esc(c.teacher || '—') + '</td>' +
        '<td class="small nowrap"><span class="badge-soft ' + (c.level === '进阶' ? 'violet' : 'blue') + '">' + esc(c.level || '入门') + '</span></td>' +
        '<td class="small nowrap">' + esc(c.lessons || 0) + ' 课时<br><span class="muted">' + esc(c.duration || '—') + '</span></td>' +
        '<td class="small">' + (c.featured ? '<span class="badge-soft violet">' + ic('star', 11) + ' 首页精选</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><button type="button" class="switch' + (isOn ? ' on' : '') + '" data-action="toggle-course" data-id="' + esc(c.id) + '" aria-pressed="' + isOn + '" aria-label="上架或下架 ' + esc(c.title) + '"></button></td>' +
        '<td><span class="badge-soft ' + (isOn ? 'green' : 'red') + '">' + courseStatusLabel(c.status) + '</span></td>' +
        '<td class="nowrap"><div class="adm-actions"><button type="button" class="adm-act-btn primary" data-action="edit-course" data-id="' + esc(c.id) + '">' + ic('pen', 13) + ' 编辑</button></div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="8"><div class="adm-empty"><div class="adm-empty-ico">' + ic('video', 22) + '</div><h3>没有符合条件的公开课程</h3><p>调整搜索关键词或筛选条件，也可以直接新增一门公开课程。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>公开课程</h1><p>维护公开课程的基础展示信息。公开课程一期仅做展示，不涉及报名、学习进度与积分消耗；上架后同步展示在首页与公开课程页。</p></div>' +
      '<div class="adm-page-actions"><button class="btn btn-primary btn-sm" type="button" data-action="new-course">' + ic('plus', 15) + ' 新增公开课程</button></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_courseSearch" data-adm-search="courseSearch" type="text" placeholder="搜索课程名称、讲师、标签…" value="' + esc(ui.courseSearch) + '"></div>' +
        '<select class="adm-select" data-adm-filter="courseLevel" aria-label="按层级筛选">' + optionsHtml([{ v: '', l: '全部层级' }, { v: '入门', l: '入门' }, { v: '进阶', l: '进阶' }], ui.courseLevel) + '</select>' +
        '<select class="adm-select" data-adm-filter="courseStatus" aria-label="按状态筛选">' + optionsHtml([{ v: '', l: '全部状态' }, { v: 'online', l: '已上架' }, { v: 'offline', l: '已下架' }], ui.courseStatus) + '</select>' +
        '<span class="adm-toolbar-count">显示 <b>' + list.length + '</b> / ' + all.length + ' 门课程</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table compact" style="min-width:980px"><thead><tr>' +
        '<th>课程</th><th>讲师 / 机构</th><th>层级</th><th>课时与时长</th><th>首页固定位</th><th>上架</th><th>状态</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function defaultCourseDraft() {
    return {
      id: '', title: '', subtitle: '', teacher: '易运盈研究院', lessons: 6, duration: '',
      tagsText: '', level: '入门', outlineText: '', description: '',
      status: 'offline', icon: 'video', color: 'blue', featured: false
    };
  }
  function openCourseModal(course) {
    var isNew = !course;
    var d;
    if (isNew) d = defaultCourseDraft();
    else {
      d = clone(course);
      d.tagsText = (d.tags || []).join(', ');
      d.outlineText = (d.outline || []).join('\n');
    }
    ui.modal = { type: 'course', mode: isNew ? 'new' : 'edit', draft: d, error: '' };
    renderOverlay();
  }
  function courseModalHtml() {
    var m = ui.modal;
    var d = m.draft;
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="' + (m.mode === 'new' ? '新增公开课程' : '编辑公开课程') + '">' +
      '<form id="courseForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + (m.mode === 'new' ? '新增公开课程' : '编辑公开课程') + '</div><div class="modal-sub">公开课程仅展示课程基础信息与大纲，上架后立即同步到前台。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' +
          '<div class="field"><label class="field-label" for="csTitle">课程名称<span class="req">*</span></label><input class="input" id="csTitle" name="title" type="text" maxlength="60" value="' + esc(d.title) + '" placeholder="例如：跨境出海第一步：市场选择与验证"></div>' +
          '<div class="field"><label class="field-label" for="csSubtitle">一句话副标题<span class="req">*</span></label><input class="input" id="csSubtitle" name="subtitle" type="text" maxlength="80" value="' + esc(d.subtitle) + '" placeholder="展示在课程名称下方"></div>' +
          '<div class="field"><label class="field-label" for="csTeacher">讲师 / 机构<span class="req">*</span></label><input class="input" id="csTeacher" name="teacher" type="text" maxlength="40" value="' + esc(d.teacher) + '" placeholder="例如：易运盈研究院"></div>' +
          '<div class="field"><label class="field-label" for="csLevel">课程层级</label><select class="select" id="csLevel" name="level">' + optionsHtml([{ v: '入门', l: '入门' }, { v: '进阶', l: '进阶' }], d.level) + '</select></div>' +
          '<div class="field"><label class="field-label" for="csLessons">课时数<span class="req">*</span></label><input class="input" id="csLessons" name="lessons" type="number" min="1" step="1" value="' + esc(d.lessons) + '"></div>' +
          '<div class="field"><label class="field-label" for="csDuration">课程时长<span class="req">*</span></label><input class="input" id="csDuration" name="duration" type="text" maxlength="24" value="' + esc(d.duration) + '" placeholder="例如：2 小时 10 分"></div>' +
          '<div class="field"><label class="field-label" for="csStatus">状态</label><select class="select" id="csStatus" name="status">' + optionsHtml([{ v: 'online', l: '已上架（online）' }, { v: 'offline', l: '已下架（offline）' }], d.status) + '</select></div>' +
          '<div class="field"><label class="field-label" for="csIcon">图标</label><select class="select" id="csIcon" name="icon">' + iconOptions(d.icon) + '</select></div>' +
          '<div class="field"><label class="field-label" for="csColor">主题色</label><select class="select" id="csColor" name="color">' + optionsHtml(COLORS, d.color) + '</select></div>' +
          '<div class="field"><label class="field-label" for="csTags">标签（逗号分隔）</label><input class="input" id="csTags" name="tags" type="text" value="' + esc(d.tagsText || '') + '" placeholder="例如：市场调研, 新手入门"></div>' +
          '<div class="field span-2"><label class="field-label" for="csDescription">课程简介<span class="req">*</span></label><textarea class="textarea" id="csDescription" name="description" rows="3" placeholder="说明课程适合谁、能学到什么">' + esc(d.description) + '</textarea></div>' +
          '<div class="field span-2"><label class="field-label" for="csOutline">课程大纲（每行一个章节）<span class="req">*</span></label><textarea class="textarea" id="csOutline" name="outline" rows="6" placeholder="每行一个章节">' + esc(d.outlineText || '') + '</textarea></div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + (m.mode === 'new' ? '创建课程' : '保存修改') + '</button></div>' +
      '</form>' +
    '</div></div>';
  }
  function readCourseForm(form) {
    var d = ui.modal.draft;
    d.title = form.title.value.trim();
    d.subtitle = form.subtitle.value.trim();
    d.teacher = form.teacher.value.trim();
    d.level = form.level.value;
    d.lessons = form.lessons.value;
    d.duration = form.duration.value.trim();
    d.status = form.status.value;
    d.icon = form.icon.value;
    d.color = form.color.value;
    d.tagsText = form.tags.value;
    d.description = form.description.value.trim();
    d.outlineText = form.outline.value;
  }
  function submitCourseForm(form) {
    var m = ui.modal;
    readCourseForm(form);
    var d = m.draft;
    function fail(msg) { m.error = msg; renderOverlay(); toast(msg, 'error'); }
    if (!d.title) return fail('请填写课程名称。');
    if (!d.subtitle) return fail('请填写一句话副标题。');
    if (!d.teacher) return fail('请填写讲师或机构。');
    if (d.level !== '入门' && d.level !== '进阶') return fail('课程层级不合法。');
    var lessons = Number(d.lessons);
    if (!Number.isInteger(lessons) || lessons < 1 || lessons > 999) return fail('课时数需为 1–999 的整数。');
    if (!d.duration) return fail('请填写课程时长。');
    if (d.status !== 'online' && d.status !== 'offline') return fail('课程状态不合法。');
    if (!window.EZ_ICONS || !window.EZ_ICONS[d.icon]) return fail('请选择有效的图标。');
    if (COLORS.indexOf(d.color) === -1) return fail('请选择有效的主题色。');
    if (!d.description) return fail('请填写课程简介。');
    var outline = String(d.outlineText || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!outline.length) return fail('请至少填写一个课程大纲章节。');
    var tags = String(d.tagsText || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var payload = {
      title: d.title, subtitle: d.subtitle, teacher: d.teacher, lessons: lessons, duration: d.duration,
      tags: tags, level: d.level, outline: outline, description: d.description,
      status: d.status, icon: d.icon, color: d.color, featured: !!d.featured
    };
    if (m.mode === 'new') {
      var newCourse = Object.assign({ id: EZ.uid('crs') }, payload);
      st.courses = st.courses || [];
      st.courses.unshift(newCourse);
      commit('新增公开课程', 'course', newCourse.id, '新增公开课程「' + newCourse.title + '」，状态：' + courseStatusLabel(newCourse.status));
      toast('公开课程已创建' + (newCourse.status === 'online' ? '并上架' : ''));
    } else {
      var existing = courseById(d.id);
      if (!existing) return fail('公开课程不存在，可能已被移除。');
      Object.assign(existing, payload);
      commit('编辑公开课程', 'course', existing.id, '编辑公开课程「' + existing.title + '」');
      toast('公开课程已保存');
    }
    ui.modal = null;
    render();
  }

  /* ============================================================
     Users
  ============================================================ */
  function freeQuotaUsedCount(user) {
    var fq = user.freeQuota || {};
    return Object.keys(fq).filter(function (k) {
      var x = fq[k] || {};
      return (Number(x.total) || 0) > 0 || (Number(x.daily) || 0) > 0;
    }).length;
  }
  function openAdjustModal(userId) {
    var user = userById(userId);
    if (!user) { toast('用户不存在', 'error'); return; }
    ui.modal = { type: 'adjust', userId: userId, delta: '', reason: '', error: '' };
    renderOverlay();
  }

  function adjustModalHtml() {
    var m = ui.modal;
    var user = userById(m.userId);
    if (!user) return '';
    return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="调整用户积分">' +
      '<form id="adjustForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">调整用户积分</div><div class="modal-sub">正数为补发 / 赠送，负数为扣减；变动会写入用户积分明细与审计日志。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        (m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '') +
        '<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:13px;background:#fafbfd;border:1px solid var(--line);margin-bottom:16px">' +
          '<span class="avatar avatar-40" style="background:' + esc(user.avatarColor || '#045cf2') + '">' + esc(initial(user.name)) + '</span>' +
          '<div style="min-width:0;flex:1"><b style="display:block;font-size:14px">' + esc(user.name) + '</b><span style="display:block;font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis">' + esc(user.email) + '</span></div>' +
          '<div style="text-align:right"><span style="display:block;font-size:11.5px;color:var(--muted)">当前余额</span><b style="font-size:18px">' + esc(user.points) + ' <small style="font-size:12px;font-weight:500;color:var(--muted)">积分</small></b></div>' +
        '</div>' +
        '<div class="form-grid-1">' +
          '<div class="field"><label class="field-label" for="adjustDelta">变动积分<span class="req">*</span></label>' +
            '<input class="input" id="adjustDelta" name="delta" type="number" step="1" placeholder="例如 50 或 -20" value="' + esc(m.delta) + '">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px">' +
              '<button type="button" class="adm-act-btn" data-action="adjust-quick" data-amount="10">+10</button>' +
              '<button type="button" class="adm-act-btn" data-action="adjust-quick" data-amount="50">+50</button>' +
              '<button type="button" class="adm-act-btn" data-action="adjust-quick" data-amount="100">+100</button>' +
              '<button type="button" class="adm-act-btn" data-action="adjust-quick" data-amount="-10">-10</button>' +
              '<button type="button" class="adm-act-btn" data-action="adjust-quick" data-amount="-20">-20</button>' +
            '</div>' +
          '</div>' +
          '<div class="field"><label class="field-label" for="adjustReason">调整原因<span class="req">*</span></label><input class="input" id="adjustReason" name="reason" type="text" maxlength="60" placeholder="例如：运营活动补发 / 误扣补偿" value="' + esc(m.reason) + '"></div>' +
          '<div class="adm-callout" id="adjustPreview">' + ic('info', 15) + '<div>调整后余额：<b>' + esc(user.points) + ' 积分</b></div></div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' 确认调整</button></div>' +
      '</form>' +
    '</div></div>';
  }

  function updateAdjustPreview() {
    var m = ui.modal;
    if (!m || m.type !== 'adjust') return;
    var user = userById(m.userId);
    var input = document.getElementById('adjustDelta');
    var box = document.getElementById('adjustPreview');
    if (!user || !box) return;
    var raw = input ? input.value.trim() : '';
    var delta = Number(raw);
    var content;
    if (raw === '' || !Number.isInteger(delta) || delta === 0) {
      content = '<div>调整后余额：<b>' + esc(user.points) + ' 积分</b>（请输入非零整数）</div>';
    } else {
      var after = user.points + delta;
      if (after < 0) content = '<div>调整后余额将为 <b style="color:var(--danger)">' + after + ' 积分</b>，余额不能为负数。</div>';
      else content = '<div>调整后余额：<b>' + user.points + (delta > 0 ? ' + ' + delta : ' − ' + Math.abs(delta)) + ' = ' + after + ' 积分</b></div>';
    }
    box.innerHTML = ic('info', 15) + content;
  }

  function submitAdjustForm(form) {
    var m = ui.modal;
    m.delta = form.delta.value.trim();
    m.reason = form.reason.value.trim();
    var user = userById(m.userId);
    if (!user) { m.error = '用户不存在。'; renderOverlay(); return; }
    var delta = Number(m.delta);
    if (m.delta === '' || !Number.isInteger(delta) || delta === 0) { m.error = '变动积分需为不为 0 的整数。'; renderOverlay(); toast(m.error, 'error'); return; }
    if (user.points + delta < 0) { m.error = '扣减后余额不能为负数（当前余额 ' + user.points + ' 积分）。'; renderOverlay(); toast(m.error, 'error'); return; }
    if (!m.reason) { m.error = '请填写调整原因。'; renderOverlay(); toast(m.error, 'error'); return; }
    if (m.reason.length > 60) { m.error = '调整原因最多 60 个字符。'; renderOverlay(); toast(m.error, 'error'); return; }
    user.points += delta;
    if (delta > 0) user.pointsEarned = (Number(user.pointsEarned) || 0) + delta;
    else user.pointsSpent = (Number(user.pointsSpent) || 0) + Math.abs(delta);
    user.ledger = user.ledger || [];
    user.ledger.unshift({
      id: EZ.uid('lg'), bizType: 'admin_adjust', delta: delta, balanceAfter: user.points,
      refType: 'user', refId: user.id, remark: m.reason, operator: (st.admin && st.admin.name) || '管理员',
      createdAt: EZ.now()
    });
    commit('调整用户积分', 'user', user.id, '用户 ' + user.name + '（' + user.email + '）积分 ' + (delta > 0 ? '+' : '') + delta + '，原因：' + m.reason);
    ui.modal = null;
    toast('已为 ' + user.name + ' 调整 ' + (delta > 0 ? '+' : '') + delta + ' 积分');
    render();
  }

  /* ============================================================
     Rules & announcement
  ============================================================ */
  function pageRules() {
    var r = st.pointRules || {};
    var s = st.settings || {};
    var regOn = !!r.registerBonusEnabled;
    var dailyOn = !!r.dailyLoginEnabled;
    var annOn = s.announcementEnabled !== false;
    return '<div class="adm-page-head"><div><h1>积分规则与前台公告</h1><p>配置积分发放规则。每次调用优先抵扣免费额度，再消耗积分；调用失败或超时自动退回。规则保存后立即对新注册、新登录生效。</p></div></div>' +
      '<div class="adm-grid-2">' +
        '<form id="rulesForm" class="adm-stack" novalidate>' +
          '<section class="adm-panel rule-card">' +
            '<div class="rule-card-head"><div><h3>' + ic('gift', 17) + ' 新用户注册赠送</h3><p>新用户完成注册后自动发放一笔积分，并记录一条「新用户注册赠送」积分流水。</p></div>' +
              '<button type="button" class="switch' + (regOn ? ' on' : '') + '" id="swRegEnabled" data-action="rule-toggle" data-key="registerBonusEnabled" aria-pressed="' + regOn + '" aria-label="开启或关闭注册赠送"></button></div>' +
            '<div class="rule-input-row"><input class="adm-input" id="ruleRegBonus" type="number" min="1" step="1" value="' + esc(r.registerBonus || 100) + '"' + (regOn ? '' : ' disabled') + '><span class="unit">积分 / 新用户</span></div>' +
          '</section>' +
          '<section class="adm-panel rule-card">' +
            '<div class="rule-card-head"><div><h3>' + ic('calendar', 17) + ' 每日登录赠送</h3><p>用户每天首次登录时发放一次积分（按自然日判断，同一天重复登录不重复发放）。默认关闭，可按运营节奏开启。</p></div>' +
              '<button type="button" class="switch' + (dailyOn ? ' on' : '') + '" id="swDailyEnabled" data-action="rule-toggle" data-key="dailyLoginEnabled" aria-pressed="' + dailyOn + '" aria-label="开启或关闭每日登录赠送"></button></div>' +
            '<div class="rule-input-row"><input class="adm-input" id="ruleDailyPoints" type="number" min="1" step="1" value="' + esc(r.dailyLoginPoints || 5) + '"' + (dailyOn ? '' : ' disabled') + '><span class="unit">积分 / 每天</span></div>' +
          '</section>' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' 保存积分规则</button><span class="adm-hint">保存后将写入审计日志。</span></div>' +
        '</form>' +
        '<div class="adm-stack">' +
          '<section class="adm-panel"><div class="adm-panel-head"><h2>' + ic('info', 16) + ' 扣减与退回顺序</h2></div><div class="adm-panel-body">' +
            '<div class="rule-flow">' +
              '<div class="rule-flow-item"><span>1</span><b>免费额度优先</b><p>先使用 AI 智能体的新用户免费额度或每日免费额度，不消耗积分。</p></div>' +
              '<div class="rule-flow-item"><span>2</span><b>按次消耗积分</b><p>免费额度用尽后，按 AI 智能体的单次价格扣减积分并写入积分明细。</p></div>' +
              '<div class="rule-flow-item"><span>3</span><b>失败自动退回</b><p>调用失败或超时，系统自动退回本次消耗的积分并记录退回流水。</p></div>' +
            '</div>' +
            '<div class="adm-callout" style="margin-top:14px">' + ic('shieldCheck', 15) + '<div>所有积分流水只增不改；后台手工调整积分必须填写原因，并同步记录到审计日志。</div></div>' +
          '</div></section>' +
          '<section class="adm-panel">' +
            '<div class="adm-panel-head"><h2>' + ic('bell', 16) + ' 前台公告</h2><button type="button" class="switch' + (annOn ? ' on' : '') + '" id="swAnnEnabled" data-action="rule-toggle" data-key="announcementEnabled" aria-pressed="' + annOn + '" aria-label="开启或关闭前台公告"></button></div>' +
            '<div class="adm-panel-body"><form id="annForm" novalidate><div class="form-grid-1">' +
              '<div class="field"><label class="field-label" for="annText">公告文案（前台首页主标题上方单行展示）</label><textarea class="textarea" id="annText" rows="3" maxlength="120"' + (annOn ? '' : ' disabled') + ' placeholder="例如：新用户注册即送 100 积分">' + esc(s.announcement || '') + '</textarea><div class="adm-hint">前台单行展示，超出部分以省略号收尾，建议 40 字以内（上限 120 字）。关闭后前台不展示公告。</div></div>' +
              '<div><button class="btn btn-dark" type="submit">' + ic('check', 16) + ' 保存公告</button></div>' +
            '</div></form></div>' +
          '</section>' +
        '</div>' +
      '</div>';
  }

  function submitRulesForm(form) {
    var regOn = document.getElementById('swRegEnabled').getAttribute('aria-pressed') === 'true';
    var dailyOn = document.getElementById('swDailyEnabled').getAttribute('aria-pressed') === 'true';
    var regVal = Number(form.ruleRegBonus.value);
    var dailyVal = Number(form.ruleDailyPoints.value);
    if (regOn && (!Number.isInteger(regVal) || regVal <= 0 || regVal > 100000)) { toast('注册赠送积分需为 1–100000 的整数', 'error'); return; }
    if (!regOn && form.ruleRegBonus.value !== '' && (!Number.isInteger(regVal) || regVal < 0)) { toast('注册赠送积分不能为负数', 'error'); return; }
    if (dailyOn && (!Number.isInteger(dailyVal) || dailyVal <= 0 || dailyVal > 100000)) { toast('每日登录赠送积分需为 1–100000 的整数', 'error'); return; }
    if (!dailyOn && form.ruleDailyPoints.value !== '' && (!Number.isInteger(dailyVal) || dailyVal < 0)) { toast('每日登录赠送积分不能为负数', 'error'); return; }
    st.pointRules = {
      registerBonusEnabled: regOn,
      registerBonus: Number.isInteger(regVal) && regVal >= 0 ? regVal : 100,
      dailyLoginEnabled: dailyOn,
      dailyLoginPoints: Number.isInteger(dailyVal) && dailyVal >= 0 ? dailyVal : 5
    };
    var detail = '注册赠送：' + (regOn ? '开启 ' + st.pointRules.registerBonus + ' 积分' : '关闭') + '；每日登录赠送：' + (dailyOn ? '开启 ' + st.pointRules.dailyLoginPoints + ' 积分' : '关闭');
    commit('修改积分规则', 'point_rule', 'pointRules', detail);
    toast('积分规则已保存');
    render();
  }

  function submitAnnForm(form) {
    var annOn = document.getElementById('swAnnEnabled').getAttribute('aria-pressed') === 'true';
    var text = form.annText.value.trim();
    if (annOn && !text) { toast('开启前台公告时，请填写公告文案', 'error'); return; }
    if (text.length > 120) { toast('公告文案最多 120 个字符', 'error'); return; }
    st.settings = st.settings || {};
    st.settings.announcementEnabled = annOn;
    st.settings.announcement = text;
    commit('修改前台公告', 'settings', 'announcement', annOn ? '开启公告：' + text : '关闭前台公告');
    toast('前台公告已保存');
    render();
  }

  /* ============================================================
     Invocations
     ============================================================ */
  function filteredInvocations() {
    var q = ui.invSearch.trim().toLowerCase();
    return allInvocations().filter(function (x) {
      var r = x.rec;
      if (ui.invStatus && r.status !== ui.invStatus) return false;
      var snap = r.itemSnapshot || {};
      if (ui.invFormat && snap.renderType !== ui.invFormat) return false;
      if (q) {
        var hay = [r.id, snap.name || '', x.user.name, x.user.email, snap.slug || '', (r.inputs && JSON.stringify(r.inputs)) || ''].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function pageInvocations() {
    var list = filteredInvocations();
    var rows = list.length ? list.map(function (x) {
      var r = x.rec;
      var snap = r.itemSnapshot || {};
      var meta = invStatusMeta(r.status);
      var fmt = snap.renderType === 'html' ? 'HTML 看板' : 'Markdown 报告';
      return '<tr>' +
        '<td class="small nowrap"><code style="font-size:12px;color:var(--ink-2);background:#f4f6fa;padding:2px 6px;border-radius:6px">' + esc(r.id) + '</code></td>' +
        '<td class="small"><div class="cell-title"><b style="max-width:140px">' + esc(x.user.name) + '</b><span style="max-width:160px">' + esc(x.user.email) + '</span></div></td>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + esc(snap.color || 'blue') + '">' + ic(snap.icon || 'sparkles', 17) + '</span><div class="cell-title"><b style="max-width:170px">' + esc(snap.name || '智能体调用') + '</b><span>' + fmt + '</span></div></div></td>' +
        '<td><span class="badge-soft ' + meta.cls + '">' + meta.label + '</span></td>' +
        '<td class="small nowrap">' + esc(invCost(r)) + '</td>' +
        '<td class="small nowrap muted">' + esc(durationText(r)) + '</td>' +
        '<td class="small nowrap muted">' + esc(r.createdAt) + '</td>' +
        '<td class="nowrap"><div class="adm-actions"><button type="button" class="adm-act-btn" data-action="view-invocation" data-id="' + esc(r.id) + '">' + ic('eye', 13) + ' 详情</button></div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="8"><div class="adm-empty"><div class="adm-empty-ico">' + ic('history', 22) + '</div><h3>没有符合条件的调用记录</h3><p>调整筛选条件，或等待前台用户发起新的调用。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>调用记录</h1><p>查看平台内全部用户的 AI 智能体调用明细，包括输入参数、输出格式、计费与失败退回情况。</p></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_invSearch" data-adm-search="invSearch" type="text" placeholder="搜索调用编号、用户、智能体…" value="' + esc(ui.invSearch) + '"></div>' +
        '<select class="adm-select" data-adm-filter="invStatus" aria-label="按状态筛选">' + optionsHtml([{ v: '', l: '全部状态' }, { v: 'success', l: '已完成' }, { v: 'failed', l: '调用失败' }, { v: 'running', l: '生成中' }], ui.invStatus) + '</select>' +
        '<select class="adm-select" data-adm-filter="invFormat" aria-label="按输出格式筛选">' + optionsHtml([{ v: '', l: '全部格式' }, { v: 'markdown', l: 'Markdown 报告' }, { v: 'html', l: 'HTML 看板' }], ui.invFormat) + '</select>' +
        '<span class="adm-toolbar-count">共 <b>' + allInvocations().length + '</b> 条记录，当前显示 <b>' + list.length + '</b> 条</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table" style="min-width:1020px"><thead><tr>' +
        '<th>调用编号</th><th>用户</th><th>AI 智能体</th><th>状态</th><th>计费</th><th>耗时</th><th>调用时间</th><th style="text-align:right">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function invocationModalHtml() {
    var m = ui.modal;
    var found = findInvocation(m.recordId);
    if (!found) return '';
    var r = found.rec, u = found.user, snap = r.itemSnapshot || {};
    var meta = invStatusMeta(r.status);
    var fmt = snap.renderType === 'html' ? 'HTML 看板' : 'Markdown 报告';
    return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="调用详情">' +
      '<div class="modal-head"><div><div class="modal-title">调用详情 · ' + esc(r.id) + '</div><div class="modal-sub">' + esc(snap.name || '智能体调用') + ' · ' + esc(u.name) + '（' + esc(u.email) + '）</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
      '<div class="adm-form-grid">' +
        '<div><div class="adm-kv">' +
          '<dt>调用编号</dt><dd>' + esc(r.id) + '</dd>' +
          '<dt>调用用户</dt><dd>' + esc(u.name) + ' · ' + esc(u.email) + '</dd>' +
          '<dt>智能体名称</dt><dd>' + esc(snap.name || '—') + '（' + esc(r.itemId) + '）</dd>' +
          '<dt>输出格式</dt><dd>' + fmt + '</dd>' +
          '<dt>随机请求号</dt><dd style="font-family:monospace;font-size:12px">' + esc(r.clientRequestId || '—') + '</dd>' +
          '<dt>创建时间</dt><dd>' + esc(r.createdAt || '—') + '</dd>' +
          '<dt>完成时间</dt><dd>' + esc(r.finishedAt || '—') + '</dd>' +
        '</div></div>' +
        '<div><div class="adm-kv">' +
          '<dt>调用状态</dt><dd><span class="badge-soft ' + meta.cls + '">' + meta.label + '</span></dd>' +
          '<dt>计费结果</dt><dd>' + esc(invCost(r)) + '</dd>' +
          '<dt>消耗积分</dt><dd>' + esc(r.pointsCost || 0) + ' 积分</dd>' +
          '<dt>退回积分</dt><dd>' + esc(r.pointsRefunded || 0) + ' 积分</dd>' +
          '<dt>调用耗时</dt><dd>' + esc(durationText(r)) + '</dd>' +
          '<dt>错误码</dt><dd>' + esc(r.errorCode || '—') + '</dd>' +
          '<dt>错误信息</dt><dd>' + esc(r.errorMessage || '—') + '</dd>' +
        '</div></div>' +
        '<div class="span-2"><div class="adm-kv"><dt>输入参数</dt><dd><div class="adm-pre">' + esc(JSON.stringify(r.inputs || {}, null, 2)) + '</div></dd></div></div>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-dark" type="button" data-action="close-modal">关闭</button></div>' +
    '</div></div>';
  }

  /* ============================================================
     Audit logs
     ============================================================ */
  function logBadgeCls(action) {
    if (/上架|启用|新增|注册/.test(action)) return 'green';
    if (/下架|停用|禁用/.test(action)) return 'red';
    if (/调整|修改|编辑|更新/.test(action)) return 'blue';
    return '';
  }
  function pageLogs() {
    var q = ui.logSearch.trim().toLowerCase();
    var list = (st.auditLogs || []).filter(function (l) {
      if (!q) return true;
      return [l.action, l.adminName, l.detail, l.targetType, l.targetId, l.ip].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var rows = list.length ? list.map(function (l) {
      return '<tr>' +
        '<td class="small nowrap muted">' + esc(l.createdAt) + '</td>' +
        '<td class="small nowrap">' + esc(l.adminName) + '</td>' +
        '<td><span class="badge-soft ' + logBadgeCls(l.action) + '">' + esc(l.action) + '</span></td>' +
        '<td class="small nowrap muted">' + esc(l.targetType) + ' / ' + esc(l.targetId) + '</td>' +
        '<td class="small">' + esc(l.detail) + '</td>' +
        '<td class="small nowrap muted">' + esc(l.ip || '—') + '</td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty-ico">' + ic('shieldCheck', 22) + '</div><h3>没有符合条件的审计日志</h3><p>试试更换搜索关键词。</p></div></td></tr>';

    return '<div class="adm-page-head"><div><h1>审计日志</h1><p>记录后台管理员的关键操作，包括 AI 工具上下架、资源导航与资讯课程维护、分类启停、积分规则变更与用户积分调整，便于追溯与复盘。</p></div></div>' +
      '<div class="adm-toolbar">' +
        '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_logSearch" data-adm-search="logSearch" type="text" placeholder="搜索操作、管理员、详情…" value="' + esc(ui.logSearch) + '"></div>' +
        '<span class="adm-toolbar-count">共 <b>' + (st.auditLogs || []).length + '</b> 条日志，当前显示 <b>' + list.length + '</b> 条</span>' +
      '</div>' +
      '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table" style="min-width:900px"><thead><tr>' +
        '<th>时间</th><th>管理员</th><th>操作</th><th>对象</th><th>详情</th><th>IP</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  /* ============================================================
     Login
  ============================================================ */
  function renderLogin() {
    document.title = '登录 · EZTRAVIA 管理后台';
    var errHtml = ui.loginError ? '<div class="form-alert" style="margin-bottom:14px">' + ic('info', 15) + '<span>' + esc(ui.loginError) + '</span></div>' : '';
    document.getElementById('adminApp').innerHTML = '<div class="adm-login"><div class="adm-login-card">' +
      '<div class="logo"><span class="logo-mark">' + ic('compass', 20) + '</span><span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span></div>' +
      '<h1>运营管理后台</h1>' +
      '<p class="sub">管理分类、AI 工具、资源导航、资讯课程、用户积分与平台规则。演示环境数据仅保存在当前浏览器。</p>' +
      errHtml +
      '<form id="adminLoginForm" class="auth-form" novalidate>' +
        '<div class="field"><label class="field-label" for="adminLoginUser">管理员账号</label><input class="input" id="adminLoginUser" name="username" type="text" value="' + esc(ui.loginUser) + '" autocomplete="username" placeholder="admin"></div>' +
        '<div class="field"><label class="field-label" for="adminLoginPass">密码</label><input class="input" id="adminLoginPass" name="password" type="password" value="' + esc(ui.loginPass) + '" autocomplete="current-password" placeholder="演示密码：admin2026"></div>' +
        '<button type="submit" class="btn btn-primary btn-block">' + ic('arrow-right', 16) + ' 登录后台</button>' +
      '</form>' +
      '<div class="auth-divider">或使用演示管理员</div>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="admin-demo-login">' + ic('sparkles', 16) + ' 一键登录演示管理员</button>' +
      '<div class="login-foot">演示账号：admin / admin2026<br><a href="index.html">返回客户端首页</a></div>' +
    '</div></div>';
    var overlay = document.getElementById('adminOverlay');
    if (overlay) overlay.innerHTML = '';
    document.body.style.overflow = '';
  }

  function doAdminLogin(username, password) {
    var admin = st.admin || {};
    var expectUser = admin.username || 'admin';
    if (username !== expectUser || password !== ADMIN_DEMO_PASSWORD) {
      ui.loginError = '账号或密码不正确。演示账号：' + expectUser + ' / ' + ADMIN_DEMO_PASSWORD;
      ui.loginUser = username; ui.loginPass = password;
      renderLogin();
      return;
    }
    st.admin.loggedIn = true;
    ui.loginError = ''; ui.loginPass = '';
    commit('登录后台', 'session', 'admin', '管理员登录成功');
    toast('欢迎回来，' + (st.admin.name || '管理员'));
    navigate('/dashboard');
  }

  /* ============================================================
     Overlay
  ============================================================ */
  function modalHtml() {
    var m = ui.modal;
    if (!m) return '';
    if (m.type === 'form') return formModalHtml();
    if (m.type === 'confirm') return confirmModalHtml();
    if (m.type === 'item') return itemModalHtml();
    if (m.type === 'content') return contentModalHtml();
    if (m.type === 'course') return courseModalHtml();
    if (m.type === 'nav') return navModalHtml();
    if (m.type === 'category') return categoryModalHtml();
    if (m.type === 'adjust') return adjustModalHtml();
    if (m.type === 'invocation') return invocationModalHtml();
    if (m.type === 'reset') {
      return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="重置演示数据">' +
        '<div class="modal-head"><div><div class="modal-title">重置演示数据</div><div class="modal-sub">此操作会清空当前浏览器内的所有原型数据。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        '<div class="confirm-box"><span class="confirm-ico" style="background:var(--danger-soft);color:var(--danger)">' + ic('refresh', 20) + '</span><div class="confirm-body"><b>恢复到初始演示状态？</b><p>前台与后台共享同一份本地数据：已注册的用户、积分流水、调用记录、分类、AI 工具、资源导航、资讯文章、公开课程修改、积分规则和审计日志都会恢复到初始状态。此操作不可撤销。</p></div></div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-danger" type="button" data-action="confirm-reset">确认重置</button></div>' +
      '</div></div>';
    }
    return '';
  }
  function renderOverlay() {
    var root = document.getElementById('adminOverlay');
    if (!root) return;
    var prevModal = root.querySelector('.modal');
    var prevScroll = prevModal ? prevModal.scrollTop : 0;
    var html = ui.modal ? modalHtml() : '';
    root.innerHTML = html;
    document.body.style.overflow = html ? 'hidden' : '';
    var nextModal = root.querySelector('.modal');
    if (nextModal && prevScroll) nextModal.scrollTop = prevScroll;
  }
  function closeModal() {
    ui.modal = null;
    renderOverlay();
  }

  /* ============================================================
     Category modal
  ============================================================ */
  function defaultCategoryDraft() {
    return { id: '', name: '', en: '', slug: '', icon: 'layers', color: 'blue', desc: '', sort: st.categories.length + 1, status: 'enabled' };
  }
  function openCategoryModal(cat) {
    var isNew = !cat;
    ui.modal = { type: 'category', mode: isNew ? 'new' : 'edit', draft: isNew ? defaultCategoryDraft() : clone(cat), error: '' };
    renderOverlay();
  }
  function categoryModalHtml() {
    var m = ui.modal;
    var d = m.draft;
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="' + (m.mode === 'new' ? '新增分类' : '编辑分类') + '">' +
      '<form id="categoryForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + (m.mode === 'new' ? '新增分类' : '编辑分类') + '</div><div class="modal-sub">分类会作为前台首页的场景入口与目录筛选项展示。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' +
          '<div class="field"><label class="field-label" for="catName">分类名称<span class="req">*</span></label><input class="input" id="catName" name="name" type="text" maxlength="20" value="' + esc(d.name) + '" placeholder="例如：市场洞察"></div>' +
          '<div class="field"><label class="field-label" for="catEn">英文名<span class="req">*</span></label><input class="input" id="catEn" name="en" type="text" maxlength="40" value="' + esc(d.en) + '" placeholder="例如：Market Intelligence"></div>' +
          '<div class="field"><label class="field-label" for="catSlug">Slug（分类标识）<span class="req">*</span></label><input class="input" id="catSlug" name="slug" type="text" value="' + esc(d.slug) + '" placeholder="小写字母、数字与短横线"></div>' +
          '<div class="field"><label class="field-label" for="catSort">排序（越小越靠前）</label><input class="input" id="catSort" name="sort" type="number" min="0" step="1" value="' + esc(d.sort) + '"></div>' +
          '<div class="field"><label class="field-label" for="catIcon">图标</label><select class="select" id="catIcon" name="icon">' + iconOptions(d.icon, CATEGORY_ICONS) + '</select></div>' +
          '<div class="field"><label class="field-label" for="catColor">主题色</label><select class="select" id="catColor" name="color">' + optionsHtml(COLORS, d.color) + '</select></div>' +
          '<div class="field"><label class="field-label" for="catStatus">前台状态</label><select class="select" id="catStatus" name="status">' + optionsHtml([{ v: 'enabled', l: '启用' }, { v: 'disabled', l: '停用（前台隐藏）' }], d.status) + '</select></div>' +
          '<div class="field span-2"><label class="field-label" for="catDesc">场景描述</label><textarea class="textarea" id="catDesc" name="desc" rows="3" placeholder="一句话说明这个场景解决什么问题">' + esc(d.desc) + '</textarea></div>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + (m.mode === 'new' ? '创建分类' : '保存修改') + '</button></div>' +
      '</form>' +
    '</div></div>';
  }
  function submitCategoryForm(form) {
    var m = ui.modal;
    var d = m.draft;
    d.name = form.name.value.trim();
    d.en = form.en.value.trim();
    d.slug = form.slug.value.trim().toLowerCase();
    d.sort = form.sort.value;
    d.icon = form.icon.value;
    d.color = form.color.value;
    d.status = form.status.value;
    d.desc = form.desc.value.trim();
    function fail(msg) { m.error = msg; renderOverlay(); toast(msg, 'error'); }
    if (!d.name) return fail('请填写分类名称。');
    if (!d.en) return fail('请填写分类英文名。');
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(d.slug)) return fail('Slug 需为 2–31 位小写字母、数字或短横线，且以字母或数字开头。');
    if (st.categories.some(function (c) { return (c.slug === d.slug || c.id === d.slug) && c.id !== d.id; })) return fail('该 Slug 已被其他分类使用，请更换。');
    var sort = Number(d.sort);
    if (!Number.isInteger(sort) || sort < 0) return fail('排序需为不小于 0 的整数。');
    if (!window.EZ_ICONS || !window.EZ_ICONS[d.icon]) return fail('请选择有效的分类图标。');
    if (COLORS.indexOf(d.color) === -1) return fail('请选择有效的主题色。');
    if (d.status !== 'enabled' && d.status !== 'disabled') return fail('分类状态不合法。');
    var payload = { name: d.name, en: d.en, slug: d.slug, icon: d.icon, color: d.color, desc: d.desc, sort: sort, status: d.status };
    if (m.mode === 'new') {
      var newCat = Object.assign({ id: d.slug }, payload);
      st.categories.push(newCat);
      commit('新增分类', 'category', newCat.id, '新增分类「' + newCat.name + '」（' + newCat.slug + '）');
      toast('分类已创建');
    } else {
      var existing = catById(d.id);
      if (!existing) return fail('分类不存在。');
      if (existing.id !== d.slug) return fail('分类 Slug 创建后不可修改（避免已有前后台链接失效）。');
      Object.assign(existing, payload);
      commit('编辑分类', 'category', existing.id, '编辑分类「' + existing.name + '」');
      toast('分类已保存');
    }
    ui.modal = null;
    render();
  }

  /* ============================================================
     Shared console helpers
  ============================================================ */
  function pageHead(title, desc, actions) {
    return '<div class="adm-page-head"><div><h1>' + esc(title) + '</h1><p>' + desc + '</p></div>' +
      (actions ? '<div class="adm-page-actions">' + actions + '</div>' : '') + '</div>';
  }
  function searchBox(key, placeholder) {
    return '<div class="adm-search">' + ic('search', 16) + '<input class="adm-input" id="search_' + key + '" data-adm-search="' + key + '" type="text" placeholder="' + esc(placeholder) + '" value="' + esc(ui[key] || '') + '"></div>';
  }
  function filterSelect(key, opts, aria) {
    return '<select class="adm-select" data-adm-filter="' + key + '" aria-label="' + esc(aria) + '">' + optionsHtml(opts, ui[key]) + '</select>';
  }
  function toolbar(parts, countHtml) {
    return '<div class="adm-toolbar">' + parts.filter(Boolean).join('') + '<span class="adm-toolbar-count">' + countHtml + '</span></div>';
  }
  function table(cols, rowsHtml, minWidth) {
    return '<div class="adm-table-wrap"><div class="adm-table-scroll"><table class="adm-table"' + (minWidth ? ' style="min-width:' + minWidth + 'px"' : '') + '><thead><tr>' +
      cols.map(function (c) { return '<th' + (c.num ? ' class="num"' : '') + (c.right ? ' style="text-align:right"' : '') + '>' + esc(c.t) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
  }
  function emptyRow(cols, iconName, title, tip) {
    return '<tr><td colspan="' + cols + '"><div class="adm-empty"><div class="adm-empty-ico">' + ic(iconName, 22) + '</div><h3>' + esc(title) + '</h3><p>' + esc(tip) + '</p></div></td></tr>';
  }
  function actBtn(action, id, label, iconName, cls) {
    return '<button type="button" class="adm-act-btn ' + (cls || '') + '" data-action="' + action + '" data-id="' + esc(id) + '">' + (iconName ? ic(iconName, 13) : '') + ' ' + esc(label) + '</button>';
  }
  function statusSwitch(action, id, on, label) {
    return '<button type="button" class="switch' + (on ? ' on' : '') + '" data-action="' + action + '" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="启用或停用 ' + esc(label) + '"></button>';
  }
  function statusBadge(on, onText, offText) {
    return '<span class="badge-soft ' + (on ? 'green' : 'red') + '">' + (on ? onText : offText) + '</span>';
  }
  function codeChip(text) {
    return '<code class="adm-code">' + esc(text) + '</code>';
  }
  function flattenTreeRows(list, rows, parentId, depth, keep, openAll, out) {
    out = out || [];
    rows.filter(function (r) { return String(r.parentId || '0') === String(parentId); })
      .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0) || String(a.id).localeCompare(String(b.id)); })
      .forEach(function (r) {
        if (keep && !keep[r.id]) return;
        out.push({ row: r, depth: depth });
        var hasChild = rows.some(function (c) { return String(c.parentId || '0') === String(r.id); });
        if (hasChild && (openAll || nodeOpen(list, r))) {
          flattenTreeRows(list, rows, r.id, depth + 1, keep, openAll, out);
        }
      });
    return out;
  }
  function nodeOpen(list, node) {
    var k = list + ':' + node.id;
    if (ui.treeOpen[k] !== undefined) return ui.treeOpen[k];
    return list === 'menus' ? node.type === 'dir' : true;
  }
  function keepTreeByKeyword(rows, q, extraKeys) {
    if (!q) return null;
    var keep = {};
    rows.forEach(function (r) {
      var hay = [r.name].concat(extraKeys || []).map(function (k) { return String(r[k] || ''); }).join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return;
      keep[r.id] = true;
      var pid = String(r.parentId || '0');
      var guard = 0;
      while (pid !== '0' && guard < 12) {
        var p = rows.find(function (x) { return x.id === pid; });
        if (!p) break;
        keep[p.id] = true;
        pid = String(p.parentId || '0');
        guard++;
      }
    });
    return keep;
  }
  function treeOptions(rows, rootLabel) {
    var out = [];
    function walk(parentId, depth) {
      rows.filter(function (r) { return String(r.parentId || '0') === parentId; })
        .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); })
        .forEach(function (r) {
          out.push({ v: r.id, l: new Array(depth + 1).join('　') + r.name });
          walk(r.id, depth + 1);
        });
    }
    if (rootLabel) out.push({ v: '0', l: rootLabel });
    walk('0', 1);
    return out;
  }
  function treeNodes(rows, rootLabel) {
    var nodes = [];
    function walk(parentId, depth) {
      rows.filter(function (r) { return String(r.parentId || '0') === parentId; })
        .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); })
        .forEach(function (r) {
          nodes.push({ v: r.id, l: r.name, depth: depth, parent: parentId });
          walk(r.id, depth + 1);
        });
    }
    if (rootLabel) nodes.push({ v: '0', l: rootLabel, depth: 0, parent: '' });
    walk('0', 1);
    return nodes;
  }
  function collectDescendantIds(rows, id) {
    var out = [];
    function walk(parentId) {
      rows.forEach(function (r) {
        if (String(r.parentId || '0') === String(parentId)) { out.push(r.id); walk(r.id); }
      });
    }
    walk(id);
    return out;
  }
  function treeDescendants(nodes, id) {
    var out = [];
    nodes.forEach(function (n) {
      if (String(n.parent) === String(id)) { out.push(n.v); out = out.concat(treeDescendants(nodes, n.v)); }
    });
    return out;
  }
  function treeParentOf(nodes, id) {
    var n = nodes.find(function (x) { return String(x.v) === String(id); });
    return n ? n.parent : null;
  }
  function resolveMenuIds(ids) {
    if (!ids || ids.indexOf('ALL') >= 0) return (st.menus || []).map(function (m) { return m.id; });
    return ids;
  }
  function menuCountText(ids) {
    if (!ids) return '0 项';
    if (ids.indexOf('ALL') >= 0) return '全部 ' + (st.menus || []).length + ' 项';
    return ids.length + ' 项';
  }
  function expandMenuSelection(ids) {
    if (ids && ids.indexOf('ALL') >= 0) return (st.menus || []).map(function (m) { return m.id; });
    return (ids || []).slice();
  }
  function collapseMenuSelection(sel) {
    var all = (st.menus || []).map(function (m) { return m.id; });
    var picked = (sel || []).filter(function (x) { return x !== 'ALL'; });
    return picked.length >= all.length ? ['ALL'] : picked;
  }

  /* ============================================================
     Generic entity form modal (RuoYi-style add / edit)
  ============================================================ */
  function openFormModal(cfg) {
    ui.modal = {
      type: 'form', list: cfg.list, id: cfg.id || '', title: cfg.title, sub: cfg.sub || '',
      fields: cfg.fields, draft: cfg.draft, error: '', wide: !!cfg.wide,
      validate: cfg.validate, onSubmit: cfg.onSubmit, okText: cfg.okText || (cfg.id ? '保存修改' : '确认新增')
    };
    renderOverlay();
  }
  function openConfirm(cfg) {
    ui.modal = {
      type: 'confirm', title: cfg.title, sub: cfg.sub || '', body: cfg.body, tip: cfg.tip || '',
      okText: cfg.okText || '确认', danger: cfg.danger !== false, iconName: cfg.icon || 'info', onOk: cfg.onOk
    };
    renderOverlay();
  }
  function syncFormDom() {
    var m = ui.modal;
    if (!m || m.type !== 'form') return;
    var root = document.getElementById('genericForm');
    if (!root) return;
    m.fields.forEach(function (f) {
      if (['switch', 'checks', 'tree', 'static', 'checkbox'].indexOf(f.type) >= 0) return;
      var el = root.querySelector('[data-gf="' + f.key + '"]');
      if (el) m.draft[f.key] = el.value;
    });
  }
  function fieldVisible(f) {
    var m = ui.modal;
    return !f.when || f.when(m.draft);
  }
  function fieldOptions(f) {
    return typeof f.options === 'function' ? f.options(m_draft()) : f.options;
  }
  function m_draft() { return ui.modal && ui.modal.draft ? ui.modal.draft : {}; }
  function fieldHtml(f) {
    var d = ui.modal.draft;
    var v = d[f.key];
    var span = f.span === 1 ? '' : (f.span === 2 ? ' span-2' : (f.type === 'textarea' || f.type === 'tree' || f.type === 'checks' ? ' span-2' : ''));
    var req = f.required ? '<span class="req">*</span>' : '';
    var hint = f.hint ? '<div class="adm-hint" style="margin-top:5px">' + esc(f.hint) + '</div>' : '';
    var head = '<label class="field-label" for="gf_' + f.key + '">' + esc(f.label) + req + '</label>';
    var body = '';
    if (f.type === 'static') {
      var sv = v === undefined ? f.value : v;
      body = '<div class="gf-static">' + (f.html ? f.html : esc(sv === undefined || sv === '' ? '—' : sv)) + '</div>';
      head = '<label class="field-label">' + esc(f.label) + '</label>';
    } else if (f.type === 'number') {
      body = '<input class="input" id="gf_' + f.key + '" data-gf="' + f.key + '" type="number" min="' + (f.min !== undefined ? f.min : '') + '" max="' + (f.max !== undefined ? f.max : '') + '" step="' + (f.step || 1) + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '">';
    } else if (f.type === 'date') {
      body = '<input class="input" id="gf_' + f.key + '" data-gf="' + f.key + '" type="date" value="' + esc(v || '') + '">';
    } else if (f.type === 'textarea') {
      body = '<textarea class="textarea" id="gf_' + f.key + '" data-gf="' + f.key + '" rows="' + (f.rows || 3) + '" maxlength="' + (f.maxlength || 120) + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(v || '') + '</textarea>';
    } else if (f.type === 'select') {
      body = '<select class="select" id="gf_' + f.key + '" data-gf="' + f.key + '" data-gchange="' + (f.depends ? '1' : '') + '">' + optionsHtml(fieldOptions(f), v) + '</select>';
    } else if (f.type === 'switch') {
      var on = !!v;
      body = '<div class="gf-switch-row"><button type="button" class="switch' + (on ? ' on' : '') + '" data-action="form-switch" data-key="' + f.key + '" aria-pressed="' + on + '" aria-label="' + esc(f.label) + '"></button><span class="gf-switch-text">' + (on ? (f.onText || '开启') : (f.offText || '关闭')) + '</span></div>';
      head = '';
    } else if (f.type === 'checks' || f.type === 'tree') {
      var nodes = fieldOptions(f) || [];
      var selected = d[f.key] || [];
      body = '<div class="gf-checks' + (f.type === 'tree' ? ' gf-tree' : '') + '">' + nodes.map(function (n) {
        var checked = selected.indexOf(n.v) >= 0;
        return '<label class="check-row' + (n.depth ? ' depth-' + n.depth : '') + '"><input type="checkbox" data-gcheck="' + f.key + '" value="' + esc(n.v) + '"' + (checked ? ' checked' : '') + '><span>' + esc(n.l) + '</span>' + (n.note ? '<em>' + esc(n.note) + '</em>' : '') + '</label>';
      }).join('') + '</div>' +
        (f.type === 'tree' ? '<div class="gf-check-ops"><button type="button" class="adm-act-btn" data-action="form-check-all" data-key="' + f.key + '">全选</button><button type="button" class="adm-act-btn" data-action="form-check-none" data-key="' + f.key + '">清空</button><span class="adm-hint">已选 <b>' + selected.length + '</b> / ' + nodes.length + '</span></div>' : '');
      head = '<label class="field-label">' + esc(f.label) + req + '</label>';
    } else {
      body = '<input class="input" id="gf_' + f.key + '" data-gf="' + f.key + '" type="text" maxlength="' + (f.maxlength || 60) + '" value="' + esc(v === undefined ? '' : v) + '" placeholder="' + esc(f.placeholder || '') + '">';
    }
    return '<div class="field' + span + '">' + head + body + hint + '</div>';
  }
  function formModalHtml() {
    var m = ui.modal;
    var fields = m.fields.filter(fieldVisible);
    var errorHtml = m.error ? '<div class="adm-callout warn" style="margin-bottom:14px">' + ic('info', 15) + '<div>' + esc(m.error) + '</div></div>' : '';
    return '<div class="modal-backdrop"><div class="modal' + (m.wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(m.title) + '">' +
      '<form id="genericForm" novalidate>' +
        '<div class="modal-head"><div><div class="modal-title">' + esc(m.title) + '</div>' + (m.sub ? '<div class="modal-sub">' + esc(m.sub) + '</div>' : '') + '</div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        errorHtml +
        '<div class="adm-form-grid">' + fields.map(fieldHtml).join('') + '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' ' + esc(m.okText) + '</button></div>' +
      '</form>' +
    '</div></div>';
  }
  function confirmModalHtml() {
    var m = ui.modal;
    return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(m.title) + '">' +
      '<div class="modal-head"><div><div class="modal-title">' + esc(m.title) + '</div>' + (m.sub ? '<div class="modal-sub">' + esc(m.sub) + '</div>' : '') + '</div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
      '<div class="confirm-box"><span class="confirm-ico" style="background:' + (m.danger ? 'var(--danger-soft);color:var(--danger)' : 'var(--brand-softer);color:var(--brand)') + '">' + ic(m.iconName, 20) + '</span><div class="confirm-body"><b>' + esc(m.body) + '</b><p>' + esc(m.tip || '该操作会写入审计日志，可在此追溯。') + '</p></div></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn ' + (m.danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-action="confirm-ok">' + esc(m.okText) + '</button></div>' +
    '</div></div>';
  }
  function submitFormModal() {
    var m = ui.modal;
    syncFormDom();
    var d = m.draft;
    var err = '';
    m.fields.forEach(function (f) {
      if (err || !fieldVisible(f)) return;
      if (!f.required || f.type === 'switch' || f.type === 'static') return;
      if (f.type === 'checks' || f.type === 'tree') { if (!(d[f.key] || []).length) err = '请至少选择一项' + f.label + '。'; return; }
      if (!String(d[f.key] === undefined ? '' : d[f.key]).trim()) err = '请填写' + f.label + '。';
    });
    if (!err && m.validate) err = m.validate(d) || '';
    if (err) { m.error = err; renderOverlay(); toast(err, 'error'); return; }
    m.onSubmit(d, m);
  }
  function saveEntity(list, draft, id, prefix) {
    var arr = st[list] = st[list] || [];
    if (id) {
      var row = arr.find(function (x) { return x.id === id; });
      if (row) Object.assign(row, draft);
      return row;
    }
    var created = Object.assign({ id: EZ.uid(prefix) }, draft);
    arr.push(created);
    return created;
  }
  function removeEntity(list, id) {
    var arr = st[list] || [];
    var idx = arr.findIndex(function (x) { return x.id === id; });
    if (idx < 0) return null;
    return arr.splice(idx, 1)[0];
  }
  function toggleEntity(list, id, onText, offText, action, detailFn) {
    var arr = st[list] || [];
    var row = arr.find(function (x) { return x.id === id; });
    if (!row) return null;
    var on = row.status !== 'enabled';
    row.status = on ? 'enabled' : 'disabled';
    commit(action, list, row.id, (detailFn ? detailFn(row) : row.name + ' ' + (on ? onText : offText)));
    toast(row.name + '已' + (on ? onText : offText));
    render();
    return row;
  }

  /* ============================================================
     System: departments
  ============================================================ */
  function pageDepts() {
    var rows = st.depts || [];
    var q = ui.deptSearch.trim().toLowerCase();
    var keep = keepTreeByKeyword(rows, q, ['code', 'leader']);
    var flat = flattenTreeRows('depts', rows, '0', 0, keep, !!q, []);
    var body = flat.length ? flat.map(function (x) {
      var d = x.row;
      var enabled = d.status === 'enabled';
      var child = deptChildCount(d.id);
      return '<tr>' +
        '<td><div class="tree-cell" style="padding-left:' + (x.depth * 22) + 'px">' +
          (child ? '<button type="button" class="tree-toggle" data-action="tree-toggle" data-list="depts" data-id="' + esc(d.id) + '" aria-label="展开或折叠">' + ic(nodeOpen('depts', d) ? 'chevron-down' : 'chevron-right', 14) + '</button>' : '<span class="tree-toggle is-leaf">' + ic('chevron-right', 14) + '</span>') +
          '<span class="cell-ico cat-blue">' + ic('layers', 16) + '</span>' +
          '<div class="cell-title"><b>' + esc(d.name) + '</b><span>' + esc(d.code) + ' · ' + (x.depth === 0 ? '顶级部门' : deptPath(String(d.parentId))) + '</span></div>' +
        '</div></td>' +
        '<td class="small">' + esc(d.leader || '—') + '</td>' +
        '<td class="small nowrap muted">' + esc(d.phone || '—') + '</td>' +
        '<td class="num">' + usersOfDept(d.id).length + ' 人<span class="muted"> · ' + child + ' 个子部门</span></td>' +
        '<td class="num">' + esc(d.orderNum) + '</td>' +
        '<td>' + statusSwitch('toggle-dept', d.id, enabled, d.name) + '</td>' +
        '<td>' + statusBadge(enabled, '正常', '停用') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('new-dept', d.id, '新增下级', 'plus') + actBtn('edit-dept', d.id, '编辑', 'pen', 'primary') + actBtn('del-dept', d.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(8, 'layers', '没有匹配的部门', '更换搜索关键词，或新增一个部门。');

    return pageHead('组织架构', '维护部门层级、负责人与启用状态，角色数据范围与用户归属均引用此树。',
        '<button class="btn btn-ghost btn-sm" type="button" data-action="expand-depts">' + ic('chevron-down', 14) + ' 展开全部</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="collapse-depts">' + ic('chevron-right', 14) + ' 折叠全部</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-dept" data-id="0">' + ic('plus', 15) + ' 新增部门</button>') +
      toolbar([searchBox('deptSearch', '搜索部门名称、编码或负责人…')], '共 <b>' + rows.length + '</b> 个部门，当前显示 <b>' + flat.length + '</b> 个') +
      table([{ t: '部门名称' }, { t: '负责人' }, { t: '联系电话' }, { t: '人员 / 子部门', num: 1 }, { t: '排序', num: 1 }, { t: '启用' }, { t: '状态' }, { t: '操作', right: 1 }], body, 1080);
  }

  function openDeptModal(dept, parentId) {
    var pool = (st.depts || []).filter(function (r) { return !dept || r.id !== dept.id; });
    var draft = dept ? {
      parentId: String(dept.parentId || '0'), name: dept.name, code: dept.code, leader: dept.leader,
      phone: dept.phone, orderNum: dept.orderNum, enabled: dept.status === 'enabled', remark: dept.remark || ''
    } : { parentId: String(parentId || '0'), name: '', code: '', leader: '', phone: '', orderNum: (st.depts || []).length + 1, enabled: true, remark: '' };
    openFormModal({
      list: 'depts', id: dept ? dept.id : '', wide: true,
      title: dept ? '编辑部门' : '新增部门', sub: '停用部门后，其下后台账号仅可保留只读能力（演示口径）。',
      draft: draft,
      fields: [
        { key: 'parentId', label: '上级部门', type: 'select', options: treeOptions(pool, '顶级部门') },
        { key: 'name', label: '部门名称', required: true, maxlength: 20, placeholder: '例如：产品运营部' },
        { key: 'code', label: '部门编码', required: true, maxlength: 24, placeholder: '例如：EZ-OPS' },
        { key: 'leader', label: '负责人', required: true, maxlength: 20 },
        { key: 'phone', label: '联系电话', maxlength: 24 },
        { key: 'orderNum', label: '显示顺序', type: 'number', min: 0, max: 999, required: true },
        { key: 'enabled', label: '部门状态', type: 'switch', onText: '正常', offText: '停用' },
        { key: 'remark', label: '备注', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[A-Za-z0-9_-]{2,24}$/.test(String(d.code))) return '部门编码需为 2–24 位字母、数字、下划线或短横线。';
        if ((st.depts || []).some(function (x) { return x.code === d.code && x.id !== (dept && dept.id); })) return '部门编码已存在。';
        if ((st.depts || []).some(function (x) { return x.parentId === d.parentId && x.name === d.name && x.id !== (dept && dept.id); })) return '同级部门名称不能重复。';
        if (dept && d.parentId === dept.id) return '上级部门不能是自己。';
        if (dept && collectDescendantIds(st.depts || [], dept.id).indexOf(d.parentId) >= 0) return '上级部门不能是自己的下级部门。';
        return '';
      },
      onSubmit: function (dd, m) {
        var payload = { parentId: dd.parentId, name: dd.name, code: dd.code, leader: dd.leader, phone: dd.phone, orderNum: Number(dd.orderNum) || 0, status: dd.enabled ? 'enabled' : 'disabled', remark: dd.remark };
        if (m.id) {
          saveEntity('depts', payload, m.id);
          commit('编辑部门', 'dept', m.id, '编辑部门「' + payload.name + '」');
          toast('部门已保存');
        } else {
          payload.createdAt = EZ.now();
          var created = saveEntity('depts', payload, '', 'd');
          commit('新增部门', 'dept', created.id, '新增部门「' + created.name + '」，上级：' + (deptPath(created.parentId) || '顶级'));
          toast('部门已新增');
        }
        ui.modal = null;
        render();
      }
    });
  }

  /* ============================================================
     System: roles & permissions
  ============================================================ */
  function menuTreeNodes() {
    return treeNodes(st.menus || [], null).map(function (n) {
      var row = menuById(n.v);
      return { v: n.v, l: n.l, depth: n.depth, parent: n.parent, note: row ? (row.type === 'button' ? '按钮' : row.type === 'dir' ? '目录' : row.path) : '' };
    });
  }
  function deptTreeNodes() {
    return treeNodes(st.depts || [], null).map(function (n) { return { v: n.v, l: n.l, depth: n.depth, parent: n.parent }; });
  }
  function roleFields() {
    return [
      { key: 'name', label: '角色名称', required: true, maxlength: 20 },
      { key: 'code', label: '权限字符', required: true, maxlength: 30, hint: '对应后台鉴权标识，如 ops_admin' },
      { key: 'orderNum', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
      { key: 'dataScope', label: '数据范围', type: 'select', options: DATA_SCOPES, depends: true },
      { key: 'customDeptIds', label: '自定义数据部门', type: 'tree', options: deptTreeNodes, when: function (d) { return d.dataScope === 'custom'; } },
      { key: 'menuIds', label: '菜单权限', type: 'tree', options: menuTreeNodes, cascade: true, span: 2, hint: '勾选目录自动带上下级，取消目录同时取消其下菜单与按钮' },
      { key: 'enabled', label: '角色状态', type: 'switch', onText: '正常', offText: '停用' },
      { key: 'remark', label: '备注', type: 'textarea', rows: 2, maxlength: 80 }
    ];
  }
  function roleDraft(role) {
    if (!role) return { name: '', code: '', orderNum: (st.roles || []).length + 1, dataScope: 'dept', customDeptIds: [], menuIds: [], enabled: true, remark: '' };
    return {
      name: role.name, code: role.code, orderNum: role.orderNum, dataScope: role.dataScope,
      customDeptIds: (role.customDeptIds || []).slice(), menuIds: expandMenuSelection(role.menuIds),
      enabled: role.status === 'enabled', remark: role.remark || ''
    };
  }
  function validateRole(d, role) {
    if (!/^[a-z][a-z0-9_]{2,29}$/.test(String(d.code))) return '权限字符需为 3–30 位小写字母、数字或下划线，且以字母开头。';
    if ((st.roles || []).some(function (r) { return r.code === d.code && (!role || r.id !== role.id); })) return '权限字符已被其他角色占用。';
    if (d.dataScope === 'custom' && !(d.customDeptIds || []).length) return '自定义数据权限需至少选择一个部门。';
    return '';
  }
  function submitRole(d, m, role) {
    var payload = {
      name: d.name, code: d.code, orderNum: Number(d.orderNum) || 1, dataScope: d.dataScope,
      customDeptIds: d.dataScope === 'custom' ? (d.customDeptIds || []) : [],
      menuIds: collapseMenuSelection(d.menuIds),
      status: d.enabled ? 'enabled' : 'disabled', remark: d.remark
    };
    if (role) {
      saveEntity('roles', payload, role.id);
      commit('编辑角色', 'role', role.id, '编辑角色「' + payload.name + '」，数据范围：' + dataScopeLabel(payload.dataScope) + '，菜单权限 ' + menuCountText(payload.menuIds));
      toast('角色已保存');
    } else {
      payload.builtin = false;
      payload.createdAt = EZ.now();
      var created = saveEntity('roles', payload, '', 'role');
      commit('新增角色', 'role', created.id, '新增角色「' + created.name + '」（' + created.code + '）');
      toast('角色已新增');
    }
    ui.modal = null;
    render();
  }
  function openRoleModal(role) {
    openFormModal({
      id: role ? role.id : '', wide: true, title: role ? '编辑角色' : '新增角色',
      sub: '角色决定可见菜单、按钮权限与数据范围。', draft: roleDraft(role), fields: roleFields(),
      validate: function (d) { return validateRole(d, role); },
      onSubmit: function (d, m) { submitRole(d, m, role); }
    });
  }
  function openRolePermModal(role) {
    openFormModal({
      id: role.id, wide: true, title: '分配权限 · ' + role.name, sub: '仅调整菜单权限与数据范围。',
      okText: '保存权限', draft: roleDraft(role),
      fields: roleFields().filter(function (f) { return ['dataScope', 'customDeptIds', 'menuIds'].indexOf(f.key) >= 0; }),
      onSubmit: function (d, m) {
        var payload = {
          dataScope: d.dataScope, customDeptIds: d.dataScope === 'custom' ? (d.customDeptIds || []) : [],
          menuIds: collapseMenuSelection(d.menuIds)
        };
        saveEntity('roles', payload, role.id);
        commit('分配角色权限', 'role', role.id, '角色「' + role.name + '」菜单权限 ' + menuCountText(payload.menuIds) + '，数据范围：' + dataScopeLabel(payload.dataScope));
        ui.modal = null;
        toast('权限已更新');
        render();
      }
    });
  }
  function pageRoles() {
    var q = ui.roleSearch.trim().toLowerCase();
    var all = st.roles || [];
    var list = all.filter(function (r) {
      if (ui.roleScope && r.dataScope !== ui.roleScope) return false;
      if (ui.roleStatus && r.status !== ui.roleStatus) return false;
      if (q && [r.name, r.code, r.remark].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return (a.orderNum || 0) - (b.orderNum || 0); });
    var body = list.length ? list.map(function (r) {
      var enabled = r.status === 'enabled';
      var users = usersOfRole(r.id);
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-violet">' + ic('shieldCheck', 17) + '</span><div class="cell-title"><b>' + esc(r.name) + '</b><span>' + esc(r.remark || '—') + '</span></div></div></td>' +
        '<td>' + codeChip(r.code) + '</td>' +
        '<td class="small">' + esc(dataScopeLabel(r.dataScope)) + (r.dataScope === 'custom' ? '<div class="muted small">' + esc((r.customDeptIds || []).map(function (id) { var d = deptById(id); return d ? d.name : id; }).join('、')) + '</div>' : '') + '</td>' +
        '<td class="num">' + menuCountText(r.menuIds) + '</td>' +
        '<td class="num">' + users.length + ' 人<span class="muted"> ' + esc(users.slice(0, 2).map(function (u) { return u.name; }).join('、')) + (users.length > 2 ? ' 等' : '') + '</span></td>' +
        '<td class="num">' + esc(r.orderNum) + '</td>' +
        '<td>' + statusSwitch('toggle-role', r.id, enabled, r.name) + '</td>' +
        '<td>' + statusBadge(enabled, '正常', '停用') + (r.builtin ? ' <span class="badge-soft blue">内置</span>' : '') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-role', r.id, '编辑', 'pen', 'primary') + actBtn('perm-role', r.id, '分配权限', 'shield') + (r.builtin ? '' : actBtn('del-role', r.id, '删除', 'trash', 'danger')) + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(9, 'shieldCheck', '没有符合条件的角色', '调整筛选条件，或新增一个角色。');

    return pageHead('角色权限', '角色绑定菜单权限与数据范围，用户通过角色获得后台可见能力。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-role">' + ic('plus', 15) + ' 新增角色</button>') +
      toolbar([
        searchBox('roleSearch', '搜索角色名称、权限字符…'),
        filterSelect('roleScope', [{ v: '', l: '全部数据范围' }].concat(DATA_SCOPES), '按数据范围筛选'),
        filterSelect('roleStatus', [{ v: '', l: '全部状态' }, { v: 'enabled', l: '正常' }, { v: 'disabled', l: '停用' }], '按状态筛选')
      ], '共 <b>' + all.length + '</b> 个角色，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '角色' }, { t: '权限字符' }, { t: '数据范围' }, { t: '菜单权限', num: 1 }, { t: '用户数', num: 1 }, { t: '排序', num: 1 }, { t: '启用' }, { t: '状态' }, { t: '操作', right: 1 }], body, 1180);
  }

  /* ============================================================
     System: menus
  ============================================================ */
  var MENU_TYPES = [{ v: 'dir', l: '目录' }, { v: 'menu', l: '菜单' }, { v: 'button', l: '按钮' }];
  function menuTypeBadge(t) {
    if (t === 'dir') return '<span class="badge-soft blue">目录</span>';
    if (t === 'menu') return '<span class="badge-soft green">菜单</span>';
    return '<span class="badge-soft">按钮</span>';
  }
  function pageMenus() {
    var rows = st.menus || [];
    var q = ui.menuSearch.trim().toLowerCase();
    var keep = keepTreeByKeyword(rows, q, ['path', 'perms']);
    var flat = flattenTreeRows('menus', rows, '0', 0, keep, !!q, []);
    var body = flat.length ? flat.map(function (x) {
      var m = x.row;
      var enabled = m.status === 'enabled';
      var child = menuChildCount(m.id);
      return '<tr>' +
        '<td><div class="tree-cell" style="padding-left:' + (x.depth * 20) + 'px">' +
          (child ? '<button type="button" class="tree-toggle" data-action="tree-toggle" data-list="menus" data-id="' + esc(m.id) + '" aria-label="展开或折叠">' + ic(nodeOpen('menus', m) ? 'chevron-down' : 'chevron-right', 14) + '</button>' : '<span class="tree-toggle is-leaf">' + ic('chevron-right', 14) + '</span>') +
          (m.icon ? '<span class="cell-ico sm cat-' + (m.type === 'dir' ? 'blue' : m.type === 'menu' ? 'emerald' : 'amber') + '">' + ic(m.icon, 15) + '</span>' : '') +
          '<div class="cell-title"><b>' + esc(m.name) + '</b></div>' +
        '</div></td>' +
        '<td>' + menuTypeBadge(m.type) + '</td>' +
        '<td class="small">' + (m.path ? codeChip(m.path) : '<span class="muted">—</span>') + '</td>' +
        '<td class="small">' + (m.perms ? codeChip(m.perms) : '<span class="muted">—</span>') + '</td>' +
        '<td class="num">' + esc(m.sort) + '</td>' +
        '<td>' + statusSwitch('toggle-visible', m.id, m.visible !== false, m.name) + '</td>' +
        '<td>' + statusSwitch('toggle-menu', m.id, enabled, m.name) + '</td>' +
        '<td>' + statusBadge(enabled, '启用', '停用') + '</td>' +
        '<td><div class="adm-actions">' + (m.type === 'button' ? '' : actBtn('new-menu', m.id, '新增下级', 'plus')) + actBtn('edit-menu', m.id, '编辑', 'pen', 'primary') + actBtn('del-menu', m.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(9, 'menu', '没有匹配的菜单', '更换搜索关键词，或新增一个菜单节点。');

    return pageHead('菜单权限', '目录、菜单与按钮三级权限标识与后台路由一一对应，角色勾选后生效。',
        '<button class="btn btn-ghost btn-sm" type="button" data-action="expand-menus">' + ic('chevron-down', 14) + ' 展开全部</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="collapse-menus">' + ic('chevron-right', 14) + ' 折叠全部</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-menu" data-id="0">' + ic('plus', 15) + ' 新增菜单</button>') +
      toolbar([searchBox('menuSearch', '搜索菜单名称、路由或权限标识…')], '共 <b>' + rows.length + '</b> 个节点，当前显示 <b>' + flat.length + '</b> 个') +
      table([{ t: '菜单名称' }, { t: '类型' }, { t: '路由' }, { t: '权限标识' }, { t: '排序', num: 1 }, { t: '显示' }, { t: '启用' }, { t: '状态' }, { t: '操作', right: 1 }], body, 1220);
  }
  function openMenuModal(menu, parentId, presetType) {
    var pool = (st.menus || []).filter(function (r) { return r.type !== 'button' && (!menu || r.id !== menu.id); });
    var draft = menu ? {
      parentId: String(menu.parentId || '0'), type: menu.type, name: menu.name, path: menu.path,
      perms: menu.perms, icon: menu.icon, sort: menu.sort, visible: menu.visible !== false, enabled: menu.status === 'enabled'
    } : {
      parentId: String(parentId || '0'), type: presetType || (parentId === '0' ? 'dir' : 'menu'), name: '', path: '',
      perms: '', icon: 'grid', sort: menuChildCount(String(parentId || '0')) + 1, visible: true, enabled: true
    };
    openFormModal({
      id: menu ? menu.id : '', wide: true, title: menu ? '编辑菜单' : '新增菜单',
      sub: '按钮类型只登记权限标识，不参与左侧菜单展示。', draft: draft,
      fields: [
        { key: 'parentId', label: '上级菜单', type: 'select', options: treeOptions(pool, '主目录') },
        { key: 'type', label: '菜单类型', type: 'select', options: MENU_TYPES, depends: true },
        { key: 'name', label: '菜单名称', required: true, maxlength: 20 },
        { key: 'path', label: '路由地址', when: function (d) { return d.type !== 'button'; }, placeholder: '例如 /depts', hint: '后台 hash 路由，按钮无需填写' },
        { key: 'icon', label: '菜单图标', type: 'select', when: function (d) { return d.type !== 'button'; }, options: function () { return [{ v: '', l: '无图标' }].concat(Object.keys(window.EZ_ICONS || {})); } },
        { key: 'perms', label: '权限标识', required: true, maxlength: 48, placeholder: '例如 system:dept:list' },
        { key: 'sort', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
        { key: 'visible', label: '侧栏显示', type: 'switch', onText: '显示', offText: '隐藏' },
        { key: 'enabled', label: '菜单状态', type: 'switch', onText: '启用', offText: '停用' }
      ],
      validate: function (d) {
        if (d.type !== 'button' && !/^\/[a-z0-9-]{1,40}$/i.test(String(d.path))) return '目录与菜单的路由需以 / 开头。';
        if (!/^[a-z]+(:[a-zA-Z0-9_-]+){1,3}$/.test(String(d.perms))) return '权限标识格式应为 xxx:yyy:zzz。';
        if ((st.menus || []).some(function (m) { return m.perms === d.perms && (!menu || m.id !== menu.id); })) return '权限标识已存在。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = {
          parentId: d.parentId, type: d.type, name: d.name, path: d.type === 'button' ? '' : d.path,
          perms: d.perms, icon: d.type === 'button' ? '' : d.icon, sort: Number(d.sort) || 1,
          visible: !!d.visible, status: d.enabled ? 'enabled' : 'disabled'
        };
        if (m.id) {
          saveEntity('menus', payload, m.id);
          commit('编辑菜单', 'menu', m.id, '编辑菜单「' + payload.name + '」权限标识 ' + payload.perms);
          toast('菜单已保存');
        } else {
          payload.createdAt = EZ.now();
          var created = saveEntity('menus', payload, '', 'm');
          commit('新增菜单', 'menu', created.id, '新增' + (MENU_TYPES.find(function (t) { return t.v === created.type; }) || {}).l + '「' + created.name + '」');
          toast('菜单已新增');
        }
        ui.modal = null;
        render();
      }
    });
  }

  /* ============================================================
     System: tenants & packages
  ============================================================ */
  function addYear(dateStr) {
    var d = new Date(String(dateStr || EZ.todayKey()) + 'T00:00:00');
    if (isNaN(d.getTime())) d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    var mm = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (mm < 10 ? '0' + mm : mm) + '-' + (dd < 10 ? '0' + dd : dd);
  }
  function tenantForm(cfg) {
    var t = cfg.tenant;
    var draft = t ? {
      name: t.name, code: t.code, contact: t.contact, phone: t.phone, packageId: t.packageId,
      domain: t.domain, accountCount: t.accountCount, expireTime: t.expireTime || '', enabled: t.status === 'enabled'
    } : { name: '', code: '', contact: '', phone: '', packageId: 'tp_002', domain: '', accountCount: 10, expireTime: addYear(EZ.todayKey()), enabled: true };
    openFormModal({
      id: t ? t.id : '', wide: true, title: t ? '编辑企业租户' : '新增企业租户',
      sub: '租户决定该企业后台可见的菜单范围与账号配额。', draft: draft,
      fields: [
        { key: 'name', label: '企业名称', required: true, maxlength: 40 },
        { key: 'code', label: '租户编码', required: true, maxlength: 6, placeholder: '6 位数字' },
        { key: 'contact', label: '联系人', required: true, maxlength: 20 },
        { key: 'phone', label: '联系电话', maxlength: 24 },
        { key: 'packageId', label: '租户套餐', type: 'select', options: function () { return (st.tenantPackages || []).map(function (p) { return { v: p.id, l: p.name + '（' + menuCountText(p.menuIds) + '）' }; }); }, hint: '新增字段与「创建租户」接口一致：企业、联系人、套餐、到期时间与账号数' },
        { key: 'domain', label: '绑定域名', maxlength: 60, placeholder: '例如 xl.eztravia.com' },
        { key: 'accountCount', label: '账号数量', type: 'number', min: -1, max: 9999, required: true, hint: '-1 表示不限数量' },
        { key: 'expireTime', label: '到期时间', type: 'date', hint: '留空表示长期有效' },
        { key: 'enabled', label: '租户状态', type: 'switch', onText: '正常', offText: '停用' }
      ],
      validate: function (d) {
        if (!/^[0-9]{6}$/.test(String(d.code))) return '租户编码需为 6 位数字。';
        if ((st.tenants || []).some(function (x) { return x.code === d.code && (!t || x.id !== t.id); })) return '租户编码已存在。';
        var acc = Number(d.accountCount);
        if (!Number.isInteger(acc) || (acc !== -1 && acc < 1)) return '账号数量需为 -1（不限）或不小于 1 的整数。';
        if (d.domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d.domain)) return '绑定域名格式不正确。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = {
          name: d.name, code: d.code, contact: d.contact, phone: d.phone, packageId: d.packageId,
          domain: d.domain, accountCount: Number(d.accountCount), expireTime: d.expireTime,
          status: d.enabled ? 'enabled' : 'disabled'
        };
        if (m.id) {
          saveEntity('tenants', payload, m.id);
          commit('编辑企业租户', 'tenant', m.id, '编辑租户「' + payload.name + '」（' + payload.code + '）');
          toast('租户信息已保存');
        } else {
          payload.accountUsed = 0;
          payload.createdAt = EZ.now();
          var created = saveEntity('tenants', payload, '', 't');
          commit('新增企业租户', 'tenant', created.id, '新增租户「' + created.name + '」，套餐：' + ((packageById(created.packageId) || {}).name || '—'));
          toast('租户已新增');
        }
        ui.modal = null;
        render();
      }
    });
  }
  function packageForm(pkg) {
    var draft = pkg ? { name: pkg.name, menuIds: expandMenuSelection(pkg.menuIds), enabled: pkg.status === 'enabled', remark: pkg.remark || '' }
      : { name: '', menuIds: [], enabled: true, remark: '' };
    openFormModal({
      id: pkg ? pkg.id : '', wide: true, title: pkg ? '编辑租户套餐' : '新增租户套餐',
      sub: '套餐决定租户内可用的后台菜单集合。', draft: draft,
      fields: [
        { key: 'name', label: '套餐名称', required: true, maxlength: 20 },
        { key: 'menuIds', label: '套餐菜单', type: 'tree', options: menuTreeNodes, cascade: true, span: 2, required: true },
        { key: 'enabled', label: '套餐状态', type: 'switch', onText: '正常', offText: '停用' },
        { key: 'remark', label: '备注', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      onSubmit: function (d, m) {
        var payload = { name: d.name, menuIds: collapseMenuSelection(d.menuIds), status: d.enabled ? 'enabled' : 'disabled', remark: d.remark };
        if (m.id) { saveEntity('tenantPackages', payload, m.id); commit('编辑租户套餐', 'tenant_package', m.id, '编辑套餐「' + payload.name + '」，' + menuCountText(payload.menuIds)); toast('套餐已保存'); }
        else { payload.createdAt = EZ.now(); var c = saveEntity('tenantPackages', payload, '', 'tp'); commit('新增租户套餐', 'tenant_package', c.id, '新增套餐「' + c.name + '」'); toast('套餐已新增'); }
        ui.modal = null;
        render();
      }
    });
  }
  function pageTenants() {
    var q = ui.tenantSearch.trim().toLowerCase();
    var all = st.tenants || [];
    var list = all.filter(function (t) {
      if (ui.tenantStatus && t.status !== ui.tenantStatus) return false;
      if (q && [t.name, t.code, t.contact, t.domain].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var today = EZ.todayKey();
    var body = list.length ? list.map(function (t) {
      var enabled = t.status === 'enabled';
      var pkg = packageById(t.packageId) || {};
      var expiring = t.expireTime && t.expireTime < today;
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-blue">' + ic('store', 17) + '</span><div class="cell-title"><b>' + esc(t.name) + '</b><span>租户编码 ' + esc(t.code) + '</span></div></div></td>' +
        '<td class="small"><span class="badge-soft ' + (pkg.menuIds && pkg.menuIds.indexOf('ALL') >= 0 ? 'violet' : 'blue') + '">' + esc(pkg.name || '未绑定') + '</span><div class="muted small">' + menuCountText(pkg.menuIds) + '</div></td>' +
        '<td class="small"><b>' + esc(t.contact || '—') + '</b><div class="muted">' + esc(t.phone || '—') + '</div></td>' +
        '<td class="small muted">' + esc(t.domain || '—') + '</td>' +
        '<td class="num small">' + (t.accountCount === -1 ? '<b>不限</b>' : '<b>' + (t.accountUsed || 0) + '</b> / ' + t.accountCount) + '</td>' +
        '<td class="small nowrap">' + (t.expireTime ? '<span class="' + (expiring ? '' : 'muted') + '">' + esc(t.expireTime) + '</span>' + (expiring ? ' <span class="badge-soft red">已过期</span>' : '') : '<span class="muted">长期有效</span>') + '</td>' +
        '<td>' + statusSwitch('toggle-tenant', t.id, enabled, t.name) + '</td>' +
        '<td>' + statusBadge(enabled, '正常', '停用') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-tenant', t.id, '编辑', 'pen', 'primary') + actBtn('renew-tenant', t.id, '续期一年', 'calendar') + (t.code === '000000' ? '' : actBtn('del-tenant', t.id, '删除', 'trash', 'danger')) + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(9, 'store', '没有符合条件的企业租户', '调整搜索或筛选条件，也可新增一个租户。');

    var pkgBody = (st.tenantPackages || []).map(function (p) {
      var enabled = p.status === 'enabled';
      var used = all.filter(function (t) { return t.packageId === p.id; }).length;
      return '<tr>' +
        '<td class="small"><b>' + esc(p.name) + '</b></td>' +
        '<td class="num">' + menuCountText(p.menuIds) + '</td>' +
        '<td class="num">' + used + ' 个租户</td>' +
        '<td class="small muted">' + esc(p.remark || '—') + '</td>' +
        '<td>' + statusSwitch('toggle-package', p.id, enabled, p.name) + '</td>' +
        '<td>' + statusBadge(enabled, '正常', '停用') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-package', p.id, '编辑', 'pen', 'primary') + actBtn('del-package', p.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('');

    return pageHead('企业管理', '默认租户承载平台自营后台；企业租户按套餐裁剪菜单，用于后续给跨境企业开通独立管理空间。',
        '<button class="btn btn-ghost btn-sm" type="button" data-action="new-package">' + ic('plus', 15) + ' 新增套餐</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-tenant">' + ic('plus', 15) + ' 新增租户</button>') +
      toolbar([
        searchBox('tenantSearch', '搜索企业名称、租户编码、联系人…'),
        filterSelect('tenantStatus', [{ v: '', l: '全部状态' }, { v: 'enabled', l: '正常' }, { v: 'disabled', l: '停用' }], '按租户状态筛选')
      ], '共 <b>' + all.length + '</b> 个租户，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '企业租户' }, { t: '套餐' }, { t: '联系人' }, { t: '绑定域名' }, { t: '账号使用', num: 1 }, { t: '到期时间' }, { t: '启用' }, { t: '状态' }, { t: '操作', right: 1 }], body, 1240) +
      '<section class="adm-panel" style="margin-top:18px"><div class="adm-panel-head"><h2>' + ic('layers', 16) + ' 租户套餐</h2><span class="adm-hint">套餐菜单变更立即对所属租户生效</span></div><div class="adm-panel-body flush">' +
        '<div class="adm-table-scroll"><table class="adm-table"><thead><tr><th>套餐名称</th><th class="num">菜单权限</th><th class="num">使用租户</th><th>说明</th><th>启用</th><th>状态</th><th style="text-align:right">操作</th></tr></thead><tbody>' + pkgBody + '</tbody></table></div>' +
      '</div></section>';
  }

  /* ============================================================
     System: dictionaries
  ============================================================ */
  function pageDict() {
    var types = (st.dictTypes || []).slice().sort(function (a, b) { return String(a.type).localeCompare(String(b.type)); });
    var active = dictTypeById(ui.dictActive) || types[0] || { name: '—', type: '', items: [] };
    var q = ui.dictSearch.trim().toLowerCase();
    var items = (active.items || []).filter(function (x) {
      return !q || [x.label, x.value, x.tag].join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var listHtml = types.map(function (t) {
      var on = t.id === active.id;
      return '<button type="button" class="dict-item' + (on ? ' active' : '') + '" data-action="pick-dict" data-id="' + esc(t.id) + '">' +
        '<span class="dict-item-main"><b>' + esc(t.name) + '</b><span>' + esc(t.type) + '</span></span>' +
        '<span class="side-badge">' + (t.items || []).length + '</span>' +
      '</button>';
    }).join('');
    var rows = items.length ? items.map(function (x) {
      var enabled = x.status !== 'disabled';
      return '<tr>' +
        '<td class="small"><b>' + esc(x.label) + '</b></td>' +
        '<td>' + codeChip(x.value) + '</td>' +
        '<td><span class="badge-soft ' + esc(x.tag || '') + '">' + esc(x.label) + '</span></td>' +
        '<td class="num">' + esc(x.sort) + '</td>' +
        '<td>' + statusSwitch('toggle-dict-data', x.id, enabled, x.label) + '</td>' +
        '<td>' + statusBadge(enabled, '正常', '停用') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-dict-data', x.id, '编辑', 'pen', 'primary') + actBtn('del-dict-data', x.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(7, 'doc', '该字典暂无数据', '新增字典数据后，前台与后台下拉选项将同步引用。');

    return pageHead('字典管理', '统一维护下拉选项与状态标签，字段口径与 RuoYi-AI 的 sys_dict_type / sys_dict_data 对齐。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-dict-type">' + ic('plus', 15) + ' 新增字典类型</button>') +
      '<div class="dict-layout">' +
        '<aside class="adm-panel dict-side">' +
          '<div class="adm-panel-head"><h2>' + ic('doc', 16) + ' 字典类型</h2></div>' +
          '<div class="dict-list">' + listHtml + '</div>' +
          '<div class="dict-side-foot">' + actBtn('edit-dict-type', active.id, '编辑类型', 'pen') + actBtn('new-dict-data', '', '新增字典数据', 'plus', 'primary') + actBtn('del-dict-type', active.id, '删除类型', 'trash', 'danger') + '</div>' +
        '</aside>' +
        '<section class="adm-stack">' +
          '<div class="dict-active-head"><div><b>' + esc(active.name) + '</b><span>' + codeChip(active.type) + ' · ' + esc(active.remark || '') + '</span></div>' + statusBadge(active.status === 'enabled', '正常', '停用') + '</div>' +
          toolbar([searchBox('dictSearch', '搜索字典标签或键值…')], '共 <b>' + (active.items || []).length + '</b> 条数据，当前显示 <b>' + items.length + '</b> 条') +
          table([{ t: '字典标签' }, { t: '字典键值' }, { t: '标签样式' }, { t: '排序', num: 1 }, { t: '启用' }, { t: '状态' }, { t: '操作', right: 1 }], rows) +
        '</section>' +
      '</div>';
  }
  function dictTypeForm(type) {
    var draft = type ? { name: type.name, type: type.type, enabled: type.status === 'enabled', remark: type.remark || '' }
      : { name: '', type: '', enabled: true, remark: '' };
    openFormModal({
      id: type ? type.id : '', title: type ? '编辑字典类型' : '新增字典类型', sub: '字典类型编码建议与后端常量保持一致。', draft: draft,
      fields: [
        { key: 'name', label: '字典名称', required: true, maxlength: 20 },
        { key: 'type', label: '字典编码', required: true, maxlength: 40, placeholder: '例如 ez_tool_type' },
        { key: 'enabled', label: '字典状态', type: 'switch', onText: '正常', offText: '停用' },
        { key: 'remark', label: '备注', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[a-z][a-z0-9_]{2,40}$/.test(String(d.type))) return '字典编码需为 3–40 位小写字母、数字或下划线。';
        if ((st.dictTypes || []).some(function (x) { return x.type === d.type && (!type || x.id !== type.id); })) return '字典编码已存在。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { name: d.name, type: d.type, status: d.enabled ? 'enabled' : 'disabled', remark: d.remark };
        if (m.id) { saveEntity('dictTypes', payload, m.id); commit('编辑字典类型', 'dict_type', m.id, '编辑字典类型「' + payload.name + '」'); toast('字典类型已保存'); }
        else { payload.items = []; payload.createdAt = EZ.now(); var c = saveEntity('dictTypes', payload, '', 'dt'); ui.dictActive = c.id; commit('新增字典类型', 'dict_type', c.id, '新增字典类型「' + c.name + '」（' + c.type + '）'); toast('字典类型已新增'); }
        ui.modal = null;
        render();
      }
    });
  }
  function dictDataForm(type, data) {
    var draft = data ? { label: data.label, value: data.value, tag: data.tag || '', sort: data.sort, enabled: data.status !== 'disabled' }
      : { label: '', value: '', tag: 'blue', sort: (type.items || []).length + 1, enabled: true };
    openFormModal({
      id: data ? data.id : '', title: data ? '编辑字典数据' : '新增字典数据', sub: '所属字典：' + type.name + '（' + type.type + '）', draft: draft,
      fields: [
        { key: 'label', label: '字典标签', required: true, maxlength: 20 },
        { key: 'value', label: '字典键值', required: true, maxlength: 40, placeholder: '例如 online' },
        { key: 'tag', label: '标签样式', type: 'select', options: [{ v: '', l: '默认灰' }, { v: 'blue', l: '蓝色' }, { v: 'green', l: '绿色' }, { v: 'warn', l: '橙色' }, { v: 'red', l: '红色' }, { v: 'violet', l: '紫色' }, { v: 'cyan', l: '青色' }, { v: 'amber', l: '琥珀' }, { v: 'rose', l: '玫红' }, { v: 'emerald', l: '翠绿' }] },
        { key: 'sort', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
        { key: 'enabled', label: '数据状态', type: 'switch', onText: '正常', offText: '停用' }
      ],
      validate: function (d) {
        if (!/^[a-zA-Z0-9_.-]{1,40}$/.test(String(d.value))) return '字典键值仅支持字母、数字、点、下划线与短横线。';
        if ((type.items || []).some(function (x) { return x.value === d.value && (!data || x.id !== data.id); })) return '同一字典下键值不能重复。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { label: d.label, value: d.value, tag: d.tag, sort: Number(d.sort) || 1, status: d.enabled ? 'enabled' : 'disabled' };
        type.items = type.items || [];
        if (m.id) {
          var row = type.items.find(function (x) { return x.id === m.id; });
          if (row) Object.assign(row, payload);
          commit('编辑字典数据', 'dict_data', m.id, type.type + ' 字典数据「' + payload.label + '」');
          toast('字典数据已保存');
        } else {
          payload.id = EZ.uid('dd');
          type.items.push(payload);
          commit('新增字典数据', 'dict_data', payload.id, type.type + ' 新增字典数据「' + payload.label + '」= ' + payload.value);
          toast('字典数据已新增');
        }
        ui.modal = null;
        render();
      }
    });
  }

  /* ============================================================
     System: parameters
  ============================================================ */
  function pageConfigs() {
    var q = ui.configSearch.trim().toLowerCase();
    var all = st.configs || [];
    var list = all.filter(function (c) {
      return !q || [c.name, c.key, c.value, c.remark].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var body = list.length ? list.map(function (c) {
      return '<tr>' +
        '<td class="small"><b>' + esc(c.name) + '</b></td>' +
        '<td>' + codeChip(c.key) + '</td>' +
        '<td class="small">' + esc(c.value) + '</td>' +
        '<td>' + (c.builtin ? '<span class="badge-soft warn">系统内置</span>' : '<span class="badge-soft">自定义</span>') + '</td>' +
        '<td class="small muted">' + esc(c.remark || '—') + '</td>' +
        '<td class="small nowrap muted">' + esc(c.updatedAt || '—') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-config', c.id, '编辑', 'pen', 'primary') + (c.builtin ? '' : actBtn('del-config', c.id, '删除', 'trash', 'danger')) + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(7, 'settings', '没有匹配的参数', '参数键名区分大小写，可搜索 sys. 或 ez. 前缀。');

    return pageHead('参数设置', '门户与平台级运行参数，前台展示口径与 AI 调用策略均在此配置。',
        '<button class="btn btn-ghost btn-sm" type="button" data-action="refresh-config">' + ic('refresh', 14) + ' 刷新参数缓存</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-config">' + ic('plus', 15) + ' 新增参数</button>') +
      toolbar([searchBox('configSearch', '搜索参数名称、键名或取值…')], '共 <b>' + all.length + '</b> 个参数，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '参数名称' }, { t: '参数键名' }, { t: '参数键值' }, { t: '系统内置' }, { t: '备注' }, { t: '更新时间' }, { t: '操作', right: 1 }], body, 1120);
  }
  function configForm(cfg) {
    var draft = cfg ? { name: cfg.name, key: cfg.key, value: cfg.value, remark: cfg.remark || '' } : { name: '', key: '', value: '', remark: '' };
    openFormModal({
      id: cfg ? cfg.id : '', title: cfg ? '编辑参数' : '新增参数', sub: '修改后立即对前后台生效，并写入审计日志。', draft: draft,
      fields: [
        { key: 'name', label: '参数名称', required: true, maxlength: 30 },
        { key: 'key', label: '参数键名', required: true, maxlength: 60, placeholder: '例如 ez.ai.timeoutSeconds' },
        { key: 'value', label: '参数键值', required: true, maxlength: 120 },
        { key: 'remark', label: '备注', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[a-z][a-zA-Z0-9.]{2,60}$/.test(String(d.key))) return '参数键名需为小写字母开头，仅含字母、数字与点号。';
        if ((st.configs || []).some(function (x) { return x.key === d.key && (!cfg || x.id !== cfg.id); })) return '参数键名已存在。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { name: d.name, key: d.key, value: d.value, remark: d.remark, updatedAt: EZ.now() };
        if (m.id) { saveEntity('configs', payload, m.id); commit('编辑参数', 'config', m.id, '参数 ' + payload.key + ' 修改为 ' + payload.value); toast('参数已保存'); }
        else { payload.builtin = false; var c = saveEntity('configs', payload, '', 'cfg'); commit('新增参数', 'config', c.id, '新增参数 ' + c.key + ' = ' + c.value); toast('参数已新增'); }
        ui.modal = null;
        render();
      }
    });
  }

  /* ============================================================
     Login logs
  ============================================================ */
  function pageLoginLogs() {
    var q = ui.loginLogSearch.trim().toLowerCase();
    var all = st.loginLogs || [];
    var list = all.filter(function (l) {
      if (ui.loginLogClient && l.client !== ui.loginLogClient) return false;
      if (ui.loginLogStatus && l.status !== ui.loginLogStatus) return false;
      if (q && [l.userName, l.nickName, l.ip, l.msg, l.location].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    var fail = all.filter(function (l) { return l.status === 'fail'; }).length;
    var body = list.length ? list.map(function (l) {
      var ok = l.status === 'success';
      return '<tr>' +
        '<td class="small nowrap muted">' + esc(l.createdAt) + '</td>' +
        '<td class="small"><div class="cell-main"><span class="avatar avatar-32" style="background:' + esc((userById(l.userName) || {}).avatarColor || '#e2e8f0') + ';font-size:12px">' + esc(initial(l.nickName || l.userName)) + '</span><div class="cell-title"><b>' + esc(l.nickName || '—') + '</b><span>' + esc(l.userName) + '</span></div></div></td>' +
        '<td><span class="badge-soft ' + (l.client === '后台' ? 'violet' : 'blue') + '">' + esc(l.client) + '</span></td>' +
        '<td class="small">' + esc(l.type) + '</td>' +
        '<td class="small">' + esc(l.ip) + '<div class="muted">' + esc(l.location || '—') + '</div></td>' +
        '<td class="small muted">' + esc(l.browser || '—') + '<div>' + esc(l.os || '') + '</div></td>' +
        '<td>' + statusBadge(ok, '成功', '失败') + '</td>' +
        '<td class="small">' + esc(l.msg) + '</td>' +
        '<td><div class="adm-actions">' + (ok ? '' : actBtn('unlock-account', l.id, '解锁账号', 'lock')) + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(9, 'lock', '没有符合条件的登录日志', '调整筛选条件，或在客户端登录后回到此页查看。');

    return pageHead('登录日志', '记录前后台账号的登录、退出与注册结果，失败记录可执行账号解锁。',
        '<button class="btn btn-ghost btn-sm" type="button" data-action="clean-loginlogs">' + ic('trash', 14) + ' 清空登录日志</button>') +
      toolbar([
        searchBox('loginLogSearch', '搜索账号、IP、提示信息…'),
        filterSelect('loginLogClient', [{ v: '', l: '全部客户端' }, { v: '后台', l: '管理后台' }, { v: '前台', l: '门户客户端' }], '按客户端筛选'),
        filterSelect('loginLogStatus', [{ v: '', l: '全部结果' }, { v: 'success', l: '成功' }, { v: 'fail', l: '失败' }], '按结果筛选')
      ], '共 <b>' + all.length + '</b> 条记录，失败 <b>' + fail + '</b> 条，当前显示 <b>' + list.length + '</b> 条') +
      table([{ t: '时间' }, { t: '账号' }, { t: '客户端' }, { t: '类型' }, { t: 'IP / 地点' }, { t: '终端' }, { t: '结果' }, { t: '提示消息' }, { t: '操作', right: 1 }], body, 1240);
  }

  /* ============================================================
     AI: providers, models, mcp tools
  ============================================================ */
  var PROTOCOLS = [
    { v: 'dashscope', l: 'DashScope（阿里云百炼）' },
    { v: 'openai', l: 'OpenAI 兼容协议' },
    { v: 'dify', l: 'Dify 应用平台' },
    { v: 'coze', l: 'Coze 扣子' }
  ];
  var CATEGORY_BADGE = { chat: 'blue', vector: 'cyan', rerank: 'violet', image: 'amber', video: 'rose', audio: 'emerald' };
  function providerTypes() { return PROTOCOLS.map(function (p) { return { v: p.v, l: p.l }; }); }
  function protocolLabel(v) { var p = PROTOCOLS.find(function (x) { return x.v === v; }); return p ? p.l : v || '—'; }
  function pageProviders() {
    var q = ui.providerSearch.trim().toLowerCase();
    var all = st.providers || [];
    var list = all.filter(function (p) { return !q || [p.name, p.code, p.apiHost, p.remark].join(' ').toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var body = list.length ? list.map(function (p) {
      var enabled = p.status === 'enabled';
      var mdl = (st.models || []).filter(function (m) { return m.providerCode === p.code; });
      var agents = agentsOfProvider(p.code);
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-blue">' + ic('route', 17) + '</span><div class="cell-title"><b>' + esc(p.name) + '</b><span>' + codeChip(p.code) + '</span></div></div></td>' +
        '<td class="small">' + esc(protocolLabel(p.type)) + '</td>' +
        '<td class="small muted" style="word-break:break-all">' + esc(p.apiHost || '—') + '</td>' +
        '<td class="num">' + mdl.length + ' 个<span class="muted"> / 启用 ' + mdl.filter(function (m) { return m.status === 'enabled'; }).length + '</span></td>' +
        '<td class="num">' + agents.length + ' 个<span class="muted"> 智能体</span></td>' +
        '<td>' + statusSwitch('toggle-provider', p.id, enabled, p.name) + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-provider', p.id, '编辑', 'pen', 'primary') + actBtn('del-provider', p.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(7, 'route', '没有匹配的供应商', '新增供应商后即可在其下录入模型。');

    return pageHead('模型供应商', '统一登记 AI 接入渠道与网关地址；密钥按模型单独配置，原型仅展示掩码，真实密钥由后端配置中心托管。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-provider">' + ic('plus', 15) + ' 新增供应商</button>') +
      toolbar([searchBox('providerSearch', '搜索供应商名称、编码或网关地址…')], '共 <b>' + all.length + '</b> 个渠道，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '供应商' }, { t: '接入协议' }, { t: '网关地址' }, { t: '模型', num: 1 }, { t: '绑定智能体', num: 1 }, { t: '状态' }, { t: '操作', right: 1 }], body, 1080);
  }
  function providerForm(p) {
    var draft = p ? { name: p.name, code: p.code, type: p.type, apiHost: p.apiHost, sort: p.sort, enabled: p.status === 'enabled', remark: p.remark || '' }
      : { name: '', code: '', type: 'openai', apiHost: 'https://', sort: (st.providers || []).length + 1, enabled: true, remark: '' };
    openFormModal({
      id: p ? p.id : '', wide: true, title: p ? '编辑模型供应商' : '新增模型供应商', sub: '编码用于 AI 工具与模型引用，保存后不建议修改。', draft: draft,
      fields: [
        { key: 'name', label: '供应商名称', required: true, maxlength: 24 },
        { key: 'code', label: '供应商标识', required: true, maxlength: 24, placeholder: '例如 bailian' },
        { key: 'type', label: '接入协议', type: 'select', options: providerTypes() },
        { key: 'sort', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
        { key: 'apiHost', label: '网关地址', required: true, maxlength: 120, span: 2, placeholder: 'https://api.example.com/v1', hint: '模型可单独覆盖请求地址；密钥只在模型上配置' },
        { key: 'enabled', label: '渠道状态', type: 'switch', onText: '可用', offText: '停用' },
        { key: 'remark', label: '说明', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[a-z][a-z0-9_-]{1,23}$/.test(String(d.code))) return '供应商标识需为 2–24 位小写字母、数字、下划线或短横线。';
        if ((st.providers || []).some(function (x) { return x.code === d.code && (!p || x.id !== p.id); })) return '供应商标识已存在。';
        if (!/^https?:\/\/[^\s]{4,}$/i.test(String(d.apiHost))) return '网关地址需为 http(s) 完整地址。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { name: d.name, code: d.code, type: d.type, apiHost: d.apiHost, sort: Number(d.sort) || 1, status: d.enabled ? 'enabled' : 'disabled', remark: d.remark };
        if (m.id) { saveEntity('providers', payload, m.id); commit('编辑模型供应商', 'provider', m.id, '编辑供应商「' + payload.name + '」'); toast('供应商已保存'); }
        else { payload.createdAt = EZ.now(); var c = saveEntity('providers', payload, '', 'prv'); commit('新增模型供应商', 'provider', c.id, '新增供应商「' + c.name + '」（' + c.code + '）'); toast('供应商已新增'); }
        ui.modal = null;
        render();
      }
    });
  }
  var MODEL_ICON = { chat: 'sparkles', vector: 'layers', rerank: 'target', image: 'star', video: 'video', audio: 'play' };
  function pageModels() {
    var q = ui.modelSearch.trim().toLowerCase();
    var all = st.models || [];
    var list = all.filter(function (m) {
      if (ui.modelProvider && m.providerCode !== ui.modelProvider) return false;
      if (ui.modelCategory && m.category !== ui.modelCategory) return false;
      if (q && [m.name, m.code, m.remark].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var body = list.length ? list.map(function (m) {
      var enabled = m.status === 'enabled';
      var p = providerByCode(m.providerCode) || {};
      var agents = agentsOfModel(m.code);
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-' + (CATEGORY_BADGE[m.category] || 'blue') + '">' + ic(MODEL_ICON[m.category] || 'zap', 17) + '</span><div class="cell-title"><b>' + esc(m.name) + '</b><span>' + codeChip(m.code) + '</span></div></div></td>' +
        '<td class="small">' + esc(p.name || m.providerCode) + '</td>' +
        '<td><span class="badge-soft ' + (CATEGORY_BADGE[m.category] || '') + '">' + esc(categoryLabel(m.category)) + '</span></td>' +
        '<td class="small">' + codeChip(m.apiKeyMask || '待配置') + (m.supportsVision ? '<div class="muted small">支持识图</div>' : (m.dimension ? '<div class="muted small">' + esc(m.dimension) + ' 维</div>' : '')) + '</td>' +
        '<td class="num small">' + (m.maxTokens ? fmtCount(m.maxTokens) : '<span class="muted">按能力</span>') + '</td>' +
        '<td class="small">' + (m.showPortal ? '<span class="badge-soft green">前台可选</span>' : '<span class="muted">仅后台</span>') + '</td>' +
        '<td class="num" title="' + esc(agents.map(function (i) { return i.name; }).join('、')) + '">' + agents.length + ' 个</td>' +
        '<td class="num">' + esc(m.sort) + '</td>' +
        '<td>' + statusSwitch('toggle-model', m.id, enabled, m.name) + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-model', m.id, '编辑', 'pen', 'primary') + actBtn('del-model', m.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(10, 'zap', '没有符合条件的模型', '调整筛选条件，或新增一个模型。');

    return pageHead('模型管理', '登记各供应商可用的模型能力，AI 工具在此绑定对话模型；向量、重排序、图像、视频类模型供后续能力复用。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-model">' + ic('plus', 15) + ' 新增模型</button>') +
      toolbar([
        searchBox('modelSearch', '搜索模型名称、编码或说明…'),
        filterSelect('modelProvider', [{ v: '', l: '全部供应商' }].concat((st.providers || []).map(function (p) { return { v: p.code, l: p.name }; })), '按供应商筛选'),
        filterSelect('modelCategory', [{ v: '', l: '全部类别' }].concat(MODEL_CATEGORIES), '按模型类别筛选')
      ], '共 <b>' + all.length + '</b> 个模型，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '模型' }, { t: '供应商' }, { t: '类别' }, { t: '接入密钥' }, { t: '最大输出', num: 1 }, { t: '可见范围' }, { t: '绑定智能体', num: 1 }, { t: '排序', num: 1 }, { t: '状态' }, { t: '操作', right: 1 }], body, 1080);
  }
  function modelForm(m) {
    var draft = m ? { name: m.name, code: m.code, providerCode: m.providerCode, category: m.category, maxTokens: m.maxTokens, apiHost: m.apiHost || '', apiKeyMask: m.apiKeyMask || '', supportsVision: !!m.supportsVision, dimension: m.dimension || 0, showPortal: !!m.showPortal, sort: m.sort, enabled: m.status === 'enabled', remark: m.remark || '' }
      : { name: '', code: '', providerCode: (st.providers || [])[0] ? st.providers[0].code : 'bailian', category: 'chat', maxTokens: 8192, apiHost: '', apiKeyMask: '', supportsVision: false, dimension: 0, showPortal: false, sort: (st.models || []).length + 1, enabled: true, remark: '' };
    openFormModal({
      id: m ? m.id : '', wide: true, title: m ? '编辑模型' : '新增模型', sub: '模型编码需与供应商侧的真实模型名一致。', draft: draft,
      fields: [
        { key: 'name', label: '模型名称', required: true, maxlength: 30 },
        { key: 'code', label: '模型编码', required: true, maxlength: 48, placeholder: '例如 qwen-max' },
        { key: 'providerCode', label: '所属供应商', type: 'select', options: function () { return (st.providers || []).map(function (p) { return { v: p.code, l: p.name + (p.status === 'enabled' ? '' : '（已停用）') }; }); } },
        { key: 'category', label: '模型类别', type: 'select', options: MODEL_CATEGORIES, depends: true },
        { key: 'maxTokens', label: '最大输出 Token', type: 'number', min: 0, max: 200000, hint: '图像 / 视频类可填 0' },
        { key: 'dimension', label: '向量维度', type: 'number', min: 0, max: 8192, when: function (d) { return d.category === 'vector'; }, hint: '仅向量模型需要，对应 chat_model.model_dimension' },
        { key: 'supportsVision', label: '支持识图', type: 'switch', onText: '支持识图', offText: '仅文本', when: function (d) { return d.category === 'chat'; } },
        { key: 'apiHost', label: '请求地址', maxlength: 90, placeholder: 'https://…', hint: '留空沿用所属供应商的网关地址' },
        { key: 'apiKeyMask', label: '密钥掩码', maxlength: 40, placeholder: 'sk-****0000', hint: '密钥按模型配置；原型仅保存掩码占位，真实密钥由后端配置中心托管' },
        { key: 'sort', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
        { key: 'showPortal', label: '前台可选', type: 'switch', onText: '前台可选', offText: '仅后台使用' },
        { key: 'enabled', label: '模型状态', type: 'switch', onText: '可用', offText: '停用' },
        { key: 'remark', label: '说明', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[a-zA-Z0-9._-]{2,48}$/.test(String(d.code))) return '模型编码需为 2–48 位字母、数字、点、下划线或短横线。';
        if ((st.models || []).some(function (x) { return x.code === d.code && (!m || x.id !== m.id); })) return '模型编码已存在。';
        if (!providerByCode(d.providerCode)) return '请选择有效的供应商。';
        if (d.apiHost && !/^https?:\/\//.test(String(d.apiHost))) return '请求地址需以 http:// 或 https:// 开头。';
        if (d.category === 'vector' && !(Number(d.dimension) > 0)) return '向量模型需填写向量维度。';
        return '';
      },
      onSubmit: function (d, m2) {
        var payload = { name: d.name, code: d.code, providerCode: d.providerCode, category: d.category, maxTokens: Number(d.maxTokens) || 0, dimension: d.category === 'vector' ? (Number(d.dimension) || 0) : 0, supportsVision: d.category === 'chat' ? !!d.supportsVision : false, apiHost: String(d.apiHost || '').trim(), apiKeyMask: String(d.apiKeyMask || '').trim(), showPortal: !!d.showPortal, sort: Number(d.sort) || 1, status: d.enabled ? 'enabled' : 'disabled', remark: d.remark };
        if (m2.id) { saveEntity('models', payload, m2.id); commit('编辑模型', 'model', m2.id, '编辑模型「' + payload.name + '」（' + payload.code + '）'); toast('模型已保存'); }
        else { payload.createdAt = EZ.now(); var c = saveEntity('models', payload, '', 'mdl'); commit('新增模型', 'model', c.id, '新增模型「' + c.name + '」类别：' + categoryLabel(c.category)); toast('模型已新增'); }
        ui.modal = null;
        render();
      }
    });
  }
  function pageMcp() {
    var q = ui.mcpSearch.trim().toLowerCase();
    var all = st.mcpTools || [];
    var list = all.filter(function (t) { return !q || [t.name, t.code, t.endpoint, t.remark].join(' ').toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var body = list.length ? list.map(function (t) {
      var enabled = t.status === 'enabled';
      var agents = agentsOfMcp(t.id);
      return '<tr>' +
        '<td><div class="cell-main"><span class="cell-ico cat-cyan">' + ic('activity', 17) + '</span><div class="cell-title"><b>' + esc(t.name) + '</b><span>' + codeChip(t.code) + '</span></div></div></td>' +
        '<td class="small">' + esc(transportLabel(t.transport)) + '</td>' +
        '<td class="small muted" style="word-break:break-all">' + esc(t.endpoint || '—') + '</td>' +
        '<td class="num">' + agents.length + ' 个' + (agents.length ? '<div class="muted small">' + esc(agents.slice(0, 2).map(function (i) { return i.name; }).join('、')) + '</div>' : '') + '</td>' +
        '<td class="num">' + esc(t.sort) + '</td>' +
        '<td>' + statusSwitch('toggle-mcp', t.id, enabled, t.name) + '</td>' +
        '<td>' + statusBadge(enabled, '在线', '停用') + '</td>' +
        '<td class="small muted">' + esc(t.remark || '—') + '</td>' +
        '<td><div class="adm-actions">' + actBtn('edit-mcp', t.id, '编辑', 'pen', 'primary') + actBtn('del-mcp', t.id, '删除', 'trash', 'danger') + '</div></td>' +
      '</tr>';
    }).join('') : emptyRow(9, 'activity', '没有匹配的 MCP 工具', 'MCP 工具由外部服务提供，此处仅登记引用与可用性。');

    return pageHead('MCP 工具', '登记智能体可调用的外部工具服务；一期只做目录与引用关系维护，工具实现由提供方负责。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-mcp">' + ic('plus', 15) + ' 新增 MCP 工具</button>') +
      toolbar([searchBox('mcpSearch', '搜索工具名称、编码或端点…')], '共 <b>' + all.length + '</b> 个工具，当前显示 <b>' + list.length + '</b> 个') +
      table([{ t: '工具名称' }, { t: '传输方式' }, { t: '服务端点' }, { t: '引用智能体', num: 1 }, { t: '排序', num: 1 }, { t: '启用' }, { t: '状态' }, { t: '说明' }, { t: '操作', right: 1 }], body, 1240);
  }
  function mcpForm(t) {
    var draft = t ? { name: t.name, code: t.code, transport: t.transport, endpoint: t.endpoint, sort: t.sort, enabled: t.status === 'enabled', remark: t.remark || '' }
      : { name: '', code: '', transport: 'sse', endpoint: 'https://', sort: (st.mcpTools || []).length + 1, enabled: true, remark: '' };
    openFormModal({
      id: t ? t.id : '', wide: true, title: t ? '编辑 MCP 工具' : '新增 MCP 工具', sub: '端点变更后需人工验证连通性再上架。', draft: draft,
      fields: [
        { key: 'name', label: '工具名称', required: true, maxlength: 24 },
        { key: 'code', label: '工具编码', required: true, maxlength: 40, placeholder: '例如 hs-code-lookup' },
        { key: 'transport', label: '传输方式', type: 'select', options: TRANSPORTS },
        { key: 'sort', label: '显示顺序', type: 'number', min: 1, max: 99, required: true },
        { key: 'endpoint', label: '服务端点', required: true, span: 2, maxlength: 140, placeholder: 'https://mcp.example.com/sse 或启动命令' },
        { key: 'enabled', label: '工具状态', type: 'switch', onText: '在线', offText: '停用' },
        { key: 'remark', label: '说明', type: 'textarea', rows: 2, maxlength: 80 }
      ],
      validate: function (d) {
        if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(String(d.code))) return '工具编码需为 2–40 位小写字母、数字或短横线。';
        if ((st.mcpTools || []).some(function (x) { return x.code === d.code && (!t || x.id !== t.id); })) return '工具编码已存在。';
        if (!String(d.endpoint).trim()) return '请填写服务端点。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { name: d.name, code: d.code, transport: d.transport, endpoint: d.endpoint, sort: Number(d.sort) || 1, status: d.enabled ? 'enabled' : 'disabled', remark: d.remark };
        if (m.id) { saveEntity('mcpTools', payload, m.id); commit('编辑 MCP 工具', 'mcp', m.id, '编辑 MCP 工具「' + payload.name + '」'); toast('MCP 工具已保存'); }
        else { payload.createdAt = EZ.now(); var c = saveEntity('mcpTools', payload, '', 'mcp'); commit('新增 MCP 工具', 'mcp', c.id, '新增 MCP 工具「' + c.name + '」'); toast('MCP 工具已新增'); }
        ui.modal = null;
        render();
      }
    });
  }

  /* ============================================================
     Users (门户用户 + 后台账号)
  ============================================================ */
  function pageUsers() {
    var q = ui.userSearch.trim().toLowerCase();
    var all = st.users;
    var list = all.filter(function (u) {
      if (ui.userType && (u.userType || 'customer') !== ui.userType) return false;
      if (ui.userDept && u.deptId !== ui.userDept) return false;
      if (ui.userRole && (u.roleIds || []).indexOf(ui.userRole) === -1) return false;
      if (ui.userStatus && u.status !== ui.userStatus) return false;
      if (q && [u.name, u.email, u.id].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) {
      var sa = a.userType === 'staff' ? 0 : 1, sb = b.userType === 'staff' ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    var rows = list.length ? list.map(function (u) {
      var active = u.status === 'active';
      var staff = u.userType === 'staff';
      var invCount = (u.invocations || []).length;
      var quota = freeQuotaUsedCount(u);
      return '<tr>' +
        '<td><div class="cell-main"><span class="avatar avatar-32" style="background:' + esc(u.avatarColor || '#045cf2') + '">' + esc(initial(u.name)) + '</span><div class="cell-title"><b>' + esc(u.name) + '</b><span>' + esc(u.email) + '</span></div></div></td>' +
        '<td class="small nowrap"><span class="badge-soft ' + (staff ? 'violet' : 'blue') + '">' + userTypeName(u) + '</span></td>' +
        '<td class="small">' + (u.deptId ? esc(deptPath(u.deptId)) : '<span class="muted">—</span>') + '</td>' +
        '<td class="small">' + (roleNames(u).length ? roleNames(u).map(function (n) { return '<span class="badge-soft">' + esc(n) + '</span>'; }).join(' ') : '<span class="muted">未分配</span>') + '</td>' +
        '<td>' + statusSwitch('toggle-user', u.id, active, u.name) + '</td>' +
        '<td>' + statusBadge(active, active ? '正常' : '已停用', '已停用') + '</td>' +
        '<td class="num"><b>' + esc(u.points) + '</b></td>' +
        '<td class="num small"><span style="color:var(--success)">+' + esc(u.pointsEarned || 0) + '</span> <span class="muted">/ ' + esc(u.pointsSpent || 0) + '</span></td>' +
        '<td class="num small">' + (quota ? '已用 ' + quota + ' 项' : '<span class="muted">未使用</span>') + '</td>' +
        '<td class="num small">' + invCount + ' 次</td>' +
        '<td class="small nowrap muted">' + esc(u.lastLoginAt || '从未登录') + '<div>' + esc(u.lastLoginIp || '') + '</div></td>' +
        '<td class="nowrap"><div class="adm-actions">' +
          actBtn('adjust-user', u.id, '调整积分', 'coins', 'primary') +
          (staff ? actBtn('assign-role', u.id, '分配角色', 'shield') : '') +
          (staff ? actBtn('reset-password', u.id, '重置密码', 'lock') : '') +
          (staff ? actBtn('edit-user', u.id, '编辑', 'pen') : '') +
        '</div></td>' +
      '</tr>';
    }).join('')
      : '<tr><td colspan="12"><div class="adm-empty"><div class="adm-empty-ico">' + ic('users', 22) + '</div><h3>没有找到用户</h3><p>试试更换搜索关键词或筛选条件。</p></div></td></tr>';

    var deptOpts = [{ v: '', l: '全部部门' }].concat(treeOptions(st.depts || [], null));
    var roleOpts = [{ v: '', l: '全部角色' }].concat((st.roles || []).map(function (r) { return { v: r.id, l: r.name }; }));

    return pageHead('用户管理', '门户注册用户与后台账号统一在此维护：账号归属部门与角色，停用后立即失去后台访问能力。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="new-user">' + ic('plus', 15) + ' 新增后台账号</button>') +
      toolbar([
        searchBox('userSearch', '搜索昵称、邮箱或用户 ID…'),
        filterSelect('userType', [{ v: '', l: '全部类型' }, { v: 'customer', l: '门户用户' }, { v: 'staff', l: '后台账号' }], '按用户类型筛选'),
        filterSelect('userDept', deptOpts, '按部门筛选'),
        filterSelect('userRole', roleOpts, '按角色筛选'),
        filterSelect('userStatus', [{ v: '', l: '全部状态' }, { v: 'active', l: '正常' }, { v: 'disabled', l: '已停用' }], '按状态筛选')
      ], '共 <b>' + all.length + '</b> 个账号，当前显示 <b>' + list.length + '</b> 个 · 手工调整积分必须填写原因并写入流水与审计日志') +
      table([{ t: '用户' }, { t: '类型' }, { t: '部门' }, { t: '角色' }, { t: '启用' }, { t: '状态' }, { t: '积分余额', num: 1 }, { t: '获得 / 消耗', num: 1 }, { t: '免费额度', num: 1 }, { t: '调用', num: 1 }, { t: '最后登录' }, { t: '操作', right: 1 }], rows, 1400);
  }
  function avatarColorPick(name) {
    var palette = ['#045cf2', '#5b4be8', '#0f766e', '#b45309', '#be123c', '#0369a1', '#475569'];
    var sum = 0;
    String(name || '管').split('').forEach(function (c) { sum += c.charCodeAt(0); });
    return palette[sum % palette.length];
  }
  function userForm(user) {
    var draft = user ? { name: user.name, email: user.email, deptId: user.deptId || '', roleIds: (user.roleIds || []).slice(), enabled: user.status === 'active' }
      : { name: '', email: '', deptId: 'd_002', roleIds: ['role_ops'], enabled: true };
    openFormModal({
      id: user ? user.id : '', wide: true, title: user ? '编辑后台账号' : '新增后台账号',
      sub: user ? '邮箱用于后台登录，变更后需重新登录生效。' : '新增账号使用参数 sys.user.initPassword 的初始密码。',
      draft: draft,
      fields: [
        { key: 'name', label: '姓名 / 昵称', required: true, maxlength: 20 },
        { key: 'email', label: '登录邮箱', required: true, maxlength: 60, placeholder: 'name@eztravia.com' },
        { key: 'deptId', label: '所属部门', type: 'select', options: function () { return treeOptions(st.depts || [], '未分配部门'); } },
        { key: 'roleIds', label: '角色', type: 'checks', options: function () { return (st.roles || []).map(function (r) { return { v: r.id, l: r.name, note: r.code }; }); }, required: true, span: 2 },
        { key: 'enabled', label: '账号状态', type: 'switch', onText: '正常', offText: '停用' },
        { key: 'initPwd', label: '初始密码', type: 'static', span: 2, value: configValue('sys.user.initPassword', 'Abcd@1234'), hint: '首次登录建议强制修改；原型不保存真实密码' }
      ],
      validate: function (d) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email))) return '请填写正确的邮箱地址。';
        if ((st.users || []).some(function (u) { return u.email === d.email && (!user || u.id !== user.id); })) return '该邮箱已被占用。';
        return '';
      },
      onSubmit: function (d, m) {
        var payload = { name: d.name, email: d.email, deptId: d.deptId, roleIds: d.roleIds, status: d.enabled ? 'active' : 'disabled', userType: 'staff', source: 'synced' };
        if (m.id) {
          saveEntity('users', payload, m.id);
          commit('编辑后台账号', 'user', m.id, '编辑后台账号 ' + payload.name + '（' + payload.email + '）');
          toast('账号已保存');
        } else {
          payload.avatarColor = avatarColorPick(d.name);
          payload.points = 0; payload.pointsEarned = 0; payload.pointsSpent = 0;
          payload.freeQuota = {}; payload.ledger = []; payload.invocations = [];
          payload.createdAt = EZ.now(); payload.lastLoginAt = '';
          var c = saveEntity('users', payload, '', 'u');
          commit('新增后台账号', 'user', c.id, '新增后台账号 ' + c.name + '（' + c.email + '），角色：' + (c.roleIds || []).map(function (id) { var r = roleById(id); return r ? r.name : id; }).join('、'));
          toast('后台账号已新增');
        }
        ui.modal = null;
        render();
      }
    });
  }
  function assignRoleModal(user) {
    openFormModal({
      id: user.id, wide: true, list: 'users', title: '分配角色 · ' + user.name,
      sub: '角色决定该账号可见的后台菜单与数据范围。',
      draft: { roleIds: (user.roleIds || []).slice() },
      fields: [{ key: 'roleIds', label: '角色', type: 'checks', required: true, span: 2, options: (st.roles || []).map(function (r) { return { v: r.id, l: r.name, note: r.code + ' · ' + dataScopeLabel(r.dataScope) }; }) }],
      okText: '保存角色',
      onSubmit: function (d) {
        saveEntity('users', { roleIds: d.roleIds }, user.id);
        commit('分配用户角色', 'user', user.id, user.name + '（' + user.email + '）角色调整为：' + d.roleIds.map(function (id) { var r = roleById(id); return r ? r.name : id; }).join('、'));
        ui.modal = null;
        toast('角色已更新');
        render();
      }
    });
  }

  /* ============================================================
     Console action dispatch (system / AI capability modules)
  ============================================================ */
  function activeDictType() {
    var types = st.dictTypes || [];
    return dictTypeById(ui.dictActive) || types[0] || null;
  }
  function dictDataRow(id) {
    var t = activeDictType();
    if (!t) return null;
    return (t.items || []).find(function (x) { return x.id === id; }) || null;
  }
  function configById(id) { return (st.configs || []).find(function (c) { return c.id === id; }) || null; }
  function doneRemove(msg) {
    ui.modal = null;
    toast(msg);
    render();
  }
  function consoleAction(action, el, stop) {
    var id = el.getAttribute('data-id') || '';
    switch (action) {
      /* ---------- shell / tree ---------- */
      case 'toggle-nav-group': {
        stop();
        var g = el.getAttribute('data-group');
        ui.collapsed[g] = !ui.collapsed[g];
        render();
        return true;
      }
      case 'tree-toggle': {
        stop();
        var tl = el.getAttribute('data-list');
        var trow = tl === 'depts' ? deptById(id) : menuById(id);
        if (trow) ui.treeOpen[tl + ':' + id] = !nodeOpen(tl, trow);
        render();
        return true;
      }
      case 'expand-depts': stop(); (st.depts || []).forEach(function (d) { ui.treeOpen['depts:' + d.id] = true; }); render(); return true;
      case 'collapse-depts': stop(); (st.depts || []).forEach(function (d) { ui.treeOpen['depts:' + d.id] = false; }); render(); return true;
      case 'expand-menus': stop(); (st.menus || []).forEach(function (m) { ui.treeOpen['menus:' + m.id] = true; }); render(); return true;
      case 'collapse-menus': stop(); (st.menus || []).forEach(function (m) { ui.treeOpen['menus:' + m.id] = false; }); render(); return true;

      /* ---------- departments ---------- */
      case 'new-dept': stop(); openDeptModal(null, id || '0'); return true;
      case 'edit-dept': stop(); var dep = deptById(id); if (dep) openDeptModal(dep); return true;
      case 'toggle-dept': stop(); toggleEntity('depts', id, '启用', '停用', '部门状态变更'); return true;
      case 'del-dept': {
        stop();
        var dd = deptById(id);
        if (!dd) return true;
        var kids = deptChildCount(dd.id);
        var dus = usersOfDept(dd.id).length;
        if (kids || dus) { toast('部门「' + dd.name + '」下仍有 ' + kids + ' 个子部门、' + dus + ' 个账号，无法删除。', 'error'); return true; }
        openConfirm({
          title: '删除部门', body: '确认删除部门「' + dd.name + '」（' + dd.code + '）？',
          tip: '删除后该部门从组织树移除，引用它的角色自定义数据范围会同步剔除。', okText: '确认删除',
          onOk: function () {
            removeEntity('depts', dd.id);
            (st.roles || []).forEach(function (r) { r.customDeptIds = (r.customDeptIds || []).filter(function (x) { return x !== dd.id; }); });
            commit('删除部门', 'dept', dd.id, '删除部门「' + dd.name + '」（' + dd.code + '）');
            doneRemove('部门已删除');
          }
        });
        return true;
      }

      /* ---------- roles ---------- */
      case 'new-role': stop(); openRoleModal(null); return true;
      case 'edit-role': stop(); var rl = roleById(id); if (rl) openRoleModal(rl); return true;
      case 'perm-role': stop(); var rl2 = roleById(id); if (rl2) openRolePermModal(rl2); return true;
      case 'toggle-role': stop(); toggleEntity('roles', id, '启用', '停用', '角色状态变更'); return true;
      case 'del-role': {
        stop();
        var rl3 = roleById(id);
        if (!rl3) return true;
        if (rl3.builtin) { toast('内置角色「' + rl3.name + '」不允许删除。', 'error'); return true; }
        var rus = usersOfRole(rl3.id).length;
        if (rus) { toast('角色「' + rl3.name + '」仍被 ' + rus + ' 个账号使用，请先解除绑定。', 'error'); return true; }
        openConfirm({
          title: '删除角色', body: '确认删除角色「' + rl3.name + '」（' + rl3.code + '）？',
          tip: '删除后该角色的菜单权限与数据范围配置一并移除。', okText: '确认删除',
          onOk: function () {
            removeEntity('roles', rl3.id);
            (st.users || []).forEach(function (u) { u.roleIds = (u.roleIds || []).filter(function (x) { return x !== rl3.id; }); });
            commit('删除角色', 'role', rl3.id, '删除角色「' + rl3.name + '」（' + rl3.code + '）');
            doneRemove('角色已删除');
          }
        });
        return true;
      }

      /* ---------- menus ---------- */
      case 'new-menu': stop(); openMenuModal(null, id || '0'); return true;
      case 'edit-menu': stop(); var mu = menuById(id); if (mu) openMenuModal(mu); return true;
      case 'toggle-menu': stop(); toggleEntity('menus', id, '启用', '停用', '菜单状态变更'); return true;
      case 'toggle-visible': {
        stop();
        var mv = menuById(id);
        if (!mv) return true;
        mv.visible = mv.visible === false;
        commit('菜单显隐变更', 'menu', mv.id, mv.name + ' 在侧栏' + (mv.visible ? '显示' : '隐藏'));
        toast(mv.name + (mv.visible ? ' 已在侧栏显示' : ' 已从侧栏隐藏'));
        render();
        return true;
      }
      case 'del-menu': {
        stop();
        var md = menuById(id);
        if (!md) return true;
        var mkids = menuChildCount(md.id);
        if (mkids) { toast('「' + md.name + '」下还有 ' + mkids + ' 个子节点，请先删除子节点。', 'error'); return true; }
        openConfirm({
          title: '删除菜单', body: '确认删除' + (md.type === 'button' ? '按钮' : '菜单') + '「' + md.name + '」？',
          tip: '删除后引用该节点的权限标识将从角色与租户套餐的菜单权限中同步剔除。', okText: '确认删除',
          onOk: function () {
            removeEntity('menus', md.id);
            var gone = [md.id];
            (st.roles || []).forEach(function (r) { if (r.menuIds && r.menuIds.indexOf('ALL') < 0) r.menuIds = r.menuIds.filter(function (x) { return gone.indexOf(x) === -1; }); });
            (st.tenantPackages || []).forEach(function (p) { if (p.menuIds && p.menuIds.indexOf('ALL') < 0) p.menuIds = p.menuIds.filter(function (x) { return gone.indexOf(x) === -1; }); });
            commit('删除菜单', 'menu', md.id, '删除菜单「' + md.name + '」（' + (md.perms || md.path || '—') + '）');
            doneRemove('菜单已删除');
          }
        });
        return true;
      }

      /* ---------- tenants ---------- */
      case 'new-tenant': stop(); tenantForm({}); return true;
      case 'edit-tenant': stop(); var tn = tenantById(id); if (tn) tenantForm({ tenant: tn }); return true;
      case 'toggle-tenant': stop(); toggleEntity('tenants', id, '启用', '停用', '租户状态变更'); return true;
      case 'renew-tenant': {
        stop();
        var tr = tenantById(id);
        if (!tr) return true;
        var today = EZ.todayKey();
        var next = addYear(tr.expireTime && tr.expireTime > today ? tr.expireTime : today);
        openConfirm({
          title: '租户续期', danger: false, icon: 'calendar',
          body: '将企业「' + tr.name + '」的到期时间延长至 ' + next + '？',
          tip: '当前到期时间：' + (tr.expireTime || '长期有效') + '。续期立即生效并写入审计日志。', okText: '确认续期',
          onOk: function () {
            tr.expireTime = next;
            commit('租户续期', 'tenant', tr.id, tr.name + ' 到期时间续期至 ' + next);
            doneRemove('已续期至 ' + next);
          }
        });
        return true;
      }
      case 'del-tenant': {
        stop();
        var td = tenantById(id);
        if (!td) return true;
        if (td.code === '000000') { toast('默认租户（000000）承载平台自营后台，不可删除。', 'error'); return true; }
        openConfirm({
          title: '删除企业租户', body: '确认删除企业「' + td.name + '」（租户编码 ' + td.code + '）？',
          tip: '删除后该企业成员无法登录企业后台，历史调用记录与积分流水保留。', okText: '确认删除',
          onOk: function () {
            removeEntity('tenants', td.id);
            commit('删除企业租户', 'tenant', td.id, '删除企业租户「' + td.name + '」（' + td.code + '）');
            doneRemove('企业租户已删除');
          }
        });
        return true;
      }
      case 'new-package': stop(); packageForm(null); return true;
      case 'edit-package': stop(); var pk = packageById(id); if (pk) packageForm(pk); return true;
      case 'toggle-package': stop(); toggleEntity('tenantPackages', id, '启用', '停用', '租户套餐状态变更'); return true;
      case 'del-package': {
        stop();
        var pp = packageById(id);
        if (!pp) return true;
        var users = (st.tenants || []).filter(function (t) { return t.packageId === pp.id; });
        if (users.length) { toast('套餐「' + pp.name + '」仍被 ' + users.length + ' 个企业使用，请先更换企业套餐。', 'error'); return true; }
        openConfirm({
          title: '删除租户套餐', body: '确认删除套餐「' + pp.name + '」？',
          tip: '删除后该套餐不再可用于新建企业；已绑定企业的菜单口径不受影响。', okText: '确认删除',
          onOk: function () {
            removeEntity('tenantPackages', pp.id);
            commit('删除租户套餐', 'tenant_package', pp.id, '删除套餐「' + pp.name + '」');
            doneRemove('套餐已删除');
          }
        });
        return true;
      }

      /* ---------- dictionaries ---------- */
      case 'pick-dict': stop(); ui.dictActive = id; render(); return true;
      case 'new-dict-type': stop(); dictTypeForm(null); return true;
      case 'edit-dict-type': stop(); var dtp = dictTypeById(id); if (dtp) dictTypeForm(dtp); return true;
      case 'del-dict-type': {
        stop();
        var dtd = dictTypeById(id);
        if (!dtd) return true;
        openConfirm({
          title: '删除字典类型', body: '确认删除字典「' + dtd.name + '」（' + dtd.type + '）？',
          tip: '该类型下 ' + (dtd.items || []).length + ' 条字典数据会一并删除，引用该字典的下拉选项将回退为默认值。', okText: '确认删除',
          onOk: function () {
            removeEntity('dictTypes', dtd.id);
            ui.dictActive = (st.dictTypes || [])[0] ? st.dictTypes[0].id : '';
            commit('删除字典类型', 'dict_type', dtd.id, '删除字典类型「' + dtd.name + '」（' + dtd.type + '）及 ' + (dtd.items || []).length + ' 条数据');
            doneRemove('字典类型已删除');
          }
        });
        return true;
      }
      case 'new-dict-data': {
        stop();
        var ad = activeDictType();
        if (!ad) { toast('请先新增字典类型。', 'error'); return true; }
        dictDataForm(ad, null);
        return true;
      }
      case 'edit-dict-data': {
        stop();
        var ad2 = activeDictType();
        var dv = dictDataRow(id);
        if (ad2 && dv) dictDataForm(ad2, dv);
        return true;
      }
      case 'toggle-dict-data': {
        stop();
        var dx = dictDataRow(id);
        if (!dx) return true;
        var turnOn = dx.status === 'disabled';
        dx.status = turnOn ? 'enabled' : 'disabled';
        var ad3 = activeDictType() || {};
        commit('字典数据状态变更', 'dict_data', dx.id, ad3.type + ' 字典数据「' + dx.label + '」' + (turnOn ? '启用' : '停用'));
        toast('字典数据「' + dx.label + '」已' + (turnOn ? '启用' : '停用'));
        render();
        return true;
      }
      case 'del-dict-data': {
        stop();
        var ad4 = activeDictType();
        var dr = dictDataRow(id);
        if (!ad4 || !dr) return true;
        openConfirm({
          title: '删除字典数据', body: '确认删除「' + ad4.name + '」中的字典数据「' + dr.label + '」（' + dr.value + '）？',
          tip: '删除后已保存该取值的业务数据仍保留原值，但下拉选项不再提供。', okText: '确认删除',
          onOk: function () {
            ad4.items = (ad4.items || []).filter(function (x) { return x.id !== dr.id; });
            commit('删除字典数据', 'dict_data', dr.id, ad4.type + ' 删除字典数据「' + dr.label + '」= ' + dr.value);
            doneRemove('字典数据已删除');
          }
        });
        return true;
      }

      /* ---------- parameters ---------- */
      case 'new-config': stop(); configForm(null); return true;
      case 'edit-config': stop(); var cf = configById(id); if (cf) configForm(cf); return true;
      case 'del-config': {
        stop();
        var cd = configById(id);
        if (!cd) return true;
        if (cd.builtin) { toast('系统内置参数「' + cd.name + '」不允许删除。', 'error'); return true; }
        openConfirm({
          title: '删除参数', body: '确认删除参数「' + cd.name + '」（' + cd.key + '）？',
          tip: '删除后读取该参数的功能会回退到代码默认值。', okText: '确认删除',
          onOk: function () {
            removeEntity('configs', cd.id);
            commit('删除参数', 'config', cd.id, '删除参数「' + cd.name + '」（' + cd.key + '）');
            doneRemove('参数已删除');
          }
        });
        return true;
      }
      case 'refresh-config': {
        stop();
        commit('刷新参数缓存', 'config', '', '重新加载运行参数缓存，共 ' + (st.configs || []).length + ' 项');
        toast('参数缓存已刷新，共 ' + (st.configs || []).length + ' 项生效');
        render();
        return true;
      }

      /* ---------- login logs ---------- */
      case 'clean-loginlogs': {
        stop();
        var lgn = (st.loginLogs || []).length;
        if (!lgn) { toast('当前没有登录日志。', 'error'); return true; }
        openConfirm({
          title: '清空登录日志', body: '确认清空全部 ' + lgn + ' 条登录日志？',
          tip: '清空后无法恢复；账号锁定状态会一并解除，审计日志不受影响。', okText: '确认清空',
          onOk: function () {
            st.loginLogs = [];
            commit('清空登录日志', 'login_log', '', '清空登录日志 ' + lgn + ' 条');
            doneRemove('登录日志已清空');
          }
        });
        return true;
      }
      case 'unlock-account': {
        stop();
        var lg = (st.loginLogs || []).find(function (x) { return x.id === id; });
        if (!lg) return true;
        var lgu = (st.users || []).find(function (u) { return u.email === lg.userName || u.id === lg.userName; });
        openConfirm({
          title: '解锁账号', danger: false, icon: 'shieldCheck',
          body: '解锁账号「' + (lg.nickName || lg.userName) + '」？',
          tip: '解锁后该账号可立即重新尝试登录，本次失败记录仍保留在日志中。', okText: '确认解锁',
          onOk: function () {
            if (lgu && lgu.status !== 'active') lgu.status = 'active';
            commit('解锁账号', 'login_log', lg.id, '解锁账号 ' + (lg.nickName || lg.userName) + '（' + lg.userName + '，' + lg.ip + '）');
            doneRemove('账号已解锁');
          }
        });
        return true;
      }

      /* ---------- AI capability ---------- */
      case 'new-provider': stop(); providerForm(null); return true;
      case 'edit-provider': stop(); var pv = providerById(id); if (pv) providerForm(pv); return true;
      case 'toggle-provider': {
        stop();
        var prow = providerById(id);
        toggleEntity('providers', id, '启用', '停用', '模型供应商状态变更');
        if (prow && prow.status === 'disabled') {
          var pang = agentsOfProvider(prow.code).length;
          if (pang) toast('停用后该供应商下 ' + pang + ' 个 AI 工具将无法调用，前台会提示稍后重试');
        }
        return true;
      }
      case 'del-provider': {
        stop();
        var pd = providerById(id);
        if (!pd) return true;
        var pmods = (st.models || []).filter(function (m) { return m.providerCode === pd.code; });
        if (pmods.length) { toast('供应商「' + pd.name + '」仍绑定 ' + pmods.length + ' 个模型，请先删除或转移模型。', 'error'); return true; }
        if (agentsOfProvider(pd.code).length) { toast('供应商「' + pd.name + '」仍被 AI 工具引用，请先解绑。', 'error'); return true; }
        openConfirm({
          title: '删除模型供应商', body: '确认删除供应商「' + pd.name + '」（' + pd.code + '）？',
          tip: '删除后历史调用记录中的供应商标识保留，仅作展示。', okText: '确认删除',
          onOk: function () {
            removeEntity('providers', pd.id);
            commit('删除模型供应商', 'provider', pd.id, '删除供应商「' + pd.name + '」（' + pd.code + '）');
            doneRemove('供应商已删除');
          }
        });
        return true;
      }
      case 'new-model': stop(); modelForm(null); return true;
      case 'edit-model': stop(); var mo = modelById(id); if (mo) modelForm(mo); return true;
      case 'toggle-model': {
        stop();
        var mrow = modelById(id);
        toggleEntity('models', id, '启用', '停用', '模型状态变更');
        if (mrow && mrow.status === 'disabled') {
          var mag = agentsOfModel(mrow.code).length;
          if (mag) toast('停用后 ' + mag + ' 个绑定该模型的 AI 工具会回退到供应商默认对话模型');
        }
        return true;
      }
      case 'del-model': {
        stop();
        var md2 = modelById(id);
        if (!md2) return true;
        var mbind = agentsOfModel(md2.code).length;
        if (mbind) { toast('模型「' + md2.name + '」仍被 ' + mbind + ' 个 AI 工具绑定，请先在 AI 工具中改绑其他模型。', 'error'); return true; }
        openConfirm({
          title: '删除模型', body: '确认删除模型「' + md2.name + '」（' + md2.code + '）？',
          tip: '删除后该供应商不再提供此能力，未绑定模型的 AI 工具将使用供应商默认对话模型。', okText: '确认删除',
          onOk: function () {
            removeEntity('models', md2.id);
            commit('删除模型', 'model', md2.id, '删除模型「' + md2.name + '」（' + md2.code + '）');
            doneRemove('模型已删除');
          }
        });
        return true;
      }
      case 'new-mcp': stop(); mcpForm(null); return true;
      case 'edit-mcp': stop(); var mc = mcpById(id); if (mc) mcpForm(mc); return true;
      case 'toggle-mcp': {
        stop();
        var mcrow = mcpById(id);
        toggleEntity('mcpTools', id, '启用', '停用', 'MCP 工具状态变更');
        if (mcrow && mcrow.status === 'disabled' && agentsOfMcp(mcrow.id).length) {
          toast('停用后引用该工具的 ' + agentsOfMcp(mcrow.id).length + ' 个智能体不再携带此工具调用');
        }
        return true;
      }
      case 'del-mcp': {
        stop();
        var mcd = mcpById(id);
        if (!mcd) return true;
        var mcref = agentsOfMcp(mcd.id).length;
        if (mcref) { toast('工具「' + mcd.name + '」仍被 ' + mcref + ' 个 AI 工具引用，请先解除关联。', 'error'); return true; }
        openConfirm({
          title: '删除 MCP 工具', body: '确认删除 MCP 工具「' + mcd.name + '」（' + mcd.code + '）？',
          tip: '仅删除后台登记的引用关系，不影响提供方自身服务。', okText: '确认删除',
          onOk: function () {
            removeEntity('mcpTools', mcd.id);
            commit('删除 MCP 工具', 'mcp', mcd.id, '删除 MCP 工具「' + mcd.name + '」（' + mcd.code + '）');
            doneRemove('MCP 工具已删除');
          }
        });
        return true;
      }

      /* ---------- users ---------- */
      case 'new-user': stop(); userForm(null); return true;
      case 'edit-user': stop(); var us = userById(id); if (us) userForm(us); return true;
      case 'assign-role': stop(); var us2 = userById(id); if (us2) assignRoleModal(us2); return true;
      case 'reset-password': {
        stop();
        var ur = userById(id);
        if (!ur) return true;
        var initPwd = configValue('sys.user.initPassword', 'Abcd@1234');
        openConfirm({
          title: '重置密码', danger: false, icon: 'lock',
          body: '将账号「' + ur.name + '」（' + ur.email + '）的密码重置为初始密码？',
          tip: '初始密码取自参数 sys.user.initPassword（当前为 ' + initPwd + '），下次登录需重新验证。', okText: '确认重置',
          onOk: function () {
            commit('重置后台账号密码', 'user', ur.id, '重置账号 ' + ur.name + '（' + ur.email + '）登录密码为初始密码');
            doneRemove('密码已重置为初始密码');
          }
        });
        return true;
      }

      /* ---------- generic form ---------- */
      case 'form-switch': {
        stop();
        syncFormDom();
        var ms = ui.modal;
        if (!ms || ms.type !== 'form') return true;
        var ks = el.getAttribute('data-key');
        ms.draft[ks] = !ms.draft[ks];
        renderOverlay();
        return true;
      }
      case 'form-check-all': {
        stop();
        syncFormDom();
        var ma = ui.modal;
        if (!ma || ma.type !== 'form') return true;
        var ka = el.getAttribute('data-key');
        var fa = ma.fields.find(function (f) { return f.key === ka; });
        ma.draft[ka] = fa ? (fieldOptions(fa) || []).map(function (n) { return n.v; }) : [];
        renderOverlay();
        return true;
      }
      case 'form-check-none': {
        stop();
        syncFormDom();
        var mn = ui.modal;
        if (mn && mn.type === 'form') { mn.draft[el.getAttribute('data-key')] = []; renderOverlay(); }
        return true;
      }
      case 'confirm-ok': {
        stop();
        var ok = ui.modal && ui.modal.onOk;
        if (ok) ok();
        else closeModal();
        return true;
      }
      default: return false;
    }
  }

  /* ============================================================
     Events
  ============================================================ */
  function rerenderKeepFocus(id) {
    var el = document.getElementById(id);
    var pos = el && el.setSelectionRange ? el.selectionStart : null;
    render();
    var next = document.getElementById(id);
    if (next) {
      next.focus();
      if (pos !== null) { try { next.setSelectionRange(pos, pos); } catch (e) {} }
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.classList.contains('modal-backdrop')) { closeModal(); return; }
    var el = t.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    function stop() { if (el.tagName === 'BUTTON' || el.tagName === 'A') e.preventDefault(); }

    switch (action) {
      case 'close-modal': stop(); closeModal(); break;
      case 'new-item': stop(); openItemModal(null); break;
      case 'edit-item': stop(); var it = itemById(el.getAttribute('data-id')); if (it) openItemModal(it); break;
      case 'field-add': {
        stop();
        var fForm = document.getElementById('itemForm');
        if (fForm) readItemForm(fForm);
        if (ui.modal && ui.modal.draft) {
          ui.modal.draft.form = ui.modal.draft.form || [];
          ui.modal.draft.form.push({ key: '', label: '', type: 'text', required: false, placeholder: '', value: '', optionsText: '', rows: 0 });
          renderOverlay();
          var fRows = document.querySelectorAll('#itemForm [data-field-row]');
          var fLast = fRows[fRows.length - 1];
          if (fLast) {
            fLast.scrollIntoView({ block: 'nearest' });
            var fInp = fLast.querySelector('[data-fk="label"]');
            if (fInp) fInp.focus();
          }
        }
        break;
      }
      case 'field-del': {
        stop();
        var delForm = document.getElementById('itemForm');
        if (delForm) readItemForm(delForm);
        var delIdx = Number(el.getAttribute('data-idx'));
        if (ui.modal && ui.modal.draft && ui.modal.draft.form && delIdx >= 0 && delIdx < ui.modal.draft.form.length) {
          ui.modal.draft.form.splice(delIdx, 1);
          renderOverlay();
        }
        break;
      }
      case 'field-move': {
        stop();
        var movForm = document.getElementById('itemForm');
        if (movForm) readItemForm(movForm);
        var movIdx = Number(el.getAttribute('data-idx'));
        var movDir = Number(el.getAttribute('data-dir'));
        var movArr = ui.modal && ui.modal.draft && ui.modal.draft.form;
        if (movArr && movIdx >= 0 && movIdx < movArr.length && movIdx + movDir >= 0 && movIdx + movDir < movArr.length) {
          var movTmp = movArr[movIdx];
          movArr[movIdx] = movArr[movIdx + movDir];
          movArr[movIdx + movDir] = movTmp;
          renderOverlay();
        }
        break;
      }
      case 'toggle-item': {
        stop();
        var item = itemById(el.getAttribute('data-id'));
        if (!item) break;
        if (item.status === 'online') {
          item.status = 'offline';
          commit('下架 AI 智能体', 'item', item.id, '下架 AI 智能体「' + item.name + '」');
          toast('已下架「' + item.name + '」，前台将不再展示');
        } else {
          item.status = 'online';
          commit('上架 AI 智能体', 'item', item.id, '上架 AI 智能体「' + item.name + '」');
          var cat = catById(item.categoryId);
          if (cat && cat.status !== 'enabled') toast('已上架「' + item.name + '」，但所属分类已停用，前台仍不可见');
          else toast('已上架「' + item.name + '」，前台已同步展示');
        }
        render();
        break;
      }
      case 'new-nav': stop(); openNavModal(null); break;
      case 'edit-nav': stop(); var nv = navById(el.getAttribute('data-id')); if (nv) openNavModal(nv); break;
      case 'toggle-nav': {
        stop();
        var nsite = navById(el.getAttribute('data-id'));
        if (!nsite) break;
        if (nsite.status === 'online') {
          nsite.status = 'offline';
          commit('下架导航站点', 'nav', nsite.id, '下架导航站点「' + nsite.name + '」');
          toast('已下架「' + nsite.name + '」，前台资源导航将不再展示');
        } else {
          nsite.status = 'online';
          commit('上架导航站点', 'nav', nsite.id, '上架导航站点「' + nsite.name + '」');
          var ncat = catById(nsite.categoryId);
          if (ncat && ncat.status !== 'enabled') toast('已上架「' + nsite.name + '」，但所属分类已停用，前台仍不可见');
          else toast('已上架「' + nsite.name + '」，前台资源导航已同步展示');
        }
        render();
        break;
      }
      case 'new-content': stop(); openContentModal(null); break;
      case 'edit-content': stop(); var ct = contentById(el.getAttribute('data-id')); if (ct) openContentModal(ct); break;
      case 'toggle-content': {
        stop();
        var ctItem = contentById(el.getAttribute('data-id'));
        if (!ctItem) break;
        if (ctItem.status === 'published') {
          ctItem.status = 'offline';
          commit('下架资讯文章', 'content', ctItem.id, '下架资讯文章「' + ctItem.title + '」');
          toast('已下架「' + ctItem.title + '」，前台资讯频道将不再展示');
        } else {
          ctItem.status = 'published';
          commit('发布资讯文章', 'content', ctItem.id, '发布资讯文章「' + ctItem.title + '」');
          toast('已发布「' + ctItem.title + '」，前台资讯频道已同步展示');
        }
        render();
        break;
      }
      case 'new-course': stop(); openCourseModal(null); break;
      case 'edit-course': stop(); var crs = courseById(el.getAttribute('data-id')); if (crs) openCourseModal(crs); break;
      case 'toggle-course': {
        stop();
        var csItem = courseById(el.getAttribute('data-id'));
        if (!csItem) break;
        if (csItem.status === 'online') {
          csItem.status = 'offline';
          commit('下架公开课程', 'course', csItem.id, '下架公开课程「' + csItem.title + '」');
          toast('已下架「' + csItem.title + '」，前台公开课程页将不再展示');
        } else {
          csItem.status = 'online';
          commit('上架公开课程', 'course', csItem.id, '上架公开课程「' + csItem.title + '」');
          toast('已上架「' + csItem.title + '」，前台公开课程页已同步展示');
        }
        render();
        break;
      }
      case 'new-category': stop(); openCategoryModal(null); break;
      case 'edit-category': stop(); var cat = catById(el.getAttribute('data-id')); if (cat) openCategoryModal(cat); break;
      case 'toggle-category': {
        stop();
        var c = catById(el.getAttribute('data-id'));
        if (!c) break;
        if (c.status === 'enabled') {
          c.status = 'disabled';
          commit('停用分类', 'category', c.id, '停用分类「' + c.name + '」，其下在线智能体与导航站点在前台隐藏');
          toast('已停用分类「' + c.name + '」');
        } else {
          c.status = 'enabled';
          commit('启用分类', 'category', c.id, '启用分类「' + c.name + '」');
          toast('已启用分类「' + c.name + '」');
        }
        render();
        break;
      }
      case 'adjust-user': stop(); openAdjustModal(el.getAttribute('data-id')); break;
      case 'adjust-quick': {
        stop();
        var inp = document.getElementById('adjustDelta');
        if (!inp) break;
        var amount = Number(el.getAttribute('data-amount')) || 0;
        var cur = Number(inp.value);
        if (isNaN(cur)) cur = 0;
        inp.value = String(cur + amount);
        ui.modal.delta = inp.value;
        updateAdjustPreview();
        break;
      }
      case 'toggle-user': {
        stop();
        var u = userById(el.getAttribute('data-id'));
        if (!u) break;
        if (u.status === 'active') {
          u.status = 'disabled';
          commit('禁用用户', 'user', u.id, '禁用用户 ' + u.name + '（' + u.email + '）');
          toast('已禁用用户「' + u.name + '」');
        } else {
          u.status = 'active';
          commit('启用用户', 'user', u.id, '启用用户 ' + u.name + '（' + u.email + '）');
          toast('已启用用户「' + u.name + '」');
        }
        render();
        break;
      }
      case 'view-invocation': {
        stop();
        var rid = el.getAttribute('data-id');
        if (!rid) break;
        ui.modal = { type: 'invocation', recordId: rid };
        renderOverlay();
        break;
      }
      case 'rule-toggle': {
        stop();
        if (el.classList.contains('on')) {
          el.classList.remove('on'); el.setAttribute('aria-pressed', 'false');
        } else {
          el.classList.add('on'); el.setAttribute('aria-pressed', 'true');
        }
        var on = el.classList.contains('on');
        var key = el.getAttribute('data-key');
        var targetId = key === 'registerBonusEnabled' ? 'ruleRegBonus' : key === 'dailyLoginEnabled' ? 'ruleDailyPoints' : key === 'announcementEnabled' ? 'annText' : '';
        var target = targetId ? document.getElementById(targetId) : null;
        if (target) target.disabled = !on;
        break;
      }
      case 'reset-demo': stop(); ui.modal = { type: 'reset' }; renderOverlay(); break;
      case 'confirm-reset': {
        stop();
        EZ.reset();
        bumpTick();
        st = EZ.load();
        ui.modal = null;
        ui.itemSearch = ''; ui.itemCat = ''; ui.itemStatus = ''; ui.itemProvider = '';
        ui.navSearch = ''; ui.navCat = ''; ui.navStatus = '';
        ui.contentSearch = ''; ui.contentChannel = ''; ui.contentStatus = '';
        ui.courseSearch = ''; ui.courseLevel = ''; ui.courseStatus = '';
        ui.userSearch = ''; ui.userType = ''; ui.userDept = ''; ui.userRole = ''; ui.userStatus = '';
        ui.invSearch = ''; ui.invStatus = ''; ui.invFormat = ''; ui.logSearch = '';
        ui.providerSearch = ''; ui.modelSearch = ''; ui.modelProvider = ''; ui.modelCategory = ''; ui.mcpSearch = '';
        ui.deptSearch = ''; ui.roleSearch = ''; ui.roleScope = ''; ui.roleStatus = ''; ui.menuSearch = '';
        ui.tenantSearch = ''; ui.tenantStatus = ''; ui.configSearch = ''; ui.dictSearch = ''; ui.dictActive = 'dt_001';
        ui.loginLogSearch = ''; ui.loginLogStatus = ''; ui.loginLogClient = '';
        ui.collapsed = {}; ui.treeOpen = {};
        toast('演示数据已重置');
        render();
        break;
      }
      case 'admin-logout': {
        stop();
        st.admin.loggedIn = false;
        commit('退出后台', 'session', 'admin', '管理员退出登录');
        ui.modal = null;
        toast('已退出后台');
        render();
        break;
      }
      case 'admin-demo-login': stop(); doAdminLogin(st.admin.username || 'admin', ADMIN_DEMO_PASSWORD); break;
      default: consoleAction(action, el, stop); break;
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.id) return;
    if (form.id === 'adminLoginForm') {
      e.preventDefault();
      doAdminLogin(form.username.value.trim(), form.password.value);
      return;
    }
    if (form.id === 'genericForm') { e.preventDefault(); submitFormModal(); return; }
    if (form.id === 'itemForm') { e.preventDefault(); submitItemForm(form); return; }
    if (form.id === 'contentForm') { e.preventDefault(); submitContentForm(form); return; }
    if (form.id === 'courseForm') { e.preventDefault(); submitCourseForm(form); return; }
    if (form.id === 'navForm') { e.preventDefault(); submitNavForm(form); return; }
    if (form.id === 'categoryForm') { e.preventDefault(); submitCategoryForm(form); return; }
    if (form.id === 'adjustForm') { e.preventDefault(); submitAdjustForm(form); return; }
    if (form.id === 'rulesForm') { e.preventDefault(); submitRulesForm(form); return; }
    if (form.id === 'annForm') { e.preventDefault(); submitAnnForm(form); return; }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.id === 'adjustDelta') {
      if (ui.modal && ui.modal.type === 'adjust') { ui.modal.delta = t.value; updateAdjustPreview(); }
      return;
    }
    var searchKey = t.getAttribute && t.getAttribute('data-adm-search');
    if (searchKey) {
      ui[searchKey] = t.value;
      rerenderKeepFocus(t.id);
      return;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    /* generic form: checkbox / tree selection with cascade */
    var gcheck = t.getAttribute && t.getAttribute('data-gcheck');
    if (gcheck && ui.modal && ui.modal.type === 'form') {
      syncFormDom();
      var gf = (ui.modal.fields || []).find(function (f) { return f.key === gcheck; });
      var nodes = gf ? (fieldOptions(gf) || []) : [];
      var sel = (ui.modal.draft[gcheck] || []).slice();
      var val = t.value;
      if (t.checked) { if (sel.indexOf(val) < 0) sel.push(val); }
      else { sel = sel.filter(function (x) { return x !== val; }); }
      if (gf && gf.cascade && nodes.length) {
        if (t.checked) {
          treeDescendants(nodes, val).forEach(function (c) { if (sel.indexOf(c) < 0) sel.push(c); });
        } else {
          var drop = treeDescendants(nodes, val);
          sel = sel.filter(function (x) { return drop.indexOf(x) === -1; });
        }
        var pid = treeParentOf(nodes, val);
        var guard = 0;
        while (pid && guard++ < 12) {
          var sibs = nodes.filter(function (n) { return String(n.parent) === String(pid); });
          var allOn = sibs.length > 0 && sibs.every(function (n) { return sel.indexOf(n.v) >= 0; });
          if (allOn) { if (sel.indexOf(pid) < 0) sel.push(pid); }
          else { sel = sel.filter(function (x) { return x !== pid; }); }
          pid = treeParentOf(nodes, pid);
        }
      }
      ui.modal.draft[gcheck] = sel;
      renderOverlay();
      return;
    }
    /* generic form: select that drives conditional fields */
    if (t.getAttribute && t.getAttribute('data-gchange')) {
      syncFormDom();
      renderOverlay();
      var again = document.getElementById('genericForm');
      if (again) {
        var focusSel = again.querySelector('[data-gchange]');
        if (focusSel) focusSel.focus();
      }
      return;
    }
    /* item modal: switching provider rebuilds the bound chat model */
    if (t.getAttribute && t.getAttribute('data-adm-provider')) {
      var pForm = document.getElementById('itemForm');
      if (pForm && ui.modal && ui.modal.type === 'item') {
        readItemForm(pForm);
        var pd = ui.modal.draft;
        var pm = modelByCode(pd.modelCode);
        if (pm && pm.providerCode !== pd.provider) pd.modelCode = '';
        renderOverlay();
        var pSel = document.getElementById('itProvider');
        if (pSel) pSel.focus();
      }
      return;
    }
    if (t.getAttribute && t.getAttribute('data-fk') === 'type' && ui.modal && ui.modal.type === 'item') {
      var itemFormEl = document.getElementById('itemForm');
      if (itemFormEl) {
        var rowEl = t.closest('[data-field-row]');
        var rowIndex = rowEl ? Number(rowEl.getAttribute('data-field-row')) : -1;
        readItemForm(itemFormEl);
        renderOverlay();
        if (rowIndex >= 0) {
          var freshRows = document.querySelectorAll('#itemForm [data-field-row]');
          var freshSel = freshRows[rowIndex] && freshRows[rowIndex].querySelector('[data-fk="type"]');
          if (freshSel) freshSel.focus();
        }
      }
      return;
    }
    var filterKey = t.getAttribute && t.getAttribute('data-adm-filter');
    if (filterKey) {
      ui[filterKey] = t.value;
      render();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.modal) { closeModal(); }
  });

  window.addEventListener('hashchange', function () {
    ui.modal = null;
    render();
  });

  function syncFromTick() {
    var tick = readTick();
    if (lastTick === null) { lastTick = tick; return; }
    if (tick === lastTick) return;
    lastTick = tick;
    st = refreshFromStore();
    if (!document.getElementById('adminApp')) return;
    if (st.admin && st.admin.loggedIn) {
      if (!ui.modal) render();
    } else {
      render();
    }
  }
  window.addEventListener('storage', function (e) {
    if (e.key === TICK_KEY || e.key === STORE_KEY) syncFromTick();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) syncFromTick();
  });

  /* ---------- boot ---------- */
  st = EZ.load();
  lastTick = readTick();
  if (!window.location.hash) {
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search + '#/dashboard'); } catch (e) {}
  }
  render();
})();
