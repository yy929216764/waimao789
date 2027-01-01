(function () {
  var CATEGORIES = [
    { id: 'market', name: '市场洞察', en: 'Market Intelligence', slug: 'market', icon: 'globe', color: 'blue', desc: '国别机会、竞品动态与趋势研判', sort: 1, status: 'enabled' },
    { id: 'product', name: '选品与商品', en: 'Product & Sourcing', slug: 'product', icon: 'box', color: 'violet', desc: '爆品挖掘、选品评分与 Listing 优化', sort: 2, status: 'enabled' },
    { id: 'marketing', name: '营销与内容', en: 'Marketing & Content', slug: 'marketing', icon: 'megaphone', color: 'rose', desc: '社媒脚本、广告合规与 SEO 内容', sort: 3, status: 'enabled' },
    { id: 'sales', name: '客户开发', en: 'Sales & Leads', slug: 'sales', icon: 'users', color: 'cyan', desc: '潜客画像、开发信与邀约话术', sort: 4, status: 'enabled' },
    { id: 'logistics', name: '跨境物流', en: 'Logistics', slug: 'logistics', icon: 'truck', color: 'amber', desc: '头程比价、备货补货与时效测算', sort: 5, status: 'enabled' },
    { id: 'compliance', name: '合规与关务', en: 'Compliance', slug: 'compliance', icon: 'shield', color: 'emerald', desc: '出口合规、关税准入与认证标签', sort: 6, status: 'enabled' },
    { id: 'store', name: '店铺运营', en: 'Store Operations', slug: 'store', icon: 'store', color: 'indigo', desc: '差评归因、客服回复与店铺诊断', sort: 7, status: 'enabled' },
    { id: 'finance', name: '财务与核算', en: 'Finance', slug: 'finance', icon: 'calculator', color: 'teal', desc: '利润测算、汇损管理与 ROI 看板', sort: 8, status: 'enabled' }
  ];

  var ITEMS = [
    {
      id: 'itm_01', slug: 'country-market-radar', name: '国别市场机会雷达', subtitle: '输入国家与品类，生成可执行的市场进入机会简报',
      desc: '基于目标国家、品类与进入方式，快速梳理市场规模、需求缺口、竞争格局与渠道特征，给出未来 90 天可落地的进入策略与风险提示。适合出海选址、新品立项与季度规划。',
      highlights: ['一键生成市场规模、增速与需求缺口判断', '给出定价带、渠道组合与首批试单建议', '附带 90 天行动清单与关键风险提示'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'market', renderType: 'markdown', icon: 'radar', color: 'blue',
      provider: 'bailian', externalCode: 'bailian_market_radar', price: 12, freeQuotaType: 'first_n_total', freeQuotaCount: 3,
      status: 'online', featured: true,
      popularity: 1284, rating: 4.9, badge: '编辑精选', tags: ['国别研究', '市场机会', '出海选址'],
      outputTime: '约 15 秒',
      form: [
        { key: 'country', label: '目标国家 / 地区', type: 'select', required: true, options: ['沙特阿拉伯', '阿联酋', '美国', '德国', '墨西哥', '越南'] },
        { key: 'category', label: '品类方向', type: 'text', required: true, placeholder: '例如：家居收纳、便携储能', value: '家居收纳' },
        { key: 'entryMode', label: '进入方式', type: 'select', required: true, options: ['跨境电商', '一般贸易', '本地分销'] },
        { key: 'notes', label: '补充说明（选填）', type: 'textarea', placeholder: '例如：客单价 30–80 美元，希望先验证利雅得市场', rows: 3 }
      ]
    },
    {
      id: 'itm_02', slug: 'competitor-weekly', name: '海外竞品监控周报', subtitle: '追踪竞品价格、上新、评论与促销动作，输出周度变化解读',
      desc: '围绕指定品牌与市场，模拟竞品动态监控流程，提炼价格带变化、新品节奏、评论情绪与渠道动作，帮助运营团队快速形成每周复盘结论。',
      highlights: ['价格与促销动作异动追踪', '竞品新增评论的高频关键词提炼', '输出下周可跟进的 3 个动作'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'market', renderType: 'markdown', icon: 'chart', color: 'blue',
      provider: 'internal', externalCode: 'internal_competitor_weekly', price: 20, freeQuotaType: 'daily', freeQuotaCount: 1,
      status: 'online', popularity: 864, rating: 4.7, tags: ['竞品分析', '周报', '运营复盘'],
      outputTime: '约 20 秒',
      form: [
        { key: 'brand', label: '竞品品牌 / 店铺', type: 'text', required: true, placeholder: '例如：Simplehuman', value: 'Simplehuman' },
        { key: 'market', label: '目标市场', type: 'select', required: true, options: ['美国', '德国', '英国', '日本', '沙特阿拉伯'] },
        { key: 'dimension', label: '关注维度', type: 'select', required: true, options: ['价格与促销', '新品与评论', '内容与渠道'] }
      ]
    },
    {
      id: 'itm_03', slug: 'tariff-lookup', name: '全球关税与准入速查', subtitle: '输入国家与 HS 编码，快速生成关税税率与准入要求速查看板',
      desc: '按目的国与 HS 编码快速整理最惠国税率、增值税、常见准入要求与申报要点，生成结构统一的 HTML 速查看板。数据为演示口径，正式决策请以官方税则为准。',
      highlights: ['税率与增值税一目了然', '自动提示常见准入与认证要求', 'HTML 看板展示，支持团队共享'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'market', renderType: 'html', icon: 'doc', color: 'blue',
      provider: 'internal', externalCode: 'internal_tariff_lookup', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 2103, rating: 4.8, badge: '免费', tags: ['关税', 'HS 编码', '准入'],
      outputTime: '约 5 秒',
      form: [
        { key: 'country', label: '目的国', type: 'select', required: true, options: ['美国', '德国', '英国', '沙特阿拉伯', '阿联酋', '墨西哥'] },
        { key: 'hsCode', label: 'HS 编码（前 6 位）', type: 'text', required: true, placeholder: '例如：392490', value: '392490' },
        { key: 'productName', label: '商品名称', type: 'text', required: true, placeholder: '例如：塑料收纳盒', value: '塑料收纳盒' }
      ]
    },
    {
      id: 'itm_04', slug: 'product-potential-score', name: '爆品潜力评分器', subtitle: '从需求热度、竞争强度、利润空间和传播性四个维度给产品打分',
      desc: '输入产品、目标市场、客单价与核心卖点，输出 100 分制潜力评估、四维雷达拆解、机会窗口判断与 90 天测款动作建议。以 HTML 看板呈现，可直接截图同步团队。',
      highlights: ['四维评分模型，快速判断是否值得测款', '给出定价与内容切入建议', 'HTML 看板展示，手机上也能清晰阅读'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'product', renderType: 'html', icon: 'box', color: 'violet',
      provider: 'bailian', externalCode: 'bailian_product_score', price: 8, freeQuotaType: 'first_n_total', freeQuotaCount: 5,
      status: 'online', featured: true,
      popularity: 1567, rating: 4.8, badge: '本周热门', tags: ['选品', '爆品评分', '测款'],
      outputTime: '约 12 秒',
      form: [
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：便携储能电源', value: '便携储能电源' },
        { key: 'market', label: '目标市场', type: 'select', required: true, options: ['美国', '德国', '英国', '沙特阿拉伯', '日本', '墨西哥'] },
        { key: 'price', label: '预计售价（USD）', type: 'number', required: true, placeholder: '129', value: '129' },
        { key: 'sellingPoints', label: '核心卖点', type: 'textarea', required: true, placeholder: '例如：轻量便携、支持太阳能快充、露营场景', value: '轻量便携、支持太阳能快充、适合露营与应急备电', rows: 3 }
      ]
    },
    {
      id: 'itm_05', slug: 'listing-optimizer', name: 'Listing 标题与五点优化', subtitle: '按平台规则与搜索习惯，重写标题、五点描述与关键词埋词',
      desc: '输入平台、产品名称与核心关键词，输出更符合搜索与转化逻辑的标题、五点描述、关键词组合与 A/B 测试建议，帮助新品快速完成高质量上架。',
      highlights: ['标题与五点结构逐项优化', '围绕目标市场埋入高意图关键词', '附带 A/B 测试对照方案'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'product', renderType: 'markdown', icon: 'pen', color: 'violet',
      provider: 'bailian', externalCode: 'bailian_listing_optimizer', price: 5, freeQuotaType: 'first_n_total', freeQuotaCount: 3,
      status: 'online', popularity: 1930, rating: 4.9, badge: '热门', tags: ['Listing', '标题优化', '五点描述'],
      outputTime: '约 10 秒',
      form: [
        { key: 'platform', label: '目标平台', type: 'select', required: true, options: ['Amazon', 'TikTok Shop', 'Shopify 独立站', '阿里国际站'] },
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：可折叠收纳箱', value: '可折叠布艺收纳箱' },
        { key: 'keywords', label: '核心关键词', type: 'text', required: true, placeholder: '用逗号分隔', value: 'storage box, foldable, closet organizer' },
        { key: 'market', label: '目标市场', type: 'select', required: true, options: ['美国', '英国', '德国', '沙特阿拉伯', '日本'] }
      ]
    },
    {
      id: 'itm_06', slug: 'multilang-copy', name: '多语言商品文案', subtitle: '把商品卖点本地化成 5 种语言的地道电商文案',
      desc: '输入中文卖点与目标语言，输出更符合当地表达习惯的标题、详情页文案与短描述，避免直译带来的生硬感，适用于多站点铺货与独立站本地化。',
      highlights: ['地道表达，而非逐字直译', '同时输出标题、短描述与详情段落', '保留关键规格与卖点信息'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'product', renderType: 'markdown', icon: 'languages', color: 'violet',
      provider: 'bailian', externalCode: 'bailian_multilang_copy', price: 6, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 1102, rating: 4.7, tags: ['本地化', '文案', '多语言'],
      outputTime: '约 10 秒',
      form: [
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：硅胶厨房收纳套装', value: '硅胶厨房收纳套装' },
        { key: 'features', label: '核心卖点', type: 'textarea', required: true, placeholder: '用简短句子描述材质、尺寸、使用场景', value: '食品级硅胶、耐高温 230°C、可折叠省空间、易清洗', rows: 3 },
        { key: 'language', label: '目标语言', type: 'select', required: true, options: ['英语', '西班牙语', '阿拉伯语', '德语', '日语'] }
      ]
    },
    {
      id: 'itm_07', slug: 'tiktok-script', name: 'TikTok 短视频脚本工厂', subtitle: '围绕产品卖点生成 3 套可直接拍摄的短视频脚本',
      desc: '结合产品、目标人群与内容风格，产出带镜号、画面、台词与拍摄要点的短视频脚本，并给出开头 3 秒钩子与 BGM 情绪建议，适合批量测素材。',
      highlights: ['3 套不同切入角度的脚本', '精确到镜号、台词与画面提示', '附带开头钩子与评论区引导话术'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'marketing', renderType: 'markdown', icon: 'video', color: 'rose',
      provider: 'bailian', externalCode: 'bailian_tiktok_script', price: 8, freeQuotaType: 'first_n_total', freeQuotaCount: 3,
      status: 'online', popularity: 1412, rating: 4.8, badge: '人气', tags: ['TikTok', '短视频', '脚本'],
      outputTime: '约 12 秒',
      form: [
        { key: 'product', label: '产品名称', type: 'text', required: true, placeholder: '例如：迷你封口机', value: '迷你封口机' },
        { key: 'audience', label: '目标人群', type: 'text', required: true, placeholder: '例如：独居青年、露营爱好者', value: '独居青年、露营爱好者' },
        { key: 'style', label: '内容风格', type: 'select', required: true, options: ['痛点直击', '开箱测评', '场景种草', '剧情反转'] },
        { key: 'duration', label: '视频时长', type: 'select', required: true, options: ['15 秒', '30 秒', '60 秒'] }
      ]
    },
    {
      id: 'itm_08', slug: 'seo-content-plan', name: '独立站 SEO 内容规划', subtitle: '围绕目标关键词生成 30 天可执行的内容选题与内链策略',
      desc: '输入站点赛道、目标市场与核心关键词，输出内容支柱、选题日历、页面结构与内链建议，帮助独立站用内容获得持续的自然流量。',
      highlights: ['按搜索意图拆分内容支柱', '30 天选题日历与优先级', '给出内链与 CTA 布局建议'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'marketing', renderType: 'markdown', icon: 'search', color: 'rose',
      provider: 'internal', externalCode: 'internal_seo_plan', price: 10, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 725, rating: 4.6, tags: ['SEO', '独立站', '内容营销'],
      outputTime: '约 15 秒',
      form: [
        { key: 'niche', label: '站点赛道', type: 'text', required: true, placeholder: '例如：宠物出行用品', value: '宠物出行用品' },
        { key: 'market', label: '目标市场', type: 'select', required: true, options: ['美国', '英国', '德国', '澳大利亚'] },
        { key: 'keyword', label: '核心关键词', type: 'text', required: true, placeholder: '例如：dog travel bag', value: 'dog travel bag' }
      ]
    },
    {
      id: 'itm_09', slug: 'ads-creative-check', name: '广告素材合规预检', subtitle: '提交广告文案，提前识别平台常见违禁表述与风险词',
      desc: '按平台与目标市场检查广告文案中的绝对化表达、未经证实的功效宣称、敏感词与触点风险，给出可替换表述建议。仅作投放前初筛参考，不替代平台审核。',
      highlights: ['逐句标注风险等级与原因', '提供可直接替换的合规表述', '覆盖 Meta / TikTok / Google Ads 常见规则'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'marketing', renderType: 'markdown', icon: 'megaphone', color: 'rose',
      provider: 'internal', externalCode: 'internal_ads_check', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 932, rating: 4.5, badge: '免费', tags: ['广告合规', '素材审核', '投放'],
      outputTime: '约 6 秒',
      form: [
        { key: 'platform', label: '投放平台', type: 'select', required: true, options: ['Meta Ads', 'TikTok Ads', 'Google Ads'] },
        { key: 'market', label: '目标市场', type: 'select', required: true, options: ['美国', '英国', '德国', '沙特阿拉伯'] },
        { key: 'adCopy', label: '广告文案', type: 'textarea', required: true, placeholder: '粘贴你准备投放的广告标题与正文', value: 'The best storage box ever! 100% waterproof and guaranteed to solve all your clutter problems overnight.', rows: 4 }
      ]
    },
    {
      id: 'itm_10', slug: 'linkedin-prospect', name: '领英潜客画像与开场白', subtitle: '根据目标公司与联系人角色，生成个性化开发切入角度与开场白',
      desc: '输入目标公司、联系人角色、你的产品与国家，快速生成潜客关注点画像、3 条不同风格的领英开场白与后续跟进节奏，让冷启动更自然。',
      highlights: ['判断联系人最关心的业务议题', '3 条自然不模板化的开场白', '附带 2 次跟进的话术节奏'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'sales', renderType: 'markdown', icon: 'users', color: 'cyan',
      provider: 'bailian', externalCode: 'bailian_linkedin_prospect', price: 6, freeQuotaType: 'first_n_total', freeQuotaCount: 3,
      status: 'online', featured: true,
      popularity: 1145, rating: 4.8, badge: '编辑精选', tags: ['领英', '开发客户', '开场白'],
      outputTime: '约 10 秒',
      form: [
        { key: 'company', label: '目标公司', type: 'text', required: true, placeholder: '例如：Northwind Outdoor GmbH', value: 'Northwind Outdoor GmbH' },
        { key: 'role', label: '联系人角色', type: 'select', required: true, options: ['创始人 / CEO', '采购负责人', '品牌经理', '运营总监'] },
        { key: 'product', label: '你的产品', type: 'text', required: true, placeholder: '例如：户外折叠收纳箱', value: '轻量化户外折叠收纳箱' },
        { key: 'country', label: '目标国家', type: 'select', required: true, options: ['德国', '美国', '英国', '阿联酋', '澳大利亚'] }
      ]
    },
    {
      id: 'itm_11', slug: 'cold-email-sequence', name: '外贸开发信序列', subtitle: '生成 4 封层层递进的开发信，让客户愿意回复',
      desc: '基于产品、买家画像与核心优势，生成首封破冰、价值证明、案例背书、最后提醒 4 封邮件序列，并给出主题行 A/B 版本与发送间隔建议。',
      highlights: ['4 封邮件完整阶梯结构', '每封提供 2 个主题行备选', '控制篇幅，适合海外买家阅读习惯'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'sales', renderType: 'markdown', icon: 'mail', color: 'cyan',
      provider: 'bailian', externalCode: 'bailian_cold_email', price: 6, freeQuotaType: 'first_n_total', freeQuotaCount: 3,
      status: 'online', popularity: 1018, rating: 4.7, tags: ['开发信', '邮件营销', '外贸'],
      outputTime: '约 12 秒',
      form: [
        { key: 'product', label: '你的产品', type: 'text', required: true, placeholder: '例如：可降解餐盒', value: '甘蔗渣可降解餐盒' },
        { key: 'buyerPersona', label: '买家画像', type: 'text', required: true, placeholder: '例如：欧洲餐饮连锁采购', value: '欧洲餐饮连锁采购与包装负责人' },
        { key: 'highlight', label: '核心优势', type: 'text', required: true, placeholder: '例如：通过 EN 13432 认证，支持定制印刷', value: '通过 EN 13432 认证，支持小批量定制印刷' }
      ]
    },
    {
      id: 'itm_12', slug: 'expo-invite', name: '展会邀约与跟进话术', subtitle: '展前邀约、展中接待、展后跟进的整套沟通话术',
      desc: '输入展会名称、产品与展位信息，生成展前邀约邮件、展中接待要点与展后分级跟进话术，帮助团队把展会名片变成真实商机。',
      highlights: ['覆盖展前、展中、展后全流程', '按客户意向分级给出跟进节奏', '可直接复制到邮件与 WhatsApp'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'sales', renderType: 'markdown', icon: 'calendar', color: 'cyan',
      provider: 'internal', externalCode: 'internal_expo_invite', price: 3, freeQuotaType: 'first_n_total', freeQuotaCount: 5,
      status: 'online', popularity: 612, rating: 4.6, tags: ['展会', '邀约', '客户跟进'],
      outputTime: '约 8 秒',
      form: [
        { key: 'expoName', label: '展会名称', type: 'text', required: true, placeholder: '例如：Canton Fair 2027', value: 'Ambiente Frankfurt 2027' },
        { key: 'product', label: '参展产品', type: 'text', required: true, placeholder: '例如：户外收纳与露营用品', value: '户外折叠收纳与露营用品' },
        { key: 'booth', label: '展位号', type: 'text', required: true, placeholder: '例如：Hall 9.0 · C22', value: 'Hall 9.0 · C22' }
      ]
    },
    {
      id: 'itm_13', slug: 'fba-replenishment', name: 'FBA 备货与补货计算器', subtitle: '填几个数字，算清补货量、安全库存与最佳补货节点',
      desc: '根据日均销量、头程时效、安全库存天数与当前库存，自动计算建议补货量、库存可售天数、断货日期与未来 6 周库存走势，生成清晰可转发的补货看板。',
      highlights: ['自动计算补货点与安全库存', '预测断货日期，提前预警', 'HTML 看板展示，团队同步更方便'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'logistics', renderType: 'html', icon: 'truck', color: 'amber',
      provider: 'internal', externalCode: 'internal_fba_calc', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', featured: true,
      popularity: 1768, rating: 4.9, badge: '免费', tags: ['FBA', '备货', '库存管理'],
      outputTime: '约 3 秒',
      form: [
        { key: 'sku', label: 'SKU / 商品', type: 'text', required: true, placeholder: '例如：HM-2048 收纳盒套装', value: 'HM-2048 收纳盒套装' },
        { key: 'dailySales', label: '日均销量（件）', type: 'number', required: true, placeholder: '32', value: '32' },
        { key: 'leadTimeDays', label: '头程 + 上架天数', type: 'number', required: true, placeholder: '32', value: '32' },
        { key: 'safetyDays', label: '安全库存天数', type: 'number', required: true, placeholder: '14', value: '14' },
        { key: 'currentStock', label: '当前可售库存（件）', type: 'number', required: true, placeholder: '680', value: '680' }
      ]
    },
    {
      id: 'itm_14', slug: 'freight-compare', name: '头程物流方案比价', subtitle: '输入起运地、目的地与货量，一键比较空运、海运与铁运方案',
      desc: '按起运地、目的地、重量与体积，生成不同头程方式的时效、参考单价与总成本对比看板，并给出补货节奏建议，适合发货前快速做方案预判。',
      highlights: ['空运 / 海运 / 铁运多维对比', '同时考虑计费重与体积重', '给出时效与成本平衡建议'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'logistics', renderType: 'html', icon: 'ship', color: 'amber',
      provider: 'internal', externalCode: 'internal_freight_compare', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 1380, rating: 4.7, badge: '免费', tags: ['头程', '物流比价', '海运'],
      outputTime: '约 4 秒',
      form: [
        { key: 'origin', label: '起运地', type: 'select', required: true, options: ['深圳', '宁波', '义乌', '上海'] },
        { key: 'destination', label: '目的地', type: 'select', required: true, options: ['美国西部', '美国东部', '德国', '英国', '阿联酋'] },
        { key: 'weightKg', label: '总重量（kg）', type: 'number', required: true, placeholder: '1200', value: '1200' },
        { key: 'volumeCbm', label: '总体积（CBM）', type: 'number', required: true, placeholder: '8', value: '8' }
      ]
    },
    {
      id: 'itm_15', slug: 'logistics-timeliness-dashboard', name: '物流时效与成本看板', subtitle: '按线路与月订单量测算跨境物流时效波动与单件成本',
      desc: '输入线路、月订单量与平均重量，生成物流时效分布、单件成本与异常波动提示看板，帮助运营团队评估物流体验与利润影响。',
      highlights: ['时效达成率与波动区间可视化', '单件物流成本与利润影响测算', '异常线路预警与替代建议'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'logistics', renderType: 'html', icon: 'route', color: 'amber',
      provider: 'bailian', externalCode: 'bailian_logistics_dashboard', price: 6, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 704, rating: 4.6, tags: ['物流时效', '成本看板', '运营分析'],
      outputTime: '约 10 秒',
      form: [
        { key: 'route', label: '主要线路', type: 'select', required: true, options: ['中国 → 美国西部', '中国 → 美国东部', '中国 → 德国', '中国 → 沙特'] },
        { key: 'monthlyOrders', label: '月订单量', type: 'number', required: true, placeholder: '3000', value: '3000' },
        { key: 'avgWeight', label: '平均重量（kg）', type: 'number', required: true, placeholder: '0.8', value: '0.8' }
      ]
    },
    {
      id: 'itm_16', slug: 'export-compliance-check', name: '出口合规风险体检', subtitle: '按目的国与品类，梳理出口前最需要关注的合规事项与风险等级',
      desc: '输入目的国、品类、销售渠道与材质信息，生成合规风险体检报告，覆盖产品认证、标签、税务与平台准入四类事项，并按紧急程度给出办理顺序。',
      highlights: ['按风险等级排序合规事项', '明确办理先后顺序与预估周期', '列出需要准备的基础材料清单'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'compliance', renderType: 'markdown', icon: 'shield', color: 'emerald',
      provider: 'internal', externalCode: 'internal_export_compliance', price: 10, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 980, rating: 4.7, tags: ['出口合规', '认证', '风险体检'],
      outputTime: '约 15 秒',
      form: [
        { key: 'destination', label: '目的国', type: 'select', required: true, options: ['德国', '法国', '美国', '英国', '沙特阿拉伯', '阿联酋'] },
        { key: 'productCategory', label: '产品品类', type: 'text', required: true, placeholder: '例如：小家电 / 家居收纳', value: '便携小家电' },
        { key: 'channel', label: '销售渠道', type: 'select', required: true, options: ['Amazon', 'TikTok Shop', '独立站', '线下分销'] },
        { key: 'materials', label: '材质与功能补充', type: 'textarea', placeholder: '例如：ABS + 锂电池，带 USB-C 充电', value: 'ABS 外壳 + 内置锂电池，支持 USB-C 充电，带 LED 照明', rows: 3 }
      ]
    },
    {
      id: 'itm_17', slug: 'eu-vat-epr', name: '欧盟 VAT / EPR 合规助手', subtitle: '快速梳理欧盟目标国的 VAT 注册、EPR 与包装合规要点',
      desc: '根据销售国家、品类与销售模式，梳理 VAT 与 EPR 相关责任、常见申报节点与所需材料，帮助团队在进入欧盟市场前建立清晰的合规清单。',
      highlights: ['按国家列明 VAT 与 EPR 义务', '区分泛欧计划与本地仓储情形', '附申报节点与材料清单'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'compliance', renderType: 'markdown', icon: 'receipt', color: 'emerald',
      provider: 'bailian', externalCode: 'bailian_eu_vat', price: 6, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 845, rating: 4.6, tags: ['VAT', 'EPR', '欧盟合规'],
      outputTime: '约 12 秒',
      form: [
        { key: 'country', label: '目标国家', type: 'select', required: true, options: ['德国', '法国', '意大利', '西班牙'] },
        { key: 'category', label: '产品品类', type: 'text', required: true, placeholder: '例如：家居用品', value: '家居收纳用品' },
        { key: 'salesMode', label: '销售模式', type: 'select', required: true, options: ['平台远程销售', '本地仓储（FBA）', '独立站直发'] }
      ]
    },
    {
      id: 'itm_18', slug: 'cert-label-guide', name: '认证与标签要求速查', subtitle: '按目的国与品类，快速查询常见认证与标签要求',
      desc: '输入目的国与品类，生成常见认证、标签内容与警示语要求清单，帮助运营和产品团队在打样与上架前完成合规自查。',
      highlights: ['梳理常见强制认证与测试项', '列出标签必填信息与语言要求', '区分“建议”与“必须”事项'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'compliance', renderType: 'markdown', icon: 'award', color: 'emerald',
      provider: 'internal', externalCode: 'internal_cert_label', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 1024, rating: 4.5, badge: '免费', tags: ['认证', '标签', '合规速查'],
      outputTime: '约 6 秒',
      form: [
        { key: 'destination', label: '目的国', type: 'select', required: true, options: ['德国', '法国', '美国', '英国', '沙特阿拉伯'] },
        { key: 'category', label: '产品品类', type: 'text', required: true, placeholder: '例如：儿童用品 / 小家电', value: '户外小家电' }
      ]
    },
    {
      id: 'itm_19', slug: 'review-insight', name: 'Amazon 差评归因分析', subtitle: '汇总买家差评，提炼核心不满、质量隐患与改进优先级',
      desc: '粘贴近期差评内容或输入 ASIN 与产品，自动归纳差评主题、情绪强度与高频问题，输出质量改进优先级、Listing 预期管理建议与客服安抚话术。',
      highlights: ['自动聚类差评主题与高频词', '按影响程度排序改进优先级', '提供可立即使用的安抚回复模板'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'store', renderType: 'markdown', icon: 'message', color: 'indigo',
      provider: 'bailian', externalCode: 'bailian_review_insight', price: 8, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 1196, rating: 4.8, tags: ['差评分析', '用户洞察', '质量改进'],
      outputTime: '约 12 秒',
      form: [
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：可折叠收纳箱', value: '可折叠布艺收纳箱' },
        { key: 'asin', label: 'ASIN（选填）', type: 'text', placeholder: '例如：B0XXXXXXX', value: 'B0C8X2M7QD' },
        { key: 'reviews', label: '差评内容（每行一条）', type: 'textarea', required: true, placeholder: '粘贴 5–20 条近期差评', value: '拉链用了两周就坏了，布料也比想象中薄。\n味道很大，放在卧室两天都散不掉。\n尺寸和图片不符，装不下冬被。\n盖子支撑力不够，叠两个就塌。', rows: 4 }
      ]
    },
    {
      id: 'itm_20', slug: 'listing-diagnosis', name: 'Amazon Listing 诊断', subtitle: '从标题、图片、五点与评论表现，给出现有 Listing 的优化清单',
      desc: '输入 ASIN、产品名称与当前五点描述，生成 Listing 健康度评分看板，定位转化流失环节并给出可执行的优化建议。',
      highlights: ['多维度健康度评分', '定位最影响转化的短板', '给出标题与五点改写方向'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'store', renderType: 'html', icon: 'activity', color: 'indigo',
      provider: 'internal', externalCode: 'internal_listing_diagnosis', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 1332, rating: 4.6, badge: '免费', tags: ['Listing 诊断', '转化率', '店铺运营'],
      outputTime: '约 6 秒',
      form: [
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：可折叠布艺收纳箱', value: '可折叠布艺收纳箱' },
        { key: 'asin', label: 'ASIN', type: 'text', required: true, placeholder: '例如：B0C8X2M7QD', value: 'B0C8X2M7QD' },
        { key: 'bulletPoints', label: '当前五点描述', type: 'textarea', placeholder: '粘贴当前 Listing 的五点', value: '大容量设计，可收纳衣物与玩具。\n可折叠，节省空间。\n加厚布料，结实耐用。\n带提手，方便搬运。\n适合衣柜、卧室、宿舍多种场景。', rows: 4 }
      ]
    },
    {
      id: 'itm_21', slug: 'cs-email-reply', name: '客服邮件智能回复', subtitle: '输入买家来信，生成得体、专业、可一键发送的回复邮件',
      desc: '根据问题场景、买家原文与语气偏好，生成结构清晰的英文回复邮件，包含共情开场、解决方案、下一步行动与礼貌收尾，降低客诉升级率。',
      highlights: ['匹配场景生成专业英文回复', '兼顾共情表达与解决方案', '附中文对照，客服团队更好把关'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'store', renderType: 'markdown', icon: 'message', color: 'indigo',
      provider: 'bailian', externalCode: 'bailian_cs_reply', price: 3, freeQuotaType: 'first_n_total', freeQuotaCount: 5,
      status: 'online', popularity: 1522, rating: 4.7, tags: ['客服', '邮件回复', '客诉'],
      outputTime: '约 8 秒',
      form: [
        { key: 'scenario', label: '问题场景', type: 'select', required: true, options: ['物流延迟', '产品质量投诉', '退货退款', '差评安抚'] },
        { key: 'customerEmail', label: '买家来信内容', type: 'textarea', required: true, placeholder: '粘贴买家邮件或站内信原文', value: 'Hi, I ordered this storage box two weeks ago and it still has not arrived. The tracking has not updated for 6 days. I need it before this weekend or I want a refund.', rows: 4 },
        { key: 'tone', label: '回复语气', type: 'select', required: true, options: ['专业诚恳', '简洁直接', '温暖亲切'] }
      ]
    },
    {
      id: 'itm_22', slug: 'profit-roi-calculator', name: '跨境利润与 ROI 测算', subtitle: '输入售价与成本，实时测算单件净利、净利率与投入产出比',
      desc: '输入售价、采购成本、头程物流、平台佣金与广告占比，生成结构统一的利润测算 HTML 看板，拆解单件净利、净利率与盈亏平衡 ACOS。',
      highlights: ['自动核算单件净利与净利率', '清晰呈现成本结构与利润空间', '行动建议按周给出推进节奏'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'finance', renderType: 'html', icon: 'wallet', color: 'teal',
      provider: 'internal', externalCode: 'internal_profit_roi', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', featured: true,
      popularity: 1893, rating: 4.9, badge: '编辑精选', tags: ['利润测算', 'ROI', '定价'],
      outputTime: '约 3 秒',
      form: [
        { key: 'sellingPrice', label: '售价（USD）', type: 'number', required: true, placeholder: '39.9', value: '39.9' },
        { key: 'productCost', label: '采购成本（CNY）', type: 'number', required: true, placeholder: '58', value: '58' },
        { key: 'shippingCost', label: '头程物流（CNY / 件）', type: 'number', required: true, placeholder: '22', value: '22' },
        { key: 'platformFee', label: '平台佣金（%）', type: 'number', required: true, placeholder: '15', value: '15' },
        { key: 'adRate', label: '广告占比（%）', type: 'number', required: true, placeholder: '12', value: '12' }
      ]
    },
    {
      id: 'itm_23', slug: 'fx-settlement', name: '多币种回款与汇损测算', subtitle: '测算不同回款方式的到账金额、手续费与汇损成本',
      desc: '输入回款金额、币种、回款方式与账期，生成到账净额、综合损耗率与不同方式对比看板，帮助财务团队选择更优回款路径。',
      highlights: ['对比平台回款、电汇与第三方渠道', '量化手续费与汇率损耗', '输出到账净额与周期建议'],
      outputDesc: 'HTML 看板 · 含关键指标、评估图表与行动建议',
      categoryId: 'finance', renderType: 'html', icon: 'coins', color: 'teal',
      provider: 'internal', externalCode: 'internal_fx_settlement', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'online', popularity: 776, rating: 4.6, badge: '免费', tags: ['回款', '汇损', '财务'],
      outputTime: '约 4 秒',
      form: [
        { key: 'sellingPrice', label: '回款金额（USD）', type: 'number', required: true, placeholder: '10000', value: '10000' },
        { key: 'productCost', label: '综合成本（CNY）', type: 'number', required: true, placeholder: '42000', value: '42000' },
        { key: 'shippingCost', label: '固定手续费（CNY）', type: 'number', required: true, placeholder: '120', value: '120' },
        { key: 'platformFee', label: '渠道费率（%）', type: 'number', required: true, placeholder: '1.2', value: '1.2' },
        { key: 'adRate', label: '预留汇损（%）', type: 'number', required: true, placeholder: '0.8', value: '0.8' }
      ]
    },
    {
      id: 'itm_24', slug: 'pricing-strategy', name: '定价与毛利策略顾问', subtitle: '结合成本、目标毛利与竞品价格，给出可执行的分层定价建议',
      desc: '输入产品成本、目标毛利率与竞品价格，生成建议零售价区间、引流款与利润款组合策略，以及促销节点的折扣底线。',
      highlights: ['给出建议定价区间与折扣底线', '区分引流款与利润款组合', '提示不同平台的佣金影响'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'finance', renderType: 'markdown', icon: 'tag', color: 'teal',
      provider: 'bailian', externalCode: 'bailian_pricing_strategy', price: 8, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'online', popularity: 689, rating: 4.6, tags: ['定价', '毛利', '策略'],
      outputTime: '约 10 秒',
      form: [
        { key: 'productName', label: '产品名称', type: 'text', required: true, placeholder: '例如：户外折叠收纳箱', value: '户外折叠收纳箱' },
        { key: 'cost', label: '综合成本（CNY）', type: 'number', required: true, placeholder: '85', value: '85' },
        { key: 'targetMargin', label: '目标毛利率（%）', type: 'number', required: true, placeholder: '35', value: '35' },
        { key: 'competitorPrice', label: '竞品主流价格（USD）', type: 'number', required: true, placeholder: '34.9', value: '34.9' }
      ]
    },
    {
      id: 'itm_25', slug: 'market-entry-plan', name: '市场进入 90 天行动计划', subtitle: '把市场判断拆解为 90 天可执行的任务与里程碑',
      desc: '围绕目标市场生成 90 天进入行动计划，包含阶段目标、关键任务、负责人建议与复盘节点。',
      highlights: ['拆解 3 个阶段目标', '给出周度关键任务', '附里程碑与复盘问题'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'market', renderType: 'markdown', icon: 'compass', color: 'blue',
      provider: 'bailian', externalCode: 'bailian_market_entry_plan', price: 15, freeQuotaType: 'first_n_total', freeQuotaCount: 2,
      status: 'draft', popularity: 0, rating: 0, tags: ['行动计划', '市场进入'],
      outputTime: '约 18 秒',
      form: [
        { key: 'country', label: '目标国家', type: 'text', required: true, placeholder: '例如：阿联酋' },
        { key: 'category', label: '品类方向', type: 'text', required: true, placeholder: '例如：户外家具' }
      ]
    },
    {
      id: 'itm_26', slug: 'legacy-excel-cleaner', name: '历史订单表格清洗工具', subtitle: '自动整理历史订单表格中的重复、缺失与格式问题',
      desc: '面向历史订单 Excel 数据的清洗与规范化工具，旧版工具，现已被新版数据整理能力替代。',
      highlights: ['识别重复订单', '统一日期与金额格式', '输出清洗报告'],
      outputDesc: 'Markdown 报告 · 含输入摘要、核心发现与行动清单',
      categoryId: 'store', renderType: 'markdown', icon: 'doc', color: 'indigo',
      provider: 'internal', externalCode: 'internal_legacy_cleaner', price: 0, freeQuotaType: 'none', freeQuotaCount: 0,
      status: 'offline', popularity: 120, rating: 4.0, tags: ['表格清洗', '旧版'],
      outputTime: '约 6 秒',
      form: [
        { key: 'fileDesc', label: '数据说明', type: 'text', required: true, placeholder: '例如：2025 年 Amazon 订单导出表' }
      ]
    }
  ];

  var NAVS = [
    { id: 'nav_01', name: 'Google Trends', url: 'https://trends.google.com/', mono: 'GT', desc: '查看全球各国家与地区的搜索热度趋势，判断品类需求周期与季节波动。', categoryId: 'market', color: 'blue', tags: ['趋势', '搜索热度', '选品'], popularity: 1680, featured: true, status: 'online' },
    { id: 'nav_02', name: 'Similarweb', url: 'https://www.similarweb.com/', mono: 'SW', desc: '查询竞品独立站与电商平台的流量结构、来源渠道与受众画像。', categoryId: 'market', color: 'blue', tags: ['竞品', '流量分析', '独立站'], popularity: 920, featured: false, status: 'online' },
    { id: 'nav_03', name: 'Statista', url: 'https://www.statista.com/', mono: 'St', desc: '查阅全球行业统计、市场规模与消费者调研数据报告。', categoryId: 'market', color: 'blue', tags: ['行业数据', '市场研究'], popularity: 760, featured: false, status: 'online' },
    { id: 'nav_04', name: 'Amazon Best Sellers', url: 'https://www.amazon.com/gp/bestsellers/', mono: 'BS', desc: '查看亚马逊各品类实时热销榜单，观察头部商品与价格带分布。', categoryId: 'market', color: 'blue', tags: ['热销榜', '亚马逊', '选品'], popularity: 1100, featured: false, status: 'online' },
    { id: 'nav_05', name: 'UN Comtrade', url: 'https://comtradeplus.un.org/', mono: 'UN', desc: '联合国贸易数据库，查询各国进出口商品结构与贸易流向。', categoryId: 'market', color: 'blue', tags: ['进出口', '贸易数据', '海关'], popularity: 430, featured: false, status: 'online' },
    { id: 'nav_06', name: 'eMarketer', url: 'https://www.emarketer.com/', mono: 'eM', desc: '全球数字营销与电商市场预测报告，掌握区域增长趋势。', categoryId: 'market', color: 'blue', tags: ['市场预测', '数字营销'], popularity: 380, featured: false, status: 'online' },

    { id: 'nav_07', name: '1688', url: 'https://www.1688.com/', mono: '1688', desc: '阿里巴巴旗下货源批发平台，快速寻找工厂与一手货源。', categoryId: 'product', color: 'violet', tags: ['货源', '批发', '工厂'], popularity: 1820, featured: true, status: 'online' },
    { id: 'nav_08', name: '卖家精灵', url: 'https://www.sellersprite.com/', mono: '精', desc: '亚马逊选品与关键词分析工具，支持反查、竞品监控与市场容量评估。', categoryId: 'product', color: 'violet', tags: ['选品', '关键词', '亚马逊'], popularity: 1340, featured: true, status: 'online' },
    { id: 'nav_09', name: 'Jungle Scout', url: 'https://www.junglescout.com/', mono: 'JS', desc: '跨境选品与销量估算工具，提供机会评分与竞品追踪。', categoryId: 'product', color: 'violet', tags: ['选品', '销量估算'], popularity: 690, featured: false, status: 'online' },
    { id: 'nav_10', name: '阿里巴巴国际站', url: 'https://www.alibaba.com/', mono: '阿里', desc: '全球 B2B 采购与批发平台，寻找海外买家与优质供应商。', categoryId: 'product', color: 'violet', tags: ['B2B', '采购', '供应商'], popularity: 1020, featured: false, status: 'online' },
    { id: 'nav_11', name: '义乌购', url: 'https://www.yiwugo.com/', mono: '义', desc: '义乌小商品线上批发市场，适合小批量、多品类试单采购。', categoryId: 'product', color: 'violet', tags: ['小商品', '批发', '义乌'], popularity: 480, featured: false, status: 'online' },
    { id: 'nav_12', name: 'Helium 10', url: 'https://www.helium10.com/', mono: 'H10', desc: '亚马逊卖家全能工具集，覆盖关键词、Listing 优化与利润分析。', categoryId: 'product', color: 'violet', tags: ['亚马逊', '关键词', '工具集'], popularity: 520, featured: false, status: 'online' },
    { id: 'nav_13', name: 'Global Sources', url: 'https://www.globalsources.com/', mono: 'GS', desc: '环球资源 B2B 平台，连接亚洲供应商与全球买家。', categoryId: 'product', color: 'violet', tags: ['B2B', '供应商', '采购'], popularity: 350, featured: false, status: 'online' },

    { id: 'nav_14', name: 'Meta 广告管理', url: 'https://adsmanager.facebook.com/', mono: 'Meta', desc: '管理 Facebook 与 Instagram 广告投放、受众定向与素材效果。', categoryId: 'marketing', color: 'rose', tags: ['社媒广告', 'Facebook', '投放'], popularity: 1590, featured: true, status: 'online' },
    { id: 'nav_15', name: 'TikTok Ads Manager', url: 'https://ads.tiktok.com/', mono: 'TT', desc: 'TikTok 官方广告投放后台，覆盖短视频素材、达人合作与直播投流。', categoryId: 'marketing', color: 'rose', tags: ['TikTok', '广告投放', '短视频'], popularity: 1480, featured: true, status: 'online' },
    { id: 'nav_16', name: 'Google Ads', url: 'https://ads.google.com/', mono: 'GA', desc: '谷歌搜索与展示广告投放后台，配合关键词规划工具拓展流量。', categoryId: 'marketing', color: 'rose', tags: ['搜索广告', 'SEM', '谷歌'], popularity: 1160, featured: false, status: 'online' },
    { id: 'nav_17', name: 'Canva', url: 'https://www.canva.com/', mono: 'C', desc: '在线平面设计工具，快速制作品牌海报、Listing 主图与社媒素材。', categoryId: 'marketing', color: 'rose', tags: ['设计', '素材', '主图'], popularity: 1390, featured: true, status: 'online' },
    { id: 'nav_18', name: 'Mailchimp', url: 'https://mailchimp.com/', mono: 'MC', desc: '邮件营销平台，管理订阅用户、自动化触达与营销活动。', categoryId: 'marketing', color: 'rose', tags: ['邮件营销', 'EDM', '自动化'], popularity: 540, featured: false, status: 'online' },
    { id: 'nav_19', name: 'TikTok Creative Center', url: 'https://ads.tiktok.com/business/creativecenter/', mono: 'CC', desc: '查看 TikTok 热门话题、爆款素材与达人榜单，指导内容创作。', categoryId: 'marketing', color: 'rose', tags: ['TikTok', '创意', '趋势'], popularity: 610, featured: false, status: 'online' },

    { id: 'nav_20', name: 'LinkedIn 领英', url: 'https://www.linkedin.com/', mono: 'in', desc: '全球职业社交平台，搜索采购决策人、建立人脉与品牌主页。', categoryId: 'sales', color: 'cyan', tags: ['领英', 'B2B', '客户开发'], popularity: 1520, featured: true, status: 'online' },
    { id: 'nav_21', name: 'Apollo.io', url: 'https://www.apollo.io/', mono: 'Ap', desc: '海外 B2B 联系人数据库，按行业、职位与地区筛选潜客邮箱。', categoryId: 'sales', color: 'cyan', tags: ['潜客', '邮箱', 'B2B'], popularity: 580, featured: false, status: 'online' },
    { id: 'nav_22', name: 'Hunter', url: 'https://hunter.io/', mono: 'H', desc: '企业邮箱查找与验证工具，快速获取目标公司联系人邮箱。', categoryId: 'sales', color: 'cyan', tags: ['邮箱查找', '验证', '开发信'], popularity: 470, featured: false, status: 'online' },
    { id: 'nav_23', name: 'WhatsApp Business', url: 'https://business.whatsapp.com/', mono: 'WA', desc: 'WhatsApp 商业版，用于客户沟通、商品展示与消息自动化。', categoryId: 'sales', color: 'cyan', tags: ['即时通讯', '客服', '客户跟进'], popularity: 890, featured: false, status: 'online' },
    { id: 'nav_24', name: 'Crunchbase', url: 'https://www.crunchbase.com/', mono: 'CB', desc: '查询海外公司融资、规模与业务信息，辅助判断客户实力。', categoryId: 'sales', color: 'cyan', tags: ['公司信息', '背调', 'B2B'], popularity: 300, featured: false, status: 'online' },

    { id: 'nav_25', name: '菜鸟国际', url: 'https://global.cainiao.com/', mono: '菜', desc: '菜鸟全球物流与跨境仓配服务，查询线路、时效与运价。', categoryId: 'logistics', color: 'amber', tags: ['头程', '海外仓', '物流'], popularity: 820, featured: false, status: 'online' },
    { id: 'nav_26', name: '4PX 递四方', url: 'https://www.4px.com/', mono: '4PX', desc: '跨境物流综合服务商，提供直发、专线与海外仓方案。', categoryId: 'logistics', color: 'amber', tags: ['专线', '海外仓', '小包'], popularity: 660, featured: false, status: 'online' },
    { id: 'nav_27', name: '云途物流', url: 'https://www.yunexpress.com/', mono: '云', desc: '跨境专线小包与商业快递服务，查询渠道与跟踪轨迹。', categoryId: 'logistics', color: 'amber', tags: ['专线', '小包', '时效'], popularity: 540, featured: false, status: 'online' },
    { id: 'nav_28', name: '顺丰国际', url: 'https://www.sf-international.com/', mono: 'SF', desc: '顺丰国际快递与货运服务，覆盖国际标快、电商专递。', categoryId: 'logistics', color: 'amber', tags: ['国际快递', '商业快件'], popularity: 450, featured: false, status: 'online' },
    { id: 'nav_29', name: '17TRACK', url: 'https://www.17track.net/', mono: '17', desc: '全球物流轨迹聚合查询平台，支持 2,600+ 承运商单号追踪。', categoryId: 'logistics', color: 'amber', tags: ['轨迹查询', '物流跟踪'], popularity: 730, featured: false, status: 'online' },

    { id: 'nav_30', name: '中国国际贸易单一窗口', url: 'https://www.singlewindow.cn/', mono: '单', desc: '海关申报、税费办理与贸易许可一站式政务平台。', categoryId: 'compliance', color: 'emerald', tags: ['报关', '通关', '海关'], popularity: 980, featured: true, status: 'online' },
    { id: 'nav_31', name: 'Access2Markets', url: 'https://trade.ec.europa.eu/access-to-markets/en/home', mono: 'EU', desc: '欧盟官方市场准入查询，了解关税、原产地规则与产品要求。', categoryId: 'compliance', color: 'emerald', tags: ['欧盟', '关税', '准入'], popularity: 360, featured: false, status: 'online' },
    { id: 'nav_32', name: '美国 HTS 关税查询', url: 'https://hts.usitc.gov/', mono: 'US', desc: '美国国际贸易委员会官方关税表，查询商品编码与税率。', categoryId: 'compliance', color: 'emerald', tags: ['美国', 'HS编码', '关税'], popularity: 590, featured: false, status: 'online' },
    { id: 'nav_33', name: '英国关税查询', url: 'https://www.trade-tariff.service.gov.uk/find_commodity', mono: 'UK', desc: '英国官方贸易关税查询，核对进口税率与管制要求。', categoryId: 'compliance', color: 'emerald', tags: ['英国', '关税', '编码'], popularity: 280, featured: false, status: 'online' },
    { id: 'nav_34', name: '德国 LUCID 包装登记', url: 'https://lucid.verpackungsregister.org/', mono: 'DE', desc: '德国包装法登记系统，办理 EPR 包装合规注册与数据申报。', categoryId: 'compliance', color: 'emerald', tags: ['德国', 'EPR', '包装合规'], popularity: 310, featured: false, status: 'online' },

    { id: 'nav_35', name: 'Amazon Seller Central', url: 'https://sellercentral.amazon.com/', mono: 'SC', desc: '亚马逊卖家后台，管理商品、订单、广告与绩效指标。', categoryId: 'store', color: 'indigo', tags: ['亚马逊', '卖家后台', '店铺'], popularity: 1760, featured: true, status: 'online' },
    { id: 'nav_36', name: 'TikTok Shop 卖家中心', url: 'https://seller.tiktokglobalshop.com/', mono: 'TS', desc: 'TikTok Shop 商家后台，管理商品上架、达人合作与订单履约。', categoryId: 'store', color: 'indigo', tags: ['TikTok', '卖家后台', '内容电商'], popularity: 940, featured: false, status: 'online' },
    { id: 'nav_37', name: 'Shopify 商家后台', url: 'https://www.shopify.com/', mono: 'Shop', desc: '独立站建站与店铺管理平台，管理商品、主题与订单。', categoryId: 'store', color: 'indigo', tags: ['独立站', '建站', 'DTC'], popularity: 870, featured: false, status: 'online' },
    { id: 'nav_38', name: 'eBay 卖家中心', url: 'https://www.ebay.com/sellercenter', mono: 'eB', desc: 'eBay 卖家后台，管理刊登、订单与店铺运营表现。', categoryId: 'store', color: 'indigo', tags: ['eBay', '卖家后台', '刊登'], popularity: 420, featured: false, status: 'online' },
    { id: 'nav_39', name: '店小秘', url: 'https://www.dianxiaomi.com/', mono: '秘', desc: '跨境电商 ERP，支持多平台订单、库存与刊登管理。', categoryId: 'store', color: 'indigo', tags: ['ERP', '订单管理', '多平台'], popularity: 760, featured: false, status: 'online' },

    { id: 'nav_40', name: '连连国际', url: 'https://global.lianlianpay.com/', mono: '连', desc: '跨境收款与结汇服务，支持多平台多币种提现。', categoryId: 'finance', color: 'teal', tags: ['收款', '结汇', '回款'], popularity: 1180, featured: true, status: 'online' },
    { id: 'nav_41', name: 'PingPong', url: 'https://www.pingpongx.com/', mono: 'PP', desc: '跨境收款与供应链金融服务，支持亚马逊、TikTok 等平台回款。', categoryId: 'finance', color: 'teal', tags: ['收款', '跨境电商', '回款'], popularity: 810, featured: false, status: 'online' },
    { id: 'nav_42', name: '万里汇 WorldFirst', url: 'https://www.worldfirst.com/', mono: 'WF', desc: '跨境收款平台，支持多币种收款、付款与外汇兑换。', categoryId: 'finance', color: 'teal', tags: ['收款', '换汇', '万里汇'], popularity: 640, featured: false, status: 'online' },
    { id: 'nav_43', name: 'Airwallex 空中云汇', url: 'https://www.airwallex.com/', mono: 'AW', desc: '全球收付款与外币账户服务，支持多地区本地清算。', categoryId: 'finance', color: 'teal', tags: ['收付款', '多币种', '空中云汇'], popularity: 520, featured: false, status: 'online' },
    { id: 'nav_44', name: 'XE 汇率', url: 'https://www.xe.com/currencyconverter/', mono: 'XE', desc: '实时汇率与货币换算工具，跟踪多币种汇率中间价。', categoryId: 'finance', color: 'teal', tags: ['汇率', '换算', '币种'], popularity: 380, featured: false, status: 'online' }
  ];

    var CONTENTS = [
    {
      "id": "cnt_01",
      "channel": "news",
      "title": "岁末店铺结算与退货高峰核对清单",
      "summary": "年末订单集中结算，退货与换货同步增加，建议把平台账单、退款记录与库存流水放在一起核对。",
      "body": [
        "临近岁末，跨境店铺的订单结算、退款与退货处理进入集中期。建议运营人员先把平台结算单、退款记录、广告费用与物流赔付导出到同一张核对表，再逐项确认差额来源。",
        "核对时优先关注三类项目：未匹配结算订单、重复扣除的平台费用、已退货但未入库的库存记录。对差异项标记负责人和跟进日期，避免跨月后难以追溯。",
        "本文为原型演示内容，不构成财务或税务意见；实际结算以各平台后台账单为准。"
      ],
      "source": "易运盈编辑部",
      "sourceUrl": "",
      "publishedAt": "2026-12-31",
      "snapshotAt": "",
      "tags": [
        "店铺运营",
        "结算核对",
        "退货"
      ],
      "region": "",
      "industry": "跨境电商",
      "featured": true,
      "status": "published",
      "color": "blue",
      "icon": "store"
    },
    {
      "id": "cnt_02",
      "channel": "news",
      "title": "节前上新节奏：商品页与库存核对重点",
      "summary": "多平台节前上新容易忽略变体绑定与库存同步，上新前建议完成一轮商品页、价格与库存的自检。",
      "body": [
        "节前上新通常节奏紧、平台多。建议先把同一款商品在各站点的标题、规格、主图与价格带整理到一张表里，确认币种与取整规则一致。",
        "库存侧重点核对变体映射、共享库存和预留库存。对多平台共用库存的商品，最好预留安全库存并明确超卖时的处理顺序。",
        "本文为原型演示内容，商品与平台规则请以官方后台最新说明为准。"
      ],
      "source": "易运盈编辑部",
      "sourceUrl": "",
      "publishedAt": "2026-12-30",
      "snapshotAt": "",
      "tags": [
        "上新",
        "商品页",
        "库存"
      ],
      "region": "",
      "industry": "跨境电商",
      "featured": true,
      "status": "published",
      "color": "blue",
      "icon": "box"
    },
    {
      "id": "cnt_03",
      "channel": "news",
      "title": "外贸询盘跟进观察：报价有效期与交期确认受关注",
      "summary": "近期外贸询盘中，买家对报价有效期、分批交期与付款条件的确认明显更细，回复时建议一次说清。",
      "body": [
        "从询盘整理来看，买家除了对比单价，还会追问报价有效期、最早交期、分批交付能力与付款方式。只回复单价的邮件往往需要多轮往返才能推进。",
        "建议在报价草稿中同时列出数量档位、交期假设与有效期，并把尚未确认的运费、认证或包装条件单独列成待确认项，方便买家快速回复。",
        "本文为原型演示内容，不构成任何交易或法律建议。"
      ],
      "source": "易运盈编辑部",
      "sourceUrl": "",
      "publishedAt": "2026-12-30",
      "snapshotAt": "",
      "tags": [
        "询盘",
        "报价",
        "交期"
      ],
      "region": "",
      "industry": "外贸",
      "featured": false,
      "status": "published",
      "color": "blue",
      "icon": "mail"
    },
    {
      "id": "cnt_04",
      "channel": "news",
      "title": "跨境物流岁末时效提示：热门线路预留交接时间",
      "summary": "岁末热门线路舱位与清关时效波动增加，发货前建议把订舱、截单与末端交接时间倒排确认。",
      "body": [
        "岁末阶段，热门线路的舱位、口岸交接与末端派送时间更容易波动。建议发货方在确认订单交期时，把订舱截止、截单、离港与预计到港时间倒排成一张任务表。",
        "对时效敏感的商品，建议提前与货代确认备选线路，并在给买家的交期说明中预留缓冲时间，同时明确签收异常时的取证要求。",
        "本文为原型演示内容，实际时效以承运商与货代最新报价为准。"
      ],
      "source": "易运盈编辑部",
      "sourceUrl": "",
      "publishedAt": "2026-12-29",
      "snapshotAt": "",
      "tags": [
        "物流",
        "时效",
        "岁末"
      ],
      "region": "",
      "industry": "物流",
      "featured": false,
      "status": "published",
      "color": "blue",
      "icon": "ship"
    },
    {
      "id": "cnt_05",
      "channel": "policy",
      "title": "欧盟包装与环保合规资料核对提示",
      "summary": "面向欧盟销售的包装类商品，建议定期核对包装登记、材料说明与标签资料的完整性和有效期。",
      "body": [
        "面向欧盟市场销售的商品，包装与环保相关资料的核对通常涉及包装材料、责任主体登记、申报周期与标签说明。运营团队可先建立一份资料清单，按商品线逐项确认。",
        "核对建议包括：登记主体信息是否一致、包装材质与重量描述是否与产品一致、资料有效期与下一次申报时间是否已记录。对缺失项明确补齐责任人。",
        "本文为原型演示内容，具体合规义务请以欧盟及目标成员国官方发布和当地专业机构意见为准。"
      ],
      "source": "易运盈政策研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-31",
      "snapshotAt": "2026-12-31",
      "tags": [
        "欧盟",
        "包装合规",
        "EPR"
      ],
      "region": "欧盟",
      "industry": "跨境电商",
      "featured": true,
      "status": "published",
      "color": "emerald",
      "icon": "shieldCheck"
    },
    {
      "id": "cnt_06",
      "channel": "policy",
      "title": "出口退税申报资料归档要点梳理",
      "summary": "出口退税相关资料涉及报关、发票、收汇与物流多环节，建议按订单维度归档并保留可追溯索引。",
      "body": [
        "出口退税资料通常分散在业务、财务与物流多个环节。建议按订单号建立归档目录，将报关单、商业发票、装箱单、运输单据与收汇记录建立对应的索引关系。",
        "常见核对点包括：商品名称与报关品名一致、金额与币种一致、单据日期逻辑合理、缺失单据是否留有说明。建议每月固定一次抽查，减少集中申报时的补件压力。",
        "本文为原型演示内容，具体申报要求请以主管税务机关和海关最新规定为准。"
      ],
      "source": "易运盈政策研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-30",
      "snapshotAt": "2026-12-30",
      "tags": [
        "出口退税",
        "单证归档",
        "财务"
      ],
      "region": "中国",
      "industry": "外贸",
      "featured": false,
      "status": "published",
      "color": "emerald",
      "icon": "receipt"
    },
    {
      "id": "cnt_07",
      "channel": "policy",
      "title": "美国商品关税查询与归类核对指引",
      "summary": "查询美国进口税率前，先核对商品编码、原产地与申报用途，并记录查询日期与来源页面。",
      "body": [
        "美国商品税率查询通常需要先确认商品编码与商品描述是否匹配，再结合原产地、申报用途与生效日期核对适用税率。仅凭品名关键词搜索容易得到不准确的编码。",
        "建议把归类说明、候选编码、查询日期与来源链接一起存档；如果涉及认证、标签或特殊贸易措施，应另行核对主管部门要求或咨询专业报关人员。",
        "本文为原型演示内容，税率与监管要求可能随时调整，请以美国官方最新发布为准。"
      ],
      "source": "易运盈政策研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-29",
      "snapshotAt": "2026-12-29",
      "tags": [
        "美国",
        "关税",
        "商品归类"
      ],
      "region": "美国",
      "industry": "外贸",
      "featured": false,
      "status": "published",
      "color": "emerald",
      "icon": "doc"
    },
    {
      "id": "cnt_08",
      "channel": "policy",
      "title": "跨境电商零售出口单证留存提示",
      "summary": "零售出口订单同样需要关注订单、支付、物流与申报信息的一致性，建议按批次整理留存。",
      "body": [
        "跨境电商零售出口链路中，订单、支付、物流与申报数据的一致性经常是核对重点。建议按发货批次整理订单明细、物流单号与申报清单，确保可相互对应。",
        "对退运、换货与部分退款订单，建议额外记录处理原因、时间与凭证，避免后续核对时无法解释数据差异。",
        "本文为原型演示内容，具体留存要求请以主管海关与税务部门最新规定为准。"
      ],
      "source": "易运盈政策研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-28",
      "snapshotAt": "2026-12-28",
      "tags": [
        "零售出口",
        "单证留存",
        "海关"
      ],
      "region": "中国",
      "industry": "跨境电商",
      "featured": false,
      "status": "published",
      "color": "emerald",
      "icon": "folder"
    },
    {
      "id": "cnt_09",
      "channel": "market",
      "title": "哈萨克斯坦市场资料更新：进口结构与渠道核对",
      "summary": "结合世界银行 WDI 与公开贸易资料，更新哈萨克斯坦进口结构、渠道与展会参考，便于做市场初筛。",
      "body": [
        "本期市场资料更新围绕哈萨克斯坦的人口、GDP、进口规模与主要进口来源展开。做品类初筛时，建议先核对商品所属大类的进口规模与来源集中度，再验证当地渠道与价格带。",
        "渠道方面，可同时查看批发、零售与本地电商平台的同类商品，记录价格带、规格与评价重点。涉及认证、标签与关税时，请以当地官方与进口商提供的有效信息为准。",
        "本文为原型演示内容，指标与日期为演示快照，实际决策前请重新核对世界银行与当地官方最新数据。"
      ],
      "source": "易运盈市场研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-31",
      "snapshotAt": "2026-12-31",
      "tags": [
        "哈萨克斯坦",
        "中亚",
        "市场初筛"
      ],
      "region": "哈萨克斯坦",
      "industry": "外贸",
      "featured": true,
      "status": "published",
      "color": "amber",
      "icon": "globe"
    },
    {
      "id": "cnt_10",
      "channel": "market",
      "title": "沙特阿拉伯市场观察：家居收纳品类渠道参考",
      "summary": "沙特家居收纳品类可先从利雅得等核心城市的零售渠道与电商平台入手，核对价格带与规格偏好。",
      "body": [
        "家居收纳品类在沙特主要城市的零售渠道与电商平台均有覆盖。初步调研建议先看同类商品的价格带、材质描述、尺寸规格与评价中的常见问题。",
        "渠道核对时，可把批发商、零售店与电商平台分开记录，避免用单一渠道的价格推断整体市场。涉及进口认证与标签要求时，建议单独向当地进口商确认。",
        "本文为原型演示内容，市场信息与数据为演示示例，请以最新官方与渠道资料为准。"
      ],
      "source": "易运盈市场研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-30",
      "snapshotAt": "2026-12-30",
      "tags": [
        "沙特阿拉伯",
        "家居收纳",
        "渠道"
      ],
      "region": "沙特阿拉伯",
      "industry": "跨境电商",
      "featured": false,
      "status": "published",
      "color": "amber",
      "icon": "store"
    },
    {
      "id": "cnt_11",
      "channel": "market",
      "title": "美国市场资料更新：庭院与户外品类需求参考",
      "summary": "美国庭院与户外品类季节性强，建议结合采购季节、平台价格带与退货原因一起判断。",
      "body": [
        "美国庭院与户外品类的需求通常具有明显的季节特征。初筛时可以用搜索热度、平台榜单与本地零售渠道目录交叉验证，避免仅凭单月榜单下结论。",
        "价格带核对建议统一规格与到手价口径，同时查看差评与退货原因中的高频问题，例如安装难度、材质耐用性与包装破损。",
        "本文为原型演示内容，数据与日期为演示快照，请以最新公开数据与渠道信息为准。"
      ],
      "source": "易运盈市场研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-29",
      "snapshotAt": "2026-12-29",
      "tags": [
        "美国",
        "庭院户外",
        "选品"
      ],
      "region": "美国",
      "industry": "跨境电商",
      "featured": false,
      "status": "published",
      "color": "amber",
      "icon": "target"
    },
    {
      "id": "cnt_12",
      "channel": "market",
      "title": "越南市场经营资料：电商平台与支付方式参考",
      "summary": "越南市场可先核对主要电商平台、本地支付习惯与物流覆盖，再安排小批试销验证。",
      "body": [
        "越南市场的线上渠道与本地支付方式较为多样。初步调研建议先整理主要电商平台、社交电商入口与本地支付方式，再核对目标品类的价格带与配送时效。",
        "物流方面可关注主要城市的配送覆盖与退货处理方式；涉及进口要求与标签说明时，建议向当地合作方或报关代理确认。",
        "本文为原型演示内容，市场与平台信息为演示示例，请以最新官方与渠道资料为准。"
      ],
      "source": "易运盈市场研究组",
      "sourceUrl": "",
      "publishedAt": "2026-12-28",
      "snapshotAt": "2026-12-28",
      "tags": [
        "越南",
        "东南亚",
        "电商平台"
      ],
      "region": "越南",
      "industry": "跨境电商",
      "featured": false,
      "status": "published",
      "color": "amber",
      "icon": "ship"
    }
  ];

  var COURSES = [
    {
      "id": "crs_01",
      "title": "跨境出海第一步：市场选择与验证",
      "subtitle": "用可核对的指标筛选目标市场",
      "teacher": "易运盈研究院",
      "lessons": 6,
      "duration": "2 小时 10 分",
      "tags": [
        "市场调研",
        "新手入门"
      ],
      "level": "入门",
      "outline": [
        "为什么要先做市场验证",
        "市场规模与进口结构怎么看",
        "渠道与价格带初筛",
        "竞争与差评证据",
        "小批试销与退出标准",
        "形成一页市场核对单"
      ],
      "description": "从需求证据、进口数据与渠道价格带出发，建立一套可复核的市场初筛方法，适合准备开拓新市场的跨境从业者。",
      "status": "online",
      "icon": "globe",
      "color": "blue",
      "featured": true
    },
    {
      "id": "crs_02",
      "title": "FOB 报价与利润试算",
      "subtitle": "把成本、运费和汇率放进同一张表",
      "teacher": "易运盈研究院",
      "lessons": 5,
      "duration": "1 小时 45 分",
      "tags": [
        "报价",
        "利润核算"
      ],
      "level": "进阶",
      "outline": [
        "FOB 报价的构成",
        "单件成本与费用分摊",
        "不同数量档位的阶梯报价",
        "交期与垫资的影响",
        "报价版本差异复核"
      ],
      "description": "围绕外贸与跨境常见报价场景，梳理成本、费用、汇率与垫资对报价的影响，并用示例完成一版报价试算。",
      "status": "online",
      "icon": "calculator",
      "color": "teal",
      "featured": true
    },
    {
      "id": "crs_03",
      "title": "海外经销商开发与筛选",
      "subtitle": "从检索词到候选清单的完整路径",
      "teacher": "易运盈研究院",
      "lessons": 5,
      "duration": "1 小时 50 分",
      "tags": [
        "客户开发",
        "海外渠道"
      ],
      "level": "进阶",
      "outline": [
        "目标经销商画像",
        "当地语言检索词准备",
        "展会与协会名录检索",
        "候选核验与证据缺口",
        "首封开发信与跟进节奏"
      ],
      "description": "面向想寻找海外经销商的工厂与外贸公司，讲解如何准备检索词、整理候选名单并完成首轮核验和接洽。",
      "status": "online",
      "icon": "users",
      "color": "cyan",
      "featured": true
    },
    {
      "id": "crs_04",
      "title": "跨境店铺结算与广告复盘",
      "subtitle": "看清店铺到底赚不赚钱",
      "teacher": "易运盈研究院",
      "lessons": 4,
      "duration": "1 小时 30 分",
      "tags": [
        "店铺运营",
        "广告复盘"
      ],
      "level": "进阶",
      "outline": [
        "订单贡献利润的口径",
        "广告回报率与保本线",
        "平台结算差异排查",
        "退货与补货对利润的影响"
      ],
      "description": "以店铺经营数据为例，说明如何统一利润口径、定位结算差异，并把广告、退货与补货放在一起复盘。",
      "status": "online",
      "icon": "chart",
      "color": "indigo",
      "featured": false
    },
    {
      "id": "crs_05",
      "title": "出口单证与合规资料检查",
      "subtitle": "发货前把单证和认证核对清楚",
      "teacher": "易运盈研究院",
      "lessons": 5,
      "duration": "1 小时 55 分",
      "tags": [
        "单证",
        "合规"
      ],
      "level": "进阶",
      "outline": [
        "商业发票与装箱单",
        "常见单证差异点",
        "认证与标签资料清单",
        "目的国监管入口",
        "单证归档与版本管理"
      ],
      "description": "整理出口流程中常见的单证与合规资料，帮助业务与运营在发货前完成一轮系统自查。",
      "status": "online",
      "icon": "shieldCheck",
      "color": "emerald",
      "featured": false
    },
    {
      "id": "crs_06",
      "title": "AI 工具辅助跨境日常工作",
      "subtitle": "把重复整理交给结构化流程",
      "teacher": "易运盈研究院",
      "lessons": 4,
      "duration": "1 小时 20 分",
      "tags": [
        "效率工具",
        "入门"
      ],
      "level": "入门",
      "outline": [
        "什么时候适合用 AI 工具",
        "输入材料的整理方法",
        "读懂结果与核对来源",
        "把结果变成可执行行动清单"
      ],
      "description": "介绍在选品、报价、内容与客户跟进等日常场景中，如何使用站内 AI 工具准备材料、检查差异并整理行动清单。",
      "status": "online",
      "icon": "sparkles",
      "color": "violet",
      "featured": false
    }
  ];

  var TOOLBOX = [
    {
      "code": "A01",
      "stage": "市场与国别",
      "name": "国别研究资料导航",
      "role": "外贸公司",
      "type": "导航",
      "input": "国家、品类与研究问题",
      "output": "按主题分类的官方来源链接",
      "check": "核验发布机构和更新日期",
      "priority": "P0 首发"
    },
    {
      "code": "A02",
      "stage": "市场与国别",
      "name": "目标市场优先级试算",
      "role": "管理者",
      "type": "计算",
      "input": "候选市场指标与自定权重",
      "output": "各市场得分及单项贡献",
      "check": "缺失值单列并测试权重变化",
      "priority": "P1 扩展"
    },
    {
      "code": "A03",
      "stage": "市场与国别",
      "name": "进出口趋势对比",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "报告国、伙伴国、商品编码与期间",
      "output": "分国别贸易额及同比变化表",
      "check": "核对编码版本与统计口径",
      "priority": "P2 接入"
    },
    {
      "code": "A04",
      "stage": "市场与国别",
      "name": "城市渠道访谈提纲",
      "role": "工厂",
      "type": "AI助手",
      "input": "国家、城市、品类和目标渠道",
      "output": "按假设分组的现场访谈问题",
      "check": "区分待验证假设与既有事实",
      "priority": "P1 扩展"
    },
    {
      "code": "A05",
      "stage": "市场与国别",
      "name": "本地采购季节表",
      "role": "电商卖家",
      "type": "计算",
      "input": "本店历年月度销量及缺货天数",
      "output": "月度销量分布和缺货标记",
      "check": "剔除异常促销并披露样本期",
      "priority": "P1 扩展"
    },
    {
      "code": "A06",
      "stage": "市场与国别",
      "name": "国别展会与商协会活动",
      "role": "工厂",
      "type": "导航",
      "input": "市场、行业和计划出行月份",
      "output": "主办方日程与报名入口",
      "check": "复核延期通知及参展条件",
      "priority": "P1 扩展"
    },
    {
      "code": "A07",
      "stage": "市场与国别",
      "name": "贸易伙伴集中度分析",
      "role": "外贸公司",
      "type": "计算",
      "input": "各贸易伙伴同口径贸易额",
      "output": "前三大伙伴占比及年度变动",
      "check": "排除已汇总行并注明分母",
      "priority": "P1 扩展"
    },
    {
      "code": "A08",
      "stage": "市场与国别",
      "name": "市场机会证据卡",
      "role": "管理者",
      "type": "模板",
      "input": "访谈记录、来源、现场价格与日期",
      "output": "含相反证据和待办的机会卡",
      "check": "负责人复核后再讨论试销",
      "priority": "P1 扩展"
    },
    {
      "code": "B01",
      "stage": "选品与竞对",
      "name": "竞品参数对比",
      "role": "工厂",
      "type": "AI助手",
      "input": "本品规格表和竞品原始资料",
      "output": "附出处、单位和缺项的对照表",
      "check": "竞品数值不得填入本品主档",
      "priority": "P0 首发"
    },
    {
      "code": "B02",
      "stage": "选品与竞对",
      "name": "热卖榜变动追踪",
      "role": "电商卖家",
      "type": "数据连接",
      "input": "平台站点、类目与快照日期",
      "output": "榜单进出及排名变化表",
      "check": "核查数据许可与采样时点",
      "priority": "P2 接入"
    },
    {
      "code": "B03",
      "stage": "选品与竞对",
      "name": "评论痛点归类",
      "role": "电商卖家",
      "type": "AI助手",
      "input": "获准使用的评论与商品型号",
      "output": "痛点频次表和匿名原句索引",
      "check": "抽检误译、重复评论和样本偏差",
      "priority": "P1 扩展"
    },
    {
      "code": "B04",
      "stage": "选品与竞对",
      "name": "竞品价格带分布",
      "role": "外贸公司",
      "type": "计算",
      "input": "同规格价格、币种、税运费及汇率",
      "output": "统一口径的价格分位表",
      "check": "排除赠品、套装和虚假低价",
      "priority": "P1 扩展"
    },
    {
      "code": "B05",
      "stage": "选品与竞对",
      "name": "型号本地化核对",
      "role": "工厂",
      "type": "模板",
      "input": "产品配置和目标市场使用条件",
      "output": "逐项适配差异与验证责任表",
      "check": "由工程人员确认适用型号",
      "priority": "P1 扩展"
    },
    {
      "code": "B06",
      "stage": "选品与竞对",
      "name": "选品小批测试计划",
      "role": "一人公司",
      "type": "模板",
      "input": "候选商品、预算和可接受损失",
      "output": "含退出标准的小批试销表",
      "check": "审批样品数量与资金上限",
      "priority": "P1 扩展"
    },
    {
      "code": "B07",
      "stage": "选品与竞对",
      "name": "竞品上新监测",
      "role": "工厂",
      "type": "数据连接",
      "input": "许可监测的产品目录和历史版本",
      "output": "新增型号与规格变动记录",
      "check": "核对改名或换版引起的误报",
      "priority": "P2 接入"
    },
    {
      "code": "B08",
      "stage": "选品与竞对",
      "name": "商品组合推荐",
      "role": "采购商",
      "type": "AI助手",
      "input": "采购用途、预算与可选规格表",
      "output": "主机、选配和备件候选清单",
      "check": "复核兼容性和实物可供状态",
      "priority": "P1 扩展"
    },
    {
      "code": "C01",
      "stage": "海外获客",
      "name": "海外经销商检索词",
      "role": "一人公司",
      "type": "AI助手",
      "input": "国家、城市、产品与目标渠道",
      "output": "当地语言检索式及中文释义",
      "check": "母语人员核对行业惯用词",
      "priority": "P0 首发"
    },
    {
      "code": "C02",
      "stage": "海外获客",
      "name": "经销商候选核验表",
      "role": "工厂",
      "type": "模板",
      "input": "企业名、来源网址和业务证据",
      "output": "待核验企业清单及证据缺口",
      "check": "核验渠道角色和联系许可",
      "priority": "P0 首发"
    },
    {
      "code": "C03",
      "stage": "海外获客",
      "name": "行业协会名录导航",
      "role": "外贸公司",
      "type": "导航",
      "input": "目标国家和细分行业",
      "output": "协会官网与会员目录入口",
      "check": "核实目录用途与转载条件",
      "priority": "P1 扩展"
    },
    {
      "code": "C04",
      "stage": "海外获客",
      "name": "展会名录筛选",
      "role": "工厂",
      "type": "AI助手",
      "input": "主办方授权名录与理想客户画像",
      "output": "附筛选理由的目标展商表",
      "check": "确认参展年份及买卖双方身份",
      "priority": "P1 扩展"
    },
    {
      "code": "C05",
      "stage": "海外获客",
      "name": "地图商户检索",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "目标地域及当地行业关键词",
      "output": "带来源链接的商户候选列表",
      "check": "按地图授权使用并复核营业状态",
      "priority": "P2 接入"
    },
    {
      "code": "C06",
      "stage": "海外获客",
      "name": "公开采购机会订阅",
      "role": "服务商",
      "type": "数据连接",
      "input": "采购地区、关键词与时限",
      "output": "公告原文链接及截止时间表",
      "check": "核对更正公告和截止时区",
      "priority": "P2 接入"
    },
    {
      "code": "C07",
      "stage": "海外获客",
      "name": "潜客名单查重",
      "role": "管理者",
      "type": "计算",
      "input": "授权名单中的公司名、域名和国家",
      "output": "疑似重复分组与匹配依据",
      "check": "分支机构与同名公司人工判别",
      "priority": "P1 扩展"
    },
    {
      "code": "C08",
      "stage": "海外获客",
      "name": "渠道伙伴招募问卷",
      "role": "工厂",
      "type": "模板",
      "input": "区域、产品线和服务要求",
      "output": "覆盖销售与售后能力的问卷",
      "check": "确认收集范围和审核责任人",
      "priority": "P1 扩展"
    },
    {
      "code": "D01",
      "stage": "客户背调",
      "name": "企业登记查询导航",
      "role": "外贸公司",
      "type": "导航",
      "input": "注册地、企业全称或登记号",
      "output": "对应登记机关与检索指引",
      "check": "核实同名主体和登记日期",
      "priority": "P0 首发"
    },
    {
      "code": "D02",
      "stage": "客户背调",
      "name": "官网与主体一致性检查",
      "role": "一人公司",
      "type": "AI助手",
      "input": "官网公司简介及登记资料",
      "output": "名称、地址及主体差异表",
      "check": "人工比对原文及当地语言别名",
      "priority": "P1 扩展"
    },
    {
      "code": "D03",
      "stage": "客户背调",
      "name": "企业历史名称追溯",
      "role": "服务商",
      "type": "数据连接",
      "input": "核准主体编号和许可登记数据",
      "output": "曾用名、变更日与来源对照",
      "check": "分辨同名主体和登记覆盖期",
      "priority": "P2 接入"
    },
    {
      "code": "D04",
      "stage": "客户背调",
      "name": "经销能力核查清单",
      "role": "工厂",
      "type": "模板",
      "input": "候选商产品线及渠道自述",
      "output": "网点、库存和维修能力待证表",
      "check": "现场或经许可的证明材料核验",
      "priority": "P1 扩展"
    },
    {
      "code": "D05",
      "stage": "客户背调",
      "name": "买家采购历史对照",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "核验后的买家标识及产品类别",
      "output": "授权样本内的采购频次与品类表",
      "check": "核对主体覆盖和样本缺失",
      "priority": "P2 接入"
    },
    {
      "code": "D06",
      "stage": "客户背调",
      "name": "异常收款信息比对",
      "role": "采购商",
      "type": "计算",
      "input": "原核准账户与本次收款资料",
      "output": "户名及账号变化警示单",
      "check": "财务经原有独立渠道复核",
      "priority": "P1 扩展"
    },
    {
      "code": "D07",
      "stage": "客户背调",
      "name": "交易参考人访谈表",
      "role": "管理者",
      "type": "模板",
      "input": "获授权的交易参考及核验目的",
      "output": "带日期与记录人的访谈纪要",
      "check": "取得授权并交叉核实陈述",
      "priority": "P1 扩展"
    },
    {
      "code": "D08",
      "stage": "客户背调",
      "name": "客户背调证据摘要",
      "role": "管理者",
      "type": "AI助手",
      "input": "已核实资料、疑点和来源日期",
      "output": "事实、冲突及待补材料三栏摘要",
      "check": "不得自动授信或批准交易",
      "priority": "P1 扩展"
    },
    {
      "code": "E01",
      "stage": "营销与内容",
      "name": "多语开发信草拟",
      "role": "一人公司",
      "type": "AI助手",
      "input": "收件角色、目标语言和已核卖点",
      "output": "可编辑的主题与开发信草稿",
      "check": "核对许可、退订状态与承诺",
      "priority": "P0 首发"
    },
    {
      "code": "E02",
      "stage": "营销与内容",
      "name": "产品画册双语术语库",
      "role": "工厂",
      "type": "AI助手",
      "input": "核准规格和既有画册译文",
      "output": "含单位及禁用译法的术语表",
      "check": "工程师确认专有名词和版本",
      "priority": "P1 扩展"
    },
    {
      "code": "E03",
      "stage": "营销与内容",
      "name": "产品演示视频脚本",
      "role": "工厂",
      "type": "AI助手",
      "input": "使用场景、产品素材与目标时长",
      "output": "分镜表及多语字幕草稿",
      "check": "核实素材授权和演示真实性",
      "priority": "P1 扩展"
    },
    {
      "code": "E04",
      "stage": "营销与内容",
      "name": "海外搜索关键词分组",
      "role": "电商卖家",
      "type": "AI助手",
      "input": "产品词、站点语言与搜索词清单",
      "output": "按购买意图分组的关键词表",
      "check": "复核歧义及品牌词使用范围",
      "priority": "P1 扩展"
    },
    {
      "code": "E05",
      "stage": "营销与内容",
      "name": "社媒内容排期表",
      "role": "一人公司",
      "type": "模板",
      "input": "客群、渠道及已授权内容",
      "output": "含发布人和当地时间的周历",
      "check": "发布前确认素材版本与权限",
      "priority": "P1 扩展"
    },
    {
      "code": "E06",
      "stage": "营销与内容",
      "name": "展后分组跟进计划",
      "role": "服务商",
      "type": "模板",
      "input": "获准使用的展会记录和意向",
      "output": "分组话术、跟进时间与责任人",
      "check": "核对联系范围与客户偏好",
      "priority": "P1 扩展"
    },
    {
      "code": "E07",
      "stage": "营销与内容",
      "name": "内容发布频次测算",
      "role": "管理者",
      "type": "计算",
      "input": "可用工时、内容类型及制作时长",
      "output": "周产能、内容缺口与外包工时",
      "check": "计入翻译及复审时间",
      "priority": "P1 扩展"
    },
    {
      "code": "E08",
      "stage": "营销与内容",
      "name": "跨境设计与生成工具导航",
      "role": "工厂",
      "type": "导航",
      "input": "图片、视频或翻译任务及语种",
      "output": "按用途分组的创作工具入口",
      "check": "核对商用条件及数据留存方式",
      "priority": "P1 扩展"
    },
    {
      "code": "F01",
      "stage": "询盘与销售",
      "name": "询盘结构化",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "获准处理的询盘原文及附件",
      "output": "附原文定位的询价单草稿",
      "check": "核对型号、数量、币种和单位",
      "priority": "P0 首发"
    },
    {
      "code": "F02",
      "stage": "询盘与销售",
      "name": "询盘缺项追问",
      "role": "一人公司",
      "type": "AI助手",
      "input": "询价单草稿与品类必填项",
      "output": "逐项缺口及双语追问草稿",
      "check": "保留未知值并人工确认后发送",
      "priority": "P0 首发"
    },
    {
      "code": "F03",
      "stage": "询盘与销售",
      "name": "线索分配与接手",
      "role": "管理者",
      "type": "数据连接",
      "input": "客户标识、区域和团队权限",
      "output": "CRM分配建议与接手回执",
      "check": "复核既有归属并检查冲突",
      "priority": "P2 接入"
    },
    {
      "code": "F04",
      "stage": "询盘与销售",
      "name": "客户联系前检查",
      "role": "管理者",
      "type": "数据连接",
      "input": "客户标识、计划渠道及联系时间",
      "output": "许可、退订和频次检查记录",
      "check": "缺许可或有拒绝记录时拦截",
      "priority": "P2 接入"
    },
    {
      "code": "F05",
      "stage": "询盘与销售",
      "name": "客户访谈需求提取",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "获准使用的访谈文本和产品线",
      "output": "按优先级列示需求与原话",
      "check": "区分买方陈述和销售推测",
      "priority": "P1 扩展"
    },
    {
      "code": "F06",
      "stage": "询盘与销售",
      "name": "谈判异议回复",
      "role": "工厂",
      "type": "AI助手",
      "input": "客户异议与已核准销售资料",
      "output": "分情景答复和待升级事项",
      "check": "折扣、账期等条件另行审批",
      "priority": "P1 扩展"
    },
    {
      "code": "F07",
      "stage": "询盘与销售",
      "name": "报价后跟进日历",
      "role": "外贸公司",
      "type": "计算",
      "input": "报价有效期和约定回访日",
      "output": "到期排序与联系窗口",
      "check": "核对客户时区及停止联系要求",
      "priority": "P1 扩展"
    },
    {
      "code": "F08",
      "stage": "询盘与销售",
      "name": "丢单原因复盘",
      "role": "外贸公司",
      "type": "模板",
      "input": "历史报价、客户反馈和跟进记录",
      "output": "原因分类、证据及改进行动表",
      "check": "区分客户原话与销售推断",
      "priority": "P1 扩展"
    },
    {
      "code": "G01",
      "stage": "采购与供应",
      "name": "供应商询价单",
      "role": "采购商",
      "type": "模板",
      "input": "规格、批量、包装与期望交期",
      "output": "可分发的标准供应商询价单",
      "check": "发送前移除客户身份及底价",
      "priority": "P0 首发"
    },
    {
      "code": "G02",
      "stage": "采购与供应",
      "name": "供应商资质核对",
      "role": "采购商",
      "type": "模板",
      "input": "主体资料、证照及供货范围",
      "output": "资质缺项与到期复核清单",
      "check": "核对发证来源及实际生产主体",
      "priority": "P1 扩展"
    },
    {
      "code": "G03",
      "stage": "采购与供应",
      "name": "多供应商比价",
      "role": "外贸公司",
      "type": "计算",
      "input": "各家阶梯价、运费、币种与起订量",
      "output": "同采购量下的含运成本对比",
      "check": "标明缺项和不可比配置",
      "priority": "P1 扩展"
    },
    {
      "code": "G04",
      "stage": "采购与供应",
      "name": "产能与交期试排",
      "role": "工厂",
      "type": "计算",
      "input": "可用工时、节拍、排产与需求量",
      "output": "预计完工区间与瓶颈工序",
      "check": "工厂复核停机和原料到货",
      "priority": "P1 扩展"
    },
    {
      "code": "G05",
      "stage": "采购与供应",
      "name": "替代供应商检索",
      "role": "采购商",
      "type": "导航",
      "input": "品类、工艺、产地和认证要求",
      "output": "行业目录与供应平台入口",
      "check": "逐家核实能力与供应资质",
      "priority": "P1 扩展"
    },
    {
      "code": "G06",
      "stage": "采购与供应",
      "name": "采购规格差异检查",
      "role": "采购商",
      "type": "AI助手",
      "input": "采购规格书和供应商回签版本",
      "output": "标注原文位置的偏差清单",
      "check": "技术负责人确认替代方案",
      "priority": "P1 扩展"
    },
    {
      "code": "G07",
      "stage": "采购与供应",
      "name": "批量采购成本试算",
      "role": "一人公司",
      "type": "计算",
      "input": "阶梯折扣、库存成本和销量假设",
      "output": "各批量总成本与剩余库存表",
      "check": "复核未售库存处理假设",
      "priority": "P1 扩展"
    },
    {
      "code": "G08",
      "stage": "采购与供应",
      "name": "供应商交付表现",
      "role": "管理者",
      "type": "数据连接",
      "input": "授权采购订单、质检及收货记录",
      "output": "准交率与批次合格率明细",
      "check": "核对改期、分批与退货记录",
      "priority": "P2 接入"
    },
    {
      "code": "H01",
      "stage": "报价与样品",
      "name": "FOB 报价试算",
      "role": "外贸公司",
      "type": "计算",
      "input": "货值、境内费用、数量、汇率及目标毛利率",
      "output": "单件试算价及分项成本表",
      "check": "核对起运港、费用及汇率方向",
      "priority": "P0 首发"
    },
    {
      "code": "H02",
      "stage": "报价与样品",
      "name": "双语报价单草稿",
      "role": "工厂",
      "type": "模板",
      "input": "已核规格、价格、交期与有效期",
      "output": "带版本号的双语报价草稿",
      "check": "授权人确认价格后方可外发",
      "priority": "P0 首发"
    },
    {
      "code": "H03",
      "stage": "报价与样品",
      "name": "阶梯报价测算",
      "role": "工厂",
      "type": "计算",
      "input": "各批量成本、固定费与目标毛利",
      "output": "分数量档的单价及毛利表",
      "check": "核查起订量与分摊口径",
      "priority": "P1 扩展"
    },
    {
      "code": "H04",
      "stage": "报价与样品",
      "name": "报价版本差异",
      "role": "采购商",
      "type": "计算",
      "input": "同一询价的不同报价版本",
      "output": "单价、交期与条件变化明细",
      "check": "核对同款同配置及生效版本",
      "priority": "P1 扩展"
    },
    {
      "code": "H05",
      "stage": "报价与样品",
      "name": "样品申请与审批",
      "role": "外贸公司",
      "type": "模板",
      "input": "客户需求、样品规格与费用承担方",
      "output": "含责任人和费用的待审申请单",
      "check": "核对库存及免样授权",
      "priority": "P1 扩展"
    },
    {
      "code": "H06",
      "stage": "报价与样品",
      "name": "样品寄送登记",
      "role": "一人公司",
      "type": "模板",
      "input": "样品编号、收件授权与运单信息",
      "output": "样品批次和物流对应台账",
      "check": "复核收件信息并限制访问",
      "priority": "P1 扩展"
    },
    {
      "code": "H07",
      "stage": "报价与样品",
      "name": "样品测试反馈",
      "role": "采购商",
      "type": "模板",
      "input": "样品批次、验收指标和测试记录",
      "output": "不符项、复测要求与签认表",
      "check": "买卖双方确认测试版本",
      "priority": "P1 扩展"
    },
    {
      "code": "H08",
      "stage": "报价与样品",
      "name": "样品转订单跟进",
      "role": "工厂",
      "type": "数据连接",
      "input": "签收回执、测试反馈和关联商机",
      "output": "按样品批次分组的跟进任务",
      "check": "复核重复任务和客户停止要求",
      "priority": "P2 接入"
    },
    {
      "code": "I01",
      "stage": "店铺与独立站",
      "name": "平台开店入口索引",
      "role": "电商卖家",
      "type": "导航",
      "input": "目标市场、平台和主体类型",
      "output": "官方入驻入口与资料链接",
      "check": "运营复核域名和更新日期",
      "priority": "P1 扩展"
    },
    {
      "code": "I02",
      "stage": "店铺与独立站",
      "name": "商品上架字段映射",
      "role": "工厂",
      "type": "模板",
      "input": "商品主档、平台字段样表",
      "output": "可导入的商品草表与缺项",
      "check": "逐项核对规格、单位及授权",
      "priority": "P1 扩展"
    },
    {
      "code": "I03",
      "stage": "店铺与独立站",
      "name": "多语言商品页改写",
      "role": "电商卖家",
      "type": "AI助手",
      "input": "已核准卖点、站点和语言",
      "output": "标题、要点与详情页草稿",
      "check": "母语复审并核验宣传依据",
      "priority": "P0 首发"
    },
    {
      "code": "I04",
      "stage": "店铺与独立站",
      "name": "变体与库存映射检查",
      "role": "电商卖家",
      "type": "数据连接",
      "input": "各站商品编码、仓库库存明细",
      "output": "错绑、漏绑和超卖风险表",
      "check": "店铺与仓库只读授权",
      "priority": "P2 接入"
    },
    {
      "code": "I05",
      "stage": "店铺与独立站",
      "name": "独立站结账体检",
      "role": "一人公司",
      "type": "模板",
      "input": "设备、目的国和测试购物车",
      "output": "支付、配送与跳转测试记录",
      "check": "用测试订单验证失败和退款路径",
      "priority": "P1 扩展"
    },
    {
      "code": "I06",
      "stage": "店铺与独立站",
      "name": "多站点价格换算",
      "role": "电商卖家",
      "type": "计算",
      "input": "基准售价、汇率和尾数规则",
      "output": "各站建议标价与取整差额",
      "check": "核准汇率时点，人工决定改价",
      "priority": "P1 扩展"
    },
    {
      "code": "I07",
      "stage": "店铺与独立站",
      "name": "商品页搜索诊断",
      "role": "一人公司",
      "type": "数据连接",
      "input": "站点搜索表现与落地页地址",
      "output": "高曝光低点击页面清单",
      "check": "授权搜索后台并校对统计期",
      "priority": "P2 接入"
    },
    {
      "code": "I08",
      "stage": "店铺与独立站",
      "name": "店铺评价回复草拟",
      "role": "电商卖家",
      "type": "AI助手",
      "input": "匿名评价、订单事实及站点语言",
      "output": "分语种回复草稿与转人工事项",
      "check": "核对平台规则及赔付权限",
      "priority": "P1 扩展"
    },
    {
      "code": "J01",
      "stage": "广告与增长",
      "name": "广告平台与素材规范",
      "role": "一人公司",
      "type": "导航",
      "input": "投放国家、渠道和素材类型",
      "output": "官方广告后台及规范链接",
      "check": "复核官方页面地区与日期",
      "priority": "P1 扩展"
    },
    {
      "code": "J02",
      "stage": "广告与增长",
      "name": "广告追踪链接生成",
      "role": "一人公司",
      "type": "模板",
      "input": "落地页、来源、媒介和活动名",
      "output": "带追踪参数的链接及命名表",
      "check": "测试跳转并排除个人信息",
      "priority": "P1 扩展"
    },
    {
      "code": "J03",
      "stage": "广告与增长",
      "name": "盈亏平衡广告回报率",
      "role": "电商卖家",
      "type": "计算",
      "input": "净销售额、非广告变动成本",
      "output": "保本广告回报率及投放上限",
      "check": "非正贡献额单列为无法保本",
      "priority": "P0 首发"
    },
    {
      "code": "J04",
      "stage": "广告与增长",
      "name": "关键词浪费排查",
      "role": "电商卖家",
      "type": "数据连接",
      "input": "搜索词、匹配方式和转化记录",
      "output": "高花费低转化词与否词候选",
      "check": "核对归因窗口，人工调整投放",
      "priority": "P2 接入"
    },
    {
      "code": "J05",
      "stage": "广告与增长",
      "name": "询盘获客成本对比",
      "role": "外贸公司",
      "type": "计算",
      "input": "各渠道花费和去重有效询盘数",
      "output": "渠道单条有效询盘成本表",
      "check": "统一有效口径，零询盘单列",
      "priority": "P1 扩展"
    },
    {
      "code": "J06",
      "stage": "广告与增长",
      "name": "广告素材对照实验",
      "role": "电商卖家",
      "type": "模板",
      "input": "对照素材、实验变量与观察期",
      "output": "分组计划和结果记录表",
      "check": "样本不足时保留未定结论",
      "priority": "P1 扩展"
    },
    {
      "code": "J07",
      "stage": "广告与增长",
      "name": "达人合作筛选",
      "role": "电商卖家",
      "type": "AI助手",
      "input": "授权受众摘要、内容和报价",
      "output": "匹配理由、疑点与试投提纲",
      "check": "核验流量、内容权利与合作条款",
      "priority": "P1 扩展"
    },
    {
      "code": "J08",
      "stage": "广告与增长",
      "name": "广告至订单归因",
      "role": "管理者",
      "type": "数据连接",
      "input": "活动标识、商机、成交和退款",
      "output": "分渠道净成交与未匹配明细",
      "check": "核对跨设备去重及归因口径",
      "priority": "P2 接入"
    },
    {
      "code": "K01",
      "stage": "合同与合规",
      "name": "目的国监管入口",
      "role": "采购商",
      "type": "导航",
      "input": "原产地、进口目的地和品类",
      "output": "海关与监管部门查询入口",
      "check": "复核主管机构及页面有效期",
      "priority": "P1 扩展"
    },
    {
      "code": "K02",
      "stage": "合同与合规",
      "name": "商品归类资料准备",
      "role": "外贸公司",
      "type": "模板",
      "input": "产品结构、材质、用途和图纸",
      "output": "归类说明草稿和待补资料表",
      "check": "由申报专业人员确认最终归类",
      "priority": "P1 扩展"
    },
    {
      "code": "K03",
      "stage": "合同与合规",
      "name": "认证与标签资料核对",
      "role": "工厂",
      "type": "模板",
      "input": "目的国、型号及适用要求清单",
      "output": "证据索引、缺项与到期提醒",
      "check": "专业人员确认范围及版本",
      "priority": "P1 扩展"
    },
    {
      "code": "K04",
      "stage": "合同与合规",
      "name": "双语合同差异复核",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "两版脱敏合同及约定术语",
      "output": "逐条差异、原文页码及疑点",
      "check": "由法务审阅后决定如何修订",
      "priority": "P1 扩展"
    },
    {
      "code": "K05",
      "stage": "合同与合规",
      "name": "商标与专利检索入口",
      "role": "一人公司",
      "type": "导航",
      "input": "目标地区、标识和商品类别",
      "output": "官方检索入口及检索记录表",
      "check": "检索结果交专业人员评估",
      "priority": "P1 扩展"
    },
    {
      "code": "K06",
      "stage": "合同与合规",
      "name": "交易限制名单核对",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "交易主体、目的地和清单版本",
      "output": "疑似匹配项与来源日期",
      "check": "数据授权，疑似项转合规复核",
      "priority": "P2 接入"
    },
    {
      "code": "K07",
      "stage": "合同与合规",
      "name": "合同交付义务提取",
      "role": "工厂",
      "type": "AI助手",
      "input": "获准使用的合同与变更附件",
      "output": "交付节点草表及条款出处",
      "check": "业务与法务共同确认有效版本",
      "priority": "P1 扩展"
    },
    {
      "code": "K08",
      "stage": "合同与合规",
      "name": "素材使用授权台账",
      "role": "电商卖家",
      "type": "模板",
      "input": "授权书、素材、区域和期限",
      "output": "可用范围记录与到期清单",
      "check": "负责人核对渠道与二次使用权",
      "priority": "P1 扩展"
    },
    {
      "code": "L01",
      "stage": "订单与单证",
      "name": "订单与报价差异比对",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "采购单及已确认报价版本",
      "output": "型号、数量、单价与交期差异",
      "check": "业务核实变更并重新报批",
      "priority": "P1 扩展"
    },
    {
      "code": "L02",
      "stage": "订单与单证",
      "name": "产能与交期确认单",
      "role": "工厂",
      "type": "模板",
      "input": "订单行、物料缺口和排产窗口",
      "output": "分批交付计划与待确认项",
      "check": "工厂负责人签认后方可承诺",
      "priority": "P1 扩展"
    },
    {
      "code": "L03",
      "stage": "订单与单证",
      "name": "批次质检追踪",
      "role": "工厂",
      "type": "数据连接",
      "input": "订单批次、检验报告和返工记录",
      "output": "待检、不合格与复检批次表",
      "check": "质量负责人确认，不自动放行",
      "priority": "P2 接入"
    },
    {
      "code": "L04",
      "stage": "订单与单证",
      "name": "商业发票草拟",
      "role": "外贸公司",
      "type": "模板",
      "input": "交易双方、币种和订单明细",
      "output": "商业发票草稿及合计行",
      "check": "核对买卖双方及合同版本",
      "priority": "P1 扩展"
    },
    {
      "code": "L05",
      "stage": "订单与单证",
      "name": "装箱单生成",
      "role": "工厂",
      "type": "计算",
      "input": "箱号、规格、件数和毛净重",
      "output": "分箱清单与重量体积汇总",
      "check": "核实实装数据及计量单位",
      "priority": "P1 扩展"
    },
    {
      "code": "L06",
      "stage": "订单与单证",
      "name": "单证一致性检查",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "订单、发票、装箱单和提单草稿",
      "output": "跨单字段差异与页码定位",
      "check": "单证员确认更正，缺件标待补",
      "priority": "P1 扩展"
    },
    {
      "code": "L07",
      "stage": "订单与单证",
      "name": "进口报关资料交接",
      "role": "采购商",
      "type": "模板",
      "input": "进口批次、单证及代理要求",
      "output": "版本清单、缺件与签收记录",
      "check": "授权代理核验后办理申报",
      "priority": "P1 扩展"
    },
    {
      "code": "L08",
      "stage": "订单与单证",
      "name": "订单变更影响分析",
      "role": "管理者",
      "type": "数据连接",
      "input": "订单旧版、修改项和履约节点",
      "output": "受影响批次、费用和待办事项",
      "check": "核实客户证据并保留审批历史",
      "priority": "P2 接入"
    },
    {
      "code": "M01",
      "stage": "物流与海外仓",
      "name": "体积重与计费重",
      "role": "一人公司",
      "type": "计算",
      "input": "外箱尺寸、实重和渠道计费规则",
      "output": "分件体积重及计费重明细",
      "check": "确认单位、除数和进位规则",
      "priority": "P0 首发"
    },
    {
      "code": "M02",
      "stage": "物流与海外仓",
      "name": "多渠道运费比选",
      "role": "外贸公司",
      "type": "计算",
      "input": "线路报价、附加费和交付窗口",
      "output": "同币种费用比较与遗漏项",
      "check": "核实有效期及目的港费用",
      "priority": "P1 扩展"
    },
    {
      "code": "M03",
      "stage": "物流与海外仓",
      "name": "订舱与截单倒排",
      "role": "服务商",
      "type": "模板",
      "input": "船期、截单、进仓和报关时点",
      "output": "按当地时区排列的交接任务",
      "check": "以承运人最终通知复核",
      "priority": "P1 扩展"
    },
    {
      "code": "M04",
      "stage": "物流与海外仓",
      "name": "货运轨迹与延误提醒",
      "role": "服务商",
      "type": "数据连接",
      "input": "授权运单号、运输节点和预计时间",
      "output": "延误清单与最近轨迹证据",
      "check": "标明更新时点和查询失败状态",
      "priority": "P2 接入"
    },
    {
      "code": "M05",
      "stage": "物流与海外仓",
      "name": "海外仓报价拆分",
      "role": "电商卖家",
      "type": "计算",
      "input": "入出库量、库龄、计价表和退件率",
      "output": "单件仓配成本与分项对照表",
      "check": "核实最低收费及计费周期",
      "priority": "P1 扩展"
    },
    {
      "code": "M06",
      "stage": "物流与海外仓",
      "name": "海外仓补货量试算",
      "role": "电商卖家",
      "type": "计算",
      "input": "日销量、补货周期、可用库存及在途量",
      "output": "建议补货量与现货可售天数",
      "check": "复核旺季、安全库存和到货时间",
      "priority": "P1 扩展"
    },
    {
      "code": "M07",
      "stage": "物流与海外仓",
      "name": "库存账实差异排查",
      "role": "服务商",
      "type": "数据连接",
      "input": "仓库台账、盘点记录与货主批次",
      "output": "按货主和批次列示差异数量",
      "check": "仓管复核后再申请调账",
      "priority": "P2 接入"
    },
    {
      "code": "M08",
      "stage": "物流与海外仓",
      "name": "签收与货损取证",
      "role": "采购商",
      "type": "模板",
      "input": "运单、签收凭证、照片和实收量",
      "output": "短少破损明细及索赔材料索引",
      "check": "核实签收主体、时点与照片授权",
      "priority": "P1 扩展"
    },
    {
      "code": "N01",
      "stage": "收付与利润",
      "name": "进口落地成本试算",
      "role": "采购商",
      "type": "计算",
      "input": "货值、运保费、税费和到仓杂费",
      "output": "分摊后的单件落地成本表",
      "check": "核实税费依据与重复计费项",
      "priority": "P0 首发"
    },
    {
      "code": "N02",
      "stage": "收付与利润",
      "name": "收款渠道净到账比较",
      "role": "一人公司",
      "type": "计算",
      "input": "收款额、汇率和各渠道费用表",
      "output": "统一币种到账净额与费用差额",
      "check": "核准适用费率及中间行扣费",
      "priority": "P1 扩展"
    },
    {
      "code": "N03",
      "stage": "收付与利润",
      "name": "汇率敏感性测试",
      "role": "外贸公司",
      "type": "计算",
      "input": "未结外币金额与自设汇率区间",
      "output": "各汇率情景下的本币差额",
      "check": "核对敞口方向和结算币种",
      "priority": "P1 扩展"
    },
    {
      "code": "N04",
      "stage": "收付与利润",
      "name": "应收账龄与催收日历",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "合同到期日、应收额与到账记录",
      "output": "逾期分组及待联系事项",
      "check": "财务复核争议款后人工联系",
      "priority": "P2 接入"
    },
    {
      "code": "N05",
      "stage": "收付与利润",
      "name": "平台结算核对",
      "role": "电商卖家",
      "type": "数据连接",
      "input": "订单、退款、平台账单与入账流水",
      "output": "少付、重复扣费及未匹配明细",
      "check": "按结算周期核实跨期与汇差",
      "priority": "P2 接入"
    },
    {
      "code": "N06",
      "stage": "收付与利润",
      "name": "订单贡献利润复盘",
      "role": "管理者",
      "type": "计算",
      "input": "净收入、采购、履约及其他变动成本",
      "output": "订单贡献利润与预算差异明细",
      "check": "财务确认分摊口径与未结项目",
      "priority": "P1 扩展"
    },
    {
      "code": "N07",
      "stage": "收付与利润",
      "name": "信用证单据预检",
      "role": "外贸公司",
      "type": "AI助手",
      "input": "信用证、修改件与拟交单文件",
      "output": "疑似不符点和对应条款索引",
      "check": "交单人员及银行复核",
      "priority": "P1 扩展"
    },
    {
      "code": "N08",
      "stage": "收付与利润",
      "name": "付款资料复核单",
      "role": "采购商",
      "type": "模板",
      "input": "合同、收款主体、变更和验收凭证",
      "output": "付款依据清单与异常待核项",
      "check": "独立核实账户变更并走付款审批",
      "priority": "P1 扩展"
    },
    {
      "code": "O01",
      "stage": "售后与复购",
      "name": "多语种售后分诊",
      "role": "服务商",
      "type": "AI助手",
      "input": "脱敏反馈、型号、批次与故障描述",
      "output": "故障分类、缺失证据与派工草稿",
      "check": "风险不明或高风险转授权专家",
      "priority": "P1 扩展"
    },
    {
      "code": "O02",
      "stage": "售后与复购",
      "name": "保修资格材料核验",
      "role": "工厂",
      "type": "数据连接",
      "input": "序列号、签收日和适用保修版本",
      "output": "购买与保修记录及疑点清单",
      "check": "售后专员判定保修责任",
      "priority": "P2 接入"
    },
    {
      "code": "O03",
      "stage": "售后与复购",
      "name": "备件适配查询",
      "role": "工厂",
      "type": "数据连接",
      "input": "设备型号、版本和备件目录",
      "output": "候选备件编码与适配依据",
      "check": "技术人员复核版本与替代关系",
      "priority": "P2 接入"
    },
    {
      "code": "O04",
      "stage": "售后与复购",
      "name": "退货换货跟踪单",
      "role": "电商卖家",
      "type": "模板",
      "input": "原订单、退货原因及逆向物流",
      "output": "退件、入库、检验与退款节点表",
      "check": "退款或换货须授权人员确认",
      "priority": "P1 扩展"
    },
    {
      "code": "O05",
      "stage": "售后与复购",
      "name": "客诉回复起草",
      "role": "一人公司",
      "type": "AI助手",
      "input": "脱敏客诉、核准政策和处理进度",
      "output": "双语回复草稿及待核实事实",
      "check": "人工核准赔付和时间承诺",
      "priority": "P1 扩展"
    },
    {
      "code": "O06",
      "stage": "售后与复购",
      "name": "批次质量问题聚类",
      "role": "工厂",
      "type": "AI助手",
      "input": "批次、缺陷记录和售后工单",
      "output": "重复问题分组及关联工单号",
      "check": "质量工程师验证根因",
      "priority": "P1 扩展"
    },
    {
      "code": "O07",
      "stage": "售后与复购",
      "name": "消耗件复购提醒",
      "role": "外贸公司",
      "type": "数据连接",
      "input": "历史订单、使用周期及触达偏好",
      "output": "预计补购窗口和跟进候选表",
      "check": "核对退订与联系权限再触达",
      "priority": "P2 接入"
    },
    {
      "code": "O08",
      "stage": "售后与复购",
      "name": "维修服务验收单",
      "role": "服务商",
      "type": "模板",
      "input": "工单、维修记录和客户回访意见",
      "output": "签收证据、遗留事项与复访安排",
      "check": "技术与客户确认后再关单",
      "priority": "P1 扩展"
    },
    {
      "code": "P01",
      "stage": "团队与经营",
      "name": "跨时区会议换算",
      "role": "外贸公司",
      "type": "计算",
      "input": "参加城市、日期与工作时间段",
      "output": "各地对应时刻与重叠窗口",
      "check": "核实城市时区和夏令时切换",
      "priority": "P1 扩展"
    },
    {
      "code": "P02",
      "stage": "团队与经营",
      "name": "会议纪要转待办",
      "role": "管理者",
      "type": "AI助手",
      "input": "已授权纪要、项目和成员范围",
      "output": "任务草稿、责任人及原文出处",
      "check": "成员确认后分派，禁止默认外发",
      "priority": "P1 扩展"
    },
    {
      "code": "P03",
      "stage": "团队与经营",
      "name": "商机漏斗复盘",
      "role": "管理者",
      "type": "数据连接",
      "input": "商机阶段日志、渠道和统计周期",
      "output": "转化率、停滞天数与流失清单",
      "check": "统一阶段口径并去除重复商机",
      "priority": "P2 接入"
    },
    {
      "code": "P04",
      "stage": "团队与经营",
      "name": "岗位交接检查单",
      "role": "管理者",
      "type": "模板",
      "input": "岗位、在办业务和授权范围",
      "output": "交接清单、接收记录与撤权待办",
      "check": "交接双方签认并核验权限回收",
      "priority": "P1 扩展"
    },
    {
      "code": "P05",
      "stage": "团队与经营",
      "name": "多项目工时估算",
      "role": "一人公司",
      "type": "计算",
      "input": "任务工时、截止日和可用时段",
      "output": "每日负荷及超时冲突清单",
      "check": "预留返工时间并手动确认排期",
      "priority": "P1 扩展"
    },
    {
      "code": "P06",
      "stage": "团队与经营",
      "name": "岗位培训与授权核对",
      "role": "服务商",
      "type": "数据连接",
      "input": "人员角色、培训记录与授权范围",
      "output": "课程缺口及授权到期名单",
      "check": "培训通过后仍需独立授权",
      "priority": "P2 接入"
    },
    {
      "code": "P07",
      "stage": "团队与经营",
      "name": "经营周报草拟",
      "role": "管理者",
      "type": "AI助手",
      "input": "获准指标、对比期间与异常记录",
      "output": "带来源的变化摘要与待核原因",
      "check": "负责人核准数据及因果解释",
      "priority": "P1 扩展"
    },
    {
      "code": "P08",
      "stage": "团队与经营",
      "name": "外部协作权限复查",
      "role": "管理者",
      "type": "数据连接",
      "input": "项目成员、授权明细和合作到期日",
      "output": "到期权限、越界项与复查记录",
      "check": "管理员确认撤权并验证同步结果",
      "priority": "P2 接入"
    }
  ];

  window.EZ_CATALOG = { categories: CATEGORIES, items: ITEMS, navs: NAVS, contents: CONTENTS, courses: COURSES, toolbox: TOOLBOX };
})();
