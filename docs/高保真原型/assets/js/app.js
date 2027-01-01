(function () {
  'use strict';

  var EZ = window.EZ_STORE;
  var S = null;

  /* ---------- tiny utils ---------- */
  function ic(name, size, cls) { return window.icon(name, cls || '', size || 20); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function copy(obj) { var out = {}; for (var k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k]; } return out; }
  function omit(obj, key) { var out = copy(obj); delete out[key]; return out; }
  function fmtCount(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function initial(name) { var s = String(name || '友').trim(); return s ? s.charAt(0).toUpperCase() : '友'; }
  function avatarColorFor(name) {
    var palette = ['#045cf2', '#6d5efc', '#0891b2', '#0f9960', '#d97706', '#dd3f7c'];
    var code = 0; String(name || '').split('').forEach(function (c) { code += c.charCodeAt(0); });
    return palette[code % palette.length];
  }
  function greeting() {
    var h = new Date().getHours();
    if (h < 6) return '夜深了';
    if (h < 12) return '上午好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function navDomain(nav) {
    return String(nav.url || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
  }
  function isSafeUrl(u) { return /^https?:\/\//i.test(String(u || '')); }
  function navMono(nav) {
    var m = String(nav.mono || '').trim();
    if (m) return m.slice(0, 4);
    var s = String(nav.name || '站').trim();
    return s ? s.charAt(0) : '站';
  }
  function navSearchText(nav) {
    var c = findCat(nav.categoryId);
    return [nav.name, navDomain(nav), nav.desc, (nav.tags || []).join(' '), (nav.mono || ''), c.name].join(' ').toLowerCase();
  }
  function sortNavs(list) {
    return list.slice().sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
  }
  function onlineNavs() {
    var cats = {};
    state().categories.forEach(function (c) { if (c.status === 'enabled') cats[c.id] = true; });
    return (state().navs || []).filter(function (n) { return n.status === 'online' && cats[n.categoryId] && isSafeUrl(n.url); });
  }
  function formatLabel(item) { return item.renderType === 'html' ? 'HTML 看板' : 'Markdown 报告'; }
  function providerLabel(item) { return item.provider === 'internal' ? '自建 AI 中台' : '阿里云百炼'; }
  function priceInfo(item) {
    var price = Number(item.price) || 0;
    if (item.freeQuotaType === 'first_n_total' && item.freeQuotaCount > 0) {
      return { main: '首 ' + item.freeQuotaCount + ' 次免费', sub: price > 0 ? '之后 ' + price + ' 积分/次' : '之后仍免费', free: true, price: price };
    }
    if (item.freeQuotaType === 'daily' && item.freeQuotaCount > 0) {
      return { main: '每日 ' + item.freeQuotaCount + ' 次免费', sub: price > 0 ? '超出后 ' + price + ' 积分/次' : '超出后仍免费', free: true, price: price };
    }
    if (price === 0) return { main: '免费使用', sub: '0 积分 / 次 · 不限次数', free: true, price: 0 };
    return { main: price + ' 积分/次', sub: '失败自动退回 · 按次消耗', free: false, price: price };
  }
  function isFreeAccess(item) {
    return (Number(item.price) || 0) === 0 || (item.freeQuotaType && item.freeQuotaType !== 'none' && item.freeQuotaCount > 0);
  }

  /* ---------- state access ---------- */
  function state() { if (!S) S = EZ.load(); return S; }
  var STORE_KEY = 'eztravia_proto_v2';
  var SYNC_TICK_KEY = 'eztravia_proto_v2_tick';
  var lastTick = null;
  function readTick() { try { return window.localStorage.getItem(SYNC_TICK_KEY) || ''; } catch (e) { return ''; } }
  function bumpTick() {
    try { window.localStorage.setItem(SYNC_TICK_KEY, Date.now().toString(36) + Math.random().toString(36).slice(2, 6)); } catch (e) {}
    lastTick = readTick();
  }
  function persist() { var s = state(); s.updatedAt = EZ.now(); EZ.save(); bumpTick(); }
  function syncFromStorage() {
    var tick = readTick();
    if (lastTick === null) { lastTick = tick; return false; }
    if (tick === lastTick) return false;
    lastTick = tick;
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.version === 3 && parsed.items && parsed.users && parsed.navs) {
        EZ.replace(parsed);
        S = parsed;
        return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }
  function getUser() {
    var s = state();
    if (!s.session || !s.session.userId) return null;
    var u = s.users.find(function (x) { return x.id === s.session.userId; });
    if (!u || u.status !== 'active') return null;
    return u;
  }
  function findItemBySlug(slug) { return state().items.find(function (i) { return i.slug === slug; }); }
  function findItemById(id) { return state().items.find(function (i) { return i.id === id; }); }
  function findCat(id) {
    return state().categories.find(function (c) { return c.id === id; }) || { id: id, name: '未分类', slug: '', icon: 'grid', color: 'blue', status: 'enabled' };
  }
  function findCatBySlug(slug) { return state().categories.find(function (c) { return c.slug === slug; }); }
  function enabledCategories() {
    return state().categories.filter(function (c) { return c.status === 'enabled'; }).slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
  }
  function onlineItems() {
    var cats = {};
    state().categories.forEach(function (c) { if (c.status === 'enabled') cats[c.id] = true; });
    return state().items.filter(function (i) { return i.status === 'online' && cats[i.categoryId]; });
  }
  function relatedItems(item, n) {
    var list = onlineItems().filter(function (i) { return i.id !== item.id; });
    var same = list.filter(function (i) { return i.categoryId === item.categoryId; }).sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
    var rest = list.filter(function (i) { return i.categoryId !== item.categoryId; }).sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
    return same.concat(rest).slice(0, n || 3);
  }

  /* ---------- content, courses & toolbox ---------- */
  var CHANNELS = [
    { key: 'news', name: '资讯', icon: 'megaphone', color: 'blue' },
    { key: 'policy', name: '政策', icon: 'shieldCheck', color: 'emerald' },
    { key: 'market', name: '全球市场', icon: 'globe', color: 'amber' }
  ];
  function channelMeta(key) {
    return CHANNELS.find(function (c) { return c.key === key; }) || CHANNELS[0];
  }
  function onlineContents() {
    return (state().contents || []).filter(function (c) { return c.status === 'published'; });
  }
  function findContent(id) {
    return (state().contents || []).find(function (c) { return c.id === id; });
  }
  function onlineCourses() {
    return (state().courses || []).filter(function (c) { return c.status === 'online'; });
  }
  function findCourse(id) {
    return (state().courses || []).find(function (c) { return c.id === id; });
  }
  function toolboxAll() {
    return (window.EZ_CATALOG && window.EZ_CATALOG.toolbox) || [];
  }
  function findTool(code) {
    return toolboxAll().find(function (t) { return t.code === code; });
  }
  function toolboxStages() {
    var out = [];
    toolboxAll().forEach(function (t) { if (out.indexOf(t.stage) === -1) out.push(t.stage); });
    return out;
  }
  function toolboxTypes() { return ['AI助手', '计算', '模板', '数据连接', '导航']; }

  /* ---------- quota & cost ---------- */
  function quotaState(user, item) {
    if (!user) return null;
    var rec = (user.freeQuota && user.freeQuota[item.id]) || {};
    if (item.freeQuotaType === 'first_n_total' && item.freeQuotaCount > 0) {
      var used = Number(rec.total) || 0;
      return { type: 'first_n_total', used: used, total: item.freeQuotaCount, remaining: Math.max(0, item.freeQuotaCount - used), label: '首 ' + item.freeQuotaCount + ' 次免费' };
    }
    if (item.freeQuotaType === 'daily' && item.freeQuotaCount > 0) {
      var today = EZ.todayKey();
      var usedD = rec.dailyDate === today ? (Number(rec.daily) || 0) : 0;
      return { type: 'daily', used: usedD, total: item.freeQuotaCount, remaining: Math.max(0, item.freeQuotaCount - usedD), label: '每日 ' + item.freeQuotaCount + ' 次免费' };
    }
    return null;
  }
  function costPreview(user, item) {
    var qs = quotaState(user, item);
    if (qs && qs.remaining > 0) return { type: 'free_quota', cost: 0, quota: qs, label: '使用 1 次免费额度' };
    var price = Number(item.price) || 0;
    if (price === 0) return { type: 'free', cost: 0, label: '免费使用，不消耗积分' };
    return { type: 'points', cost: price, label: '消耗 ' + price + ' 积分' };
  }

  /* ---------- draft ---------- */
  function draftKey(slug) { return 'ez_draft_' + slug; }
  function saveDraft(slug, inputs) { try { window.sessionStorage.setItem(draftKey(slug), JSON.stringify(inputs)); } catch (e) {} }
  function readDraft(slug) {
    try { var raw = window.sessionStorage.getItem(draftKey(slug)); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function clearDraft(slug) { try { window.sessionStorage.removeItem(draftKey(slug)); } catch (e) {} }

  /* ---------- routing ---------- */
  function parseRoute() {
    var raw = (window.location.hash || '#/').replace(/^#/, '');
    var idx = raw.indexOf('?');
    var path = idx >= 0 ? raw.slice(0, idx) : raw;
    var qs = idx >= 0 ? raw.slice(idx + 1) : '';
    var params = {};
    qs.split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      var k = decodeURIComponent(kv[0] || '');
      var v = kv.slice(1).join('=');
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
      if (k) params[k] = v;
    });
    if (!path) path = '/';
    return { path: path, params: params, raw: raw || '/' };
  }
  function buildQuery(params) {
    var parts = [];
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k];
      if (v === undefined || v === null || v === '') return;
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    });
    return parts.join('&');
  }
  function hrefFor(path, params) {
    var q = buildQuery(params || {});
    return '#' + path + (q ? '?' + q : '');
  }
  function navigate(hash) {
    hash = hash || '/';
    if (hash.charAt(0) === '#') hash = hash.slice(1);
    var target = '#' + hash;
    if (window.location.hash === target || (!window.location.hash && target === '#/')) {
      renderRoute();
    } else {
      window.location.hash = target;
    }
  }
  function safeRedirect(r) {
    if (!r) return '';
    if (typeof r !== 'string') return '';
    if (r.charAt(0) !== '/' || r.charAt(1) === '/') return '';
    if (r.indexOf('/login') === 0 || r.indexOf('/register') === 0) return '';
    return r;
  }
  function authBonus() {
    var rules = state().pointRules || {};
    return rules.registerBonusEnabled && Number(rules.registerBonus) > 0 ? Number(rules.registerBonus) : 0;
  }
  function focusAuthField() {
    var f = document.getElementById(ui.authTab === 'register' ? 'regEmail' : 'loginEmail');
    if (f) f.focus();
  }
  function openAuthModal(tab, redirect) {
    if (getUser()) { if (redirect) navigate(redirect); return; }
    var red = safeRedirect(redirect);
    if (!red && currentRoute && currentRoute.path !== '/login' && currentRoute.path !== '/register') red = currentRoute.raw;
    ui.authTab = tab === 'register' ? 'register' : 'login';
    ui.authError = '';
    ui.authRedirect = red;
    ui.paletteOpen = false; ui.mobileMenuOpen = false;
    ui.modal = { type: 'auth', tab: ui.authTab };
    renderOverlay();
    focusAuthField();
  }
  function switchAuthTab(tab) {
    ui.authTab = tab === 'register' ? 'register' : 'login';
    ui.authError = '';
    ui.modal = { type: 'auth', tab: ui.authTab };
    renderOverlay();
    focusAuthField();
  }
  function authFail(msg) { ui.authError = msg; renderOverlay(); }
  function consumeAuthRoute() {
    var r = parseRoute();
    if (r.path !== '/login' && r.path !== '/register') return;
    if (!getUser()) ui.pendingAuth = { tab: (r.path === '/register' || r.params.tab === 'register') ? 'register' : 'login', redirect: r.params.redirect || '' };
    var target = '#' + (safeRedirect(r.params.redirect) || '/');
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search + target); } catch (e) {}
  }

  /* ---------- UI state ---------- */
  var ui = {
    paletteOpen: false, paletteQuery: '', paletteIndex: 0,
    mobileMenuOpen: false,
    modal: null, pendingRegen: null,
    authTab: 'login', authError: '', authRedirect: '', pendingAuth: null,
    authValues: { loginEmail: '', loginPassword: '', regEmail: '', regPassword: '' },
    pointsFilter: 'all', recordsFilter: 'all'
  };
  var currentRoute = null;
  var runTimers = [];
  var currentSandbox = null;
  var currentResultRaw = null;

  function clearRunTimers() {
    runTimers.forEach(function (t) { clearTimeout(t); });
    runTimers = [];
    if (currentSandbox && currentSandbox.timers) currentSandbox.timers.forEach(function (t) { clearTimeout(t); });
    currentSandbox = null;
    currentResultRaw = null;
  }

  /* ---------- toast ---------- */
  function toast(msg, type) {
    var layer = document.getElementById('toastLayer');
    if (!layer) return;
    while (layer.children.length >= 3) layer.removeChild(layer.firstChild);
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.innerHTML = ic(type === 'error' ? 'info' : 'check-circle', 17) + '<span>' + esc(msg) + '</span>';
    layer.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2600);
  }

  function copyText(text, okMsg) {
    function done() { toast(okMsg || '已复制到剪贴板'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { toast('复制失败，请手动选择文本复制', 'error'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  /* ============================================================
     Header / footer / shell
  ============================================================ */
  function headerHtml(user, active) {
    return '<header class="site-header">' +
      '<div class="container header-inner">' +
        '<a class="logo" href="#/" aria-label="易运盈 EZTRAVIA 首页">' +
          '<span class="logo-mark">' + ic('compass', 20) + '</span>' +
          '<span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span>' +
        '</a>' +
        '<nav class="main-nav" aria-label="主导航">' +
          '<a href="#/" class="' + (active === 'home' ? 'active' : '') + '">首页</a>' +
          '<a href="#/navs" class="' + (active === 'navs' ? 'active' : '') + '">资源导航</a>' +
          '<a href="#/items" class="main-nav-ai' + (active === 'items' ? ' active' : '') + '">' + ic('sparkles', 15) + 'AI 工具</a>' +
          '<a href="#/contents" class="' + (active === 'contents' ? 'active' : '') + '">资讯</a>' +
          '<a href="#/courses" class="' + (active === 'courses' ? 'active' : '') + '">公开课程</a>' +
        '</nav>' +
        '<div class="header-actions">' +
          '<button class="header-search" type="button" data-action="open-palette" aria-label="搜索站点、AI 工具、资讯与课程">' + ic('search', 16) + '<span>搜索全站内容</span><kbd>Ctrl K</kbd></button>' +
          (user
            ? '<a class="points-pill" href="#/me/points" title="查看积分明细">' + ic('coins', 16) + '<span>' + esc(user.points) + ' 积分</span></a>' +
              '<div class="user-menu">' +
                '<button class="user-btn" type="button" data-action="toggle-user-menu" aria-label="账户菜单">' +
                  '<span class="avatar avatar-32" style="background:' + esc(user.avatarColor || '#045cf2') + '">' + esc(initial(user.name)) + '</span>' + ic('chevron-down', 14) +
                '</button>' +
                '<div class="user-dropdown" id="userDropdown" hidden>' +
                  '<div class="user-dropdown-head"><b>' + esc(user.name) + '</b><span>' + esc(user.email) + '</span></div>' +
                  '<a href="#/me">' + ic('user', 16) + ' 个人中心</a>' +
                  '<a href="#/me/points">' + ic('coins', 16) + ' 积分明细</a>' +
                  '<a href="#/me/records">' + ic('history', 16) + ' 调用记录</a>' +
                  '<button type="button" class="danger" data-action="logout">' + ic('logout', 16) + ' 退出登录</button>' +
                '</div>' +
              '</div>'
            : '<button class="btn btn-dark header-login-btn" type="button" data-action="open-auth" data-tab="login">登录 / 注册</button>') +
          '<button class="mobile-menu-btn" type="button" data-action="open-mobile-menu" aria-label="打开菜单">' + ic('menu', 20) + '</button>' +
        '</div>' +
      '</div>' +
    '</header>';
  }

  function footerHtml() {
    var navCount = onlineNavs().length;
    var itemCount = onlineItems().length;
    var contentCount = onlineContents().length;
    var courseCount = onlineCourses().length;
    return '<footer class="site-footer">' +
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<a class="logo" href="#/"><span class="logo-mark">' + ic('compass', 20) + '</span><span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span></a>' +
            '<p>易运盈 EZTRAVIA 是面向跨境从业者的服务门户：资源导航汇总常用站点，AI 工具在站内直接使用，资讯与公开课程持续更新。</p>' +
            '<div class="footer-badges"><span class="pill pill-neutral">' + navCount + ' 个资源站点</span><span class="pill pill-neutral">' + itemCount + ' 个 AI 工具</span><span class="pill pill-success">失败自动退回</span></div>' +
          '</div>' +
          '<div class="footer-col"><h4>探索</h4><a href="#/navs">资源导航</a><a href="#/items">AI 工具</a><a href="#/items?free=1">免费体验</a><a href="#/search">全局搜索</a></div>' +
          '<div class="footer-col"><h4>内容</h4><a href="#/contents">资讯</a><a href="#/contents?channel=policy">政策</a><a href="#/contents?channel=market">全球市场</a><a href="#/courses">公开课程</a></div>' +
          '<div class="footer-col"><h4>热门场景</h4><a href="#/navs?cat=market">市场洞察</a><a href="#/navs?cat=product">选品与商品</a><a href="#/navs?cat=marketing">营销与内容</a><a href="#/navs?cat=logistics">跨境物流</a><a href="#/navs?cat=compliance">合规与关务</a></div>' +
          '<div class="footer-col"><h4>账户</h4><a href="#/me">个人中心</a><a href="#/me/points">积分明细</a><a href="#/me/records">调用记录</a><button type="button" data-action="open-auth" data-tab="login">注册 / 登录</button></div>' +
          '<div class="footer-col"><h4>关于</h4><button type="button" data-action="open-legal" data-legal="agreement">用户协议</button><button type="button" data-action="open-legal" data-legal="privacy">隐私政策</button><button type="button" data-action="open-legal" data-legal="help">帮助与说明</button><a href="admin.html">管理后台</a></div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>© 2027 易运盈 EZTRAVIA · 跨境服务门户高保真交互原型（演示数据仅保存在本地浏览器）</span>' +
          '<span><button class="btn-text muted" type="button" data-action="reset-demo" style="font-size:12.5px">' + ic('refresh', 13) + ' 重置演示数据</button></span>' +
        '</div>' +
      '</div>' +
    '</footer>';
  }

  function mobileTabsHtml(user) {
    var path = currentRoute ? currentRoute.path : '/';
    var homeActive = path === '/';
    var navsActive = path === '/navs';
    var toolsActive = path === '/items' || path.indexOf('/item/') === 0 || path.indexOf('/tool/') === 0 || path.indexOf('/result/') === 0;
    var contentsActive = path === '/contents' || path.indexOf('/content/') === 0;
    var coursesActive = path === '/courses' || path.indexOf('/course/') === 0;
    var meActive = path.indexOf('/me') === 0;
    var meHref = '#/me';
    return '<nav class="mobile-tabs" aria-label="底部导航">' +
      '<a href="#/" class="' + (homeActive ? 'active' : '') + '">' + ic('compass', 21) + '首页</a>' +
      '<a href="#/navs" class="' + (navsActive ? 'active' : '') + '">' + ic('grid', 21) + '资源</a>' +
      '<a href="#/items" class="' + (toolsActive ? 'active' : '') + '">' + ic('sparkles', 21) + 'AI 工具</a>' +
      '<a href="#/contents" class="' + (contentsActive || coursesActive ? 'active' : '') + '">' + ic('doc', 21) + '资讯</a>' +
      '<a href="' + meHref + '" class="' + (meActive ? 'active' : '') + '">' + ic('user', 21) + '我的</a>' +
    '</nav>';
  }

  function shellHtml(viewHtml, active, user) {
    return headerHtml(user, active) + '<main id="main">' + viewHtml + '</main>' + footerHtml() + mobileTabsHtml(user);
  }

  /* ============================================================
     Tools & cards
  ============================================================ */
  function toolCard(item) {
    var cat = findCat(item.categoryId);
    var p = priceInfo(item);
    var color = item.color || cat.color || 'blue';
    var badgeCls = item.badge ? (/热门|热销/.test(item.badge) ? 'hot' : /新|精选/.test(item.badge) ? 'new' : '') : '';
    var badge = item.badge
      ? '<span class="tool-badge ' + badgeCls + '">' + esc(item.badge) + '</span>'
      : '';
    var tags = (item.tags || []).slice(0, 2).map(function (t) { return '<span class="mini-tag">' + esc(t) + '</span>'; }).join('');
    var fmt = item.renderType === 'html' ? 'HTML 看板' : 'Markdown';
    return '<a class="tool-card cat-' + esc(color) + '" href="#/item/' + esc(item.slug) + '">' +
      '<div class="tool-card-top">' +
        '<span class="tool-icon">' + ic(item.icon || 'sparkles', 24) + '</span>' +
        badge +
      '</div>' +
      '<h3>' + esc(item.name) + '</h3>' +
      '<p class="tool-sub">' + esc(item.subtitle) + '</p>' +
      '<div class="tool-card-meta">' + tags + '<span class="mini-tag format">' + ic(item.renderType === 'html' ? 'dashboard' : 'doc', 12) + ' ' + fmt + '</span></div>' +
      '<div class="tool-card-foot">' +
        '<div class="tool-price"><span class="p-main ' + (p.free ? 'free' : '') + '">' + esc(p.main) + '</span><span class="p-sub">' + esc(p.sub) + '</span></div>' +
        '<span class="tool-arrow">' + ic('arrow-up-right', 16) + '</span>' +
      '</div>' +
    '</a>';
  }

  function crumbsHtml(items) {
    return '<nav class="crumbs" aria-label="面包屑">' + items.map(function (it, idx) {
      var sep = idx > 0 ? '<span class="sep">' + ic('chevron-right', 13) + '</span>' : '';
      if (it.href) return sep + '<a href="' + it.href + '">' + esc(it.label) + '</a>';
      return sep + '<span class="current">' + esc(it.label) + '</span>';
    }).join('') + '</nav>';
  }

  /* ============================================================
     Home page (portal)
  ============================================================ */
  var HOME_CHANNEL_HINTS = { market: 'market', product: 'news', marketing: 'news', sales: 'news', logistics: 'news', compliance: 'policy', store: 'news', finance: 'policy' };

  function interestTokens(inv) {
    var out = [];
    var inputs = inv.inputs || {};
    Object.keys(inputs).forEach(function (k) {
      String(inputs[k] == null ? '' : inputs[k]).split(/[，,、;；\/|\s]+/).forEach(function (tok) {
        tok = tok.replace(/[。.!?！？:：()（）"“”']/g, '');
        if (tok.length >= 2 && tok.length <= 12 && !/^[0-9.%+\-]+$/.test(tok)) out.push(tok);
      });
    });
    return out;
  }

  function defaultContentOrder(a, b) {
    if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  }

  function homeContentPicks(n) {
    var all = onlineContents().slice().sort(defaultContentOrder);
    var user = getUser();
    if (!user) return all.slice(0, n || 3);
    var invs = user.invocations || [];
    if (!invs.length) return all.slice(0, n || 3);
    var terms = [];
    invs.forEach(function (inv) { terms = terms.concat(interestTokens(inv)); });
    var scored = all.map(function (c) {
      var hay = [c.title, c.summary, c.region, c.industry, (c.tags || []).join(' ')].join(' ');
      var score = 0;
      terms.forEach(function (t) { if (hay.indexOf(t) !== -1) score += 6; });
      invs.forEach(function (inv) {
        var catId = inv.itemSnapshot && inv.itemSnapshot.categoryId;
        if (catId && HOME_CHANNEL_HINTS[catId] === c.channel) score += 1.5;
      });
      return { c: c, score: score };
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return defaultContentOrder(a.c, b.c);
    });
    return scored.slice(0, n || 3).map(function (x) { return x.c; });
  }

  function heroNewsHtml() {
    var all = onlineContents();
    var picks = homeContentPicks(3);
    if (!picks.length) return '';
    var lead = picks[0];
    var lch = channelMeta(lead.channel);
    var lcolor = lead.color || lch.color;
    var rest = picks.slice(1).map(function (c) {
      var ch = channelMeta(c.channel);
      var color = c.color || ch.color;
      return '<a class="hero-news-item cat-' + esc(color) + '" href="#/content/' + esc(c.id) + '">' +
        '<span class="hero-news-dot"></span>' +
        '<span class="hero-news-item-main">' +
          '<b>' + esc(c.title) + '</b>' +
          '<span class="hero-news-meta">' + esc(ch.name) + ' · ' + esc(c.publishedAt || '') + '</span>' +
        '</span>' +
        '<span class="hero-news-go">' + ic('arrow-right', 14) + '</span>' +
      '</a>';
    }).join('');
    var who = getUser() ? '为你推荐' : '资讯精选';
    return '<aside class="hero-news" aria-label="' + who + '">' +
      '<div class="hero-news-head"><h2>' + who + '</h2><a href="#/contents">全部 ' + all.length + ' 条 ' + ic('arrow-right', 14) + '</a></div>' +
      '<a class="hero-lead cat-' + esc(lcolor) + '" href="#/content/' + esc(lead.id) + '">' +
        '<div class="hero-lead-top">' +
          '<span class="content-channel">' + ic(lch.icon, 13) + ' ' + esc(lch.name) + '</span>' +
          '<span class="content-date">' + esc(lead.publishedAt || '') + '</span>' +
        '</div>' +
        '<h3>' + esc(lead.title) + '</h3>' +
        '<p>' + esc(lead.summary) + '</p>' +
        '<div class="hero-lead-foot"><span>' + esc(lead.source || '易运盈') + '</span><span class="hero-lead-go">' + ic('arrow-up-right', 14) + '</span></div>' +
      '</a>' +
      '<div class="hero-news-list">' + rest + '</div>' +
    '</aside>';
  }

  function heroHtml() {
    var news = heroNewsHtml();
    return '<section class="portal-hero">' +
      '<div class="container">' +
        '<div class="hero-layout' + (news ? '' : ' no-news') + '">' +
          '<div class="hero-copy">' +
            announcementHtml() +
            '<h1>跨境资源、<span class="h1-nw">AI 工具</span>与资讯，<span class="text-gradient">一站直达</span></h1>' +
            '<form class="hero-search" id="heroSearchForm" role="search">' +
              '<span class="search-ico">' + ic('search', 19) + '</span>' +
              '<input id="heroSearchInput" type="text" placeholder="搜索站点、AI 工具、资讯或课程…" autocomplete="off" aria-label="搜索全站内容">' +
              '<button class="btn btn-primary" type="submit"><span class="btn-label">搜索</span>' + ic('arrow-right', 16) + '</button>' +
            '</form>' +
            '<div class="hero-trending"><span>热门搜索</span>' +
              '<button type="button" data-action="search-tag" data-q="海外经销商">海外经销商</button>' +
              '<button type="button" data-action="search-tag" data-q="报价">报价</button>' +
              '<button type="button" data-action="search-tag" data-q="关税">关税</button>' +
              '<button type="button" data-action="search-tag" data-q="哈萨克斯坦">哈萨克斯坦</button>' +
              '<button type="button" data-action="search-tag" data-q="TikTok">TikTok</button>' +
              '<button type="button" data-action="search-tag" data-q="利润测算">利润测算</button>' +
            '</div>' +
          '</div>' +
          news +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function navCard(nav) {
    var color = nav.color || 'blue';
    return '<a class="nav-card cat-' + esc(color) + '" href="' + esc(nav.url) + '" target="_blank" rel="noopener noreferrer" title="打开 ' + esc(nav.name) + '（新窗口）">' +
      '<span class="nav-mono">' + esc(navMono(nav)) + '</span>' +
      '<span class="nav-card-main">' +
        '<span class="nav-card-name">' + esc(nav.name) + '</span>' +
        '<span class="nav-card-domain">' + esc(navDomain(nav)) + '</span>' +
        '<span class="nav-card-desc">' + esc(nav.desc) + '</span>' +
      '</span>' +
      '<span class="nav-card-go">' + ic('arrow-up-right', 16) + '</span>' +
    '</a>';
  }

  function quickCard(nav) {
    var color = nav.color || 'blue';
    return '<a class="quick-link cat-' + esc(color) + '" href="' + esc(nav.url) + '" target="_blank" rel="noopener noreferrer" title="打开 ' + esc(nav.name) + '（' + esc(navDomain(nav)) + '）">' +
      '<span class="nav-mono">' + esc(navMono(nav)) + '</span>' +
      '<span class="ql-txt"><b>' + esc(nav.name) + '</b><span>' + esc(navDomain(nav)) + '</span></span>' +
      '<span class="ql-go">' + ic('arrow-up-right', 15) + '</span>' +
    '</a>';
  }

  function quickLinksHtml() {
    var all = sortNavs(onlineNavs());
    var picks = all.filter(function (n) { return n.featured; });
    if (picks.length < 10) {
      var extra = all.filter(function (n) { return picks.indexOf(n) === -1; });
      picks = picks.concat(extra);
    }
    picks = picks.slice(0, 10);
    if (!picks.length) return '';
    return '<section class="home-section">' +
      '<div class="container">' +
        '<div class="home-head"><h2>常用资源</h2><a href="#/navs">全部 ' + all.length + ' 个 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="quick-grid">' + picks.map(quickCard).join('') + '</div>' +
      '</div>' +
    '</section>';
  }

  function navSceneHtml() {
    var navs = onlineNavs();
    var blocks = enabledCategories().map(function (cat) {
      var list = sortNavs(navs.filter(function (n) { return n.categoryId === cat.id; }));
      if (!list.length) return '';
      var links = list.slice(0, 5).map(function (n) {
        return '<a class="scene-link cat-' + esc(cat.color) + '" href="' + esc(n.url) + '" target="_blank" rel="noopener noreferrer" title="打开 ' + esc(n.name) + '（新窗口）">' +
          '<span class="scene-link-mono">' + esc(navMono(n)) + '</span>' +
          '<span class="scene-link-txt"><b>' + esc(n.name) + '</b><span>' + esc(navDomain(n)) + '</span></span>' +
          '<span class="scene-link-go">' + ic('arrow-up-right', 14) + '</span>' +
        '</a>';
      }).join('');
      return '<div class="scene-block cat-' + esc(cat.color) + '">' +
        '<div class="scene-head">' +
          '<span class="scene-icon">' + ic(cat.icon, 19) + '</span>' +
          '<div class="scene-title"><b>' + esc(cat.name) + '</b></div>' +
          '<a class="scene-more" href="#/navs?cat=' + esc(cat.slug) + '">全部 ' + list.length + ' 个 ' + ic('arrow-right', 13) + '</a>' +
        '</div>' +
        '<div class="scene-links">' + links + '</div>' +
      '</div>';
    }).join('');
    if (!blocks) return '';
    return '<section class="home-section">' +
      '<div class="container">' +
        '<div class="home-head"><h2>按业务场景逛导航</h2><a href="#/navs">全部 ' + navs.length + ' 个站点 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="scene-grid">' + blocks + '</div>' +
      '</div>' +
    '</section>';
  }

  function showcaseAgents() {
    var list = onlineItems();
    if (!list.length) return [];
    var byRating = list.slice().sort(function (a, b) { return (b.rating || 0) - (a.rating || 0) || (b.popularity || 0) - (a.popularity || 0); });
    var picks = byRating.filter(function (i) { return i.featured; });
    if (picks.length < 4) {
      var rest = byRating.filter(function (i) { return picks.indexOf(i) === -1; });
      picks = picks.concat(rest);
    }
    return picks.slice(0, 4);
  }

  function aiCard(item) {
    var cat = findCat(item.categoryId);
    var p = priceInfo(item);
    var color = item.color || (cat && cat.color) || 'blue';
    var fmt = item.renderType === 'html' ? 'HTML 看板' : 'Markdown';
    var badgeCls = item.badge ? (/热门|人气/.test(item.badge) ? ' warm' : /精选/.test(item.badge) ? ' brand' : /免费/.test(item.badge) ? ' free' : '') : '';
    var badge = item.badge ? '<span class="ai-badge' + badgeCls + '">' + esc(item.badge) + '</span>' : '';
    return '<a class="ai-card cat-' + esc(color) + '" href="#/item/' + esc(item.slug) + '">' +
      '<div class="ai-top">' +
        '<span class="ai-icon">' + ic(item.icon || 'sparkles', 23) + '</span>' +
        badge +
      '</div>' +
      '<div class="ai-main">' +
        '<h3>' + esc(item.name) + '</h3>' +
        '<p>' + esc(item.subtitle) + '</p>' +
      '</div>' +
      '<div class="ai-foot">' +
        '<span class="ai-price' + (p.free ? ' free' : '') + '">' + esc(p.main) + '</span>' +
        '<span class="ai-fmt">' + ic(item.renderType === 'html' ? 'dashboard' : 'doc', 12) + ' ' + fmt + '</span>' +
        '<span class="ai-go">' + ic('arrow-right', 15) + '</span>' +
      '</div>' +
    '</a>';
  }

  function contentCard(c) {
    var ch = channelMeta(c.channel);
    var color = c.color || ch.color;
    return '<a class="content-card cat-' + esc(color) + '" href="#/content/' + esc(c.id) + '">' +
      '<div class="content-card-top">' +
        '<span class="content-channel">' + ic(ch.icon, 13) + ' ' + esc(ch.name) + '</span>' +
        '<span class="content-date">' + esc(c.publishedAt || '') + '</span>' +
      '</div>' +
      '<h3>' + esc(c.title) + '</h3>' +
      '<p>' + esc(c.summary) + '</p>' +
      '<div class="content-card-foot">' +
        '<span class="content-source">' + esc(c.source || '易运盈') + '</span>' +
        '<span class="content-go">' + ic('arrow-up-right', 15) + '</span>' +
      '</div>' +
    '</a>';
  }

  function courseCard(c) {
    var color = c.color || 'blue';
    return '<a class="course-card cat-' + esc(color) + '" href="#/course/' + esc(c.id) + '">' +
      '<div class="course-cover">' +
        '<span class="course-icon">' + ic(c.icon || 'play', 26) + '</span>' +
        '<span class="course-lessons">' + esc(c.lessons || 0) + ' 课时</span>' +
      '</div>' +
      '<div class="course-body">' +
        '<h3>' + esc(c.title) + '</h3>' +
        '<p>' + esc(c.subtitle) + '</p>' +
        '<div class="course-meta"><span>' + ic('user', 12) + ' ' + esc(c.teacher) + '</span><span>' + ic('clock', 12) + ' ' + esc(c.duration) + '</span></div>' +
      '</div>' +
    '</a>';
  }

  function toolboxCard(t) {
    var colorMap = { 'AI助手': 'violet', '计算': 'teal', '模板': 'blue', '数据连接': 'indigo', '导航': 'amber' };
    var color = colorMap[t.type] || 'blue';
    var prio = /P0/.test(t.priority) ? 'p0' : /P1/.test(t.priority) ? 'p1' : 'p2';
    return '<a class="toolbox-card cat-' + esc(color) + '" href="#/tool/' + esc(t.code) + '">' +
      '<div class="toolbox-top"><span class="toolbox-code">' + esc(t.code) + '</span><span class="toolbox-type">' + esc(t.type) + '</span><span class="toolbox-prio ' + prio + '">' + esc(t.priority) + '</span></div>' +
      '<h3>' + esc(t.name) + '</h3>' +
      '<p class="toolbox-stage">' + esc(t.stage) + ' · ' + esc(t.role) + '</p>' +
      '<p class="toolbox-out">' + esc(t.output) + '</p>' +
      '<div class="toolbox-foot"><span>查看说明</span>' + ic('arrow-right', 14) + '</div>' +
    '</a>';
  }

  function courseShowcaseHtml() {
    var all = onlineCourses().slice().sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    if (!all.length) return '';
    return '<section class="home-section home-courses">' +
      '<div class="container">' +
        '<div class="home-head"><h2>公开课程</h2><a href="#/courses">全部 ' + onlineCourses().length + ' 门 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="course-grid">' + all.slice(0, 3).map(courseCard).join('') + '</div>' +
      '</div>' +
    '</section>';
  }

  function agentShowcaseHtml() {
    var picks = showcaseAgents();
    if (!picks.length) return '';
    return '<section class="home-section">' +
      '<div class="container">' +
        '<div class="home-head"><h2>AI 工具</h2><a href="#/items">全部 ' + (onlineItems().length + toolboxAll().length) + ' 个 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="ai-grid">' + picks.map(aiCard).join('') + '</div>' +
      '</div>' +
    '</section>';
  }

  function announcementHtml() {
    var s = state().settings || {};
    var text = String(s.announcement || '').trim();
    if (!s.announcementEnabled || !text) return '';
    return '<div class="hero-notice" title="' + esc(text) + '">' +
      '<span class="hero-notice-ico">' + ic('megaphone', 14) + '</span>' +
      '<span class="hero-notice-text">' + esc(text) + '</span>' +
    '</div>';
  }

  function homeHtml() {
    return heroHtml() + agentShowcaseHtml() + quickLinksHtml() + courseShowcaseHtml();
  }

  /* ============================================================
     AI Agents page (#/items)
  ============================================================ */
  function catalogItems(params) {
    var q = (params.q || '').trim().toLowerCase();
    var list = onlineItems();
    if (params.cat) {
      var cat = findCatBySlug(params.cat);
      if (!cat || cat.status !== 'enabled') return [];
      list = list.filter(function (i) { return i.categoryId === cat.id; });
    }
    if (params.free === '1') list = list.filter(isFreeAccess);
    if (params.free === '0') list = list.filter(function (i) { return !isFreeAccess(i); });
    if (params.format === 'html' || params.format === 'markdown') list = list.filter(function (i) { return i.renderType === params.format; });
    if (q) {
      var tokens = q.split(/\s+/).filter(Boolean);
      list = list.filter(function (i) {
        var c = findCat(i.categoryId);
        var hay = [i.name, i.subtitle, i.desc, (i.tags || []).join(' '), c.name, formatLabel(i)].join(' ').toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      });
    }
    var sort = params.sort || 'hot';
    return list.slice().sort(function (a, b) {
      if (sort === 'rating') return (b.rating || 0) - (a.rating || 0) || (b.popularity || 0) - (a.popularity || 0);
      if (sort === 'price_asc') return (Number(a.price) || 0) - (Number(b.price) || 0) || (b.popularity || 0) - (a.popularity || 0);
      return (b.popularity || 0) - (a.popularity || 0);
    });
  }

  function countWith(base, changes) {
    var p = copy(base);
    Object.keys(changes).forEach(function (k) {
      var v = changes[k];
      if (v === undefined || v === null || v === '') delete p[k]; else p[k] = v;
    });
    return catalogItems(p).length;
  }

  function pageSearchHtml(q, placeholder) {
    return '<form class="page-search" id="pageSearchForm" role="search">' +
      '<span class="ps-ico">' + ic('search', 16) + '</span>' +
      '<input id="pageSearchInput" type="text" placeholder="' + esc(placeholder || '搜索站点、AI 智能体或场景…') + '" value="' + esc(q || '') + '" autocomplete="off" aria-label="搜索">' +
      '<button class="btn btn-dark btn-sm" type="submit">搜索</button>' +
    '</form>';
  }

  function toolTabsHtml(active) {
    var agentCount = onlineItems().length;
    var boxCount = toolboxAll().length;
    return '<div class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">' +
      '<a class="' + (active === 'agents' ? 'active' : '') + '" href="#/items">' + ic('sparkles', 14) + ' AI 智能体<span>' + agentCount + '</span></a>' +
      '<a class="' + (active === 'toolbox' ? 'active' : '') + '" href="#/items?tab=toolbox">' + ic('calculator', 14) + ' 工具箱<span>' + boxCount + '</span></a>' +
    '</div>';
  }

  function catalogPageHtml(route) {
    var path = route.path;
    var params = route.params;
    if (params.tab === 'toolbox') return toolboxPageHtml(route);
    var activeCat = params.cat || '';
    var activeCatObj = activeCat ? findCatBySlug(activeCat) : null;
    var list = catalogItems(params);

    function makeLink(changes) {
      var p = copy(params);
      Object.keys(changes).forEach(function (k) {
        var v = changes[k];
        if (v === undefined || v === null || v === '') delete p[k]; else p[k] = v;
      });
      return hrefFor(path, p);
    }

    var clearHref = hrefFor(path, {});
    var base = copy(params);
    delete base.sort;
    var catBase = omit(base, 'cat');
    var allCatCount = countWith(catBase, {});
    var catOptions = enabledCategories().map(function (c) {
      return { slug: c.slug, name: c.name, color: c.color, count: countWith(base, { cat: c.slug }) };
    });
    var freeAll = countWith(base, { free: undefined });
    var freeHas = countWith(base, { free: '1' });
    var freeNo = countWith(base, { free: '0' });
    var fmtAll = countWith(base, { format: undefined });
    var fmtMd = countWith(base, { format: 'markdown' });
    var fmtHtml = countWith(base, { format: 'html' });

    function opt(label, count, active, href) {
      return '<a class="filter-opt ' + (active ? 'active' : '') + '" href="' + href + '"><span>' + esc(label) + '</span><span class="count">' + count + '</span></a>';
    }

    var filterPanel = '<aside class="filter-panel" aria-label="筛选">' +
      '<div class="filter-group"><h4>业务场景</h4><div class="filter-options">' +
        opt('全部场景', allCatCount, !activeCat, makeLink({ cat: undefined })) +
        catOptions.map(function (c) { return opt(c.name, c.count, activeCat === c.slug, makeLink({ cat: c.slug })); }).join('') +
      '</div></div>' +
      '<div class="filter-group"><h4>费用</h4><div class="filter-options">' +
        opt('全部', freeAll, !params.free, makeLink({ free: undefined })) +
        opt('含免费额度', freeHas, params.free === '1', makeLink({ free: '1' })) +
        opt('按次消耗积分', freeNo, params.free === '0', makeLink({ free: '0' })) +
      '</div></div>' +
      '<div class="filter-group"><h4>输出格式</h4><div class="filter-options">' +
        opt('全部', fmtAll, !params.format, makeLink({ format: undefined })) +
        opt('Markdown 报告', fmtMd, params.format === 'markdown', makeLink({ format: 'markdown' })) +
        opt('HTML 看板', fmtHtml, params.format === 'html', makeLink({ format: 'html' })) +
      '</div></div>' +
    '</aside>';

    var chips = [];
    if (activeCatObj) chips.push({ label: activeCatObj.name, href: makeLink({ cat: undefined }) });
    if (params.free === '1') chips.push({ label: '含免费额度', href: makeLink({ free: undefined }) });
    if (params.free === '0') chips.push({ label: '按次消耗积分', href: makeLink({ free: undefined }) });
    if (params.format) chips.push({ label: params.format === 'html' ? 'HTML 看板' : 'Markdown 报告', href: makeLink({ format: undefined }) });
    if (params.sort && params.sort !== 'hot') {
      var sortMap = { rating: '评分最高', price_asc: '积分从低到高' };
      chips.push({ label: '排序：' + (sortMap[params.sort] || params.sort), href: makeLink({ sort: undefined }) });
    }
    var chipsHtml = chips.length
      ? '<div class="active-filters">' + chips.map(function (c) {
          return '<a class="active-filter" href="' + c.href + '">' + esc(c.label) + ' ' + ic('close', 12) + '</a>';
        }).join('') + '<a class="active-filter" style="background:#f2f4f8;color:#475467" href="' + clearHref + '">清除筛选 ' + ic('close', 12) + '</a></div>'
      : '';

    var crumbs = activeCatObj
      ? crumbsHtml([{ label: '首页', href: '#/' }, { label: 'AI 工具', href: '#/items' }, { label: activeCatObj.name }])
      : crumbsHtml([{ label: '首页', href: '#/' }, { label: 'AI 工具' }]);

    var sortOptions = [
      { v: 'hot', label: '最受欢迎' },
      { v: 'rating', label: '评分最高' },
      { v: 'price_asc', label: '积分从低到高' }
    ];
    var curSort = params.sort || 'hot';

    var grid = list.length
      ? '<div class="tool-grid">' + list.map(toolCard).join('') + '</div>'
      : '<div class="tool-grid"><div class="empty-state"><div class="empty-ico">' + ic('search', 24) + '</div><h3>没有找到匹配的 AI 工具</h3><p>试试更换关键词，或清除部分筛选条件看看。</p><div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="' + clearHref + '">清除全部筛选</a></div></div></div>';

    return '<div class="page-head">' +
      '<div class="container">' +
        crumbs +
        '<div class="page-head-row">' +
          '<div><h1>AI 工具</h1>' + toolTabsHtml('agents') + '</div>' +
          pageSearchHtml('', '在 AI 工具中搜索…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container catalog-layout">' +
      filterPanel +
      '<section class="catalog-main">' +
        '<div class="catalog-bar">' +
          '<div class="catalog-count">共 <b>' + list.length + '</b> 个 AI 智能体</div>' +
          '<div class="catalog-bar-right">' +
            '<select class="sort-select" data-action="catalog-sort" aria-label="排序方式">' +
              sortOptions.map(function (o) { return '<option value="' + o.v + '" ' + (curSort === o.v ? 'selected' : '') + '>' + o.label + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        chipsHtml +
        grid +
      '</section>' +
    '</div>';
  }

  /* ============================================================
     Toolbox view (#/items?tab=toolbox)
  ============================================================ */
  function toolboxPageHtml(route) {
    var params = route.params || {};
    var stage = params.stage || '';
    var type = params.type || '';
    var q = (params.q || '').trim();
    var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    var all = toolboxAll();
    var stages = toolboxStages();
    var types = toolboxTypes();

    function match(t, overrides) {
      var p = { stage: stage, type: type, q: q };
      Object.keys(overrides || {}).forEach(function (k) { if (overrides[k] !== undefined) p[k] = overrides[k]; });
      if (p.stage && t.stage !== p.stage) return false;
      if (p.type && t.type !== p.type) return false;
      if (p.q) {
        var hay = [t.code, t.name, t.stage, t.type, t.role, t.input, t.output, t.check].join(' ').toLowerCase();
        if (!p.q.toLowerCase().split(/\s+/).filter(Boolean).every(function (x) { return hay.indexOf(x) >= 0; })) return false;
      }
      return true;
    }
    var list = all.filter(function (t) { return match(t); });

    function makeLink(changes) {
      var p = copy(params);
      Object.keys(changes).forEach(function (k) {
        var v = changes[k];
        if (v === undefined || v === null || v === '') delete p[k]; else p[k] = v;
      });
      p.tab = 'toolbox';
      return hrefFor('/items', p);
    }
    function opt(label, count, active, href) {
      return '<a class="filter-opt ' + (active ? 'active' : '') + '" href="' + href + '"><span>' + esc(label) + '</span><span class="count">' + count + '</span></a>';
    }

    var filterPanel = '<aside class="filter-panel" aria-label="工具箱筛选">' +
      '<div class="filter-group"><h4>业务环节</h4><div class="filter-options">' +
        opt('全部环节', all.length, !stage, makeLink({ stage: undefined })) +
        stages.map(function (st) {
          var cnt = all.filter(function (t) { return match(t, { stage: st }); }).length;
          return opt(st, cnt, stage === st, makeLink({ stage: st }));
        }).join('') +
      '</div></div>' +
      '<div class="filter-group"><h4>工具类型</h4><div class="filter-options">' +
        opt('全部类型', all.length, !type, makeLink({ type: undefined })) +
        types.map(function (tp) {
          var cnt = all.filter(function (t) { return match(t, { type: tp }); }).length;
          return opt(tp, cnt, type === tp, makeLink({ type: tp }));
        }).join('') +
      '</div></div>' +
    '</aside>';

    var grid = list.length
      ? '<div class="toolbox-grid">' + list.map(toolboxCard).join('') + '</div>'
      : '<div class="toolbox-grid"><div class="empty-state"><div class="empty-ico">' + ic('search', 24) + '</div><h3>没有找到匹配的工具</h3><p>试试更换关键词，或清除部分筛选条件看看。</p><div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="' + makeLink({ stage: undefined, type: undefined }) + '">清除全部筛选</a></div></div></div>';

    return '<div class="page-head">' +
      '<div class="container">' +
        crumbsHtml([{ label: '首页', href: '#/' }, { label: 'AI 工具', href: '#/items' }, { label: '工具箱' }]) +
        '<div class="page-head-row">' +
          '<div><h1>AI 工具</h1>' + toolTabsHtml('toolbox') + '</div>' +
          pageSearchHtml(q, '在工具箱中搜索…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container catalog-layout">' +
      filterPanel +
      '<section class="catalog-main">' +
        '<div class="catalog-bar">' +
          '<div class="catalog-count">共 <b>' + list.length + '</b> 项工具' + (stage ? ' · ' + esc(stage) : '') + (type ? ' · ' + esc(type) : '') + '</div>' +
          '<div class="catalog-bar-right catalog-bar-note">' + ic('layers', 14) + ' 16 个环节 · 5 类形态</div>' +
        '</div>' +
        grid +
      '</section>' +
    '</div>';
  }

  function toolDetailPageHtml(code) {
    var t = findTool(code);
    if (!t) {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('calculator', 26) + '</div><h2>未找到这个工具条目</h2><p>链接可能已失效，或该条目已从工具箱目录移除。</p><div class="fail-actions"><a class="btn btn-primary" href="#/items?tab=toolbox">返回工具箱</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }
    var colorMap = { 'AI助手': 'violet', '计算': 'teal', '模板': 'blue', '数据连接': 'indigo', '导航': 'amber' };
    var color = colorMap[t.type] || 'blue';
    var prio = /P0/.test(t.priority) ? 'p0' : /P1/.test(t.priority) ? 'p1' : 'p2';
    return '<div class="page-head">' +
      '<div class="container">' +
        crumbsHtml([{ label: '首页', href: '#/' }, { label: 'AI 工具', href: '#/items' }, { label: '工具箱', href: '#/items?tab=toolbox' }, { label: t.name }]) +
      '</div>' +
    '</div>' +
    '<div class="container tool-detail-wrap">' +
      '<div class="tool-detail-card cat-' + esc(color) + '">' +
        '<div class="tool-detail-head">' +
          '<span class="nav-mono">' + esc(t.code) + '</span>' +
          '<div class="tool-detail-title"><span class="toolbox-type">' + esc(t.type) + '</span><h1>' + esc(t.name) + '</h1><div class="tool-detail-meta"><span>' + esc(t.stage) + '</span><span>' + esc(t.role) + '</span><span class="toolbox-prio ' + prio + '">' + esc(t.priority) + '</span></div></div>' +
        '</div>' +
        '<div class="tool-detail-grid">' +
          '<div class="tool-detail-item"><span>输入要求</span><p>' + esc(t.input) + '</p></div>' +
          '<div class="tool-detail-item"><span>产出说明</span><p>' + esc(t.output) + '</p></div>' +
          '<div class="tool-detail-item"><span>核对要点</span><p>' + esc(t.check) + '</p></div>' +
        '</div>' +
        '<div class="tool-detail-foot"><a class="btn btn-ghost btn-sm" href="#/items?tab=toolbox">' + ic('arrow-left', 15) + ' 返回工具箱</a><a class="btn btn-soft btn-sm" href="#/items?q=' + encodeURIComponent(t.name) + '">' + ic('sparkles', 15) + ' 查找同类 AI 智能体</a></div>' +
      '</div>' +
    '</div>';
  }

  /* ============================================================
     Navs page (#/navs) — external link directory
  ============================================================ */
  function navsPageHtml(route) {
    var params = route.params || {};
    var activeCat = params.cat || '';
    var all = onlineNavs();
    var cats = enabledCategories();
    var cat = activeCat ? findCatBySlug(activeCat) : null;

    if (activeCat && (!cat || cat.status !== 'enabled')) {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('compass', 26) + '</div><h2>该场景分类暂未开放</h2><p>运营团队可能正在整理该分类下的导航站点，你可以先浏览其他场景。</p><div class="fail-actions"><a class="btn btn-primary" href="#/navs">浏览全部导航站点</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }

    var counts = {};
    cats.forEach(function (c) { counts[c.id] = all.filter(function (n) { return n.categoryId === c.id; }).length; });
    var list = cat ? sortNavs(all.filter(function (n) { return n.categoryId === cat.id; })) : sortNavs(all);

    function opt(label, count, active, href) {
      return '<a class="filter-opt ' + (active ? 'active' : '') + '" href="' + href + '"><span>' + esc(label) + '</span><span class="count">' + count + '</span></a>';
    }

    var filterPanel = '<aside class="filter-panel" aria-label="站点分类">' +
      '<div class="filter-group"><h4>业务场景</h4><div class="filter-options">' +
        opt('全部站点', all.length, !activeCat, '#/navs') +
        cats.map(function (c) { return opt(c.name, counts[c.id], activeCat === c.slug, hrefFor('/navs', { cat: c.slug })); }).join('') +
      '</div></div>' +
    '</aside>';

    var crumbs = cat
      ? crumbsHtml([{ label: '首页', href: '#/' }, { label: '资源导航', href: '#/navs' }, { label: cat.name }])
      : crumbsHtml([{ label: '首页', href: '#/' }, { label: '资源导航' }]);
    var headTitle = cat ? esc(cat.name) : '资源导航';

    var body = '';
    if (!list.length) {
      body = '<div class="nav-grid"><div class="empty-state"><div class="empty-ico">' + ic('compass', 24) + '</div><h3>这个场景暂时还没有站点</h3><p>运营团队正在整理中，先看看其他场景吧。</p><div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="#/navs">浏览全部站点</a></div></div></div>';
    } else if (cat) {
      body = '<div class="nav-grid">' + list.map(navCard).join('') + '</div>';
    } else {
      body = cats.map(function (c) {
        var group = list.filter(function (n) { return n.categoryId === c.id; });
        if (!group.length) return '';
        return '<section class="nav-group cat-' + esc(c.color) + '">' +
          '<div class="nav-group-head">' +
            '<span class="nav-group-icon">' + ic(c.icon, 19) + '</span>' +
            '<div class="nav-group-title"><h2>' + esc(c.name) + '</h2></div>' +
            '<a class="nav-group-more" href="#/navs?cat=' + esc(c.slug) + '">全部 ' + group.length + ' 个 ' + ic('arrow-right', 14) + '</a>' +
          '</div>' +
          '<div class="nav-grid">' + group.map(navCard).join('') + '</div>' +
        '</section>';
      }).join('');
    }

    return '<div class="page-head">' +
      '<div class="container">' +
        crumbs +
        '<div class="page-head-row">' +
          '<div><h1>' + headTitle + '</h1></div>' +
          pageSearchHtml('', '搜索站点、网址或场景…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container catalog-layout navs-layout">' +
      filterPanel +
      '<section class="catalog-main">' +
        '<div class="catalog-bar">' +
          '<div class="catalog-count">共 <b>' + list.length + '</b> 个站点' + (cat ? ' · ' + esc(cat.name) : ' · 按热度排序') + '</div>' +
        '</div>' +
        body +
      '</section>' +
    '</div>';
  }

  /* ============================================================
     Content center (#/contents) — news / policy / market channels
  ============================================================ */
  function contentSearchText(c) {
    var ch = channelMeta(c.channel);
    return [c.title, c.summary, (c.body || []).join(' '), (c.tags || []).join(' '), c.source, c.region, c.industry, ch.name].join(' ').toLowerCase();
  }
  function sortContents(list) {
    return list.slice().sort(function (a, b) {
      if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
      return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
    });
  }
  function contentsPageHtml(route) {
    var params = route.params || {};
    var channel = params.channel || '';
    var activeChannel = CHANNELS.some(function (c) { return c.key === channel; }) ? channel : '';
    var q = (params.q || '').trim();
    var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    var all = onlineContents();
    var list = sortContents(all.filter(function (c) {
      if (activeChannel && c.channel !== activeChannel) return false;
      if (tokens.length) {
        var hay = contentSearchText(c);
        if (!tokens.every(function (t) { return hay.indexOf(t) >= 0; })) return false;
      }
      return true;
    }));
    var baseForChannel = all.filter(function (c) {
      if (tokens.length) {
        var hay = contentSearchText(c);
        if (!tokens.every(function (t) { return hay.indexOf(t) >= 0; })) return false;
      }
      return true;
    });
    var tabHtml = '<div class="channel-tabs" role="tablist" aria-label="内容频道">' +
      '<a class="' + (!activeChannel ? 'active' : '') + '" href="' + hrefFor('/contents', q ? { q: q } : {}) + '">全部<span>' + baseForChannel.length + '</span></a>' +
      CHANNELS.map(function (ch) {
        var cnt = baseForChannel.filter(function (c) { return c.channel === ch.key; }).length;
        var p = { channel: ch.key };
        if (q) p.q = q;
        return '<a class="' + (activeChannel === ch.key ? 'active' : '') + '" href="' + hrefFor('/contents', p) + '">' + ic(ch.icon, 14) + ' ' + esc(ch.name) + '<span>' + cnt + '</span></a>';
      }).join('') +
    '</div>';

    var activeMeta = activeChannel ? channelMeta(activeChannel) : null;
    var titleText = activeMeta ? activeMeta.name : '资讯';
    var body;
    if (!list.length) {
      body = '<div class="content-grid"><div class="empty-state"><div class="empty-ico">' + ic('doc', 24) + '</div><h3>' + (q ? '没有找到相关资讯' : '这个频道暂时还没有内容') + '</h3><p>' + (q ? '试试更换关键词，或切换其他频道看看。' : '运营团队正在整理内容，先看看其他频道吧。') + '</p><div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="#/contents">查看全部资讯</a></div></div></div>';
    } else {
      body = '<div class="content-grid">' + list.map(contentCard).join('') + '</div>';
    }
    return '<div class="page-head">' +
      '<div class="container">' +
        crumbsHtml([{ label: '首页', href: '#/' }, { label: '资讯', href: '#/contents' }, ...(activeMeta ? [{ label: activeMeta.name }] : [])]) +
        '<div class="page-head-row">' +
          '<div><h1>' + esc(titleText) + '</h1>' + tabHtml + '</div>' +
          pageSearchHtml(q, '在资讯中搜索…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container content-page">' +
      '<div class="catalog-bar">' +
        '<div class="catalog-count">共 <b>' + list.length + '</b> 条内容' + (activeMeta ? ' · ' + esc(activeMeta.name) + '频道' : '') + (q ? ' · 搜索「' + esc(q) + '」' : '') + '</div>' +
      '</div>' +
      body +
    '</div>';
  }

  function contentDetailPageHtml(id) {
    var c = findContent(id);
    if (!c || c.status !== 'published') {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('doc', 26) + '</div><h2>未找到这篇内容</h2><p>内容可能已下架，或链接已失效。</p><div class="fail-actions"><a class="btn btn-primary" href="#/contents">浏览资讯中心</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }
    var ch = channelMeta(c.channel);
    var color = c.color || ch.color;
    var paras = (c.body || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    var metaParts = [];
    metaParts.push('<span>' + ic('user', 14) + ' ' + esc(c.source || '易运盈') + '</span>');
    if (c.publishedAt) metaParts.push('<span>' + ic('calendar', 14) + ' ' + esc(c.publishedAt) + '</span>');
    if (c.snapshotAt) metaParts.push('<span>' + ic('clock', 14) + ' 资料快照 ' + esc(c.snapshotAt) + '</span>');
    if (c.region) metaParts.push('<span>' + ic('globe', 14) + ' ' + esc(c.region) + '</span>');
    if (c.industry) metaParts.push('<span>' + ic('layers', 14) + ' ' + esc(c.industry) + '</span>');
    var sourceLink = c.sourceUrl && isSafeUrl(c.sourceUrl)
      ? ' <a href="' + esc(c.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + ic('external-link', 13) + ' 查看来源</a>'
      : '';
    var related = sortContents(onlineContents().filter(function (x) { return x.id !== c.id; }).sort(function (a, b) {
      if ((b.channel === c.channel) !== (a.channel === c.channel)) return b.channel === c.channel ? 1 : -1;
      return 0;
    })).slice(0, 3);
    return '<div class="container article-page">' +
      crumbsHtml([{ label: '首页', href: '#/' }, { label: '资讯', href: '#/contents' }, { label: ch.name, href: '#/contents?channel=' + ch.key }, { label: c.title }]) +
      '<article class="article-card cat-' + esc(color) + '">' +
        '<div class="article-head">' +
          '<a class="content-channel" href="#/contents?channel=' + ch.key + '">' + ic(ch.icon, 13) + ' ' + esc(ch.name) + '</a>' +
          '<h1>' + esc(c.title) + '</h1>' +
          '<p class="article-summary">' + esc(c.summary) + '</p>' +
          '<div class="article-meta">' + metaParts.join('<span class="dot-sep"></span>') + '</div>' +
        '</div>' +
        '<div class="article-body">' + paras + '</div>' +
        '<div class="article-foot">' +
          '<div class="article-tags">' + (c.tags || []).map(function (t) { return '<span># ' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<div class="article-source">来源：' + esc(c.source || '易运盈') + sourceLink + '</div>' +
        '</div>' +
        '<div class="article-note">' + ic('info', 14) + ' 内容仅供信息参考，具体政策、税率与市场数据请以官方发布及平台后台为准。</div>' +
      '</article>' +
      (related.length ? '<section class="related-section article-related">' +
        '<div class="home-head"><h2>相关阅读</h2><a href="#/contents">全部 ' + onlineContents().length + ' 条 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="content-grid">' + related.map(contentCard).join('') + '</div>' +
      '</section>' : '') +
    '</div>';
  }

  /* ============================================================
     Courses (#/courses) — public display only
  ============================================================ */
  function courseSearchText(c) {
    return [c.title, c.subtitle, c.teacher, c.level, c.description, (c.tags || []).join(' '), (c.outline || []).join(' ')].join(' ').toLowerCase();
  }
  function sortCourses(list) {
    return list.slice().sort(function (a, b) {
      if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
      return (b.lessons || 0) - (a.lessons || 0);
    });
  }
  function coursesPageHtml(route) {
    var params = route.params || {};
    var q = (params.q || '').trim();
    var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    var list = sortCourses(onlineCourses().filter(function (c) {
      if (!tokens.length) return true;
      var hay = courseSearchText(c);
      return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
    }));
    var body = list.length
      ? '<div class="course-grid">' + list.map(courseCard).join('') + '</div>'
      : '<div class="course-grid"><div class="empty-state"><div class="empty-ico">' + ic('play', 24) + '</div><h3>' + (q ? '没有找到相关课程' : '暂时还没有公开课程') + '</h3><p>' + (q ? '试试更换关键词，或查看全部课程。' : '运营团队正在整理课程内容，稍后再来看看。') + '</p><div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="#/courses">查看全部课程</a></div></div></div>';
    return '<div class="page-head">' +
      '<div class="container">' +
        crumbsHtml([{ label: '首页', href: '#/' }, { label: '公开课程' }]) +
        '<div class="page-head-row">' +
          '<div><h1>公开课程</h1></div>' +
          pageSearchHtml(q, '搜索课程、讲师或主题…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container course-page">' +
      '<div class="catalog-bar"><div class="catalog-count">共 <b>' + list.length + '</b> 门课程' + (q ? ' · 搜索「' + esc(q) + '」' : '') + '</div></div>' +
      body +
    '</div>';
  }

  function courseDetailPageHtml(id) {
    var c = findCourse(id);
    if (!c || c.status !== 'online') {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('play', 26) + '</div><h2>未找到这门课程</h2><p>课程可能已下架，或链接已失效。</p><div class="fail-actions"><a class="btn btn-primary" href="#/courses">浏览公开课程</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }
    var color = c.color || 'blue';
    var related = sortCourses(onlineCourses().filter(function (x) { return x.id !== c.id; })).slice(0, 3);
    var outline = (c.outline || []).map(function (o, i) {
      return '<li><i>' + (i + 1) + '</i><span>' + esc(o) + '</span></li>';
    }).join('');
    return '<div class="container course-detail-page">' +
      crumbsHtml([{ label: '首页', href: '#/' }, { label: '公开课程', href: '#/courses' }, { label: c.title }]) +
      '<section class="course-hero cat-' + esc(color) + '">' +
        '<div class="course-hero-cover"><span class="course-icon">' + ic(c.icon || 'play', 40) + '</span></div>' +
        '<div class="course-hero-main">' +
          '<div class="detail-badges"><span class="pill pill-neutral">' + ic('award', 13) + ' ' + esc(c.level || '入门') + '</span><span class="pill pill-neutral">' + ic('video', 13) + ' ' + esc(c.lessons || 0) + ' 课时</span></div>' +
          '<h1>' + esc(c.title) + '</h1>' +
          '<p class="course-hero-sub">' + esc(c.subtitle) + '</p>' +
          '<div class="detail-meta">' +
            '<span>' + ic('user', 14) + ' ' + esc(c.teacher) + '</span><span class="dot-sep"></span>' +
            '<span>' + ic('clock', 14) + ' ' + esc(c.duration) + '</span><span class="dot-sep"></span>' +
            '<span>' + ic('tag', 14) + ' ' + (c.tags || []).map(esc).join(' / ') + '</span>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="course-detail-grid">' +
        '<section class="course-card-panel">' +
          '<h2>' + ic('info', 18) + ' 课程简介</h2>' +
          '<p>' + esc(c.description) + '</p>' +
        '</section>' +
        '<section class="course-card-panel">' +
          '<h2>' + ic('layers', 18) + ' 课程大纲</h2>' +
          '<ol class="course-outline">' + outline + '</ol>' +
        '</section>' +
      '</div>' +
      (related.length ? '<section class="related-section">' +
        '<div class="home-head"><h2>更多课程</h2><a href="#/courses">全部 ' + onlineCourses().length + ' 门 ' + ic('arrow-right', 14) + '</a></div>' +
        '<div class="course-grid">' + related.map(courseCard).join('') + '</div>' +
      '</section>' : '') +
    '</div>';
  }

  /* ============================================================
     Global search page (#/search)
  ============================================================ */
  function searchPageHtml(route) {
    var q = (route.params.q || '').trim();
    var tokens = q ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
    var items = [], navs = [], toolbox = [], contents = [], courses = [];
    if (tokens.length) {
      items = onlineItems().filter(function (i) {
        var c = findCat(i.categoryId);
        var hay = [i.name, i.subtitle, i.desc, (i.tags || []).join(' '), c.name, formatLabel(i)].join(' ').toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      }).sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
      navs = sortNavs(onlineNavs().filter(function (n) {
        return tokens.every(function (t) { return navSearchText(n).indexOf(t) >= 0; });
      }));
      toolbox = toolboxAll().filter(function (t) {
        var hay = [t.code, t.name, t.stage, t.type, t.role, t.input, t.output, t.check].join(' ').toLowerCase();
        return tokens.every(function (x) { return hay.indexOf(x) >= 0; });
      });
      contents = sortContents(onlineContents().filter(function (c) {
        var hay = contentSearchText(c);
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      }));
      courses = sortCourses(onlineCourses().filter(function (c) {
        var hay = courseSearchText(c);
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      }));
    }
    var total = items.length + navs.length + toolbox.length + contents.length + courses.length;
    var hot = ['海外经销商', '报价', '关税', '哈萨克斯坦', 'TikTok', '利润测算'];
    var hotHtml = '<div class="search-hot"><span>热门搜索</span>' + hot.map(function (k) {
      return '<button type="button" data-action="search-tag" data-q="' + esc(k) + '">' + esc(k) + '</button>';
    }).join('') + '</div>';

    var quickLinks = '<div class="search-quick-links">' +
      '<a class="btn btn-ghost btn-sm" href="#/navs">' + ic('compass', 15) + ' 资源导航</a>' +
      '<a class="btn btn-ghost btn-sm" href="#/items">' + ic('sparkles', 15) + ' AI 工具</a>' +
      '<a class="btn btn-ghost btn-sm" href="#/contents">' + ic('doc', 15) + ' 资讯</a>' +
      '<a class="btn btn-ghost btn-sm" href="#/courses">' + ic('play', 15) + ' 公开课程</a>' +
    '</div>';

    var headTitle = q ? '搜索「' + esc(q) + '」' : '全局搜索';

    var body = '';
    if (!q) {
      body = '<div class="search-empty">' +
        '<div class="empty-ico">' + ic('search', 24) + '</div>' +
        '<h3>输入关键词开始搜索</h3>' +
        '<p>可以搜站点名称或网址（如 Google Trends、1688），也可以搜业务需求（如 Listing、收款、合规）。</p>' +
        hotHtml + quickLinks +
      '</div>';
    } else if (!total) {
      body = '<div class="search-empty">' +
        '<div class="empty-ico">' + ic('search', 24) + '</div>' +
        '<h3>没有找到「' + esc(q) + '」相关的结果</h3>' +
        '<p>换一个更短的关键词试试，或者直接浏览资源导航与 AI 工具。</p>' +
        hotHtml + quickLinks +
      '</div>';
    } else {
      if (navs.length) {
        body += '<section class="search-group">' +
          '<div class="search-group-head"><h2>' + ic('compass', 19) + ' 资源导航<span>' + navs.length + '</span></h2></div>' +
          '<div class="nav-grid">' + navs.map(navCard).join('') + '</div>' +
        '</section>';
      }
      if (items.length) {
        body += '<section class="search-group">' +
          '<div class="search-group-head"><h2>' + ic('sparkles', 19) + ' AI 智能体<span>' + items.length + '</span></h2></div>' +
          '<div class="tool-grid">' + items.map(toolCard).join('') + '</div>' +
        '</section>';
      }
      if (toolbox.length) {
        body += '<section class="search-group">' +
          '<div class="search-group-head"><h2>' + ic('calculator', 19) + ' 工具箱<span>' + toolbox.length + '</span></h2><a class="btn-text" href="#/items?tab=toolbox&q=' + encodeURIComponent(q) + '">查看全部 ' + ic('arrow-right', 14) + '</a></div>' +
          '<div class="toolbox-grid">' + toolbox.slice(0, 8).map(toolboxCard).join('') + '</div>' +
        '</section>';
      }
      if (contents.length) {
        body += '<section class="search-group">' +
          '<div class="search-group-head"><h2>' + ic('doc', 19) + ' 资讯<span>' + contents.length + '</span></h2></div>' +
          '<div class="content-grid">' + contents.slice(0, 6).map(contentCard).join('') + '</div>' +
        '</section>';
      }
      if (courses.length) {
        body += '<section class="search-group">' +
          '<div class="search-group-head"><h2>' + ic('play', 19) + ' 公开课程<span>' + courses.length + '</span></h2></div>' +
          '<div class="course-grid">' + courses.slice(0, 6).map(courseCard).join('') + '</div>' +
        '</section>';
      }
    }

    return '<div class="page-head">' +
      '<div class="container">' +
        crumbsHtml([{ label: '首页', href: '#/' }, { label: '搜索' }]) +
        '<div class="page-head-row">' +
          '<div><h1>' + headTitle + '</h1></div>' +
          pageSearchHtml(q, '搜索站点、AI 工具、资讯或课程…') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="container search-body">' + body + '</div>';
  }

  /* ============================================================
     Detail page
  ============================================================ */
  function clipText(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  function previewHtml(item) {
    var fields = (item.form || []).map(function (f) { return String(f.label || f.key || '').replace(/（.*?）|\(.*?\)/g, '').trim(); }).filter(Boolean);
    if (item.renderType === 'html') {
      var labels = fields.length ? fields.slice(0, 3) : ['关键指标', '维度评估', '行动建议'];
      var bars = labels.map(function (label, i) { var pct = [84, 72, 79][i] || 76; return { label: clipText(label, 6), pct: pct, value: String(pct) }; });
      return '<div class="output-preview">' +
        '<div class="output-preview-head"><span class="op-label">输出示例预览</span><span class="pill pill-neutral">' + ic('dashboard', 13) + ' HTML 看板</span></div>' +
        '<div class="preview-html cat-' + esc(item.color || 'blue') + '">' +
          '<div class="preview-ring"><b>86</b></div>' +
          '<div class="preview-html-bars">' + bars.map(function (b) {
            return '<div class="preview-html-bar"><span>' + esc(b.label) + '</span><div class="track"><i style="width:' + b.pct + '%"></i></div><span style="text-align:right">' + esc(b.value) + '</span></div>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="output-note">' + ic('info', 14) + ' ' + esc(item.outputDesc || '生成完成后在安全沙箱中展示 HTML 看板') + '</div>' +
      '</div>';
    }
    var kpis = [
      { label: '输入摘要', value: (item.form || []).length + ' 项' },
      { label: '关键发现', value: '3 条' },
      { label: '行动建议', value: '4 条' }
    ];
    return '<div class="output-preview">' +
      '<div class="output-preview-head"><span class="op-label">输出示例预览</span><span class="pill pill-neutral">' + ic('doc', 13) + ' Markdown 报告</span></div>' +
      '<div class="preview-doc">' +
        '<div class="preview-doc-title">' + esc(item.name + ' · 示例报告') + '</div>' +
        '<div class="preview-doc-quote">已根据你的输入生成结构化报告：包含输入摘要、核心发现、建议行动与说明。</div>' +
        '<div class="preview-doc-grid">' + kpis.map(function (k) { return '<div class="preview-doc-kpi"><span>' + esc(k.label) + '</span><b>' + esc(k.value) + '</b></div>'; }).join('') + '</div>' +
        '<div class="preview-doc-lines"><i></i><i></i><i></i></div>' +
      '</div>' +
      '<div class="output-note">' + ic('info', 14) + ' ' + esc(item.outputDesc || '生成完成后直接在线阅读完整报告') + '</div>' +
    '</div>';
  }

  function fieldHtml(f, draft) {
    var val = draft && draft[f.key] !== undefined && draft[f.key] !== null ? draft[f.key] : (f.value !== undefined && f.value !== null ? f.value : '');
    var reqStar = f.required ? '<span class="req">*</span>' : '';
    var control;
    if (f.type === 'select') {
      var opts = f.options || [];
      if (val === '' || val === undefined || val === null) val = opts[0] || '';
      control = '<select class="select" id="f_' + esc(f.key) + '" name="' + esc(f.key) + '">' +
        opts.map(function (o) { return '<option value="' + esc(o) + '"' + (String(o) === String(val) ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
      '</select>';
    } else if (f.type === 'textarea') {
      control = '<textarea class="textarea" id="f_' + esc(f.key) + '" name="' + esc(f.key) + '" rows="' + (f.rows || 3) + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(val) + '</textarea>';
    } else {
      var type = f.type === 'number' ? 'number' : 'text';
      control = '<input class="input" id="f_' + esc(f.key) + '" name="' + esc(f.key) + '" type="' + type + '"' +
        (type === 'number' ? ' step="any" inputmode="decimal"' : '') +
        ' value="' + esc(String(val)) + '" placeholder="' + esc(f.placeholder || '') + '" autocomplete="off">';
    }
    return '<div class="field" data-field="' + esc(f.key) + '">' +
      '<label class="field-label" for="f_' + esc(f.key) + '"><span>' + esc(f.label) + reqStar + '</span></label>' +
      control +
      '<div class="form-error-text" data-err="' + esc(f.key) + '" hidden></div>' +
    '</div>';
  }

  function runCardHtml(item) {
    var user = getUser();
    var p = priceInfo(item);
    var draft = readDraft(item.slug) || {};
    var qs = user ? quotaState(user, item) : null;
    var cp = user ? costPreview(user, item) : null;
    var priceSub;
    if (qs && qs.remaining > 0) priceSub = '你还有 ' + qs.remaining + ' 次免费额度';
    else priceSub = p.sub;

    var fields = (item.form || []).map(function (f) { return fieldHtml(f, draft); }).join('');

    var costHtml;
    if (!user) {
      costHtml = '<div class="run-cost" style="margin-top:2px"><div class="run-cost-main">' + ic('gift', 16) + '<span>登录后自动优先抵扣免费额度</span></div><b>' + (p.price > 0 ? p.price + ' 积分/次' : '免费') + '</b></div>';
    } else if (cp.type === 'free_quota') {
      costHtml = '<div class="run-cost free" style="margin-top:2px"><div class="run-cost-main">' + ic('gift', 16) + '<span>本次使用免费额度</span></div><b>剩余 ' + cp.quota.remaining + ' 次</b></div>';
    } else if (cp.type === 'free') {
      costHtml = '<div class="run-cost free" style="margin-top:2px"><div class="run-cost-main">' + ic('check-circle', 16) + '<span>免费使用，不消耗积分</span></div><b>0 积分</b></div>';
    } else {
      costHtml = '<div class="run-cost" style="margin-top:2px"><div class="run-cost-main">' + ic('coins', 16) + '<span>本次将消耗积分</span></div><b>' + cp.cost + ' 积分</b></div>';
    }

    var btnHtml;
    if (!user) {
      btnHtml = '<button type="submit" class="btn btn-primary run-submit" style="margin-top:2px">' + ic('sparkles', 17) + ' 登录后开始使用</button>' +
        '<div class="run-balance" style="margin-top:0"><span>还没有账号？<button type="button" data-action="open-auth" data-tab="register" data-redirect="/item/' + esc(item.slug) + '">注册即送 ' + authBonus() + ' 积分</button></span><button type="button" data-action="open-auth" data-tab="login">演示账号一键登录</button></div>';
    } else {
      var insufficient = cp.type === 'points' && user.points < cp.cost;
      if (insufficient) {
        btnHtml = '<button type="submit" class="btn run-submit warn" style="margin-top:2px" disabled>' + ic('coins', 17) + ' 积分不足，还差 ' + (cp.cost - user.points) + ' 积分</button>' +
          '<div class="run-balance" style="margin-top:0"><span>当前余额 ' + esc(user.points) + ' 积分</span><a href="#/me/points">查看积分明细 →</a></div>';
      } else {
        var label = cp.type === 'free_quota' ? '开始生成 · 使用免费额度' : cp.type === 'free' ? '免费开始使用' : '开始生成 · 消耗 ' + cp.cost + ' 积分';
        btnHtml = '<button type="submit" class="btn btn-primary run-submit" style="margin-top:2px">' + ic('sparkles', 17) + ' ' + label + '</button>' +
          '<div class="run-balance" style="margin-top:0"><span>当前余额 ' + esc(user.points) + ' 积分</span><a href="#/me/points">积分明细 →</a></div>';
      }
    }

    return '<div class="run-card cat-' + esc(item.color || 'blue') + '">' +
      '<div class="run-card-top">' +
        '<div><div class="run-price-main">' + esc(p.main) + '</div><div class="run-price-sub">' + esc(priceSub) + '</div></div>' +
        '<span class="pill pill-neutral">' + ic('shieldCheck', 13) + ' 失败自动退回</span>' +
      '</div>' +
      '<div class="run-card-divider"></div>' +
      '<form class="run-form" id="invokeForm" data-slug="' + esc(item.slug) + '" novalidate>' +
        fields + costHtml + btnHtml +
      '</form>' +
      '<div class="run-trust"><span>' + ic('shieldCheck', 14) + ' 失败自动退回</span><span>' + ic('lock', 14) + ' 结果仅自己可见</span><span>' + ic('clock', 14) + ' ' + esc(item.outputTime || '约 10 秒') + '</span></div>' +
    '</div>';
  }

  function detailPageHtml(slug) {
    var item = findItemBySlug(slug);
    if (!item) {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('compass', 26) + '</div><h2>未找到这个 AI 智能体</h2><p>链接可能已失效，或该 AI 智能体已被移除。你可以先看看其他 AI 智能体。</p><div class="fail-actions"><a class="btn btn-primary" href="#/items">浏览全部 AI 智能体</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }
    var cat = findCat(item.categoryId);
    if (item.status !== 'online' || !cat || cat.status !== 'enabled') {
      var stateTitle = item.status === 'draft' ? '该 AI 智能体尚未上架' : (item.status === 'offline' ? '该 AI 智能体已下架' : '该 AI 智能体暂不可用');
      if (!cat || cat.status !== 'enabled') stateTitle = '该 AI 智能体所属分类暂未开放';
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('compass', 26) + '</div><h2>' + stateTitle + '</h2><p>它可能正在优化中，或被运营团队暂时下线。你可以先浏览其他 AI 智能体。</p><div class="fail-actions"><a class="btn btn-primary" href="#/items">浏览全部 AI 智能体</a><a class="btn btn-ghost" href="#/">返回首页</a></div></div></div>';
    }
    var color = item.color || cat.color || 'blue';
    var related = relatedItems(item, 3);
    var isHtml = item.renderType === 'html';

    return '<div class="container detail-page">' +
      crumbsHtml([{ label: '首页', href: '#/' }, { label: 'AI 智能体', href: '#/items' }, { label: cat.name, href: '#/items?cat=' + cat.slug }, { label: item.name }]) +
      '<div class="detail-hero cat-' + esc(color) + '">' +
        '<div class="detail-icon">' + ic(item.icon || 'sparkles', 36) + '</div>' +
        '<div class="detail-head-main">' +
          '<div class="detail-badges">' +
            '<span class="pill pill-violet">' + ic('sparkles', 13) + ' AI 智能体</span>' +
            '<span class="pill pill-neutral">' + ic(isHtml ? 'dashboard' : 'doc', 13) + ' ' + formatLabel(item) + '</span>' +
            (item.badge ? '<span class="pill pill-warning">' + ic('flame', 13) + ' ' + esc(item.badge) + '</span>' : '') +
          '</div>' +
          '<h1>' + esc(item.name) + '</h1>' +
          '<p class="detail-sub">' + esc(item.subtitle) + '</p>' +
          '<div class="detail-meta">' +
            '<span>' + ic('grid', 14) + ' ' + esc(cat.name) + '</span><span class="dot-sep"></span>' +
            '<span>' + ic('shieldCheck', 14) + ' 能力由' + providerLabel(item) + '提供</span><span class="dot-sep"></span>' +
            '<span>' + ic('star', 14) + ' ' + (item.rating || '4.8') + ' 分 · ' + fmtCount(item.popularity || 0) + ' 次使用</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="detail-layout">' +
        '<div class="detail-main">' +
          '<section class="detail-section">' +
            '<h2>' + ic('info', 18) + ' 它能帮你做什么</h2>' +
            '<p class="detail-desc">' + esc(item.desc) + '</p>' +
            '<div class="highlight-list">' + (item.highlights || []).map(function (h) {
              return '<div class="highlight-item"><span class="hi-ico">' + ic('check-circle', 18) + '</span><span>' + esc(h) + '</span></div>';
            }).join('') + '</div>' +
          '</section>' +
          '<section class="detail-section">' +
            '<h2>' + ic('doc', 18) + ' 输出示例 <span class="sec-hint">' + esc(item.outputTime || '') + '</span></h2>' +
            previewHtml(item) +
          '</section>' +
          '<section class="detail-section">' +
            '<h2>' + ic('layers', 18) + ' 适用场景与标签</h2>' +
            '<div class="tag-cloud">' + (item.tags || []).map(function (t) { return '<span># ' + esc(t) + '</span>'; }).join('') + '</div>' +
          '</section>' +
          '<section class="detail-section">' +
            '<h2>' + ic('compass', 18) + ' 使用说明</h2>' +
            '<div class="detail-steps">' +
              '<div class="detail-step"><b><i>1</i> 填写业务信息</b><span>在表单中填写目标市场、品类或核心参数，信息越具体，生成结果越有针对性。</span></div>' +
              '<div class="detail-step"><b><i>2</i> 提交并等待生成</b><span>系统按免费额度与积分规则自动结算，通常' + esc(item.outputTime || '数秒内') + '完成。</span></div>' +
              '<div class="detail-step"><b><i>3</i> 查看与复用</b><span>' + (isHtml ? '在安全沙箱中查看 HTML 看板；重新生成将按规则再次计费。' : '直接在线阅读或复制 Markdown 报告；重新生成将按规则再次计费。') + '</span></div>' +
            '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="detail-rail">' + runCardHtml(item) + '</aside>' +
      '</div>' +
      (related.length ? '<section class="related-section">' +
        '<div class="section-head"><div><div class="section-eyebrow">KEEP EXPLORING</div><h2 class="section-title" style="font-size:24px">继续探索</h2></div><a class="btn-text" href="#/items">查看全部 ' + ic('arrow-right', 15) + '</a></div>' +
        '<div class="tool-grid">' + related.map(toolCard).join('') + '</div>' +
      '</section>' : '') +
    '</div>';
  }

  /* ============================================================
     Invocation
  ============================================================ */
  function collectForm(form) {
    var data = {};
    Array.prototype.forEach.call(form.querySelectorAll('[name]'), function (el) {
      data[el.name] = el.value.trim();
    });
    return data;
  }

  function validateInvokeForm(form, item) {
    var ok = true, firstBad = null;
    (item.form || []).forEach(function (f) {
      var el = form.querySelector('[name="' + f.key + '"]');
      if (!el) return;
      var val = el.value.trim();
      var err = '';
      if (f.required && !val) err = '请填写「' + f.label.replace(/（选填）/, '') + '」';
      else if (f.type === 'number' && val !== '' && (isNaN(Number(val)) || Number(val) < 0)) err = '请输入有效的数字';
      var errEl = form.querySelector('[data-err="' + f.key + '"]');
      if (err) {
        ok = false;
        el.classList.add('error');
        if (errEl) { errEl.textContent = err; errEl.hidden = false; }
        if (!firstBad) firstBad = el;
      } else {
        el.classList.remove('error');
        if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
      }
    });
    if (firstBad) firstBad.focus();
    return ok;
  }

  function submitInvoke(item, inputs) {
    var s = state();
    var user = getUser();
    if (!user) {
      saveDraft(item.slug, inputs);
      openAuthModal('login', '/item/' + item.slug);
      return;
    }
    var live = findItemById(item.id) || item;
    var cat = findCat(live.categoryId);
    if (live.status !== 'online' || !cat || cat.status !== 'enabled') {
      toast('该 AI 智能体已下架或暂不可用', 'error');
      return;
    }
    var cp = costPreview(user, live);
    if (cp.type === 'points' && user.points < cp.cost) {
      toast('积分不足，还差 ' + (cp.cost - user.points) + ' 积分', 'error');
      return;
    }
    var now = EZ.now();
    var invId = EZ.uid('inv');
    var reqId = EZ.uid('req');
    if (cp.type === 'free_quota') {
      if (!user.freeQuota) user.freeQuota = {};
      if (!user.freeQuota[live.id]) user.freeQuota[live.id] = {};
      if (cp.quota.type === 'first_n_total') {
        user.freeQuota[live.id].total = (Number(user.freeQuota[live.id].total) || 0) + 1;
      } else {
        var today = EZ.todayKey();
        var rec = user.freeQuota[live.id];
        if (rec.dailyDate !== today) { rec.dailyDate = today; rec.daily = 0; }
        rec.daily = (Number(rec.daily) || 0) + 1;
      }
    } else if (cp.type === 'points') {
      user.points -= cp.cost;
      user.pointsSpent = (Number(user.pointsSpent) || 0) + cp.cost;
      user.ledger = user.ledger || [];
      user.ledger.unshift({
        id: EZ.uid('lg'), bizType: 'invoke_spend', delta: -cp.cost, balanceAfter: user.points,
        refType: 'invocation', refId: invId, remark: '调用「' + live.name + '」', createdAt: now
      });
    }
    var snapshot = {
      name: live.name, slug: live.slug, type: live.type, renderType: live.renderType, icon: live.icon, color: live.color,
      categoryId: live.categoryId, price: live.price, freeQuotaType: live.freeQuotaType, freeQuotaCount: live.freeQuotaCount
    };
    var record = {
      id: invId, itemId: live.id, slug: live.slug, itemSnapshot: snapshot, inputs: inputs,
      clientRequestId: reqId, status: 'running',
      usedQuotaType: cp.type === 'points' ? 'points' : 'free',
      pointsCost: cp.type === 'points' ? cp.cost : 0, pointsRefunded: 0,
      durationMs: 0, createdAt: now, finishedAt: null, startedAt: Date.now()
    };
    user.invocations = user.invocations || [];
    user.invocations.unshift(record);
    persist();
    clearDraft(live.slug);
    navigate('/result/' + invId);
  }

  function handleInvokeSubmit(form) {
    var slug = form.getAttribute('data-slug');
    var item = findItemBySlug(slug);
    if (!item) { toast('该 AI 智能体不存在', 'error'); return; }
    var inputs = collectForm(form);
    var user = getUser();
    if (!user) {
      saveDraft(slug, inputs);
      openAuthModal('login', '/item/' + slug);
      return;
    }
    if (!validateInvokeForm(form, item)) {
      toast('请先补全必填信息', 'error');
      return;
    }
    submitInvoke(item, inputs);
  }

  /* ============================================================
     Result page
  ============================================================ */
  function resolveResultItem(record) {
    var live = findItemById(record.itemId);
    var snap = record.itemSnapshot || {};
    var merged = {};
    if (live) { for (var k in live) merged[k] = live[k]; }
    for (var s in snap) merged[s] = snap[s];
    if (!merged.id) merged.id = record.itemId;
    if (!merged.name) merged.name = 'AI 智能体';
    if (!merged.type) merged.type = 'agent';
    if (!merged.renderType) merged.renderType = 'markdown';
    if (!merged.icon) merged.icon = 'sparkles';
    if (!merged.color) merged.color = 'blue';
    if (!merged.categoryId) merged.categoryId = 'market';
    return merged;
  }

  function recordCostText(record) {
    var snap = record.itemSnapshot || {};
    if (record.status === 'failed' && record.pointsRefunded > 0) return '已退回 ' + record.pointsRefunded + ' 积分';
    if (record.pointsCost > 0) return record.pointsCost + ' 积分';
    if (snap.freeQuotaType && snap.freeQuotaType !== 'none') return '免费额度 1 次';
    return '免费';
  }

  function recordQuotaDesc(record) {
    var snap = record.itemSnapshot || {};
    if (record.pointsCost > 0 || record.usedQuotaType === 'points') {
      if (record.status === 'failed' && record.pointsRefunded > 0) return '消耗 ' + record.pointsCost + ' 积分，失败已退回 ' + record.pointsRefunded + ' 积分';
      return '消耗 ' + record.pointsCost + ' 积分';
    }
    if (snap.freeQuotaType && snap.freeQuotaType !== 'none') return snap.freeQuotaType === 'daily' ? '使用 1 次每日免费额度' : '使用 1 次新用户免费额度';
    return '免费使用，不消耗积分';
  }

  function durationText(record) {
    if (!record.durationMs) return '—';
    if (record.durationMs < 1000) return record.durationMs + ' 毫秒';
    return (record.durationMs / 1000).toFixed(1) + ' 秒';
  }

  function inputsSummary(item, inputs) {
    if (!inputs) return '未提供输入';
    var labels = {};
    (item.form || []).forEach(function (f) { labels[f.key] = f.label.replace(/（选填）/, ''); });
    var parts = [];
    Object.keys(inputs).forEach(function (k) {
      if (parts.length >= 2) return;
      var v = inputs[k];
      if (v === undefined || v === null || String(v).trim() === '') return;
      var val = String(v).trim();
      if (val.length > 16) val = val.slice(0, 16) + '…';
      parts.push((labels[k] || k) + '：' + val);
    });
    return parts.length ? parts.join(' / ') : '未提供输入';
  }

  function statusLabel(record) {
    if (record.status === 'running') return '生成中';
    if (record.status === 'failed') return '调用失败';
    return '已完成';
  }
  function statusPillClass(record) {
    if (record.status === 'running') return 'pill-warning';
    if (record.status === 'failed') return 'pill-danger';
    return 'pill-success';
  }

  function resultPageHtml(id) {
    var user = getUser();
    if (!user) return '';
    var rec = user.invocations ? user.invocations.find(function (r) { return r.id === id; }) : null;
    if (!rec) {
      return '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('search', 26) + '</div><h2>未找到这次调用记录</h2><p>记录可能已被清理，或不属于当前账号。</p><div class="fail-actions"><a class="btn btn-primary" href="#/items">去探索 AI 智能体</a><a class="btn btn-ghost" href="#/me/records">返回调用记录</a></div></div></div>';
    }
    var item = resolveResultItem(rec);
    var live = findItemById(rec.itemId);
    var renderType = (rec.itemSnapshot && rec.itemSnapshot.renderType) || item.renderType || 'markdown';
    var isHtml = renderType === 'html';
    var color = item.color || 'blue';
    var fmt = isHtml ? 'HTML 看板' : 'Markdown 报告';
    var slug = (live && live.slug) || rec.slug || (rec.itemSnapshot && rec.itemSnapshot.slug) || '';
    var isRunning = rec.status === 'running';
    var isFailed = rec.status === 'failed';

    var quotaPill = '';
    if (!isRunning && !isFailed) {
      if (rec.pointsCost > 0) quotaPill = '<span class="pill pill-neutral">' + ic('coins', 13) + ' 消耗 ' + rec.pointsCost + ' 积分</span>';
      else if ((rec.itemSnapshot && rec.itemSnapshot.freeQuotaType && rec.itemSnapshot.freeQuotaType !== 'none')) quotaPill = '<span class="pill pill-success">' + ic('gift', 13) + ' 使用免费额度</span>';
      else quotaPill = '<span class="pill pill-success">' + ic('check', 13) + ' 免费</span>';
    }

    var topActions = '';
    if (!isRunning) {
      topActions = (isFailed
        ? '<button class="btn btn-primary btn-sm" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">' + ic('refresh', 15) + ' 重新生成</button>'
        : '<button class="btn btn-dark btn-sm" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">' + ic('refresh', 15) + ' 重新生成</button>') +
        (slug ? '<a class="btn btn-ghost btn-sm" href="#/item/' + esc(slug) + '">' + ic('external-link', 15) + ' 查看详情</a>' : '');
    }

    var bodyHtml = '';
    var extraHtml = '';

    if (isRunning) {
      bodyHtml = '<div class="gen-state" id="genState">' +
        '<div class="gen-orb">' + ic('sparkles', 30) + '</div>' +
        '<h2>正在为你生成结果…</h2>' +
        '<p>「' + esc(item.name) + '」正在处理你的输入，通常只需几秒。</p>' +
        '<div class="gen-steps">' +
          '<div class="gen-step" data-gen-step="0"><span class="g-dot"></span>解析业务输入</div>' +
          '<div class="gen-step" data-gen-step="1"><span class="g-dot"></span>AI 智能体推理与生成</div>' +
          '<div class="gen-step" data-gen-step="2"><span class="g-dot"></span>排版与安全渲染</div>' +
        '</div>' +
        '<div class="gen-progress"><i></i></div>' +
        '<div class="gen-skeleton"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>' +
      '</div>';
    } else if (isFailed) {
      bodyHtml = '<div class="fail-state">' +
        '<div class="fail-ico">' + ic('info', 26) + '</div>' +
        '<h2>这次生成没有成功</h2>' +
        '<p>' + esc(rec.errorMessage || '平台调用出现异常，请稍后重试。') + '</p>' +
        (rec.pointsRefunded > 0 ? '<div class="refund-note">' + ic('check-circle', 15) + ' 本次消耗的 ' + rec.pointsRefunded + ' 积分已自动退回余额</div>' : '') +
        '<div class="fail-actions">' +
          '<button class="btn btn-primary" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">' + ic('refresh', 16) + ' 重新生成</button>' +
          (slug ? '<a class="btn btn-ghost" href="#/item/' + esc(slug) + '">返回 AI 智能体详情</a>' : '') +
          '<a class="btn btn-ghost" href="#/me/points">查看积分明细</a>' +
        '</div>' +
      '</div>';
    } else {
      var barLeft = '<div class="result-bar-left">' +
        '<span class="ai-badge">' + ic('sparkles', 13) + ' AI 生成结果</span>' +
        '<span class="pill pill-neutral">' + ic(isHtml ? 'dashboard' : 'doc', 13) + ' ' + fmt + '</span>' + quotaPill +
      '</div>';
      var barRight;
      if (isHtml) {
        barRight = '<button class="result-tool-btn" type="button" data-action="copy-result">' + ic('copy', 15) + ' 复制结果</button>' +
          '<button class="result-tool-btn" type="button" data-action="view-source">' + ic('doc', 15) + ' 查看源码</button>' +
          '<button class="result-tool-btn" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">' + ic('refresh', 15) + ' 重新生成</button>';
      } else {
        barRight = '<button class="result-tool-btn" type="button" data-action="copy-result">' + ic('copy', 15) + ' 复制结果</button>' +
          '<button class="result-tool-btn" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">' + ic('refresh', 15) + ' 重新生成</button>';
      }
      var contentHtml;
      if (isHtml) {
        contentHtml = '<div class="sandbox-wrap">' +
          '<div class="sandbox-loading" id="sandboxLoading"><div class="spinner"></div><span id="sandboxHint">正在安全沙箱中渲染 HTML 看板…</span></div>' +
          '<iframe id="resultFrame" class="sandbox-frame" title="' + esc(item.name) + ' 结果看板" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>' +
          '<div class="sandbox-fallback" id="sandboxFallback" hidden>' +
            '<div class="fb-ico">' + ic('info', 24) + '</div>' +
            '<h3 id="fbTitle">结果看板加载异常</h3>' +
            '<p id="fbMsg">看板未能在预期时间内完成渲染，你可以重试或查看原始源码。</p>' +
            '<div class="sandbox-fallback-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="view-source">查看源码</button><button class="btn btn-primary btn-sm" type="button" data-action="regen-result" data-id="' + esc(rec.id) + '">重新生成</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="sandbox-note"><span>' + ic('shieldCheck', 14) + ' HTML 看板运行在隔离沙箱中，仅用于本次结果的渲染展示</span><span>' + esc(item.name) + '</span></div>';
      } else {
        var rawMd = window.EZ_RESULTS.build(item, rec.inputs || {}, {});
        currentResultRaw = { kind: 'markdown', text: rawMd };
        contentHtml = '<article class="markdown-body">' + window.EZ_RESULTS.renderMarkdown(rawMd) + '</article>';
      }
      bodyHtml = '<div class="result-surface">' +
        '<div class="result-bar">' + barLeft + '<div class="result-bar-right">' + barRight + '</div></div>' +
        contentHtml +
        '<div class="result-footnote">' +
          '<span>' + ic('coins', 14) + ' 本次消耗：<b>' + esc(recordCostText(rec)) + '</b></span>' +
          '<span>' + ic('clock', 14) + ' 耗时：<b>' + esc(durationText(rec)) + '</b></span>' +
          '<span>' + ic('tag', 14) + ' 调用编号：<b>' + esc(rec.id) + '</b></span>' +
          '<span>' + ic('calendar', 14) + ' ' + esc(rec.createdAt) + '</span>' +
        '</div>' +
      '</div>';
      extraHtml = '<div class="result-extra">' +
        '<div class="result-extra-card"><span>计费明细</span><b>' + esc(recordQuotaDesc(rec)) + '</b></div>' +
        '<div class="result-extra-card"><span>输入摘要</span><b title="' + esc(inputsSummary(item, rec.inputs)) + '">' + esc(inputsSummary(item, rec.inputs)) + '</b></div>' +
        '<div class="result-extra-card"><span>结果格式</span><b>' + fmt + '</b></div>' +
      '</div>';
    }

    var related = relatedItems(item, 3);
    var relatedHtml = related.length
      ? '<section class="related-section"><div class="section-head"><div><div class="section-eyebrow">KEEP EXPLORING</div><h2 class="section-title" style="font-size:24px">继续探索</h2></div><a class="btn-text" href="#/items">查看全部 ' + ic('arrow-right', 15) + '</a></div><div class="tool-grid">' + related.map(toolCard).join('') + '</div></section>'
      : '';

    return '<div class="container result-page">' +
      '<div class="result-topbar">' +
        '<a class="btn-text muted" href="#/me/records">' + ic('arrow-left', 15) + ' 返回调用记录</a>' +
        '<div class="result-actions">' + topActions + '</div>' +
      '</div>' +
      '<div class="result-head">' +
        '<div class="result-head-icon cat-' + esc(color) + '">' + ic(item.icon || 'sparkles', 26) + '</div>' +
        '<div class="result-title-wrap">' +
          '<h1>' + esc(item.name) + '</h1>' +
          '<div class="result-submeta">' +
            '<span class="pill ' + statusPillClass(rec) + '">' + (isRunning ? ic('clock', 13) : isFailed ? ic('info', 13) : ic('check-circle', 13)) + ' ' + statusLabel(rec) + '</span>' +
            '<span>' + ic(isHtml ? 'dashboard' : 'doc', 14) + ' ' + fmt + '</span><span class="dot-sep"></span>' +
            '<span>' + ic('calendar', 14) + ' ' + esc(rec.createdAt) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      bodyHtml + extraHtml +
      (isRunning ? '' : relatedHtml) +
    '</div>';
  }

  function animateGenSteps(record) {
    var wait = Math.max(320, 1800 - (record.startedAt ? Date.now() - record.startedAt : 0));
    var steps = document.querySelectorAll('[data-gen-step]');
    if (!steps.length) return;
    function setStage(idx) {
      Array.prototype.forEach.call(steps, function (el, i) {
        el.classList.toggle('active', i === idx);
        el.classList.toggle('done', i < idx);
        var dot = el.querySelector('.g-dot');
        if (dot) dot.innerHTML = i < idx ? ic('check', 10) : '';
      });
    }
    setStage(0);
    runTimers.push(setTimeout(function () { setStage(1); }, Math.min(680, wait * 0.38)));
    runTimers.push(setTimeout(function () { setStage(2); }, Math.min(1320, wait * 0.76)));
  }

  function watchRunningResult(record) {
    var delay = Math.max(320, 1800 - (record.startedAt ? Date.now() - record.startedAt : 0));
    runTimers.push(setTimeout(function () {
      var s = state();
      var u = getUser();
      if (!u) return;
      var r = (u.invocations || []).find(function (x) { return x.id === record.id; });
      if (!r || r.status !== 'running') return;
      r.status = 'success';
      r.finishedAt = EZ.now();
      r.durationMs = Math.max(900, Date.now() - (r.startedAt || Date.now()));
      delete r.startedAt;
      persist();
      var route = parseRoute();
      if (route.path === '/result/' + record.id) renderRoute();
    }, delay));
  }

  function showSandboxFallback(title, msg) {
    var loading = document.getElementById('sandboxLoading');
    if (loading) loading.hidden = true;
    var fb = document.getElementById('sandboxFallback');
    if (fb) fb.hidden = false;
    var t = document.getElementById('fbTitle'); if (t) t.textContent = title || '结果看板加载异常';
    var m = document.getElementById('fbMsg'); if (m) m.textContent = msg || '看板未能在预期时间内完成渲染，你可以重试或查看原始源码。';
    var frame = document.getElementById('resultFrame'); if (frame) frame.style.display = 'none';
    if (currentSandbox && currentSandbox.timers) { currentSandbox.timers.forEach(clearTimeout); currentSandbox.timers = []; }
  }

  function mountHtmlResult(record) {
    var iframe = document.getElementById('resultFrame');
    if (!iframe) return;
    var item = resolveResultItem(record);
    var token = 'tk_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    var raw = window.EZ_RESULTS.build(item, record.inputs || {}, { token: token });
    currentResultRaw = { kind: 'html', text: raw };
    var sb = { token: token, iframe: iframe, loaded: false, timers: [], recordId: record.id };
    currentSandbox = sb;
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    sb.timers.push(setTimeout(function () {
      if (currentSandbox === sb && !sb.loaded) {
        var hint = document.getElementById('sandboxHint');
        if (hint) hint.textContent = '仍在加载结果看板，请稍候…';
      }
    }, 8000));
    sb.timers.push(setTimeout(function () {
      if (currentSandbox === sb && !sb.loaded) {
        sb.loaded = true;
        showSandboxFallback('结果看板加载超时', '看板未能在预期时间内完成渲染，你可以重试或查看原始源码。');
      }
    }, 30000));
    iframe.srcdoc = raw;
  }

  window.addEventListener('message', function (ev) {
    var sb = currentSandbox;
    if (!sb || ev.source !== sb.iframe.contentWindow) return;
    var data = ev.data;
    if (!data || typeof data !== 'object' || data.source !== 'ez') return;
    if (data.token !== sb.token) return;
    if (data.type === 'ready') {
      sb.loaded = true;
      if (sb.timers) { sb.timers.forEach(clearTimeout); sb.timers = []; }
      var h = Number(data.height);
      if (!isFinite(h)) h = 480;
      h = Math.max(360, Math.min(20000, Math.ceil(h) + 2));
      sb.iframe.style.height = h + 'px';
      var loading = document.getElementById('sandboxLoading');
      if (loading) loading.hidden = true;
    } else if (data.type === 'error') {
      sb.loaded = true;
      showSandboxFallback('结果看板渲染出现异常', data.message || '看板渲染过程中出现异常，你可以重试或查看原始源码。');
    }
  });

  /* ============================================================
     Auth page
  ============================================================ */
  function legalHtml() {
    return {
      agreement: {
        title: '用户协议',
        sub: '原型演示占位文本 · 正式版本以法务审核稿为准',
        body: '<h3>一、服务说明</h3><p>易运盈 EZTRAVIA（以下简称“本平台”）是面向跨境从业者的跨境服务门户，提供资源导航、AI 工具（AI 智能体与工具箱）、资讯内容（资讯 / 政策 / 全球市场）、公开课程展示，以及登录注册、积分与调用记录等服务。资源导航仅汇总常用跨境站点并提供跳转链接，点击后由第三方网站在新窗口独立提供内容与服务，本平台不参与其运营。</p><h3>二、账号与安全</h3><p>你应妥善保管账号与密码，并对账号下发生的所有行为负责。如发现账号存在异常，请及时联系运营团队。</p><h3>三、积分与免费额度</h3><p>平台可能通过注册赠送、每日登录、运营活动等方式发放积分。积分仅用于抵扣平台内 AI 工具的调用消耗，不可提现、不可转让。浏览资源导航、资讯内容与公开课程，以及跳转第三方站点均不消耗积分与免费额度。AI 类工具优先抵扣免费额度，超出后按次消耗积分；规则计算 / 模板类工具是否消耗积分以工具配置为准。调用失败或超时，系统将按规则自动退回本次消耗的积分。</p><h3>四、内容与使用规范</h3><p>AI 生成结果、资讯内容与公开课程信息仅供参考，不构成任何形式的投资、法律或合规承诺。你应结合实际业务情况独立判断，并遵守目标市场相关法律法规。资源导航收录的第三方站点由其运营方独立承担责任，具体以对应官网的服务条款为准。</p><h3>五、其他</h3><p>本原型仅用于产品演示，所有数据均存储于本地浏览器，不构成正式服务条款。</p>'
      },
      privacy: {
        title: '隐私政策',
        sub: '原型演示占位文本 · 正式版本以法务审核稿为准',
        body: '<h3>一、我们收集的信息</h3><p>为提供账号、积分与调用记录服务，平台会收集你主动提供的邮箱与密码（昵称由邮箱自动生成，可在个人中心修改），以及你在使用站内 AI 工具时填写的业务输入。浏览资源导航、资讯内容与公开课程不需要登录，平台不会记录你的外链跳转行为。</p><h3>二、信息的使用</h3><p>上述信息仅用于账号登录、积分结算、调用记录展示与服务质量改进，不会用于与平台服务无关的用途。</p><h3>三、信息的存储与安全</h3><p>本原型中所有信息仅保存在当前浏览器的本地存储中，不会上传至任何服务器。正式版本将采用加密传输与最小化留存策略。</p><h3>四、你的权利</h3><p>你可以随时在个人中心查看、修改账号资料，或通过重置演示数据清除本地全部演示记录。</p>'
      },
      help: {
        title: '帮助与说明',
        sub: '关于导航跳转、积分、免费额度与调用机制的常见问题',
        body: '<h3>哪些内容可以免费浏览？</h3><p>资源导航、资讯内容（资讯 / 政策 / 全球市场）与公开课程均无需登录即可浏览，不消耗积分与免费额度；其中资源导航点击站点卡片即在新窗口打开对应官网，资讯与课程为站内展示内容。</p><h3>资源导航、资讯与 AI 工具有什么区别？</h3><p>资源导航是「跳出去」——帮你更快找到常用的外部站点；资讯与课程是「看一看」——提供政策、市场与课程参考；AI 工具是「留下来用」——AI 智能体在站内填写业务参数生成结果，工具箱按业务环节与类型查找适配工具。</p><h3>游客可以使用 AI 工具吗？</h3><p>游客可以浏览 AI 工具目录与详情，但不能直接调用。点击使用时系统会引导登录，登录后回到原工具并保留已填写的输入。</p><h3>积分从哪里来？</h3><p>新用户注册即送 100 积分；运营团队也可能通过活动或后台调整发放积分。部分 AI 工具会提供新用户免费额度或每日免费额度。</p><h3>免费额度与积分如何扣减？</h3><p>AI 类工具每次调用优先使用可用的免费额度，免费额度用完后才会消耗积分；规则计算 / 模板类工具默认使用免费额度，是否消耗积分由后台配置；单次价格为 0 积分的工具不消耗任何积分。</p><h3>调用失败会退积分吗？</h3><p>会。平台调用失败或超时，系统会自动退回本次消耗的积分，并在积分明细中记录一笔“失败退回”。</p><h3>HTML 看板安全吗？</h3><p>HTML 看板运行在隔离沙箱中，脚本仅用于本次结果看板的渲染与交互，无法读取平台或你的其他数据。</p>'
      }
    };
  }

  function authModalHtml(m) {
    var isRegister = (m.tab || ui.authTab) === 'register';
    var v = ui.authValues;
    var bonus = authBonus();
    var alertHtml = ui.authError ? '<div class="form-alert">' + ic('info', 15) + '<span>' + esc(ui.authError) + '</span></div>' : '';
    var formHtml;
    if (isRegister) {
      formHtml =
        '<form class="auth-form" id="registerForm" novalidate>' +
          '<div class="field"><label class="field-label" for="regEmail">邮箱</label><input class="input" id="regEmail" name="email" type="email" placeholder="name@company.com" value="' + esc(v.regEmail) + '" autocomplete="email"></div>' +
          '<div class="field"><label class="field-label" for="regPassword">设置密码</label><input class="input" id="regPassword" name="password" type="password" placeholder="至少 6 位，建议字母 + 数字" value="' + esc(v.regPassword) + '" autocomplete="new-password"></div>' +
          '<button type="submit" class="btn btn-primary btn-block">' + ic('sparkles', 16) + ' 注册' + (bonus > 0 ? '并领取 ' + bonus + ' 积分' : '') + '</button>' +
        '</form>' +
        '<p class="auth-legal">注册即表示同意<a href="#" data-action="open-legal" data-legal="agreement">《用户协议》</a>与<a href="#" data-action="open-legal" data-legal="privacy">《隐私政策》</a></p>' +
        '<p class="auth-foot">已有账号？<button type="button" data-action="auth-tab" data-tab="login">直接登录</button></p>';
    } else {
      formHtml =
        '<form class="auth-form" id="loginForm" novalidate>' +
          '<div class="field"><label class="field-label" for="loginEmail">邮箱</label><input class="input" id="loginEmail" name="email" type="email" placeholder="name@company.com" value="' + esc(v.loginEmail) + '" autocomplete="username"></div>' +
          '<div class="field"><label class="field-label" for="loginPassword">密码</label><input class="input" id="loginPassword" name="password" type="password" placeholder="请输入登录密码" value="' + esc(v.loginPassword) + '" autocomplete="current-password"></div>' +
          '<div class="auth-row"><button type="button" data-action="forgot-password">忘记密码？</button></div>' +
          '<button type="submit" class="btn btn-primary btn-block">' + ic('arrow-right', 16) + ' 登录</button>' +
        '</form>' +
        '<div class="auth-divider">或使用演示账号</div>' +
        '<button type="button" class="btn btn-ghost btn-block auth-demo-btn" data-action="demo-login">' + ic('sparkles', 16) + ' 一键登录演示账号</button>' +
        '<p class="auth-foot">还没有账号？<button type="button" data-action="auth-tab" data-tab="register">' + (bonus > 0 ? '注册领 ' + bonus + ' 积分' : '立即注册') + '</button></p>';
    }
    return '<div class="modal-backdrop auth-backdrop">' +
      '<div class="modal auth-modal" role="dialog" aria-modal="true" aria-label="' + (isRegister ? '注册账号' : '登录账号') + '">' +
        '<button class="auth-modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button>' +
        '<div class="logo auth-modal-brand"><span class="logo-mark">' + ic('compass', 20) + '</span><span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span></div>' +
        '<div class="auth-tabs">' +
          '<button type="button" class="' + (!isRegister ? 'active' : '') + '" data-action="auth-tab" data-tab="login">登录</button>' +
          '<button type="button" class="' + (isRegister ? 'active' : '') + '" data-action="auth-tab" data-tab="register">注册</button>' +
        '</div>' +
        '<h2>' + (isRegister ? '创建账号' : '欢迎回来') + '</h2>' +
        alertHtml + formHtml +
      '</div>' +
    '</div>';
  }

  function loginUser(user, greetMsg) {
    var s = state();
    var now = EZ.now();
    user.lastLoginAt = now;
    var bonusMsg = '';
    if (s.pointRules && s.pointRules.dailyLoginEnabled) {
      var today = EZ.todayKey();
      var pts = Number(s.pointRules.dailyLoginPoints) || 0;
      if (pts > 0 && user.lastDailyBonusDate !== today) {
        user.points = (Number(user.points) || 0) + pts;
        user.pointsEarned = (Number(user.pointsEarned) || 0) + pts;
        user.lastDailyBonusDate = today;
        user.ledger = user.ledger || [];
        user.ledger.unshift({
          id: EZ.uid('lg'), bizType: 'daily_login', delta: pts, balanceAfter: user.points,
          refType: 'user', refId: user.id, remark: '每日登录赠送', createdAt: now
        });
        bonusMsg = '，今日登录奖励 +' + pts + ' 积分';
      }
    }
    s.session.userId = user.id;
    ui.authError = '';
    ui.authValues = { loginEmail: '', loginPassword: '', regEmail: '', regPassword: '' };
    var redirect = safeRedirect(ui.authRedirect);
    ui.authRedirect = '';
    ui.pendingAuth = null;
    persist();
    closeOverlay(true);
    toast(greetMsg || ('欢迎回来，' + user.name + bonusMsg));
    navigate(redirect || (currentRoute ? currentRoute.raw : '/'));
  }

  function handleLogin(form) {
    var email = (form.email.value || '').trim().toLowerCase();
    var pwd = form.password.value || '';
    ui.authValues.loginEmail = email;
    ui.authValues.loginPassword = pwd;
    if (!email || !pwd) { authFail('请输入邮箱与密码。'); return; }
    var s = state();
    var user = s.users.find(function (u) { return (u.email || '').toLowerCase() === email; });
    if (!user || user.password !== pwd) {
      authFail('邮箱或密码不正确，可一键登录演示账号。');
      return;
    }
    if (user.status !== 'active') { authFail('该账号已被停用，请联系运营团队处理。'); return; }
    loginUser(user);
  }

  function handleDemoLogin() {
    var s = state();
    var demo = s.users.find(function (u) { return u.email === 'demo@eztravia.com'; });
    if (!demo) { authFail('演示账号不存在，请重置演示数据或注册新账号。'); return; }
    if (demo.status !== 'active') { authFail('演示账号已被停用，请重置演示数据或注册新账号。'); return; }
    loginUser(demo);
  }

  function handleRegister(form) {
    var email = (form.email.value || '').trim().toLowerCase();
    var pwd = form.password.value || '';
    ui.authValues.regEmail = email;
    ui.authValues.regPassword = pwd;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { authFail('请输入有效的邮箱地址。'); return; }
    if (pwd.length < 6) { authFail('密码至少需要 6 位。'); return; }
    var s = state();
    if (s.users.some(function (u) { return (u.email || '').toLowerCase() === email; })) {
      ui.authValues.loginEmail = email;
      ui.authValues.loginPassword = '';
      ui.authTab = 'login';
      ui.authError = '该邮箱已注册，已切到登录。';
      ui.modal = { type: 'auth', tab: 'login' };
      renderOverlay();
      return;
    }
    var now = EZ.now();
    var bonus = authBonus();
    var name = email.split('@')[0].slice(0, 20) || '跨境用户';
    var user = {
      id: EZ.uid('u'), name: name, email: email, password: pwd, source: 'self', status: 'active',
      avatarColor: avatarColorFor(name), registerChannel: 'web',
      userType: 'customer', deptId: '', roleIds: ['role_customer'], lastLoginIp: '10.8.2.31',
      points: bonus, pointsEarned: bonus, pointsSpent: 0, freeQuota: {},
      createdAt: now, lastLoginAt: now, ledger: [], invocations: []
    };
    if (bonus > 0) {
      user.ledger.unshift({
        id: EZ.uid('lg'), bizType: 'register_bonus', delta: bonus, balanceAfter: bonus,
        refType: 'user', refId: user.id, remark: '新用户注册赠送', createdAt: now
      });
    }
    s.users.push(user);
    EZ.logAdmin('新用户注册', 'user', user.id, '用户 ' + name + '（' + email + '）完成注册' + (bonus > 0 ? '，赠送 ' + bonus + ' 积分' : ''));
    loginUser(user, '注册成功' + (bonus > 0 ? '，已赠送 ' + bonus + ' 积分' : ''));
  }

  /* ============================================================
     Account center
  ============================================================ */
  function ledgerTypeMeta(t) {
    switch (t) {
      case 'register_bonus': return { label: '注册赠送', cls: 'blue' };
      case 'invoke_spend': return { label: '调用消耗', cls: 'warn' };
      case 'invoke_refund': return { label: '失败退回', cls: 'green' };
      case 'admin_adjust': return { label: '后台调整', cls: 'blue' };
      case 'daily_login': return { label: '每日登录', cls: 'green' };
      default: return { label: '积分变动', cls: '' };
    }
  }
  function freeQuotaRemaining(user) {
    var sum = 0;
    onlineItems().forEach(function (item) {
      var qs = quotaState(user, item);
      if (qs && qs.remaining > 0) sum += qs.remaining;
    });
    return sum;
  }

  function accountSideHtml(user, tab) {
    var nav = [
      { key: 'overview', href: '#/me', label: '账户概览', icon: 'user' },
      { key: 'points', href: '#/me/points', label: '积分明细', icon: 'coins' },
      { key: 'records', href: '#/me/records', label: '调用记录', icon: 'history' },
      { key: 'profile', href: '#/me/profile', label: '账号资料', icon: 'settings' }
    ];
    return '<aside class="account-side">' +
      '<div class="account-profile">' +
        '<span class="avatar avatar-40" style="background:' + esc(user.avatarColor || '#045cf2') + '">' + esc(initial(user.name)) + '</span>' +
        '<div><b>' + esc(user.name) + '</b><span>' + esc(user.email) + '</span></div>' +
      '</div>' +
      '<nav class="account-nav">' + nav.map(function (n) {
        return '<a href="' + n.href + '" class="' + (tab === n.key ? 'active' : '') + '">' + ic(n.icon, 17) + ' ' + n.label + '</a>';
      }).join('') + '</nav>' +
      '<div class="account-side-foot"><button type="button" data-action="logout">' + ic('logout', 16) + ' 退出登录</button></div>' +
    '</aside>';
  }

  function sortByTimeDesc(list) {
    return list.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
      var ta = String(a.x.createdAt || ''), tb = String(b.x.createdAt || '');
      if (ta !== tb) return tb < ta ? -1 : 1;
      return a.i - b.i;
    }).map(function (p) { return p.x; });
  }

  function accountOverviewHtml(user) {
    var recent = sortByTimeDesc((user.invocations || []).slice()).slice(0, 3);
    var ledger = sortByTimeDesc((user.ledger || []).slice()).slice(0, 4);
    var freeRemain = freeQuotaRemaining(user);
    var recentHtml = recent.length
      ? '<div class="mini-list">' + recent.map(function (r) {
          var snap = r.itemSnapshot || {};
          var color = snap.color || 'blue';
          return '<a class="mini-record cat-' + esc(color) + '" href="#/result/' + esc(r.id) + '">' +
            '<span class="mr-ico">' + ic(snap.icon || 'sparkles', 18) + '</span>' +
            '<span class="mr-info"><b>' + esc(snap.name || 'AI 智能体调用') + '</b><span>' + esc(r.createdAt) + ' · ' + statusLabel(r) + '</span></span>' +
            '<span class="mr-side"><b>' + esc(recordCostText(r)) + '</b><span>' + (r.status === 'failed' ? '失败已处理' : '查看结果') + '</span></span>' +
          '</a>';
        }).join('') + '</div>'
      : '<div class="empty-state" style="padding:32px 12px"><div class="empty-ico">' + ic('history', 22) + '</div><h3>还没有调用记录</h3><p>去挑一个 AI 智能体，开始你的第一次生成。</p><div style="margin-top:14px"><a class="btn btn-primary btn-sm" href="#/items">探索 AI 智能体</a></div></div>';
    var ledgerHtml = ledger.length
      ? ledger.map(function (l) {
          return '<div class="ledger-mini-row"><div class="lm-l"><b>' + esc(l.remark || ledgerTypeMeta(l.bizType).label) + '</b><span>' + esc(l.createdAt) + '</span></div>' +
            '<div class="lm-r"><b class="' + (l.delta > 0 ? 'plus' : '') + '">' + (l.delta > 0 ? '+' : '') + esc(l.delta) + '</b><span>余额 ' + esc(l.balanceAfter) + '</span></div></div>';
        }).join('')
      : '<div class="empty-state" style="padding:28px 12px"><p>暂无积分变动记录</p></div>';

    return '<div class="account-welcome"><div><h1>' + greeting() + '，' + esc(user.name) + '</h1><p>这里是你的积分与调用概览，所有记录实时同步。</p></div><a class="btn btn-ghost btn-sm" href="#/items">' + ic('compass', 15) + ' 去探索 AI 智能体</a></div>' +
      '<section class="points-hero">' +
        '<div class="points-hero-label">' + ic('coins', 15) + ' 可用积分</div>' +
        '<div class="points-hero-value"><b>' + esc(user.points) + '</b><span>积分</span></div>' +
        '<div class="points-hero-stats">' +
          '<div><span>累计获得</span><b>+' + esc(user.pointsEarned || 0) + '</b></div>' +
          '<div><span>累计消耗</span><b>' + esc(user.pointsSpent || 0) + '</b></div>' +
          '<div><span>免费额度剩余</span><b>' + freeRemain + ' 次</b></div>' +
        '</div>' +
        '<div class="points-hero-actions">' +
          '<a class="btn btn-white btn-sm" href="#/me/points">' + ic('coins', 15) + ' 查看积分明细</a>' +
          '<a class="btn btn-ghost btn-sm" href="#/me/records">' + ic('history', 15) + ' 查看调用记录</a>' +
          '<a class="btn btn-ghost btn-sm" href="#/items">' + ic('sparkles', 15) + ' 去调用 AI 智能体</a>' +
        '</div>' +
      '</section>' +
      '<div class="overview-grid">' +
        '<section class="panel"><div class="panel-head"><h2>最近调用</h2><a class="btn-text" href="#/me/records">全部记录 ' + ic('arrow-right', 14) + '</a></div>' + recentHtml + '</section>' +
        '<section class="panel"><div class="panel-head"><h2>积分动态</h2><a class="btn-text" href="#/me/points">全部明细 ' + ic('arrow-right', 14) + '</a></div>' + ledgerHtml + '</section>' +
      '</div>';
  }

  function accountPointsHtml(user) {
    var filter = ui.pointsFilter || 'all';
    var ledger = sortByTimeDesc((user.ledger || []).slice());
    var filtered = ledger.filter(function (l) {
      if (filter === 'earn') return l.delta > 0 && l.bizType !== 'invoke_refund';
      if (filter === 'spend') return l.delta < 0;
      if (filter === 'refund') return l.bizType === 'invoke_refund';
      return true;
    });
    var chips = [
      { k: 'all', label: '全部' },
      { k: 'earn', label: '获得' },
      { k: 'spend', label: '消耗' },
      { k: 'refund', label: '失败退回' }
    ];
    var rows = filtered.length
      ? filtered.map(function (l) {
          var meta = ledgerTypeMeta(l.bizType);
          return '<tr>' +
            '<td><span class="biz-pill ' + meta.cls + '">' + esc(meta.label) + '</span></td>' +
            '<td><span class="delta ' + (l.delta > 0 ? 'plus' : 'minus') + '">' + (l.delta > 0 ? '+' : '') + esc(l.delta) + '</span></td>' +
            '<td class="num">' + esc(l.balanceAfter) + '</td>' +
            '<td>' + esc(l.remark || '—') + '</td>' +
            '<td style="color:var(--muted);white-space:nowrap">' + esc(l.createdAt) + '</td>' +
          '</tr>';
        }).join('')
      : '<tr><td colspan="5"><div class="empty-state" style="padding:40px 12px"><div class="empty-ico">' + ic('coins', 22) + '</div><h3>暂无相关积分记录</h3><p>切换筛选条件看看其他流水。</p></div></td></tr>';

    return '<div class="tab-head"><div><h1>积分明细</h1><p>积分获取、消耗与退回的完整流水，按时间倒序展示。</p></div></div>' +
      '<div class="summary-row">' +
        '<div class="summary-card"><span>当前余额</span><b>' + esc(user.points) + '</b></div>' +
        '<div class="summary-card"><span>累计获得</span><b class="plus">+' + esc(user.pointsEarned || 0) + '</b></div>' +
        '<div class="summary-card"><span>累计消耗</span><b>' + esc(user.pointsSpent || 0) + '</b></div>' +
      '</div>' +
      '<div class="chip-filter">' + chips.map(function (c) { return '<button type="button" class="' + (filter === c.k ? 'active' : '') + '" data-action="points-filter" data-filter="' + c.k + '">' + c.label + '</button>'; }).join('') + '</div>' +
      '<div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th>类型</th><th>变动</th><th>变动后余额</th><th>说明</th><th>时间</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function accountRecordsHtml(user) {
    var filter = ui.recordsFilter || 'all';
    var records = sortByTimeDesc((user.invocations || []).slice());
    var filtered = records.filter(function (r) {
      if (filter === 'success') return r.status === 'success';
      if (filter === 'failed') return r.status === 'failed';
      return true;
    });
    var chips = [
      { k: 'all', label: '全部' },
      { k: 'success', label: '已完成' },
      { k: 'failed', label: '调用失败' }
    ];
    var listHtml = filtered.length
      ? filtered.map(function (r) {
          var snap = r.itemSnapshot || {};
          var live = findItemById(r.itemId);
          var cat = findCat(snap.categoryId || (live && live.categoryId));
          var enabled = live && live.status === 'online' && cat && cat.status === 'enabled';
          var slug = (live && live.slug) || r.slug || snap.slug || '';
          var fmt = snap.renderType === 'html' ? 'HTML 看板' : 'Markdown 报告';
          var primaryBtn = r.status === 'success'
            ? '<a class="btn btn-soft btn-sm" href="#/result/' + esc(r.id) + '">查看结果</a>'
            : r.status === 'failed'
              ? '<a class="btn btn-ghost btn-sm" href="#/result/' + esc(r.id) + '">查看详情</a>'
              : '<a class="btn btn-soft btn-sm" href="#/result/' + esc(r.id) + '">查看进度</a>';
          return '<div class="record-card cat-' + esc(snap.color || 'blue') + '">' +
            '<span class="record-ico">' + ic(snap.icon || 'sparkles', 20) + '</span>' +
            '<div class="record-info"><b>' + esc(snap.name || 'AI 智能体调用') + '</b><span>' + esc(r.createdAt) + ' · ' + fmt + ' · ' + esc(inputsSummary(live || { form: [] }, r.inputs)) + '</span></div>' +
            '<div class="record-side">' +
              '<span class="pill ' + statusPillClass(r) + '">' + statusLabel(r) + '</span>' +
              '<span class="record-cost">' + esc(recordCostText(r)) + '</span>' +
              primaryBtn +
              (enabled && slug ? '<a class="btn btn-ghost btn-sm" href="#/item/' + esc(slug) + '">再次使用</a>' : '') +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="table-card"><div class="empty-state" style="padding:48px 16px"><div class="empty-ico">' + ic('history', 22) + '</div><h3>暂无调用记录</h3><p>' + (filter === 'all' ? '去挑一个 AI 智能体，开始你的第一次生成。' : '当前筛选条件下没有记录，切换看看其他状态。') + '</p><div style="margin-top:14px"><a class="btn btn-primary btn-sm" href="#/items">探索 AI 智能体</a></div></div></div>';

    return '<div class="tab-head"><div><h1>调用记录</h1><p>查看历史生成结果；查看历史结果不会重复消耗积分。</p></div><a class="btn btn-ghost btn-sm" href="#/items">' + ic('plus', 15) + ' 发起新调用</a></div>' +
      '<div class="chip-filter">' + chips.map(function (c) { return '<button type="button" class="' + (filter === c.k ? 'active' : '') + '" data-action="records-filter" data-filter="' + c.k + '">' + c.label + '</button>'; }).join('') + '</div>' +
      listHtml;
  }

  function accountProfileHtml(user) {
    return '<div class="tab-head"><div><h1>账号资料</h1><p>管理你的基本资料与登录安全设置。</p></div></div>' +
      '<div class="profile-grid">' +
        '<section class="profile-card">' +
          '<h2>基本资料</h2><p>昵称会展示在个人中心与页头账户菜单中。</p>' +
          '<div class="profile-avatar-row"><span class="avatar avatar-48" style="background:' + esc(user.avatarColor || '#045cf2') + '">' + esc(initial(user.name)) + '</span><div><b>' + esc(user.name) + '</b><span>' + esc(user.email) + '</span></div></div>' +
          '<form class="profile-form" id="profileForm" novalidate>' +
            '<div class="field"><label class="field-label" for="profileName">昵称</label><input class="input" id="profileName" name="name" type="text" value="' + esc(user.name) + '" maxlength="20" autocomplete="nickname"></div>' +
            '<div class="field"><label class="field-label" for="profileEmail">登录邮箱</label><input class="input" id="profileEmail" type="email" value="' + esc(user.email) + '" readonly style="background:#f7f9fc;color:var(--muted)"></div>' +
            '<div class="field"><label class="field-label">注册时间</label><input class="input" type="text" value="' + esc(user.createdAt) + '" readonly style="background:#f7f9fc;color:var(--muted)"></div>' +
            '<div><button class="btn btn-primary" type="submit">' + ic('check', 16) + ' 保存资料</button></div>' +
          '</form>' +
        '</section>' +
        '<section class="profile-card">' +
          '<h2>登录与安全</h2><p>定期更换密码，保护你的积分与调用记录安全。</p>' +
          '<form class="profile-form" id="passwordForm" novalidate>' +
            '<div class="field"><label class="field-label" for="pwdCurrent">当前密码</label><input class="input" id="pwdCurrent" name="current" type="password" placeholder="请输入当前密码" autocomplete="current-password"></div>' +
            '<div class="field"><label class="field-label" for="pwdNext">新密码</label><input class="input" id="pwdNext" name="next" type="password" placeholder="至少 6 位" autocomplete="new-password"></div>' +
            '<div class="field"><label class="field-label" for="pwdConfirm">确认新密码</label><input class="input" id="pwdConfirm" name="confirm" type="password" placeholder="再次输入新密码" autocomplete="new-password"></div>' +
            '<div><button class="btn btn-dark" type="submit">' + ic('lock', 15) + ' 更新密码</button></div>' +
          '</form>' +
          '<div style="border-top:1px solid var(--line);margin-top:20px;padding-top:16px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" type="button" data-action="logout">' + ic('logout', 15) + ' 退出登录</button><button class="btn btn-ghost btn-sm" type="button" data-action="reset-demo">' + ic('refresh', 15) + ' 重置演示数据</button></div>' +
        '</section>' +
      '</div>';
  }

  function accountPageHtml(route) {
    var user = getUser();
    if (!user) return '';
    var tab = 'overview';
    if (route.path === '/me/points') tab = 'points';
    else if (route.path === '/me/records') tab = 'records';
    else if (route.path === '/me/profile') tab = 'profile';
    var content = tab === 'points' ? accountPointsHtml(user) : tab === 'records' ? accountRecordsHtml(user) : tab === 'profile' ? accountProfileHtml(user) : accountOverviewHtml(user);
    return '<div class="container account-page"><div class="account-layout">' + accountSideHtml(user, tab) + '<div class="account-main">' + content + '</div></div></div>';
  }

  function handleSaveProfile(form) {
    var user = getUser();
    if (!user) return;
    var name = (form.name.value || '').trim();
    if (!name) { toast('昵称不能为空', 'error'); return; }
    if (name.length > 20) { toast('昵称最多 20 个字符', 'error'); return; }
    user.name = name;
    persist();
    toast('资料已更新');
    renderRoute({ preserveScroll: true });
  }

  function handleChangePassword(form) {
    var user = getUser();
    if (!user) return;
    var cur = form.current.value || '';
    var next = form.next.value || '';
    var confirm = form.confirm.value || '';
    if (cur !== user.password) { toast('当前密码不正确', 'error'); return; }
    if (next.length < 6) { toast('新密码至少需要 6 位', 'error'); return; }
    if (next !== confirm) { toast('两次输入的新密码不一致', 'error'); return; }
    user.password = next;
    persist();
    toast('密码已更新');
    renderRoute({ preserveScroll: true });
  }

  function doLogout() {
    var s = state();
    s.session.userId = null;
    persist();
    closeOverlay(true);
    ui.pointsFilter = 'all'; ui.recordsFilter = 'all';
    toast('已退出登录');
    if (parseRoute().path === '/') renderRoute();
    else navigate('/');
  }

  /* ============================================================
     Overlays: modal / palette / mobile drawer
  ============================================================ */
  function modalHtml(m) {
    if (m.type === 'auth') return authModalHtml(m);
    if (m.type === 'legal') {
      var legal = legalHtml()[m.legal] || legalHtml().help;
      return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="' + esc(legal.title) + '">' +
        '<div class="modal-head"><div><div class="modal-title">' + esc(legal.title) + '</div><div class="modal-sub">' + esc(legal.sub) + '</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        '<div class="legal-body">' + legal.body + '</div>' +
        '<div class="modal-actions"><button class="btn btn-dark" type="button" data-action="close-modal">我知道了</button></div>' +
      '</div></div>';
    }
    if (m.type === 'reset') {
      return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="重置演示数据">' +
        '<div class="modal-head"><div><div class="modal-title">重置演示数据</div><div class="modal-sub">此操作会清空当前浏览器内的所有原型数据。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        '<div class="confirm-box"><span class="confirm-ico" style="background:var(--danger-soft);color:var(--danger)">' + ic('refresh', 20) + '</span><div class="confirm-body"><b>恢复到初始演示状态？</b><p>包括你注册的账号、积分流水、调用记录，以及后台的分类、AI 智能体、导航站点、积分规则与审计日志，都会恢复到初始状态。此操作不可撤销。</p></div></div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-danger" type="button" data-action="confirm-reset">确认重置</button></div>' +
      '</div></div>';
    }
    if (m.type === 'regen') {
      var user = getUser();
      var rec = user && ui.pendingRegen ? (user.invocations || []).find(function (r) { return r.id === ui.pendingRegen; }) : null;
      if (!rec) return '';
      var item = resolveResultItem(rec);
      var live = findItemById(rec.itemId);
      var cat = findCat(item.categoryId);
      var available = live && live.status === 'online' && cat && cat.status === 'enabled';
      var cp = available ? costPreview(user, live) : null;
      var costStr, insufficient = false;
      if (!available) costStr = '不可用';
      else if (cp.type === 'free_quota') costStr = '使用 1 次免费额度（剩余 ' + cp.quota.remaining + ' 次）';
      else if (cp.type === 'free') costStr = '免费（0 积分）';
      else { costStr = cp.cost + ' 积分'; insufficient = user.points < cp.cost; }
      var actions;
      if (!available) {
        actions = '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">关闭</button></div>';
      } else if (insufficient) {
        actions = '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><a class="btn btn-primary" href="#/me/points" data-action="close-overlay">去查看积分明细</a></div>';
      } else {
        actions = '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="button" data-action="confirm-regen">' + ic('sparkles', 16) + ' 确认重新生成</button></div>';
      }
      var tip = !available ? '<p class="modal-sub" style="margin-top:10px">该 AI 智能体已下架或所属分类暂未开放，暂时无法重新生成。</p>' : '<p class="modal-sub" style="margin-top:10px">当前积分余额 ' + esc(user.points) + ' 积分' + (insufficient ? '，还差 ' + (cp.cost - user.points) + ' 积分。' : '。') + '重新生成将使用相同输入再次调用。</p>';
      return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="重新生成结果">' +
        '<div class="modal-head"><div><div class="modal-title">重新生成结果</div><div class="modal-sub">将使用相同输入再次调用「' + esc(item.name) + '」。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        '<div class="confirm-points"><span>' + ic('coins', 15) + ' 本次预计消耗</span><b>' + esc(costStr) + '</b></div>' + tip + actions +
      '</div></div>';
    }
    if (m.type === 'source') {
      var text = currentResultRaw && currentResultRaw.kind === 'html' ? currentResultRaw.text : '';
      return '<div class="modal-backdrop"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="查看源码">' +
        '<div class="modal-head"><div><div class="modal-title">结果看板源码</div><div class="modal-sub">以下为本次生成结果的原始 HTML，可复制用于调试或存档。</div></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">' + ic('close', 18) + '</button></div>' +
        '<pre class="source-code">' + esc(text) + '</pre>' +
        '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="copy-result">' + ic('copy', 15) + ' 复制源码</button><button class="btn btn-dark" type="button" data-action="close-modal">关闭</button></div>' +
      '</div></div>';
    }
    return '';
  }

  function paletteResultsHtml(q) {
    var query = (q || '').trim().toLowerCase();
    var tokens = query ? query.split(/\s+/) : [];
    var navAll = sortNavs(onlineNavs());
    var itemAll = onlineItems().slice().sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
    var navMatched, itemMatched, toolboxMatched, contentMatched, courseMatched;
    if (query) {
      navMatched = navAll.filter(function (n) { return tokens.every(function (t) { return navSearchText(n).indexOf(t) >= 0; }); }).slice(0, 3);
      itemMatched = itemAll.filter(function (i) {
        var c = findCat(i.categoryId);
        var hay = [i.name, i.subtitle, i.desc, (i.tags || []).join(' '), c.name, formatLabel(i)].join(' ').toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      }).slice(0, 3);
      toolboxMatched = toolboxAll().filter(function (t) {
        var hay = [t.code, t.name, t.stage, t.type, t.role, t.input, t.output, t.check].join(' ').toLowerCase();
        return tokens.every(function (x) { return hay.indexOf(x) >= 0; });
      }).slice(0, 3);
      contentMatched = sortContents(onlineContents().filter(function (c) {
        var hay = contentSearchText(c);
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      })).slice(0, 3);
      courseMatched = sortCourses(onlineCourses().filter(function (c) {
        var hay = courseSearchText(c);
        return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
      })).slice(0, 2);
    } else {
      navMatched = navAll.filter(function (n) { return n.featured; }).slice(0, 3);
      itemMatched = itemAll.slice(0, 3);
      toolboxMatched = toolboxAll().filter(function (t) { return /P0/.test(t.priority); }).slice(0, 3);
      contentMatched = sortContents(onlineContents()).slice(0, 2);
      courseMatched = sortCourses(onlineCourses()).slice(0, 2);
    }
    var cats = query ? enabledCategories().filter(function (c) {
      return tokens.some(function (t) { return (c.name + ' ' + (c.en + '') + ' ' + (c.desc || '')).toLowerCase().indexOf(t) >= 0; });
    }).slice(0, 3) : [];
    var html = '';
    if (navMatched.length) {
      html += '<div class="cmdk-group-label">' + (query ? '资源导航' : '常用站点') + '<span>' + ic('external-link', 12) + ' 点击直达官网</span></div>';
      html += navMatched.map(function (nav) {
        return '<a class="cmdk-item" href="' + esc(nav.url) + '" target="_blank" rel="noopener noreferrer" data-action="close-overlay">' +
          '<span class="cmdk-ico cmdk-mono cat-' + esc(nav.color || 'blue') + '">' + esc(navMono(nav)) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(nav.name) + '</b><span>' + esc(navDomain(nav)) + ' · ' + esc(findCat(nav.categoryId).name) + '</span></span>' +
          '<span class="cmdk-arrow">' + ic('external-link', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (itemMatched.length) {
      html += '<div class="cmdk-group-label">' + (query ? 'AI 智能体' : '热门 AI 智能体') + '<span>' + ic('sparkles', 12) + ' 站内使用</span></div>';
      html += itemMatched.map(function (item) {
        return '<a class="cmdk-item" href="#/item/' + esc(item.slug) + '" data-action="close-overlay">' +
          '<span class="cmdk-ico cat-' + esc(item.color || 'blue') + '">' + ic(item.icon || 'sparkles', 18) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(item.name) + '</b><span>' + formatLabel(item) + ' · ' + esc(priceInfo(item).main) + '</span></span>' +
          '<span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (toolboxMatched.length) {
      html += '<div class="cmdk-group-label">' + (query ? '工具箱' : '工具箱 · 首发推荐') + '<span>' + ic('calculator', 12) + ' 目录说明</span></div>';
      html += toolboxMatched.map(function (t) {
        var colorMap = { 'AI助手': 'violet', '计算': 'teal', '模板': 'blue', '数据连接': 'indigo', '导航': 'amber' };
        return '<a class="cmdk-item" href="#/tool/' + esc(t.code) + '" data-action="close-overlay">' +
          '<span class="cmdk-ico cat-' + esc(colorMap[t.type] || 'blue') + '">' + ic('calculator', 18) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(t.name) + '</b><span>' + esc(t.stage) + ' · ' + esc(t.type) + '</span></span>' +
          '<span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (contentMatched.length) {
      html += '<div class="cmdk-group-label">' + (query ? '资讯' : '最新资讯') + '<span>' + ic('doc', 12) + '</span></div>';
      html += contentMatched.map(function (c) {
        var ch = channelMeta(c.channel);
        return '<a class="cmdk-item" href="#/content/' + esc(c.id) + '" data-action="close-overlay">' +
          '<span class="cmdk-ico cat-' + esc(c.color || ch.color) + '">' + ic(ch.icon, 18) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(c.title) + '</b><span>' + esc(ch.name) + ' · ' + esc(c.publishedAt || '') + '</span></span>' +
          '<span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (courseMatched.length) {
      html += '<div class="cmdk-group-label">' + (query ? '公开课程' : '公开课程') + '<span>' + ic('play', 12) + '</span></div>';
      html += courseMatched.map(function (c) {
        return '<a class="cmdk-item" href="#/course/' + esc(c.id) + '" data-action="close-overlay">' +
          '<span class="cmdk-ico cat-' + esc(c.color || 'blue') + '">' + ic(c.icon || 'play', 18) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(c.title) + '</b><span>' + esc(c.teacher) + ' · ' + esc(c.lessons) + ' 课时</span></span>' +
          '<span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (query && !navMatched.length && !itemMatched.length && !toolboxMatched.length && !contentMatched.length && !courseMatched.length) {
      html += '<div class="cmdk-empty">没有找到「' + esc(q) + '」相关的内容，按 Enter 查看搜索页全部结果。</div>';
    }
    if (cats.length) {
      html += '<div class="cmdk-group-label">业务场景<span>查看该场景的导航站点</span></div>' + cats.map(function (c) {
        return '<a class="cmdk-item" href="#/navs?cat=' + esc(c.slug) + '" data-action="close-overlay">' +
          '<span class="cmdk-ico cat-' + esc(c.color) + '">' + ic(c.icon, 18) + '</span>' +
          '<span class="cmdk-txt"><b>' + esc(c.name) + '</b><span>' + esc(c.desc) + '</span></span>' +
          '<span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span>' +
        '</a>';
      }).join('');
    }
    if (query) {
      html += '<div class="cmdk-group-label">更多</div><a class="cmdk-item" href="#/search?q=' + encodeURIComponent(q) + '" data-action="close-overlay"><span class="cmdk-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('search', 18) + '</span><span class="cmdk-txt"><b>查看「' + esc(q) + '」的全部搜索结果</b><span>在全局搜索页查看资源导航、AI 工具、资讯与课程</span></span><span class="cmdk-arrow">' + ic('arrow-right', 15) + '</span></a>';
    }
    return html;
  }

  function paletteHtml() {
    return '<div class="cmdk-backdrop">' +
      '<div class="cmdk" role="dialog" aria-modal="true" aria-label="搜索全站内容">' +
        '<div class="cmdk-input-row">' + ic('search', 19) +
          '<input id="cmdkInput" type="text" placeholder="搜索站点、AI 工具、资讯或课程…" value="' + esc(ui.paletteQuery) + '" autocomplete="off" spellcheck="false" aria-label="搜索关键词">' +
          '<span class="kbd" data-action="close-overlay">ESC</span>' +
        '</div>' +
        '<div class="cmdk-results" id="cmdkResults">' + paletteResultsHtml(ui.paletteQuery) + '</div>' +
        '<div class="cmdk-foot"><span><kbd>↵</kbd> 打开搜索</span><span><kbd>ESC</kbd> 关闭</span><span style="margin-left:auto">支持搜索站点、AI 工具、资讯与课程</span></div>' +
      '</div>' +
    '</div>';
  }

  function navActiveKey() {
    var path = currentRoute ? currentRoute.path : '/';
    if (path === '/') return 'home';
    if (path === '/navs') return 'navs';
    if (path === '/items' || path.indexOf('/item/') === 0 || path.indexOf('/tool/') === 0) return 'items';
    if (path === '/contents' || path.indexOf('/content/') === 0) return 'contents';
    if (path === '/courses' || path.indexOf('/course/') === 0) return 'courses';
    return '';
  }

  function mobileDrawerHtml() {
    var user = getUser();
    var active = navActiveKey();
    var links = [
      { href: '#/', label: '首页', icon: 'compass', key: 'home' },
      { href: '#/navs', label: '资源导航', icon: 'grid', key: 'navs' },
      { href: '#/items', label: 'AI 工具', icon: 'sparkles', key: 'items' },
      { href: '#/contents', label: '资讯', icon: 'doc', key: 'contents' },
      { href: '#/courses', label: '公开课程', icon: 'play', key: 'courses' }
    ];
    return '<div class="mobile-drawer"><div class="mobile-drawer-panel">' +
      '<div class="mobile-drawer-head">' +
        '<a class="logo" href="#/" data-action="close-overlay"><span class="logo-mark">' + ic('compass', 20) + '</span><span class="logo-word"><span class="logo-name">EZTRAVIA</span><span class="logo-cn">跨境服务门户</span></span></a>' +
        '<button class="btn-icon btn-ghost" type="button" data-action="close-overlay" aria-label="关闭菜单">' + ic('close', 18) + '</button>' +
      '</div>' +
      '<button class="header-search" type="button" style="display:flex;width:100%;justify-content:flex-start;height:42px;margin-bottom:16px" data-action="open-palette">' + ic('search', 16) + '<span>搜索全站内容</span></button>' +
      '<nav class="mobile-drawer-links">' + links.map(function (l) {
        return '<a href="' + l.href + '" data-action="close-overlay" class="' + (active === l.key ? 'active' : '') + '">' + ic(l.icon, 19) + ' ' + l.label + '</a>';
      }).join('') + '</nav>' +
      '<div class="mobile-drawer-foot">' +
        (user
          ? '<div style="display:flex;align-items:center;gap:10px;padding:4px 2px"><span class="avatar avatar-40" style="background:' + esc(user.avatarColor || '#045cf2') + '">' + esc(initial(user.name)) + '</span><div style="min-width:0"><b style="display:block;font-size:14px">' + esc(user.name) + '</b><span style="display:block;font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;max-width:190px">' + esc(user.points) + ' 积分 · ' + esc(user.email) + '</span></div></div>' +
            '<a class="btn btn-soft btn-block" href="#/me" data-action="close-overlay">' + ic('user', 16) + ' 个人中心</a>' +
            '<a class="btn btn-ghost btn-block" href="#/me/points" data-action="close-overlay">' + ic('coins', 16) + ' 积分明细</a>' +
            '<button class="btn btn-ghost btn-block" type="button" data-action="logout">' + ic('logout', 16) + ' 退出登录</button>'
          : '<button class="btn btn-primary btn-block" type="button" data-action="open-auth" data-tab="register">' + ic('gift', 16) + ' 注册领 ' + authBonus() + ' 积分</button>' +
            '<button class="btn btn-ghost btn-block" type="button" data-action="open-auth" data-tab="login">' + ic('user', 16) + ' 登录</button>') +
      '</div>' +
    '</div></div>';
  }

  function renderOverlay() {
    var root = document.getElementById('overlayRoot');
    if (!root) return;
    var html = '';
    if (ui.modal) html = modalHtml(ui.modal);
    else if (ui.paletteOpen) html = paletteHtml();
    else if (ui.mobileMenuOpen) html = mobileDrawerHtml();
    root.innerHTML = html;
    document.body.style.overflow = html ? 'hidden' : '';
    if (ui.paletteOpen && !ui.modal) {
      var inp = document.getElementById('cmdkInput');
      if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
    }
  }
  function closeOverlay(silent) {
    ui.modal = null; ui.paletteOpen = false; ui.mobileMenuOpen = false; ui.pendingRegen = null;
    var root = document.getElementById('overlayRoot');
    if (root) root.innerHTML = '';
    document.body.style.overflow = '';
    if (!silent) { /* nothing */ }
  }
  function openPalette() {
    ui.mobileMenuOpen = false; ui.modal = null;
    ui.paletteOpen = true; ui.paletteQuery = ''; ui.paletteIndex = 0;
    renderOverlay();
  }
  function openRegenModal(recordId) {
    ui.pendingRegen = recordId;
    ui.modal = { type: 'regen' };
    renderOverlay();
  }
  function confirmRegen() {
    var user = getUser();
    if (!user || !ui.pendingRegen) return;
    var rec = (user.invocations || []).find(function (r) { return r.id === ui.pendingRegen; });
    ui.pendingRegen = null; ui.modal = null;
    closeOverlay(true);
    if (!rec) return;
    var live = findItemById(rec.itemId);
    if (!live) { toast('原 AI 智能体不存在，无法重新生成', 'error'); return; }
    submitInvoke(live, rec.inputs || {});
  }

  /* ============================================================
     Event delegation
  ============================================================ */
  function hideUserDropdown() {
    var dd = document.getElementById('userDropdown');
    if (dd) dd.hidden = true;
  }

  function handleAction(actionEl, e) {
    var action = actionEl.getAttribute('data-action');
    switch (action) {
      case 'open-palette': openPalette(); break;
      case 'open-mobile-menu': ui.mobileMenuOpen = true; ui.modal = null; renderOverlay(); break;
      case 'close-overlay': closeOverlay(); break;
      case 'close-modal': closeOverlay(); break;
      case 'toggle-user-menu': {
        var dd = document.getElementById('userDropdown');
        if (dd) dd.hidden = !dd.hidden;
        break;
      }
      case 'logout': doLogout(); break;
      case 'search-tag': {
        var q = actionEl.getAttribute('data-q') || '';
        navigate('/search?q=' + encodeURIComponent(q));
        break;
      }
      case 'copy-result': {
        if (!currentResultRaw) { toast('暂无可复制的内容', 'error'); break; }
        copyText(currentResultRaw.text, currentResultRaw.kind === 'html' ? '已复制 HTML 源码' : '已复制 Markdown 内容');
        break;
      }
      case 'view-source': {
        if (!currentResultRaw || currentResultRaw.kind !== 'html') { toast('暂无可查看的源码', 'error'); break; }
        ui.modal = { type: 'source' };
        renderOverlay();
        break;
      }
      case 'regen-result': {
        var rid = actionEl.getAttribute('data-id');
        if (rid) openRegenModal(rid);
        break;
      }
      case 'confirm-regen': confirmRegen(); break;
      case 'open-legal': {
        var legalKey = actionEl.getAttribute('data-legal') || 'agreement';
        ui.modal = { type: 'legal', legal: legalKey, backToAuth: !!(ui.modal && ui.modal.type === 'auth') };
        renderOverlay();
        break;
      }
      case 'reset-demo': ui.modal = { type: 'reset' }; renderOverlay(); break;
      case 'confirm-reset': {
        EZ.reset();
        bumpTick();
        S = EZ.load();
        ui.pointsFilter = 'all'; ui.recordsFilter = 'all';
        ui.authValues = { loginEmail: '', loginPassword: '', regEmail: '', regPassword: '' };
        ui.authError = ''; ui.authRedirect = ''; ui.pendingAuth = null;
        closeOverlay(true);
        toast('演示数据已重置');
        if (parseRoute().path === '/') renderRoute(); else navigate('/');
        break;
      }
      case 'open-auth': {
        var red = actionEl.getAttribute('data-redirect') || '';
        openAuthModal(actionEl.getAttribute('data-tab') || 'login', red);
        break;
      }
      case 'auth-tab': switchAuthTab(actionEl.getAttribute('data-tab') || 'login'); break;
      case 'demo-login': handleDemoLogin(); break;
      case 'forgot-password': toast('演示环境暂不支持找回密码，请使用演示账号一键登录'); break;
      case 'points-filter': {
        ui.pointsFilter = actionEl.getAttribute('data-filter') || 'all';
        renderRoute({ preserveScroll: true });
        break;
      }
      case 'records-filter': {
        ui.recordsFilter = actionEl.getAttribute('data-filter') || 'all';
        renderRoute({ preserveScroll: true });
        break;
      }
      default: break;
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    if (t.classList.contains('cmdk-backdrop') || t.classList.contains('modal-backdrop') || t.classList.contains('mobile-drawer')) {
      var backAuth2 = ui.modal && ui.modal.backToAuth;
      var authTab2 = ui.authTab;
      var authRed2 = ui.authRedirect;
      closeOverlay();
      if (backAuth2) openAuthModal(authTab2, authRed2);
      return;
    }
    if (!t.closest('.user-menu')) hideUserDropdown();

    var actionEl = t.closest('[data-action]');
    if (!actionEl) return;
    var action = actionEl.getAttribute('data-action');

    if (action === 'open-legal') {
      e.preventDefault();
      e.stopPropagation();
      handleAction(actionEl, e);
      return;
    }
    if (action === 'close-overlay' || action === 'close-modal') {
      var backAuth = action === 'close-modal' && ui.modal && ui.modal.backToAuth;
      var authTab = ui.authTab;
      var authRed = ui.authRedirect;
      closeOverlay();
      if (backAuth) openAuthModal(authTab, authRed);
      if (actionEl.tagName === 'A') return; // let navigation proceed
      e.preventDefault();
      return;
    }
    if (action === 'toggle-user-menu') {
      e.preventDefault();
      handleAction(actionEl, e);
      return;
    }
    if (actionEl.tagName === 'A') {
      var href = actionEl.getAttribute('href') || '';
      if (href === '#') { e.preventDefault(); }
      handleAction(actionEl, e);
      return;
    }
    e.preventDefault();
    handleAction(actionEl, e);
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.id) return;
    if (form.id === 'heroSearchForm') {
      e.preventDefault();
      var inp = form.querySelector('input');
      var q = inp ? inp.value.trim() : '';
      navigate(q ? '/search?q=' + encodeURIComponent(q) : '/navs');
      return;
    }
    if (form.id === 'pageSearchForm') {
      e.preventDefault();
      var pinp = document.getElementById('pageSearchInput');
      var pq = pinp ? pinp.value.trim() : '';
      var r = currentRoute || { path: '/', params: {} };
      if (r.path === '/items') {
        var ip = copy(r.params);
        if (pq) ip.q = pq; else delete ip.q;
        if (r.params.tab === 'toolbox') ip.tab = 'toolbox';
        navigate(hrefFor('/items', ip));
      } else if (r.path === '/navs') {
        var np = copy(r.params);
        if (pq) np.q = pq; else delete np.q;
        navigate(pq ? '/search?q=' + encodeURIComponent(pq) : hrefFor('/navs', np));
      } else if (r.path === '/contents') {
        var cp = copy(r.params);
        if (pq) cp.q = pq; else delete cp.q;
        navigate(hrefFor('/contents', cp));
      } else if (r.path === '/courses') {
        navigate(hrefFor('/courses', pq ? { q: pq } : {}));
      } else {
        navigate(pq ? '/search?q=' + encodeURIComponent(pq) : '/search');
      }
      return;
    }
    if (form.id === 'loginForm') { e.preventDefault(); handleLogin(form); return; }
    if (form.id === 'registerForm') { e.preventDefault(); handleRegister(form); return; }
    if (form.id === 'invokeForm') { e.preventDefault(); handleInvokeSubmit(form); return; }
    if (form.id === 'profileForm') { e.preventDefault(); handleSaveProfile(form); return; }
    if (form.id === 'passwordForm') { e.preventDefault(); handleChangePassword(form); return; }
  });

  var AUTH_INPUT_MAP = { loginEmail: 'loginEmail', loginPassword: 'loginPassword', regEmail: 'regEmail', regPassword: 'regPassword' };

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.id === 'cmdkInput') {
      ui.paletteQuery = t.value;
      ui.paletteIndex = 0;
      var res = document.getElementById('cmdkResults');
      if (res) res.innerHTML = paletteResultsHtml(ui.paletteQuery);
      return;
    }
    if (t.id && AUTH_INPUT_MAP[t.id]) {
      ui.authValues[AUTH_INPUT_MAP[t.id]] = t.value;
      if (ui.authError) {
        ui.authError = '';
        var alertEl = document.querySelector('.auth-modal .form-alert');
        if (alertEl) alertEl.remove();
      }
      return;
    }
    if (t.id === 'pageSearchInput') return;
    var invokeForm = t.closest ? t.closest('#invokeForm') : null;
    if (invokeForm) {
      var slug = invokeForm.getAttribute('data-slug');
      if (slug) saveDraft(slug, collectForm(invokeForm));
      if (t.classList && t.classList.contains('error')) {
        t.classList.remove('error');
        var field = t.closest('.field');
        if (field) {
          var errEl = field.querySelector('.form-error-text');
          if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
        }
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.getAttribute && t.getAttribute('data-action') === 'catalog-sort') {
      var route = currentRoute || parseRoute();
      var p = copy(route.params);
      if (t.value === 'hot') delete p.sort; else p.sort = t.value;
      navigate(hrefFor(route.path, p));
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    var key = e.key;
    if ((e.metaKey || e.ctrlKey) && key && key.toLowerCase() === 'k') {
      e.preventDefault();
      if (ui.paletteOpen) closeOverlay(); else openPalette();
      return;
    }
    if (key === 'Escape') {
      if (ui.modal || ui.paletteOpen || ui.mobileMenuOpen) {
        var backAuth3 = !!(ui.modal && ui.modal.backToAuth);
        var authTab3 = ui.authTab;
        var authRed3 = ui.authRedirect;
        closeOverlay();
        if (backAuth3) openAuthModal(authTab3, authRed3);
        return;
      }
      hideUserDropdown();
      return;
    }
    if (ui.paletteOpen && document.activeElement && document.activeElement.id === 'cmdkInput') {
      if (key === 'Enter') {
        e.preventDefault();
        var items = document.querySelectorAll('#cmdkResults .cmdk-item');
        var active = document.querySelector('#cmdkResults .cmdk-item.active');
        if (active) { active.click(); return; }
        if (items.length) { items[0].click(); return; }
        var q = ui.paletteQuery.trim();
        closeOverlay();
        navigate(q ? '/search?q=' + encodeURIComponent(q) : '/navs');
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        e.preventDefault();
        var list = Array.prototype.slice.call(document.querySelectorAll('#cmdkResults .cmdk-item'));
        if (!list.length) return;
        var cur = list.findIndex(function (el) { return el.classList.contains('active'); });
        var next = key === 'ArrowDown' ? (cur + 1) % list.length : (cur - 1 + list.length) % list.length;
        if (cur === -1) next = 0;
        list.forEach(function (el, i) { el.classList.toggle('active', i === next); });
        ui.paletteIndex = next;
        try { list[next].scrollIntoView({ block: 'nearest' }); } catch (err) {}
      }
    }
  });

  /* ============================================================
     After render hooks
  ============================================================ */
  function syncHeaderElevation() {
    var h = document.querySelector('.site-header');
    if (h) h.classList.toggle('scrolled', (window.scrollY || 0) > 6);
  }

  function afterRender(route) {
    syncHeaderElevation();
    if (route.path.indexOf('/result/') === 0) {
      var user = getUser();
      if (!user) return;
      var id = route.path.slice(8);
      var rec = (user.invocations || []).find(function (r) { return r.id === id; });
      if (!rec) return;
      if (rec.status === 'running') {
        animateGenSteps(rec);
        watchRunningResult(rec);
      } else if (rec.status === 'success') {
        var rt = (rec.itemSnapshot && rec.itemSnapshot.renderType) || resolveResultItem(rec).renderType;
        if (rt === 'html') mountHtmlResult(rec);
      }
    }
  }

  /* ============================================================
     Render route
  ============================================================ */
  function renderRoute(opts) {
    opts = opts || {};
    clearRunTimers();
    var prevScroll = window.scrollY || 0;
    S = EZ.load();
    syncFromStorage();
    S = EZ.load();
    var route = parseRoute();
    currentRoute = route;
    var user = getUser();

    if (route.path.indexOf('/c/') === 0) {
      var legacySlug = route.path.slice(3);
      navigate(legacySlug ? '/navs?cat=' + encodeURIComponent(legacySlug) : '/navs');
      return;
    }
    if (route.path.indexOf('/me') === 0 && !user) {
      if (!ui.pendingAuth) ui.pendingAuth = { tab: 'login', redirect: route.raw };
      else if (!ui.pendingAuth.redirect) ui.pendingAuth.redirect = route.raw;
      navigate('/');
      return;
    }

    var viewHtml = '';
    var active = 'home';
    var title = '易运盈 EZTRAVIA · 跨境服务门户';

    if (route.path === '/') {
      active = 'home';
      viewHtml = homeHtml();
    } else if (route.path === '/navs') {
      active = 'navs';
      viewHtml = navsPageHtml(route);
      var navCat = route.params.cat ? findCatBySlug(route.params.cat) : null;
      title = (navCat ? navCat.name + ' · ' : '') + '资源导航 · EZTRAVIA 跨境服务门户';
    } else if (route.path === '/items') {
      active = 'items';
      viewHtml = catalogPageHtml(route);
      title = (route.params.tab === 'toolbox' ? '工具箱' : 'AI 工具') + ' · EZTRAVIA 跨境服务门户';
    } else if (route.path.indexOf('/tool/') === 0) {
      active = 'items';
      var tcode = route.path.slice(6);
      viewHtml = toolDetailPageHtml(tcode);
      var titem = findTool(tcode);
      title = (titem ? titem.name + ' · ' : '') + '工具箱 · EZTRAVIA';
    } else if (route.path === '/contents') {
      active = 'contents';
      viewHtml = contentsPageHtml(route);
      var chKey = route.params.channel || '';
      var chMeta = chKey ? channelMeta(chKey) : null;
      title = (route.params.channel && CHANNELS.some(function (c) { return c.key === chKey; }) ? chMeta.name : '资讯') + ' · EZTRAVIA 跨境服务门户';
    } else if (route.path.indexOf('/content/') === 0) {
      active = 'contents';
      var cid = route.path.slice(9);
      viewHtml = contentDetailPageHtml(cid);
      var cobj = findContent(cid);
      title = (cobj ? cobj.title + ' · ' : '') + 'EZTRAVIA 跨境服务门户';
    } else if (route.path === '/courses') {
      active = 'courses';
      viewHtml = coursesPageHtml(route);
      title = '公开课程 · EZTRAVIA 跨境服务门户';
    } else if (route.path.indexOf('/course/') === 0) {
      active = 'courses';
      var crsid = route.path.slice(8);
      viewHtml = courseDetailPageHtml(crsid);
      var crsobj = findCourse(crsid);
      title = (crsobj ? crsobj.title + ' · ' : '') + '公开课程 · EZTRAVIA';
    } else if (route.path === '/search') {
      active = '';
      viewHtml = searchPageHtml(route);
      title = (route.params.q ? '搜索「' + route.params.q + '」' : '全局搜索') + ' · EZTRAVIA';
    } else if (route.path.indexOf('/item/') === 0) {
      active = 'items';
      var islug = route.path.slice(6);
      viewHtml = detailPageHtml(islug);
      var iobj = findItemBySlug(islug);
      if (iobj) title = iobj.name + ' · EZTRAVIA 跨境服务门户';
    } else if (route.path.indexOf('/result/') === 0) {
      active = '';
      viewHtml = resultPageHtml(route.path.slice(8));
      title = '调用结果 · EZTRAVIA';
    } else if (route.path === '/me' || route.path.indexOf('/me/') === 0) {
      active = 'me';
      viewHtml = accountPageHtml(route);
      title = '个人中心 · EZTRAVIA';
    } else {
      viewHtml = '<div class="container" style="padding:56px 0"><div class="fail-state"><div class="fail-ico" style="background:var(--brand-soft);color:var(--brand)">' + ic('compass', 26) + '</div><h2>页面不存在</h2><p>你访问的页面可能已被移动或删除，回到首页继续探索吧。</p><div class="fail-actions"><a class="btn btn-primary" href="#/">返回首页</a><a class="btn btn-ghost" href="#/navs">逛逛资源导航</a></div></div></div>';
      title = '页面不存在 · EZTRAVIA';
    }

    document.title = title;
    document.getElementById('app').innerHTML = shellHtml(viewHtml, active, user);
    if (opts.preserveScroll) window.scrollTo(0, prevScroll);
    else window.scrollTo(0, 0);
    afterRender(route);
    if (ui.pendingAuth && !getUser()) {
      var pa = ui.pendingAuth;
      ui.pendingAuth = null;
      openAuthModal(pa.tab, pa.redirect);
    }
  }

  /* ============================================================
     Boot
  ============================================================ */
  window.addEventListener('hashchange', function () {
    closeOverlay(true);
    hideUserDropdown();
    consumeAuthRoute();
    renderRoute();
  });
  window.addEventListener('storage', function (e) {
    if (e.key === SYNC_TICK_KEY || e.key === STORE_KEY) {
      if (syncFromStorage()) renderRoute({ preserveScroll: true });
    }
  });
  window.addEventListener('scroll', syncHeaderElevation, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      if (syncFromStorage()) renderRoute({ preserveScroll: true });
    }
  });

  S = EZ.load();
  if (!window.location.hash) {
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search + '#/'); } catch (e) {}
  }
  consumeAuthRoute();
  renderRoute();
})();
