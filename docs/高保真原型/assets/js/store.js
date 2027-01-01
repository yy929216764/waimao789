(function () {
  var KEY = 'eztravia_proto_v2';
  var state = null;

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtNow(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ---------- RuoYi-aligned system seed (后台管理与权限模型) ---------- */
  var OPS_LABELS = {
    add: '新增', edit: '编辑', remove: '删除', toggle: '启用停用', online: '上下架',
    assign: '分配角色', reset: '重置密码', adjust: '调整积分', export: '导出',
    refresh: '刷新缓存', price: '价格配置', fields: '字段配置', unlock: '解锁账号'
  };

  var MENU_DEFS = [
    { id: 'm_000', name: '运营概览', type: 'menu', path: '/dashboard', icon: 'chart', permBase: 'ez:dashboard', sort: 1, ops: ['export'] },
    { id: 'm_100', name: '门户内容', type: 'dir', icon: 'folder', sort: 2, children: [
      { id: 'm_101', name: '分类管理', type: 'menu', path: '/categories', icon: 'tag', permBase: 'ez:category', sort: 1, ops: ['add', 'edit', 'toggle'] },
      { id: 'm_102', name: '资源导航', type: 'menu', path: '/navs', icon: 'compass', permBase: 'ez:nav', sort: 2, ops: ['add', 'edit', 'online'] },
      { id: 'm_103', name: '资讯内容', type: 'menu', path: '/contents', icon: 'megaphone', permBase: 'ez:content', sort: 3, ops: ['add', 'edit', 'online'] },
      { id: 'm_104', name: '公开课程', type: 'menu', path: '/courses', icon: 'video', permBase: 'ez:course', sort: 4, ops: ['add', 'edit', 'online'] }
    ] },
    { id: 'm_200', name: 'AI 能力', type: 'dir', icon: 'sparkles', sort: 3, children: [
      { id: 'm_201', name: 'AI 工具', type: 'menu', path: '/items', icon: 'grid', permBase: 'ez:agent', sort: 1, ops: ['add', 'edit', 'online', 'price', 'fields'] },
      { id: 'm_202', name: '模型供应商', type: 'menu', path: '/providers', icon: 'route', permBase: 'chat:provider', sort: 2, ops: ['add', 'edit', 'remove'] },
      { id: 'm_203', name: '模型管理', type: 'menu', path: '/models', icon: 'zap', permBase: 'chat:model', sort: 3, ops: ['add', 'edit', 'remove'] },
      { id: 'm_204', name: 'MCP 工具', type: 'menu', path: '/mcp', icon: 'activity', permBase: 'chat:mcp', sort: 4, ops: ['add', 'edit', 'remove'] }
    ] },
    { id: 'm_300', name: '用户与计费', type: 'dir', icon: 'coins', sort: 4, children: [
      { id: 'm_301', name: '用户管理', type: 'menu', path: '/users', icon: 'users', permBase: 'system:user', sort: 1, ops: ['edit', 'remove', 'reset', 'adjust', 'assign'] },
      { id: 'm_302', name: '积分规则', type: 'menu', path: '/rules', icon: 'sliders', permBase: 'ez:point', sort: 2, ops: ['edit'] },
      { id: 'm_303', name: '调用记录', type: 'menu', path: '/invocations', icon: 'history', permBase: 'ez:invocation', sort: 3, ops: ['export'] }
    ] },
    { id: 'm_400', name: '系统管理', type: 'dir', icon: 'shield', sort: 5, children: [
      { id: 'm_401', name: '组织架构', type: 'menu', path: '/depts', icon: 'menu', permBase: 'system:dept', sort: 1, ops: ['add', 'edit', 'remove'] },
      { id: 'm_402', name: '角色权限', type: 'menu', path: '/roles', icon: 'shieldCheck', permBase: 'system:role', sort: 2, ops: ['add', 'edit', 'remove', 'assign'] },
      { id: 'm_403', name: '菜单权限', type: 'menu', path: '/menus', icon: 'layers', permBase: 'system:menu', sort: 3, ops: ['add', 'edit', 'remove'] },
      { id: 'm_404', name: '企业管理', type: 'menu', path: '/tenants', icon: 'store', permBase: 'system:tenant', sort: 4, ops: ['add', 'edit', 'remove'] },
      { id: 'm_405', name: '字典管理', type: 'menu', path: '/dict', icon: 'doc', permBase: 'system:dict', sort: 5, ops: ['add', 'edit', 'remove'] },
      { id: 'm_406', name: '参数设置', type: 'menu', path: '/configs', icon: 'settings', permBase: 'system:config', sort: 6, ops: ['edit', 'remove', 'refresh'] },
      { id: 'm_407', name: '登录日志', type: 'menu', path: '/loginlogs', icon: 'lock', permBase: 'system:loginlog', sort: 7, ops: ['remove', 'unlock'] },
      { id: 'm_408', name: '操作日志', type: 'menu', path: '/logs', icon: 'clock', permBase: 'system:operlog', sort: 8, ops: ['remove', 'export'] }
    ] }
  ];

  function flattenMenus(defs, parentId, out) {
    defs.forEach(function (d) {
      out.push({
        id: d.id, parentId: parentId, name: d.name, type: d.type, path: d.path || '',
        icon: d.icon || '', perms: d.permBase ? d.permBase + ':list' : '', permBase: d.permBase || '',
        sort: d.sort || 1, visible: true, status: 'enabled', createdAt: '2026-10-12 09:00'
      });
      (d.ops || []).forEach(function (k, j) {
        out.push({
          id: d.id + '_b' + (j + 1), parentId: d.id, name: OPS_LABELS[k] || k, type: 'button', path: '',
          icon: '', perms: d.permBase + ':' + k, permBase: d.permBase, sort: j + 1,
          visible: true, status: 'enabled', createdAt: '2026-10-12 09:00'
        });
      });
      if (d.children) flattenMenus(d.children, d.id, out);
    });
    return out;
  }

  function subtreeIds(menus, rootIds) {
    var picked = {};
    function walk(id) {
      if (picked[id]) return;
      picked[id] = true;
      menus.forEach(function (m) { if (m.parentId === id) walk(m.id); });
    }
    rootIds.forEach(walk);
    return Object.keys(picked);
  }

  function seedSystem() {
    var menus = flattenMenus(MENU_DEFS, '0', []);
    var depts = [
      { id: 'd_001', parentId: '0', name: '易运盈科技', code: 'EZ', leader: '周予安', phone: '0755-8888-0000', orderNum: 1, status: 'enabled', createdAt: '2026-10-12 09:00' },
      { id: 'd_002', parentId: 'd_001', name: '产品运营部', code: 'EZ-OPS', leader: '陈思远', phone: '0755-8888-0011', orderNum: 1, status: 'enabled', createdAt: '2026-10-12 09:10' },
      { id: 'd_003', parentId: 'd_002', name: '内容组', code: 'EZ-OPS-C', leader: '何雨桐', phone: '0755-8888-0012', orderNum: 1, status: 'enabled', createdAt: '2026-10-12 09:12' },
      { id: 'd_004', parentId: 'd_002', name: '增长组', code: 'EZ-OPS-G', leader: '苏若彤', phone: '0755-8888-0013', orderNum: 2, status: 'enabled', createdAt: '2026-10-12 09:13' },
      { id: 'd_005', parentId: 'd_001', name: '技术研发部', code: 'EZ-DEV', leader: '李承宇', phone: '0755-8888-0021', orderNum: 2, status: 'enabled', createdAt: '2026-10-12 09:14' },
      { id: 'd_006', parentId: 'd_005', name: '平台组', code: 'EZ-DEV-P', leader: '郑亦航', phone: '0755-8888-0022', orderNum: 1, status: 'enabled', createdAt: '2026-10-12 09:15' },
      { id: 'd_007', parentId: 'd_005', name: '算法组', code: 'EZ-DEV-A', leader: '王砚舟', phone: '0755-8888-0023', orderNum: 2, status: 'enabled', createdAt: '2026-10-12 09:16' },
      { id: 'd_008', parentId: 'd_001', name: '客户成功部', code: 'EZ-CS', leader: '白露', phone: '0755-8888-0031', orderNum: 3, status: 'enabled', createdAt: '2026-10-12 09:17' },
      { id: 'd_009', parentId: 'd_008', name: '服务一组', code: 'EZ-CS-1', leader: '顾南乔', phone: '0755-8888-0032', orderNum: 1, status: 'disabled', createdAt: '2026-11-02 14:20' }
    ];
    var roles = [
      { id: 'role_super', name: '超级管理员', code: 'super_admin', orderNum: 1, dataScope: 'all', customDeptIds: [], menuIds: ['ALL'], status: 'enabled', builtin: true, remark: '门户全部后台菜单与按钮权限', createdAt: '2026-10-12 09:00' },
      { id: 'role_ops', name: '运营管理员', code: 'ops_admin', orderNum: 2, dataScope: 'dept_and_child', customDeptIds: [], menuIds: subtreeIds(menus, ['m_000', 'm_100', 'm_200', 'm_300']), status: 'enabled', builtin: true, remark: '内容、AI 工具与计费配置，不含系统管理', createdAt: '2026-10-12 09:20' },
      { id: 'role_content', name: '内容编辑', code: 'content_editor', orderNum: 3, dataScope: 'dept', customDeptIds: [], menuIds: subtreeIds(menus, ['m_100']), status: 'enabled', builtin: false, remark: '仅门户内容维护，无积分与用户权限', createdAt: '2026-10-20 11:05' },
      { id: 'role_service', name: '客服支持', code: 'service_agent', orderNum: 4, dataScope: 'self', customDeptIds: [], menuIds: subtreeIds(menus, ['m_000', 'm_301', 'm_303', 'm_407']), status: 'enabled', builtin: false, remark: '查看用户与调用记录，仅可调整积分（需填写原因）', createdAt: '2026-10-20 11:08' },
      { id: 'role_auditor', name: '合规审计', code: 'auditor', orderNum: 5, dataScope: 'custom', customDeptIds: ['d_008', 'd_009'], menuIds: subtreeIds(menus, ['m_303', 'm_407', 'm_408']), status: 'enabled', builtin: false, remark: '只读日志与调用记录，数据范围限定客户成功部', createdAt: '2026-11-06 09:40' },
      { id: 'role_customer', name: '门户用户', code: 'portal_user', orderNum: 9, dataScope: 'self', customDeptIds: [], menuIds: [], status: 'enabled', builtin: true, remark: '前台注册用户角色，无后台菜单', createdAt: '2026-10-12 09:21' }
    ];
    var packages = [
      { id: 'tp_001', name: '基础版', menuIds: subtreeIds(menus, ['m_100']), status: 'enabled', remark: '门户内容 + 资源导航，适合试用品类客户', createdAt: '2026-10-15 10:00' },
      { id: 'tp_002', name: '标准版', menuIds: subtreeIds(menus, ['m_000', 'm_100', 'm_200', 'm_300']), status: 'enabled', remark: '含 AI 能力接入与用户计费，不含系统管理', createdAt: '2026-10-15 10:05' },
      { id: 'tp_003', name: '旗舰版', menuIds: ['ALL'], status: 'enabled', remark: '全量菜单，含系统管理与企业租户能力', createdAt: '2026-10-15 10:08' }
    ];
    var tenants = [
      { id: 't_000', code: '000000', name: '易运盈科技（默认租户）', contact: '周予安', phone: '138****0001', packageId: 'tp_003', domain: 'admin.eztravia.com', expireTime: '', accountCount: -1, status: 'enabled', createdAt: '2026-10-12 09:00' },
      { id: 't_001', code: '336018', name: '深圳星链跨境电商有限公司', contact: '李婉宁', phone: '138****0077', packageId: 'tp_002', domain: 'xl.eztravia.com', expireTime: '2027-06-30', accountCount: 20, status: 'enabled', createdAt: '2026-11-12 15:30' },
      { id: 't_002', code: '824410', name: '杭州恒美贸易有限公司', contact: '方景行', phone: '138****0126', packageId: 'tp_001', domain: 'hm.eztravia.com', expireTime: '2027-03-31', accountCount: 5, status: 'disabled', createdAt: '2026-12-05 09:48' }
    ];
    var providers = [
      { id: 'prv_bailian', code: 'bailian', name: '阿里云百炼', type: 'dashscope', apiHost: 'https://dashscope.aliyuncs.com/compatible-mode/v1', status: 'enabled', sort: 1, remark: '站内智能体主力渠道，应用编排与知识库由百炼提供', createdAt: '2026-10-18 10:00' },
      { id: 'prv_internal', code: 'internal', name: '自建 AI 中台', type: 'openai', apiHost: 'https://ai-gw.eztravia.internal/v1', status: 'enabled', sort: 2, remark: '规则计算与内部数据类工具，统一走网关鉴权与限流', createdAt: '2026-10-18 10:12' },
      { id: 'prv_dify', code: 'dify', name: 'Dify 应用平台', type: 'dify', apiHost: 'https://api.dify.ai/v1', status: 'disabled', sort: 3, remark: '预留渠道，一期不对前台开放', createdAt: '2026-12-20 16:40' }
    ];
    var models = [
      { id: 'mdl_001', providerCode: 'bailian', name: '通义千问 Max', code: 'qwen-max', category: 'chat', maxTokens: 8192, apiKeyMask: 'sk-****c7a1', supportsVision: true, showPortal: true, status: 'enabled', sort: 1, remark: '默认对话模型，智能体未指定时使用' },
      { id: 'mdl_002', providerCode: 'bailian', name: '通义千问 Plus', code: 'qwen-plus', category: 'chat', maxTokens: 8192, showPortal: false, status: 'enabled', sort: 2, remark: '成本更低的批量文本场景' },
      { id: 'mdl_003', providerCode: 'bailian', name: '通用向量模型', code: 'text-embedding-v3', category: 'vector', maxTokens: 4096, dimension: 1536, showPortal: false, status: 'enabled', sort: 3, remark: '资讯与知识库检索向量化' },
      { id: 'mdl_004', providerCode: 'bailian', name: '重排序模型', code: 'gte-rerank', category: 'rerank', maxTokens: 2048, showPortal: false, status: 'disabled', sort: 4, remark: '二期知识库召回优化' },
      { id: 'mdl_005', providerCode: 'internal', name: 'DeepSeek V3', code: 'deepseek-v3', category: 'chat', maxTokens: 8192, apiHost: 'https://ai-gw.eztravia.local/v1', showPortal: true, status: 'enabled', sort: 5, remark: '自建中台默认对话模型' },
      { id: 'mdl_006', providerCode: 'internal', name: '表格结构化模型', code: 'ez-table-parser', category: 'chat', maxTokens: 4096, showPortal: false, status: 'enabled', sort: 6, remark: '工具箱表格 / 数据连接类调用' },
      { id: 'mdl_007', providerCode: 'internal', name: '商品主图生成', code: 'ez-image-gen', category: 'image', maxTokens: 0, showPortal: false, status: 'enabled', sort: 7, remark: '图像类能力，按张计费' },
      { id: 'mdl_008', providerCode: 'bailian', name: '视频生成模型', code: 'wan2.2-t2v', category: 'video', maxTokens: 0, showPortal: false, status: 'disabled', sort: 8, remark: '暂未开放，二期课程素材候选' }
    ];
    var mcpTools = [
      { id: 'mcp_001', name: '海关税则查询', code: 'hs-code-lookup', transport: 'sse', endpoint: 'https://mcp.eztravia.internal/hs/sse', status: 'enabled', sort: 1, remark: '出口合规类智能体共用' },
      { id: 'mcp_002', name: '实时汇率快照', code: 'fx-rate-snapshot', transport: 'sse', endpoint: 'https://mcp.eztravia.internal/fx/sse', status: 'enabled', sort: 2, remark: '利润测算、报价类工具引用' },
      { id: 'mcp_003', name: '站点热度榜单', code: 'site-rank', transport: 'stdio', endpoint: 'npx @eztravia/mcp-site-rank', status: 'enabled', sort: 3, remark: '全球市场频道与选品类智能体引用' },
      { id: 'mcp_004', name: '店铺授权读取', code: 'shop-auth-read', transport: 'sse', endpoint: 'https://mcp.eztravia.internal/shop/sse', status: 'disabled', sort: 4, remark: '需店铺授权后才可启用，一期关闭' }
    ];
    var dictTypes = [
      { id: 'dt_001', name: '通用启用状态', type: 'sys_normal_disable', status: 'enabled', remark: '部门、角色、模型等通用启用停用', items: [
        { id: 'dd_0011', label: '正常', value: 'enabled', tag: 'green', sort: 1 },
        { id: 'dd_0012', label: '停用', value: 'disabled', tag: 'red', sort: 2 }
      ] },
      { id: 'dt_002', name: '模型类别', type: 'chat_model_category', status: 'enabled', remark: '对应 RuoYi-AI chat_model.category', items: [
        { id: 'dd_0021', label: '对话大模型', value: 'chat', tag: 'blue', sort: 1 },
        { id: 'dd_0022', label: '向量模型', value: 'vector', tag: 'cyan', sort: 2 },
        { id: 'dd_0023', label: '重排序模型', value: 'rerank', tag: 'violet', sort: 3 },
        { id: 'dd_0024', label: '图像模型', value: 'image', tag: 'amber', sort: 4 },
        { id: 'dd_0025', label: '视频模型', value: 'video', tag: 'rose', sort: 5 },
        { id: 'dd_0026', label: '语音模型', value: 'audio', tag: 'emerald', sort: 6 }
      ] },
      { id: 'dt_003', name: '智能体接入渠道', type: 'ez_agent_provider', status: 'enabled', remark: 'AI 工具绑定的模型供应商编码', items: [
        { id: 'dd_0031', label: '阿里云百炼', value: 'bailian', tag: 'blue', sort: 1 },
        { id: 'dd_0032', label: '自建 AI 中台', value: 'internal', tag: 'violet', sort: 2 },
        { id: 'dd_0033', label: 'Dify 应用平台', value: 'dify', tag: '', sort: 3 }
      ] },
      { id: 'dt_004', name: '资讯频道', type: 'ez_content_channel', status: 'enabled', remark: '前台资讯子频道', items: [
        { id: 'dd_0041', label: '资讯', value: 'news', tag: 'blue', sort: 1 },
        { id: 'dd_0042', label: '政策', value: 'policy', tag: 'green', sort: 2 },
        { id: 'dd_0043', label: '全球市场', value: 'market', tag: 'warn', sort: 3 }
      ] },
      { id: 'dt_005', name: '工具箱形态', type: 'ez_tool_type', status: 'enabled', remark: '128 项工具箱目录的分类形态', items: [
        { id: 'dd_0051', label: 'AI 助手', value: 'ai', tag: 'violet', sort: 1 },
        { id: 'dd_0052', label: '规则计算', value: 'calc', tag: 'blue', sort: 2 },
        { id: 'dd_0053', label: '模板生成', value: 'template', tag: 'cyan', sort: 3 },
        { id: 'dd_0054', label: '数据连接', value: 'data', tag: 'amber', sort: 4 },
        { id: 'dd_0055', label: '站点导航', value: 'nav', tag: 'emerald', sort: 5 }
      ] },
      { id: 'dt_006', name: '积分流水类型', type: 'ez_point_biz_type', status: 'enabled', remark: '用户积分明细 bizType', items: [
        { id: 'dd_0061', label: '注册赠送', value: 'register_bonus', tag: 'green', sort: 1 },
        { id: 'dd_0062', label: '调用消耗', value: 'invoke_spend', tag: 'warn', sort: 2 },
        { id: 'dd_0063', label: '失败退回', value: 'invoke_refund', tag: 'blue', sort: 3 },
        { id: 'dd_0064', label: '后台调整', value: 'admin_adjust', tag: 'violet', sort: 4 },
        { id: 'dd_0065', label: '每日登录赠送', value: 'daily_login', tag: 'green', sort: 5 }
      ] },
      { id: 'dt_007', name: '调用状态', type: 'ez_invocation_status', status: 'enabled', remark: 'AI 工具调用记录状态', items: [
        { id: 'dd_0071', label: '已完成', value: 'success', tag: 'green', sort: 1 },
        { id: 'dd_0072', label: '调用失败', value: 'failed', tag: 'red', sort: 2 },
        { id: 'dd_0073', label: '生成中', value: 'running', tag: 'warn', sort: 3 }
      ] }
    ];
    var configs = [
      { id: 'cfg_001', name: '门户名称', key: 'ez.site.name', value: '易运盈 EZTRAVIA 跨境服务门户', builtin: true, remark: '前台顶栏与后台标题展示', updatedAt: '2026-10-12 09:00' },
      { id: 'cfg_002', name: '后台账号初始密码', key: 'sys.user.initPassword', value: 'Abcd@1234', builtin: true, remark: '重置密码与新建后台账号使用', updatedAt: '2026-10-12 09:00' },
      { id: 'cfg_003', name: 'AI 调用超时（秒）', key: 'ez.ai.timeoutSeconds', value: '120', builtin: false, remark: '超过该时长判定失败并自动退回积分', updatedAt: '2026-12-18 10:20' },
      { id: 'cfg_004', name: '调用失败自动退回', key: 'ez.ai.autoRefund', value: 'true', builtin: false, remark: '关闭后失败不再退回积分，需人工处理', updatedAt: '2026-12-18 10:22' },
      { id: 'cfg_005', name: '游客使用需登录', key: 'ez.guest.loginRequired', value: 'true', builtin: false, remark: '公开内容可浏览，消耗类能力必须登录', updatedAt: '2026-11-01 09:00' },
      { id: 'cfg_006', name: '后台登录验证码', key: 'sys.account.captchaEnabled', value: 'false', builtin: true, remark: '演示环境关闭，生产建议开启', updatedAt: '2026-10-12 09:00' },
      { id: 'cfg_007', name: '门户维护模式', key: 'ez.site.maintenance', value: 'false', builtin: false, remark: '开启后前台仅展示维护提示', updatedAt: '2026-12-30 21:10' },
      { id: 'cfg_008', name: '备案号', key: 'ez.site.icp', value: '粤ICP备2026XXXXXX号', builtin: false, remark: '前台页脚展示', updatedAt: '2026-10-12 09:00' }
    ];
    var loginLogs = [
      { id: 'll_001', userName: 'admin', nickName: '周予安', client: '后台', ip: '10.8.2.16', location: '内网', browser: 'Chrome 143', os: 'Windows 11', type: '登录', status: 'success', msg: '账号登录成功', createdAt: '2027-01-01 09:02' },
      { id: 'll_002', userName: 'chensiyuan', nickName: '陈思远', client: '后台', ip: '10.8.2.41', location: '内网', browser: 'Edge 142', os: 'Windows 11', type: '登录', status: 'success', msg: '账号登录成功', createdAt: '2026-12-31 18:40' },
      { id: 'll_003', userName: 'demo@eztravia.com', nickName: '林知夏', client: '前台', ip: '10.8.2.31', location: '广东 深圳', browser: 'Safari 18', os: 'iOS', type: '登录', status: 'success', msg: '邮箱密码登录成功', createdAt: '2027-01-01 09:12' },
      { id: 'll_004', userName: 'gunanqiao', nickName: '顾南乔', client: '后台', ip: '10.8.3.17', location: '内网', browser: 'Chrome 143', os: 'macOS 15', type: '登录', status: 'fail', msg: '账号已停用，登录被拒绝', createdAt: '2026-12-30 20:05' },
      { id: 'll_005', userName: 'admin', nickName: '周予安', client: '后台', ip: '10.8.2.16', location: '内网', browser: 'Chrome 143', os: 'Windows 11', type: '登录', status: 'fail', msg: '密码错误（第 2 次）', createdAt: '2026-12-30 08:56' },
      { id: 'll_006', userName: 'heyutong', nickName: '何雨桐', client: '后台', ip: '10.8.2.88', location: '内网', browser: 'Chrome 143', os: 'Windows 11', type: '退出', status: 'success', msg: '退出登录成功', createdAt: '2026-12-29 18:31' },
      { id: 'll_007', userName: 'new@eztravia.com', nickName: '新注册用户', client: '前台', ip: '10.8.6.22', location: '浙江 杭州', browser: 'Chrome 142', os: 'Android', type: '注册', status: 'success', msg: '注册成功并赠送 100 积分', createdAt: '2026-12-29 12:14' }
    ];
    return {
      depts: depts, roles: roles, menus: menus,
      tenantPackages: packages, tenants: tenants,
      providers: providers, models: models, mcpTools: mcpTools,
      dictTypes: dictTypes, configs: configs, loginLogs: loginLogs
    };
  }

  function seedStaffUsers() {
    return [
      { id: 'u_admin', name: '周予安', email: 'admin@eztravia.com', userType: 'staff', source: 'synced', status: 'active', avatarColor: '#0f766e', deptId: 'd_005', roleIds: ['role_super'], points: 0, pointsEarned: 0, pointsSpent: 0, freeQuota: {}, ledger: [], invocations: [], createdAt: '2026-10-12 09:00', lastLoginAt: '2027-01-01 09:02', lastLoginIp: '10.8.2.16' },
      { id: 'u_ops', name: '陈思远', email: 'chensiyuan@eztravia.com', userType: 'staff', source: 'synced', status: 'active', avatarColor: '#5b4be8', deptId: 'd_002', roleIds: ['role_ops'], points: 0, pointsEarned: 0, pointsSpent: 0, freeQuota: {}, ledger: [], invocations: [], createdAt: '2026-10-13 10:20', lastLoginAt: '2026-12-31 18:40', lastLoginIp: '10.8.2.41' },
      { id: 'u_editor', name: '何雨桐', email: 'heyutong@eztravia.com', userType: 'staff', source: 'synced', status: 'active', avatarColor: '#b45309', deptId: 'd_003', roleIds: ['role_content'], points: 0, pointsEarned: 0, pointsSpent: 0, freeQuota: {}, ledger: [], invocations: [], createdAt: '2026-10-20 09:32', lastLoginAt: '2026-12-29 18:20', lastLoginIp: '10.8.2.88' },
      { id: 'u_service', name: '顾南乔', email: 'gunanqiao@eztravia.com', userType: 'staff', source: 'synced', status: 'disabled', avatarColor: '#475569', deptId: 'd_009', roleIds: ['role_service'], points: 0, pointsEarned: 0, pointsSpent: 0, freeQuota: {}, ledger: [], invocations: [], createdAt: '2026-11-02 14:22', lastLoginAt: '2026-12-30 20:05', lastLoginIp: '10.8.3.17' }
    ];
  }

  function seedDemoUser() {
    return {
      id: 'u_demo', name: '林知夏', email: 'demo@eztravia.com', password: 'eztravia2026',
      source: 'self', status: 'active', avatarColor: '#045cf2', registerChannel: 'web',
      userType: 'customer', deptId: '', roleIds: ['role_customer'], lastLoginIp: '10.8.2.31',
      points: 90, pointsEarned: 116, pointsSpent: 26, freeQuota: {},
      createdAt: '2026-11-08 10:24', lastLoginAt: '2027-01-01 09:12',
      ledger: [
        { id: 'lg_001', bizType: 'register_bonus', delta: 100, balanceAfter: 100, refType: 'user', refId: 'u_demo', remark: '新用户注册赠送', createdAt: '2026-11-08 10:24' },
        { id: 'lg_002', bizType: 'invoke_spend', delta: -12, balanceAfter: 88, refType: 'invocation', refId: 'inv_001', remark: '调用「国别市场机会雷达」', createdAt: '2026-12-28 15:42' },
        { id: 'lg_003', bizType: 'invoke_spend', delta: -8, balanceAfter: 80, refType: 'invocation', refId: 'inv_002', remark: '调用「爆品潜力评分器」', createdAt: '2026-12-29 11:05' },
        { id: 'lg_004', bizType: 'invoke_spend', delta: -6, balanceAfter: 74, refType: 'invocation', refId: 'inv_003', remark: '调用「出口合规风险体检」', createdAt: '2026-12-30 16:20' },
        { id: 'lg_005', bizType: 'invoke_refund', delta: 6, balanceAfter: 80, refType: 'invocation', refId: 'inv_003', remark: '调用失败自动退回「出口合规风险体检」', createdAt: '2026-12-30 16:21' },
        { id: 'lg_006', bizType: 'admin_adjust', delta: 10, balanceAfter: 90, refType: 'user', refId: 'u_demo', remark: '运营调整：新用户活动补发', operator: '周予安', createdAt: '2026-12-31 10:02' }
      ],
      invocations: [
        {
          id: 'inv_001', itemId: 'itm_01', itemSnapshot: { name: '国别市场机会雷达', renderType: 'markdown', icon: 'radar', color: 'blue', categoryId: 'market', price: 12, freeQuotaType: 'first_n_total', freeQuotaCount: 3 },
          inputs: { country: '沙特阿拉伯', category: '家居收纳', entryMode: '跨境电商', notes: '客单价 30–80 美元，希望先验证利雅得市场' },
          clientRequestId: 'seed_req_001', status: 'success', usedQuotaType: 'points', pointsCost: 12, pointsRefunded: 0,
          durationMs: 14200, createdAt: '2026-12-28 15:42', finishedAt: '2026-12-28 15:42'
        },
        {
          id: 'inv_002', itemId: 'itm_04', itemSnapshot: { name: '爆品潜力评分器', renderType: 'html', icon: 'box', color: 'violet', categoryId: 'product', price: 8, freeQuotaType: 'first_n_total', freeQuotaCount: 5 },
          inputs: { productName: '便携储能电源', market: '美国', price: '129', sellingPoints: '轻量便携、支持太阳能快充、适合露营与应急备电' },
          clientRequestId: 'seed_req_002', status: 'success', usedQuotaType: 'points', pointsCost: 8, pointsRefunded: 0,
          durationMs: 11800, createdAt: '2026-12-29 11:05', finishedAt: '2026-12-29 11:05'
        },
        {
          id: 'inv_003', itemId: 'itm_16', itemSnapshot: { name: '出口合规风险体检', renderType: 'markdown', icon: 'shield', color: 'emerald', categoryId: 'compliance', price: 10, freeQuotaType: 'first_n_total', freeQuotaCount: 2 },
          inputs: { destination: '德国', productCategory: '便携小家电', channel: 'Amazon', materials: 'ABS 外壳 + 内置锂电池，支持 USB-C 充电' },
          clientRequestId: 'seed_req_003', status: 'failed', usedQuotaType: 'points', pointsCost: 6, pointsRefunded: 6,
          errorCode: 'TIMEOUT', errorMessage: '平台响应超时，已自动退回本次消耗的积分', durationMs: 120000, createdAt: '2026-12-30 16:20', finishedAt: '2026-12-30 16:21'
        },
        {
          id: 'inv_004', itemId: 'itm_22', itemSnapshot: { name: '跨境利润与 ROI 测算', renderType: 'html', icon: 'wallet', color: 'teal', categoryId: 'finance', price: 0, freeQuotaType: 'none', freeQuotaCount: 0 },
          inputs: { sellingPrice: '39.9', productCost: '58', shippingCost: '22', platformFee: '15', adRate: '12' },
          clientRequestId: 'seed_req_004', status: 'success', usedQuotaType: 'free', pointsCost: 0, pointsRefunded: 0,
          durationMs: 900, createdAt: '2026-12-31 14:18', finishedAt: '2026-12-31 14:18'
        }
      ]
    };
  }

  function seedState() {
    var cat = clone(window.EZ_CATALOG);
    (cat.items || []).forEach(function (it) {
      if (!it.modelCode) it.modelCode = it.provider === 'internal' ? 'deepseek-v3' : 'qwen-max';
      if (!Array.isArray(it.mcpToolIds)) it.mcpToolIds = it.categoryId === 'compliance' ? ['mcp_001'] : [];
      if (typeof it.enableThinking !== 'boolean') it.enableThinking = it.renderType === 'html';
    });
    return Object.assign(seedSystem(), {
      version: 3,
      updatedAt: fmtNow(),
      categories: cat.categories,
      items: cat.items,
      navs: cat.navs || [],
      contents: cat.contents || [],
      courses: cat.courses || [],
      users: [seedDemoUser()].concat(seedStaffUsers()),
      session: { userId: null },
      admin: { loggedIn: true, username: 'admin', userId: 'u_admin', tenantId: 't_000', name: '周予安', role: 'super_admin', avatarColor: '#045cf2' },
      pointRules: {
        registerBonusEnabled: true,
        registerBonus: 100,
        dailyLoginEnabled: false,
        dailyLoginPoints: 5
      },
      settings: {
        announcementEnabled: true,
        announcement: '网址导航已收录 44 个跨境常用站点，点击直达官网；站内 AI 助手现已开放使用。'
      },
      auditLogs: [
        { id: 'log_001', adminName: '周予安', action: '登录后台', targetType: 'session', targetId: 'admin', detail: '管理员登录成功', ip: '10.8.2.16', createdAt: '2027-01-01 09:02' },
        { id: 'log_002', adminName: '周予安', action: '修改积分规则', targetType: 'point_rule', targetId: 'registerBonus', detail: '注册赠送积分设为 100', ip: '10.8.2.16', createdAt: '2026-12-31 10:01' },
        { id: 'log_003', adminName: '周予安', action: '调整用户积分', targetType: 'user', targetId: 'u_demo', detail: '用户 林知夏（demo@eztravia.com）积分 +10，原因：新用户活动补发', ip: '10.8.2.16', createdAt: '2026-12-31 10:02' },
        { id: 'log_004', adminName: '周予安', action: '上架 AI 智能体', targetType: 'item', targetId: 'itm_22', detail: '上架 AI 智能体「跨境利润与 ROI 测算」', ip: '10.8.2.16', createdAt: '2026-12-31 14:00' },
        { id: 'log_005', adminName: '周予安', action: '下架 AI 智能体', targetType: 'item', targetId: 'itm_26', detail: '下架 AI 智能体「历史订单表格清洗工具」', ip: '10.8.2.16', createdAt: '2026-12-30 18:20' }
      ]
    });
  }

  function load() {
    if (state) return state;
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 3 && parsed.items && parsed.users && parsed.navs) {
          var cat = window.EZ_CATALOG || {};
          if (!parsed.contents) parsed.contents = clone(cat.contents || []);
          if (!parsed.courses) parsed.courses = clone(cat.courses || []);
          var sys = seedSystem();
          Object.keys(sys).forEach(function (k) { if (!parsed[k]) parsed[k] = sys[k]; });
          if (!parsed.users.some(function (u) { return u.id === 'u_admin'; })) {
            parsed.users = parsed.users.concat(seedStaffUsers());
          }
          state = parsed;
          return state;
        }
      }
    } catch (e) { /* file:// or private mode: fall back to memory */ }
    state = seedState();
    save();
    return state;
  }
  function save() {
    if (!state) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function reset() {
    state = seedState();
    save();
    return state;
  }
  function replace(next) {
    state = next;
    save();
    return state;
  }
  function logAdmin(action, targetType, targetId, detail) {
    var s = load();
    var admin = s.admin || {};
    s.auditLogs.unshift({
      id: uid('log'), adminName: admin.name || '管理员', action: action, targetType: targetType, targetId: targetId,
      detail: detail || '', ip: '10.8.2.16', createdAt: fmtNow()
    });
    s.updatedAt = fmtNow();
    save();
  }

  window.EZ_STORE = {
    load: load, save: save, reset: reset, replace: replace,
    uid: uid, now: fmtNow, todayKey: todayKey, logAdmin: logAdmin
  };
})();
