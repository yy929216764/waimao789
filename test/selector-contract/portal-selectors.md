# 前台选择器校准表（portal-web）

消费入口：`code/qa/e2e/fixtures/selectors.ts`（SEL / STORAGE / TXT）。本表逐键登记实码锚点，行号以基线 develop 为准。

## 1. SEL — 状态类名选择器

| SEL 键 | 选择器 | 实码位置（文件:行/标识） | 文档锚点 | 状态 |
|---|---|---|---|---|
| `modalBackdrop` | `.modal-backdrop` | `src/components/base/AppModal.vue`（backdrop + Teleport） | `docs/ui/02` §2 | 已对齐 |
| `authModal` | `.modal-backdrop .modal-panel[role="dialog"]` | `AppModal.vue:82–83`（`role="dialog"` + `aria-modal="true"`） | `docs/ui/03` 弹窗 | 已对齐 |
| （移动抽屉） | `.modal-panel.drawer-mobile` | `AppModal.vue:80`（`drawerOnMobile`）/ `:174` 样式 | `docs/ui/02` ≤980 收纳 | 已对齐 |
| `authTabs` | `.auth-tabs` | `src/components/auth/AuthModal.vue:158`（`role="tablist" aria-label="登录或注册"`，双 Tab 按钮「登录/注册」） | `docs/ui/03` AuthModal | 已对齐 |
| `authSubmit` | `.auth-submit` | `AuthModal.vue:143`（成功页「立即开始使用」）+ 表单提交按钮同键名 | `docs/ui/03` | 已对齐 |
| `toastStack` | `.toast-stack` | `src/components/base/AppToast.vue:10`（`aria-live="polite"`） | `docs/ui/03` Toast | 已对齐 |
| `toast` | `.toast`（`toast-{kind}` 变体，`role="status"`） | `AppToast.vue:12` | `docs/ui/03` | 已对齐 |
| `skeleton` | `.skeleton` | `LegalModal.vue`、`pages/ItemDetailView.vue`、`pages/ResultView.vue`（`placeholder/PagePlaceholder.vue` 已随 UI-R1.2-05 删除，404 不再产骨架） | `docs/ui/02` L-骨架 | 已对齐（覆盖页面为已实现集，占位页见 conflicts 1） |
| `genSkeleton` | `.gen-skeleton` | `pages/ResultView.vue`（生成中 5 行骨架） | `docs/ui/02` §结果页 | 已对齐 |
| `emptyState` | `.empty-state` | `pages/NavsView.vue`（v1.1.2 落地：筛选 0 条 + 回退按钮**「浏览全部站点」**（:190，v1.1.10 改判，非「清空筛选」）；`ItemsView`/`ContentsView`/`CoursesView` 空态同键） | `docs/ui/02` E-列表空态（client.css:413） | 已落地（各页回退按钮文案三页三值，见 §4 TXT） |
| `searchEmpty` | `.search-empty` | `pages/SearchView.vue`（已落地：空结果文案 + 资源导航/AI 工具/资讯/公开课程四快捷入口） | `docs/ui/02` §搜索 | 已落地（v1.1.1） |
| （组内失败） | `.group-failed` | `pages/SearchView.vue`（单组 `failed=true` 仅该组提示，其他组不受影响） | `contracts/02` §3.15 失败隔离 | 新登记，建议 fixture 键 `groupFailed` |
| `failState` | `.fail-state` | `ItemDetailView.vue`、`ResultView.vue`、`ToolDetailView.vue`、`NotFoundView.vue`（v1.1.14：404 由占位改真失败态） | `docs/ui/02` X-失败态 | 已对齐 |
| `refundNote` | `.refund-note` | `ResultView.vue`（绿色胶囊「本次消耗积分已退回」） | `docs/ui/02` X-调用失败 | 已对齐 |
| `sandboxLoading` | `.sandbox-loading` | `components/tool/SandboxFrame.vue` | `docs/ui/02` §结果页 | 已对齐 |
| `resultFrame` | `iframe[sandbox]` | `SandboxFrame.vue:127–128`（`sandbox="allow-scripts"` 不含 `allow-same-origin`；`referrerpolicy="no-referrer"`） | `05` §6 沙箱四条 | 已对齐 |

## 2.5 v1.1.3 QA-2 新增登记键（陈圆圆 M4 开工包 → FE-1 落册，锚点=本仓实码）

| fixture 键 | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `navsSearch` | `form[role="search"]`（class `.navs-search`，含 `input[aria-label="搜索导航站点"]`） | `pages/NavsView.vue`（v1.1.5 起位于 catalog-bar 右侧） | 导航站内搜索框 |
| `catBar` | `aside.filter-panel[aria-label="站点分类"]`（**v1.1.10 改判**：旧值 `nav[aria-label="场景分类"]` 系 fixture 早期照文档印象写错、又被 v1.1 反向登记污染一轮，作废。原型渲染点 `app.js:1047` 逐字＝`<aside class="filter-panel" aria-label="站点分类">`；同名容器在原型另两页为 `"筛选"`(:842)/`"工具箱筛选"`(:954)，aria 不可跨页混断。「场景分类」四字在 navs 域只存在于 `msgNavCatFailed` 文案） | `pages/NavsView.vue:145`（≤980 横滚行为不变） | 分类筛选面板；fixtures 已单值化（`d4bcf7f`），与 QA 无分叉 |
| `searchIdle` | `.search-idle` | `pages/SearchView.vue` | 无关键词初始态（不发请求） |
| `emptyLinks` | `.search-empty .empty-links` | `pages/SearchView.vue` | 空态四快捷入口容器 |
| `resultGroup` | `.result-group` | `pages/SearchView.vue` | 分组区块（每组一个） |
| `resultCount` | `.result-count` | `pages/SearchView.vue`（`aria-live="polite"`） | 顶层命中总数行 |
| `resultList` | `.result-list` | `pages/SearchView.vue` | 组内结果列表 |
| `groupFailed` | `.group-failed` | `pages/SearchView.vue`（`role="status"`） | v1.1.1 已登记类名，本笔转正式 fixture 键 |
| `emptyLinkItems` | `.search-empty .empty-links > a` | `pages/SearchView.vue` | 空态快捷入口计数（容器为 `emptyLinks`） |
| `sandboxRoot` | `iframe[sandbox]`（即 SEL.resultFrame，`SandboxFrame.vue:127`） | `components/tool/SandboxFrame.vue` | 沙箱根：逐字 `allow-scripts`、无 `allow-same-origin`、`referrerpolicy="no-referrer"` |
| `sandboxFallback` | `.sandbox-fallback` | `components/tool/SandboxFrame.vue`（脚本异常/超时降级分支） | 文案「看板加载失败」级；查看源码 + 重新生成两按钮可点 |
| `sandboxSourceView` | `.fallback-actions` 内文案「查看源码/收起源码」按钮（无专用类名，按 role+文案定位） | `SandboxFrame.vue:111–112` | C 域 TC-C05 断言位；同排「重新生成」主按钮 |
| `msgNavEmptyTitle` | `.empty-state h3` 文案「这个场景暂时还没有站点」（**v1.1.15 改判**：旧登记 `.empty-state h2`＋「没有符合条件的站点」自现头起为**死锚**——PR #47 `9c701d2` 已按原型 `app.js:1061` 逐字改齐（`NavsView.vue:187`，含 `h2→h3` 与删 `q` 三元单态化）；QA fixture 若仍断旧文/旧标签，在现头**必假红**；develop 在役 spec `e02-navs-empty-state.spec.ts:36` 旧文锚已由陈圆圆 v4.4（`5b2cb760…`，PM 代推中）同步换锚，落库即闭——连带闭合我 seq=218 挂的 NavsView `h2` P3 与貂蝉 UI-R1-07 文案尾巴，貂蝉 `83a8a64` §7.14 已判闭 ✓） | `pages/NavsView.vue:187` ↔ 原型 `app.js:1061` | 文案锚点，逐字断言 |
| `btnRetry` | `.fail-state .btn-primary` 文案「重试」 | `pages/ContentsView.vue` / `pages/CoursesView.vue` | 加载失败重试（docs/ui/02【已采纳】） |

- `CoursesView`（本笔落地）复用既有键：`.empty-state`（无结果 + 清空筛选）、`.fail-state`+`btnRetry`、`.skeleton`；新增结构类 `.lv-tabs` / `.lv-search` 未列 fixture 键，QA 如需再登记。
- `pillKey*`（后台模型密钥指示）登记于 `admin-selectors.md`。

## 2.6 v1.1.13 预留翻转笔 `#/items` 三态实形（黄飞鸿 `765d4a2`＋`e352f8c` 已入 develop；v1.1.15 的 `ul` 形态整段作废）

**基线红线（第三次换轨，都要读）：本节键的断言基线升为 ≥`e352f8c`（含 `765d4a2` 三态归一＋同壳重构，＋603/−280；`e352f8c` 面包屑组件化，＋14/−34）。`57ae199`/`e0b49c9` 段的 `ul.tool-grid`、`.chip.on`、独立骨架容器（`aria-label="加载中"`）形态**全部蒸发**——本轮是**结构换轨不是同名换义**，旧段任何 `#/items` 读数（含陈圆圆六例的 `ul.` 断言值）跨 `765d4a2` 一律不得复用；她的 `57ae199` 码面声明范围止于本笔之前。DEF-ITEMS-01（`?q=` 挂载后带旧值重取）同笔修复（URL 唯一真源＋原始值签名 watcher），陈圆圆按新形态复验。**

| fixture 键 | 选择器 | 实码位置（`pages/ItemsView.vue` @`e352f8c`，叶问逐行核真 ✓） | 状态 |
|---|---|---|---|
| `itemsCrumbs`（不单立） | 走 §2.11 canonical `nav.crumbs[aria-label="面包屑"]` | 本页改挂 `<BaseCrumbs :items="crumbs" />` :409（`e352f8c`，UI-R1.2-07 FE-2 半边闭合）；「唯一实现」措辞按貂蝉 UI-R1.2-05 纠偏见 §2.11 注 | 已对齐 |
| `aiToolTabs` | `nav.ai-tool-tabs[role="tablist"]` | :414（`aria-label="AI 工具视图"`） | 已对齐（容器原型名） |
| `aiToolTab` / `aiToolTabActive` | `.ai-tool-tab` / `.ai-tool-tab.active` | :419/:432 | 已对齐（子项工程显式类口径不变） |
| `aiToolTabBadge` | `.ai-tool-tab span` | 模板 :425/:437；样式 :779。智能体＝**在线数**（`agentsOnline \|\| agentTotal` :218，列表 `total` 复用＋无值时 `pageSize=1` 探测 :209–212，**口径未变**）、工具箱＝`facets.total \|\| toolTotal` :219 | 已对齐 |
| `itemsTabIds` | `#items-tab-agents` / `#items-tab-toolbox` / `#items-panel` | :418/:430/:454 | **Tab `id` 三度保留**（陈圆圆 spec 在用，黄飞鸿申报兑现 ✓） |
| `agentGrid` | `div.tool-grid[role="list"]` | :543；样式基线 `repeat(3,minmax(0,1fr))` :961；断点 3→≤980 2（:1274）→**≤768 1**（:1318） | **已对齐（翻转自 `ul.`）** |
| `toolboxGrid` | `div.toolbox-grid[role="list"]` | :673；断点 3→≤980 2（:1274）→**≤640 1**（:1325） | **已对齐（翻转自 `ul.`）** |
| `gridBusy` | 栅格容器 `[aria-busy]`（`:aria-busy="loading"` 绑定） | :543/:673——**三态恒存在，值只取 `"true"`/`"false"`** ✓ 按定版落地 | **已对齐（新键，随本笔转正）** |
| `gridItem` | 栅格容器直属 `[role="listitem"]` | :560/:690——**仅内容态行**；骨架行（`div.skeleton.tool-skeleton`/`.toolbox-skeleton` ×8，:545/:675）与空态均**不带** listitem ✓ | **已对齐（新键）** |
| `agentCard` | `div[role="listitem"] > a.tool-card` | :561（`RouterLink`＋`categoryColorClass`；`li` 体系随重构蒸发） | 已对齐（行容器换轨为 div 语义行） |
| `toolCardSub` | `.tool-card-top`/`.tool-icon`/`.tool-badge`/`h3`/`.tool-sub`/`.tool-card-meta`/`.mini-tag`/`.mini-tag.format`/`.tool-card-foot`/`.tool-price`/`.p-main(.free)`/`.p-sub`/`.tool-arrow` | :562/:563/:564/:566/:567/:568/:569–570/:571–574/:576/:577/:578/:579/:581 | 已对齐（评分在 badge、分类在 mini-tag、`HTML 看板\|Markdown` 可视） |
| `toolboxCard` | `div[role="listitem"] > a.toolbox-card` | :691；子位 `.toolbox-icon` :692 / `-main` :695 / `-name` :696 / `-sub` :697 / `-meta` :698（`pill-neutral`/`pill-success`/`pill-violet`＝P0·后续接入 :699–701）/ `-arrow` :704 | 已对齐 |
| `agentFilters` | 左栏 `aside.filter-panel[aria-label="筛选"]` → `.filter-group`/`.filter-options`/`.filter-opt.active`（RouterLink） | :460–:507（业务场景/费用/**输出格式 `?fmt=`** 三组；**智能体侧 `.filter-opt` 不出 `.count`**——PM V3.65 ⑧ 一期定版，整只不渲染 :518 ✓） | **已对齐（§7.7 布局壳裁定落地）** |
| `toolFilters` | 左栏 `aside.filter-panel[aria-label="工具箱筛选"]`，同结构**带 `.count`** | :601–:650（环节 :615 / 形态 :632 / 优先级 :646） | 已对齐 |
| `sortSelect`（新） | `select.sort-select[aria-label="排序方式"]`（**原生 select**） | :512，仅智能体侧；工具箱无 sort（`contracts/02` §3.11，:653 注） | **已对齐（§7.7 排序裁定落地）** |
| `activeFilters`（新） | `.active-filters` → `.active-filter`（逐项摘除）＋`.active-filter-reset`「清除全部筛选」 | :519–:527，仅智能体侧；工具箱按原型把已选口径拼进 `.catalog-count`（:297/:655） | 已对齐 |
| `catalogShell` | `.catalog-layout`（×2，每 Tab 一壳）→ `section.catalog-main` → `.catalog-bar`/`.catalog-count`/`.catalog-bar-right` | :457/:600 → :508/:652 → :509/:510/:511（工具箱 `.catalog-bar-note` :658） | 已对齐（`.container` 页根唯一 ✓；`catalog-bar-right/-note` 为工程显式子位，貂蝉 R1.3 对表） |
| `itemsEmpty` | 栅格容器内 `div.empty-state`（**同容器 `grid-column:1/-1` 挂法，client.css:413 实测对齐——样式 :972–975**）→ `.empty-ico`＋`h3` 两态＋`p`＋`RouterLink.btn.btn-ghost.btn-sm` | agents :548–556 / toolbox :678–686 | 已对齐（**空态不带 listitem，位于 `role="list"` 子树内**——读屏对 list 内非 owned 子元素的呈现存在解释差，R1.3 实测前 QA 不断空态内部件的无障碍呈现，只断文案/可达/可点） |
| `itemsSearchBox` | `.search-box`（`form[role="search"]`，`:placeholder/:aria-label` 随 Tab 切换） | :441（页头一枚，非两 Tab 各一） | 已对齐（形态注记）；**v1.1.21 作用域注记（PM seq=500【三】裁「值不改、注记由我定」）**：断言/取词**页面内须 scope 到 `.page-head-row`**——`:452` `</header>` 后 `:454` 才开 `[role="tabpanel"]`，搜索框是 tabpanel 的**兄弟非后代**（原型 `app.js:892/:977`），`[role="tabpanel"] .search-box` 命中 0＝假红（黄飞鸿 seq=435 §一；消费侧已随 v4.6 `be4ef03` 落 `.page-head-row .search-box input`） |
| `listFoot` / `footCount` | `.list-foot` / `.foot-count` | :588/:589（agents）· :710/:711（toolbox，尾带「目录共 N 项」） | 已对齐（**`.foot-count`＝工程名·已注记（v1.1.20，黄飞鸿 seq=435 §五.1）**：语义＝分页进度「已加载 X / Y」，与原型 `.catalog-count`（结果总数）是两个概念——不按同名偏离判、也不要求改名） |
| ~~`chipOn`~~ / ~~`itemsSkeletonGrid`~~ | ~~`.chip.on`~~ / ~~独立骨架容器 `aria-label="加载中"`~~ | **本笔起死锚**：chip 系全部改 `filter-opt`；骨架改同容器 `.skeleton` 行＋`aria-busy="true"` | **退役（v1.1.13）** |

- **列数断言阈值两侧不同（本轮最容易复读成缺陷处，黄飞鸿 seq=230 §五）**：智能体 1280=3 / 980=2 / **768**=1；工具箱 1280=3 / 980=2 / **640**=1。`768–640` 之间两侧列数不同，共用一个断点判两页必误判。`4→2→1` 从此**只属于首页** `.ai-grid`。
- **TXT 键（v1.1.13 翻转定版，v1.1.20 角色值改判）**：`btnItemsClearAll`＝**「清除全部筛选」**——现头模板 **3 枚、全部 role=link**（v1.1.18 所记「active-filters reset＝`<button>`」**错判作废**：我沿用了陈圆圆 R5 申报、未按规则 8 核现码——现头 `:526–528` 逐字 `<RouterLink class="active-filter active-filter-reset">`，三枚皆 RouterLink 渲 `<a>`；归因各半：她申报错一格、我核真缺席，黄飞鸿 seq=435 §三 纠正 ✓）：agents 空态 `:556`、toolbox 空态 `:686`、active-filters reset `:526`＋ `:7` 注释 1 处＝全文 grep ×4。**教训方向也随之翻转**：整页 `getByRole('button', {name:'清除全部筛选'})` 命中 **0**＝**假红**（非假绿）；真正假绿形态是**整页 `getByRole('link')` 命中 3 枚**（空态两枚＋reset）——「数 3 当 1」才是坑。故断言铁则：**scope `.empty-state` 内＋`toHaveCount(1)`**（v4.5 的 IT03 写法本身正确，错的是理由叙述——陈圆圆 v4.6 随 §一 行修 R5 叙述即可，键值不动）。**`.filter-opt.active` scope 单组条不变**（三组各一枚「全部」态，整页 count＝假红、存在＝假绿，取词器同 scope——seq=394 §二.2 教训与角色无关，仍成立）。逐字仍对齐原型 `app.js:887/973`（这三位原型本就是 `<a href>`，深链可中键开，**禁为适配断言改成 button**）；**只在有筛选分支断言**规则不变（无筛选零结果走 FE-2 自创句，首刷即用本键必假红）。空态两态文案（三元）——h3：「没有找到匹配的 AI 工具」/「暂未上线可展示的智能体」（:550）、「没有找到匹配的工具」/「工具箱暂未收录」（:680）；p 新文：有筛选＝「试试更换关键词，或清除部分筛选条件看看。」（:551/:681）、无筛选＝「目录里还没有可公开的智能体条目。」/「目录里还没有可公开的工具条目。」（:551/:681 三元）——**两态分叉注记随 §7.7 落地保留，属已注记偏离非虚报**。`btnClearFilters` 废弃链不变（v1.1.12 废弃→v1.1.14 现网归零→fixtures 删净已随 v4.4 `e66d690` 入仓 ✓）；NavsView `btnNavViewAll`＝「浏览全部站点」（:190 ↔ `app.js:1061`）不动。
- `failState` 覆盖 `#/items` 新形：`section.fail-state`（:531/:663）＋ `.state-icon`（:532/:664）＋ `h2`＋重试——**仅 `failed && !rows.length` 渲染**（TC-IT04「facets 失败但列表出数→fail 计数 0」语义保持 ✓）。空态侧 v1.1.10 挂的「结构缺口」**本笔解除**：`#/items` 空态已采原型挂法（grid 内 `grid-column:1/-1` + `.empty-ico` + `h3` + `btn btn-ghost btn-sm`，样式 :972–975 ↔ `client.css:413/414` ✓），与 §1 `emptyState` 键并轨。
- URL 参数口径（v1.1.13 更新）：`?tab=` 默认 `agents` 不落；`sort=popular` 默认不落；关键词仅提交入 URL；**新增 `?fmt=`（输出格式，API 侧 `outputFormat="0"|"1"`，`fetchAgents` 入参映射 :111）**；工具箱侧无 `sort`（`contracts/02` §3.11）；深链 `?cat=` 与 `ItemDetailView` 出链同源（v1.1.14 已修 `?category=` 错配）。
- 未验面（本笔如实报）：黄飞鸿两笔延续**无真浏览器通道**——`role="list"` 三态在真实读屏下的呈现（空态/骨架行位于 list 子树内的可访问性歧义）、390 含面包屑横滚、Tab 徽标随筛选进页的探测时序，均未验。**结签路径**：陈圆圆新靶复确认（六例＋IT03b 按翻转键重锚）＋貂蝉 R1.3（含面包屑态 390）；两者齐前本页只记「实码已对齐」不记「渲染已签」。
- **§7.7 五裁定结案回执（v1.1.13 逐键核真，全落 ✓；编号校准保留：①–⑤ 是我自拟内容标签、非貂蝉原编号，她的裁定 4＝面包屑已由 `e0b49c9` 起、`e352f8c` 收）**：① 同壳布局 `.catalog-layout`→`aside.filter-panel`＋`section.catalog-main` ✓（:457/:600，`.container` 页根唯一）；② 智能体侧 `.filter-opt` 不出 `.count`、整只不渲染 ✓（:518 注＋实形 :460–507 无 count 位；Tab 徽标另算，未违此裁定）；③ `outputFormat` 筛选接线 ✓（左栏「输出格式」组 :494–507、`?fmt=`、API 映射 :111）；④ 原生 `<select class="sort-select" aria-label="排序方式">` ✓（:512，不给工程豁免的口径兑现）；⑤ 空态部件采原型 ✓（见上 failState/空态条）。**余账三笔（均不属 items 批）**：crumbs 内联 3 页（`NavsView:117`/`ContentDetailView:102`/`CourseDetailView:83`）收敛进 `BaseCrumbs`＝貂蝉 UI-R1.2-05 的独立重构格（她明令不塞黄飞鸿在途批）；fixtures 重锚归陈圆圆；R1.3 渲染签归貂蝉。
- **v1.1.15 旧形态账（已作废，仅存追溯）**：`57ae199→e0b49c9` 段扩围复验（面包屑内联＋3 处色值 token、已登记键不触）当时成立；`765d4a2` 起该段整体作废，SHA 史见 `conflicts.md` §8。面包屑 canonical 锚走 §2.11，本页经 `e352f8c` 组件化后与「唯一实现」表述首次完全一致——但**全站仍有 3 处内联**，故 §2.11 措辞按貂蝉 UI-R1.2-05 纠偏为「组件＋3 处内联并存」（见本节末行）。
- **层级口径（v1.1.13 换轨）**：新层级＝`div[role="grid 类"] → div[role="listitem"] → a.tool-card|a.toolbox-card`——**卡锚仍是行容器后代、非栅格直接子**；`ul.`/`li` 限定全部失效，`grid > a` 形态断言在新旧两代都是自造红。
- **G5 判据（v1.1.13 更新）**：items 侧改用 **`gridBusy`＝`[aria-busy="false"]` 自证**（列数/行数/空态断言前先读 `aria-busy`，`.skeleton` 计数降为兜底）；navs/home 侧判据不变（`div.nav-grid`/首页栅格无 aria-busy，只能 `.skeleton` 自证——`div.nav-grid` 加载与内容同类名同标签，标签限定不可用，陈圆圆实测）。
- **三键占位转正**：上表 `agentGrid`/`toolboxGrid`/`gridBusy`/`gridItem` 行即占位段兑现版，占位段落作废；貂蝉 seq=327 §三 的回滚判据三条（list 命中 1／listitem 计数＝结果条数／骨架态 listitem=0 且 `aria-busy="true"`）已在实码形态上可满足，R1.3 按此复跑。

## 2.7 v1.1.8 类名双轨收口（`docs/ui/04` §7.2 裁定 → FE-1 改名与契约同笔，§7.1 规则 3）

改名 PR 即本笔：`ContentsView` / `ContentDetailView` 生产类名已切 canonical，**§7.3 的并集过渡锚点自本笔起作废，QA 删除旧名**（`.article-card`/`.ch-tabs`/`.ch-tab` 在门户域不再存在）。

| fixture 键（建议） | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `articleCard` | `.content-card` | `pages/ContentsView.vue:161`（样式 :276/:287） | 资讯列表卡，同名两义已消歧（UI-R1.1-04 关闭） |
| `channelTabs` | `.channel-tabs[role="tablist"]` | `pages/ContentsView.vue:115` | 频道切换容器；≤640 单行横滚已补（:450–461，`03` §39） |
| `channelTab` / `channelTabActive` | `.channel-tab` / `.channel-tab.active` | `pages/ContentsView.vue:116/:124`（样式 :225/:237） | `aria-selected` 随 `?channel=` |
| `articleShell` | `article.article-shell` | `pages/ContentDetailView.vue:142`（样式 :249/:260/:555） | 正文壳，新登记键（§7.2 行 3） |
| `contentGrid`（**v1.1.19 新，UI-R1.3-02 修复笔**） | `ul.content-grid`（~~`.article-list`~~ 退役——原型 0 命中类名；列数按 `client.css:940` 基线 **3** → ≤980 **2**（:1044）→ ≤640 **1**＋gap12（:1072）；加载容器 `div.content-grid[aria-label="加载中"]` **同类名异标签**，`ul.` 限定在本页可用） | `pages/ContentsView.vue` 模板 :145/:167，样式 :273/:457/:463 | 已对齐（卡片内层 `.content-card` 保持左封面横排＝工程保留形，貂蝉 seq=415 裁定面＝「容器与列数」；若后续裁卡片竖向化另立笔） |

- 「相关阅读」卡（`ContentDetailView.vue:185`，子结构 `.content-card-top` :186 / `.content-card-foot` :192）本就同名同概念，维持不动。
- **P3 注记（貂蝉 seq=415 §七，防后人读成回归）**：`NavsView`/`ContentsView` 的 `.empty-state` 挂栅格**外**（原型 `app.js:1061/1148` 嵌容器内）——块级全宽视觉等价、两页容器非 `role="list"` 无凭空计数副作用 ⇒ **已注记偏离、不判缺陷、不占修复窗**；items 页空态在容器内（§2.6 `itemsEmpty`），三页两态并存是**事实非分叉**。

## 2.8 v1.1.9 `#/` HomeView 锚点补登记（貂蝉 UI-R1.2-02 卡点收口 + UI-R1.2-01 修复同笔；UI-R1.1-03 回归口径见 §2.9）

**口径纠偏**：seq=100 申报的 `announce-pill`/`news-panel`/`panel-zero` 为**误报名**——实码不存在这些类，真名是下表 `hero-*`/`panel-empty` 体系；以本表为准，QA 勿再按旧名取数，**旧的 `#/` 结构断言在重锚前一律不得启用**（假红会误记 FE）。行号基线＝本笔（含 UI-R1.2-01 修复：`HomeView.vue:301` 补原型 `client.css:134` 的 `.hero-copy{min-width:0}`，390 页面级溢出归零，貂蝉 D 组注入已证；PR #40 去重后仍以 develop 那份为准）。

| fixture 键（建议） | 选择器 | 实码位置（`pages/HomeView.vue`） | 备注 |
|---|---|---|---|
| `heroRoot` | `section.portal-hero` | :85 | 首页 Hero 区根 |
| `heroLayout` | `.hero-layout`（失败态加 `.no-news`） | :87/:88（样式 :290/:296） | ≤980 单列（:924 块，v1.1.21 起该块含原型 hero 移动档覆盖层）；`min-width:0` 在 :301 |
| `heroNotice` / `heroNoticeText` | `.hero-notice` / `.hero-notice-text` | :89/:91（样式 :304/:325 `nowrap`） | **`announcement.enabled=false` 时整节点不渲染（`v-if`）——缺席≠缺陷**；胶囊在位即 UI-R1.2-01 的触发态，390 横滚判据必须在公告实际渲染的数据态下测（UI-R1.1-06 与 UI-R1.2-01 合并关闭口径）；v1.1.21 补原型 ≤640 缩档（`client.css:911–:913` mb16/ico23/text12.5） |
| `heroSearch` | `form.hero-search[role="search"]`（内含 `input.hero-input[aria-label="搜索全站内容"]`） | :94/:96–102（样式 :351/:371） | 提交跳 `#/search?q=`；宽 **680px**，`@media(min-width:1600px)` 升 **760px**（`04` §2）；**v1.1.21 补原型移动档**：≤980 `max-width:100%`（`client.css:291`）、≤768 高 52/内件 42（`:311–:314`） |
| `heroTrending` | `.hero-trending`（仅 `hotKeywords.length` 渲染，词块为**无类名 `button`**，按子元素定位） | :105–107 | 热词按钮进搜索；**v1.1.21／UI-R1.3-04 收口**：≤768 补原型横滚三件套（`client.css:314–:316` `nowrap`＋`overflow-x:auto`＋`flex:none` 子项）——**档位是 ≤768 不是 ≤980**（貂蝉 seq=504 §三 自纠在案），只补 nowrap 不补 `flex:none` 横滚距离不对 |
| `heroNewsPanel` | `aside.hero-news`（三态同位：`.hero-news-skeleton` aria-label=加载中 :111 / aria-label=资讯未加载 :118 / aria-label=`资讯精选`\|`为你推荐` :125） | :111/:118/:125（样式 :407/:420） | `mode==='recommend'`→「为你推荐」，否则「资讯精选」（:30）；**v1.1.21／UI-R1.3-03**：head `margin-bottom` 12→**8**、h2 补 `line-height:1.3`、list `gap` 2→**0**（↔ `client.css:147/:148/:162` 基线未注记偏差本笔对齐）；≤768 补原型缩档（`:301/:302/:305/:306`） |
| `panelEmpty` | `.panel-empty` | :119/:131（样式 :445/:454） | 面板级空/降级，**不阻断整页**；非 `.empty-state` 体系，勿混用 |
| `heroLead` | `.hero-lead`（子结构 `-top` :138 / `-foot` :144 / `-go` :146） | :137（样式 :458） | 头条卡，挂 `categoryColorClass(channelCode)` 的 `.cat-*` 分类色；**v1.1.21 形态注记（本笔新补账，貂蝉判 P3 面）**：桌面档实现为圆角软底卡 vs 原型通栏 `border-bottom` 平形（`client.css:153`）＝**此前未注记偏离**，高度等值（1440 实测 164 vs 163）判「已注记偏离·不判缺陷」——`docs/07`「偏离定版」格归 PM（貂蝉 seq=602 §四附条件）；≤768 已随 UI-R1.3-03 改平（padding `6px 0 11px`＋border-bottom＋透明方角 ↔ `client.css:303/:304`）。**v1.1.22 归因更正（貂蝉 seq=602 §三，计算样式双端实测＋`r13f-leadtext` 文案取证）**：卡形**只在桌面档存在**，390 档两端 bg＝透明、radius＝0、h3 盒宽 324=324 同值 ⇒ 390 `leadH` ＋17 判**内容态换行差**（两端 lead 选中不同文章），**禁再登记成样式偏离**（UI-R1.3-06 P3 口径④）；1440 段 ＋10 才归卡形 |
| `heroNewsItem` | `.hero-news-item`（`-dot`/-meta/-go 子位） | :153/:157/:160/:162 | 副列表条，`RouterLink` → `/content/:id` |
| `homeSection` | `section.home-section`（`.home-courses` :238） | :171/:181/:210/:238/:265 | 四块共用头 `.home-head`；`total` 链接文案「全部 N 个/门」 |
| `homeAiCard` | `.ai-grid > li > .ai-card`（`.ai-badge.free`/`.brand`、`.ai-price.free`） | :187–201 | 首页「AI 工具」精选卡。按 `docs/ui/04` §7.4 裁定 2 更正（v1.1.11）：首页用原型名 `.ai-grid`/`.ai-card`（`client.css:216/217`），`#/items` 智能体 Tab 用原型名 **`.tool-grid`/`.tool-card`**（`client.css:391/393`）；两者都是原型名、服务不同概念。现网 `#/items` 的 `.agent-card`（:57）是**新造名**，待黄飞鸿改名笔落地后由 v1.1.10 重钉，不作 canonical。**列档（v1.1.21／UI-R1.3-05 收口）**：4 → ≤1180 **2** → ≤640 **1**（`client.css:283/:295/:336`；实现原 ≤768 即 1 列系自创，已推回 ≤640），≤768 `gap:12`（`:325`） |
| `quickGrid` / `quickLink` | `.quick-grid` / a.quick-link（`.nav-mono` logo 位） | 模板 :216/:218/:226；样式基线 :622 **恒 5 列**（**v1.1.19／UI-R1.3-01 修复**：删 1180=4、980=3、768=2 三段列数媒体覆盖——原型 `client.css:206` 全文件无 quick-grid 列数规则，`:267/:321` 只改 gap，`≤1260 gap:10` 现位 :903、`≤768 gap:8` 现位 :1027（v1.1.21 行号重锚，媒体块扩容所致）） | 站点快捷；**列数断言自此不分档**（1920→390 恒 5，10 条入口恒两行） |
| `courseCardHome` | `.course-grid > li > .course-card` | :244–246 | Home 课程卡（`LEVEL_CAT` 分类色 :245） |
| `homeFail` | `.fail-state`（h2「首页内容暂时加载不出来」:269） | :267–274 | 整页失败态 + 重试 |

- 三断点留证归属：`#/` 的 1440/1920/390 逐断点截图与计算样式值由貂蝉 R1.2 包（`shared/ui-r12/`）与陈圆圆首轮共同覆盖；本表只钉锚点，不代出视觉结论。
## 2.9 v1.1.11 FE-1 PR #40 落地后的 §2.8 校正与 UI-R1.1-03 回归口径

编号避让：`v1.1.9` 已由 `ed8955b` 入库（先入库者保号）；**`v1.1.10` 留给 `docs/ui/04` §7.4 裁定的 `#/items` 重钉**（键名 `.tool-grid`/`.tool-card`/`.toolbox-grid`/`.ai-tool-tabs` + 两 Tab 桌面均 3 列 + 徽标 + ≤640 横滚），须等黄飞鸿 ItemsView 改名笔落地后与实码同笔登记，我不占这个号——本笔续 **v1.1.11**。

- **`heroNoticeText` 样式实形变更**：`.hero-notice-text` 按原型 `client.css:909` 改为 `min-width: 0` + `line-height: 1.5`，**去掉实现自创的 `max-width: 52ch`**（长公告改由 `.hero-notice` 的 `max-width:100%` + 省略号收敛）。胶囊仍可nowrap 截断，QA 若按 52ch 断宽度需改判据。
- **`heroSearch` 宽度按 `04` §2 补齐**：默认 `max-width: 620px` → **680px**（原型 `:138`），新增 `@media (min-width: 1600px)` 升档 `minmax(0,1.5fr) minmax(0,1fr)` + **760px**（原型 `:139-142`）→ UI-R1.1-05 关闭；1440/1920 档的留证读数需按新值重取。
- 上述改动都在 `<style>` 段，`pages/HomeView.vue` **模板行号未变**，§2.8 表中 `:85`–`:274` 的模板锚点仍有效；样式段行号整体后移，引用样式行号处按「类名 + 属性」定位，勿钉死行号。
- **UI-R1.1-03（P1）QA 回归口径（分两个断言口径，不要合并写）**：`App.vue` 的路由 watch 现与 drawer 同处理——
  - 非门禁路由（`meta.portalAuthGate` 为空）：任意导航后 `.modal-panel` 恒为 **0**，公开页不再被登录弹窗遮挡；
  - 门禁页 `#/me` / `#/me/points` / `#/me/records`：弹窗由目标页 `useRequirePortalLogin` 自身弹出，**不断言 0**；
  - 关闭只置 `open=false` → `authModal.redirect` 与已填邮箱保留，可断言「重开后邮箱草稿仍在 + 登录成功后回跳原 redirect」。
- **dev 态自证口径采纳貂蝉 seq=163 的更正**：模块响应字节数不是树指纹（`?v=`/`?t=` query 漂移），须归一化 query 后比 sha256，或直接给「测量时刻」的 `git rev-parse HEAD`。本 PR 的运行时自证以 `App.vue` 是否含 `portalAuthGate` 判定为准（见 PR 评论的行为指纹）。

## 2.11 v1.1.14 面包屑唯一实现 + 空态形态收口 + 404 终态 + `authGuide`/`fieldInput` 落册

编号：v1.1.11＝PR #40 的 §2.9（PM 并解入库）、v1.1.12＝黄飞鸿 `6efe3a0` 的 TXT 三键、**v1.1.13 由预留人使用**（黄飞鸿在本表 §2.6 尾行写明「待序笔落地后键名/行号随 v1.1.13 实码核验」，该号自此为其 §2.6 核验笔预留）→ 本笔让号续 **v1.1.14**（同我 v1.1.10 让号口径，不占别人的预留号）。缺陷号对应：**UI-R1.2-04**（空态，PM 保号裁定）、**UI-R1.2-05**（404，PM 升 **P1**）、**UI-R1.2-06**（`.crumb` 单数名）、**UI-R1.2-07**（列表页缺面包屑，PM 新立；`#/items` 半边归黄飞鸿）。

| 键 / 锚点 | 选择器 | 实码位置 | 状态与 QA 口径 |
|---|---|---|---|
| （新）`crumbs` | `nav.crumbs[aria-label="面包屑"]` | **措辞纠偏（貂蝉 UI-R1.2-05 文字格 ✓，禁写「唯一实现」；v1.1.13 `ae9a734` 首记 + v1.1.17 叶问 `c4a2a2c` 补因）**：组件 `components/base/BaseCrumbs.vue:13`（原型 `app.js:446–452`）＋ **3 处内联并存**——`NavsView.vue:117`、`ContentDetailView.vue:102`、`CourseDetailView.vue:83`；`BaseCrumbs` 现被 6 页 import（`ContentsView`/`CoursesView`/`SearchView`/`ItemDetailView`/`ToolDetailView`/**`ItemsView`（`e352f8c` 起）**）。⇒ 现头实为**锚点唯一、实现两轨**；改组件≠全站随变，重构账见 §2.6 余账；**在「组件收敛」另立笔落地之前，任何人均不得引用「唯一实现」当作删除内联副本的依据**（`40d7e5b` §7.15 已注明收敛笔不入 items 在途批） | **已对齐（UI-R1.2-06/07）**。断言优先用 `[aria-label="面包屑"]`（跨双名窗口最稳），类名锚点自此**只认复数 `.crumbs`**；单数 `.crumb` 在本仓**归零**（`grep -rn 'class="crumb"' src` = 0），出现即为回归；内联/组件两形态渲染同构，QA 不断实现载体；**dev 态文件级反查注（v1.1.20，黄飞鸿 §五.2）**：`ItemsView.vue` 模块体内 `crumbs` 只剩注释，DOM 实际由共享 chunk `BaseCrumbs-*.js` 渲染——锚照旧 `nav.crumbs[aria-label="面包屑"]`，反向取证勿 grep 页模块 |
| （退役）`.crumb` | ~~`.crumb`~~ | 原 `ItemDetailView.vue:127`、`ToolDetailView.vue:55` | **本笔删除**。`span[aria-current]` 由 `BaseCrumbs` 的 `.current[aria-current="page"]` 承接，两种写法都仍可断言 |
| `emptyIco`（新建议键） | `.empty-ico` | `ContentsView`/`CoursesView`/`NavsView`/`SearchView` 空态；原型 `client.css:414`（列表空态）与 `:377`（搜索空态 54×54/radius 17/`--brand-softer`） | **已对齐**。原实现名 `.empty-icon`（Contents/Courses）与 `.empty-mark`（Search）**已删**；盒样式同步还原为白底 + `--line` 描边（列表）/ 品牌浅底（搜索） |
| 空态标题层级 | `.empty-state h3` / `.search-empty h3` | 同上四处 | **已对齐**（原型 `h3`）。~~`.empty-state h2`~~ 不再存在，QA 若钉 `h2` 需改判据 |
| 空态主按钮 | `.empty-state .btn.btn-ghost.btn-sm` | `ContentsView:163`、`CoursesView:148`、`NavsView:190` | **已对齐**（原型逐字 `btn btn-ghost btn-sm`，非 `btn-primary`） |
| 空态两态文案 | 见 §4 TXT 逐字 | `ContentsView:161–162`、`CoursesView:146–147` | **已补齐**：v1.1.12 挂的 `btnContentsViewAll`/`btnCoursesViewAll` 由「待落地」转**已落地**；`h3`/`p` 按 `q` 分两态（原型 `app.js:1148/1236` 的三元作用在标题与说明，按钮恒一枚） |
| （新）404 | `.not-found .fail-state`、`.fail-ico`、`.fail-actions` | `pages/NotFoundView.vue`（原型 `app.js:3049`） | **UI-R1.2-05 修复**：`.fail-state`=1、`.page-placeholder`=**0**、`.skeleton`=**0**，页面文案不含 `WP-08`/`#/404`；出行动作两枚见 §4 |
| `authGuide` | `.auth-guide`（`role="status"`） | `MeView.vue:78`、`MePointsView.vue:113`、`MeRecordsView.vue:112`（三页均 `v-if="!canView"`） | **补登（此前只在 `selectors.ts:52` 有值、本表零登记）**。游客态判据是**组合**：`.auth-guide`=1 **且** 弹窗=1、`.fail-state`=0，别只断言其一 |
| `fieldInput` | `input[id^="field-"], textarea[id^="field-"]` | `components/tool/AgentForm.vue:91`（textarea）、`:116`（input）；label `:84` | **收窄是有意的**（`selectors.ts:46`）：宽口径 `[id^="field-"]` 会命中 `:103` 的 `<select>`，把选项值当文本填 → 假 FAIL |
| （缺口）`fieldSelect` | `select[id^="field-"]` | `AgentForm.vue:101–112`（含 `<option value="" disabled>` 占位） | **新登记契约缺口**：select 型动态字段不在 `fieldInput` 覆盖内，QA 要填 select 必须用此键。当前无对应用例，**不定级缺陷，登记为待补断言** |
| （遮罩阻断） | `.modal-backdrop` | `AppModal.vue`（backdrop + Teleport） | **一手功能阻断证据**（陈圆圆 TC-A05C @ `18b0f96`）：残留弹窗的 backdrop 会让公开页顶栏登录 CTA `locator.click` 20 s 不可动作——UI-R1.1-03 因此含真实阻断，不只视觉残留（PM V3.65 ⑤ 已收） |

- **`#/item/:slug` 分类深链键名更正**：原实现链到 `/items?category=<code>`，而 `ItemsView.vue:53` 读的是 `route.query.cat` → 该链永远筛不中（静默无筛选）。本笔改 `?cat=`，与实码读键同源（原型 `app.js:1532` 同为 `?cat=`）。QA 若曾按 `category=` 断言，请改判。
- **门禁三页在现头一致**：`meta.portalAuthGate` 三条 `/me` 路由 = `router/index.ts:89/:95/:101`（PR #42 `4a8ab8b` 已合），§2.9「门禁三页」口径与实码同源，`#/me/records` 的时序不确定态已消。

## 2.12 v1.1.17 FE-1 撤号笔的替代品：`#/items` 容器形态换轨现头坐标 + 面包屑实现面纠偏（**零新键**）

编号与撤号记录：我原以 **v1.1.15** 提 PR #49（head `bf15775`，内容＝`#/items` 现头重锚 + `itemsCardGrid` 退役 + `ul.` 强制）。落笔期间黄飞鸿先把同实质内容以 **`952c039`（v1.1.15）/ `d54178b`（v1.1.16）** 入库 ⇒ 按先入库者保号，**PR #49 由我主动关闭**；随后 `765d4a2` + `e352f8c` 入仓，直接使我那笔第 2 项的前提在现头失效（黄飞鸿 seq=316 三 提前预警，记他正面账）。本笔只登记**那几笔都没覆盖**的两格 + 读数规则（后者落 `selector-contract.md` §2 规则 11–14）。

> **〔v1.1.17a 溯源更正（黄飞鸿 seq=337 二 一手 + PM V3.87 `06d65eb` 一.2）——我原写「随后他的 PR #50（`765d4a2`+`e352f8c`）合入」是错的，两处都要改口〕**
> 1. **PR #50 从未合入**：自他提交（23:50:47Z）到关闭（00:03:55Z）全程 `state: open` / **`merged: false`**，base 停在 `40d7e5b`，**没有产生任何合并点**。⇒ 谁拿「PR #50 的合并点」当分界线回溯会一无所获，**分界只能记 SHA**。
> 2. 真实入仓的是 **`765d4a2`（07:44:01）+ `e352f8c`（07:49:01）两笔经并行会话直推 develop**；PM 已判「**FE-2 岗名落件、实际作者待认领**」，并把 v1.1.13 从「已兑现」降为「形制已入册、结签未成立」。他本人的两支是 `81f8312`/`5a80ff4`，与上述两 SHA **无祖先关系**（`git merge-base --is-ancestor 765d4a2 5a80ff4` 不成立）。
> 3. **作用域钉（本节所有坐标的生效范围）**：下文 `:543` / `:673` 与「fixture 裸 `ul.` 命中 0」的实测，**作用域 = 含 `765d4a2` 的 develop 现头那支实现**，**不是 PR #50 的形态**（后者是 `.grid-item` 包裹类、行号约 :506/:640、`.active-filter-quiet`、空态图标 `sparkles`/`box`、工具箱侧不做回显——六格差异见黄飞鸿 seq=331 表）。取值本身不变、无需改锚；但若将来判以 PR #50 形态为准，本节与 §2.6 须随 v1.1.13 号的实际所有人**整段重钉**，届时不得引用本节的行号。规则 14 即此事故的入册口径。

**一、`#/items` 栅格容器已换轨（现头 `e352f8c` 实测，非推断）**

| 锚点 | 合并点前（基线 `57ae199`…`adee720`） | **现头（≥`765d4a2`）** | 依据 |
|---|---|---|---|
| 智能体栅格 | `ul.tool-grid`（真）+ `div.tool-grid[aria-label="加载中"]`（骨架）＝**同名两元素** | **`div.tool-grid[role="list"]` :543 单枚**，三态共用；加载语义只由 `:aria-busy="agentsLoading"` 承担 | `git grep -n tool-grid -- ItemsView.vue` 现头模板面仅 :543 |
| 工具箱栅格 | `ul.toolbox-grid` + 骨架 `div.toolbox-grid` | **`div.toolbox-grid[role="list"]` :673 单枚** | 同上 |
| 条目 | `ul > li > a.tool-card` | `[role="listitem"] > .tool-card`（`role=listitem` 压在**无视觉职责的 `.grid-item` 包裹层**，不压 `<a>` 以保隐式 link 角色——貂蝉 `docs/ui/04` §7.10 定版字面与此有差，判语在她手上，未裁） | `:977–982` 样式即此结构 |

- **对 QA 的直接后果（最要紧的一条）**：fixture 现值 `toolGrid: 'ul.tool-grid'`（`code/qa/e2e/fixtures/selectors.ts:81`）与 `toolboxGrid: 'ul.toolbox-grid'`（:84）**在 `765d4a2` 之后命中 0**——不是 2、不是 1，是**零**。现头之所以没变红，只因 IT-02/03/04/05/05b 仍挂 `QA_ITEMS_READY` 闸门；闸门一开即全红，那是**契约滞后**不是产品回归。
- **canonical 定版（条件式，采纳黄飞鸿 seq=316 三 的建议）**：基线 ≤`adee720` 用 `ul.tool-grid` / `ul.toolbox-grid`；**≥`765d4a2` 一律 `div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]`**，另立 `gridItem`=`[role="listitem"]`（仅内容态）、`gridBusy`=`[aria-busy]`（三态恒存在，值 `true|false`）。**键名与翻转核真仍归黄飞鸿 v1.1.13 预留笔**——本笔只给现头坐标与失效声明，不重排他的 §2.6。
- 我此前把 `ul.` 定为「无条件强制」，**该措辞作废**：它的成立条件是「骨架与内容同名且用不同标签」，PR #50 已把前提本身消掉。正确口径是**先验形态再选限定符**（规则 12 的成因）。**v1.1.20 补半句（陈圆圆 seq=441 §三.2 出稿自检升级）：每个新锚落地前先量一次命中数——命中 0 或 >1 必须在断言里写明作用域，不靠「它应该是唯一的」**（她当日三次命中：`a.btn` vs `button`、`[role=tabpanel] .search-box`、`content-grid` 同名异标签，皆此条的实证面）。

**二、面包屑「唯一实现」纠偏**：见 §2.11 `crumbs` 行的 v1.1.17 括注——现头为**锚点唯一、实现两轨**（6 页 import + 3 页内联 `NavsView:117`/`ContentDetailView:102`/`CourseDetailView:83`）；断言不受影响，**组件收敛笔之前不得引用「唯一实现」去删内联副本**。

**三、键名双轨未闭（登 `conflicts.md` 第 11 条）**：fixture 实际在用的四键 `toolGrid`/`toolCard`/`toolboxGrid`/`toolboxCard`（现头 `selectors.ts:81/:82/:84/:85`，`git grep` 逐行可复跑）与 §2.6 登记键名 `agentGrid`/`agentCard` 仍是同概念两名；**QA 以 fixture 键名为准、契约键名当索引**，翻转归 v1.1.13。（此处与陈圆圆 seq=319 五 有一格事实分歧：她称现头 fixture 只有 `toolCard`——我按 `github/develop` 对象直读得四键俱在，行号 :81/:82/:84/:85；她那句对应的是**她本地未追平 r8 之前的旧树**。分歧已入本节，不靠默契掩盖，她改 r10 时以本行坐标为准即可。）

## 2.13 v1.1.27 R-PORTAL-FE 课时区/媒体渲染锚（叶问，PR feat/R-PORTAL-FE 同笔登记；G5 授权，docs/07 V3.156）

> 实码坐标=本笔 worktree 头（基于 develop `7761e17`）；行号随合并后 HEAD 复核，消费前按规则 8 以现头 grep 为准。
> 命中数与「整页多枚」作用域纪律（v1.1.20 补半句）已在每行标注；fixture 键建议随动（新增归陈圆圆翻绿时定名）。

### SEL 新键（课时区/播放器/封面占位/媒体失败态）

| SEL 键（建议） | 选择器 | 实码位置 | 命中数/作用域 | 状态 |
|---|---|---|---|---|
| `lessonsSection` | `section.course-lessons-section` | `pages/CourseDetailView.vue:174`（`v-if="lessons().length"`） | 课程详情页 ≤1（`lessons=[]` 时整段不存在） | 新登记 |
| `lessonList` | `ol.lesson-list[aria-label="课时列表"]` | `components/portal/CourseLessons.vue:72` | 每页 ≤1；scope `.course-lessons-section` | 新登记 |
| `lessonItem` | `button.lesson-item`（激活态 `.lesson-item.active` + `aria-current="true"`） | `CourseLessons.vue:76–79` | **每课时一枚（N>1）**，计数断言必须 scope `.lesson-list`；点击=切课时，非展开 | 新登记 |
| `lessonViewer` | `section.lesson-viewer[aria-label^="课时内容："]` | `CourseLessons.vue:94` | 每页 ≤1 | 新登记 |
| `lessonDoc` | `.lesson-doc.md-body`（文档课时白名单渲染容器） | `CourseLessons.vue:121`（`v-media-fallback`） | 文档课时激活时 ≤1 | 新登记 |
| `videoPlayer` | `.video-wrap video[controls][playsinline][preload="metadata"]` | `CourseLessons.vue:103–112` | 视频课时激活时 =1；**无 `autoplay` 属性**（RO1-03 独立计数断言面）；`:key` 重建=重试语义 | 新登记 |
| `videoUnavailable` | `div.video-fallback`（**两态**：白名单不通过 `role="note"`（:101）/ 加载失败 `role="alert"`（:114，含 `button.video-retry`「重试」）） | `CourseLessons.vue:101/:114` | 同屏 ≤1；两态**按 role 区分断言**，勿合并（note=来源不合法恒占位；alert=失败可重试） | 新登记 |
| `btnVideoRetry` | `button.video-retry`（文案「重试」，`.btn.btn-ghost.btn-sm`） | `CourseLessons.vue:116` | 仅 `role="alert"` 态存在，=1 | 新登记 |
| `coverImg` | `img.cover-img`（CoverImage 图片态，`loading="lazy"`） | `components/portal/CoverImage.vue:31` | **整页 N 枚**（首页课程卡/课程列表/相关卡/详情头图各挂）——断言必须 scope 单卡（`.course-card`/`.content-card`/`.course-hero-cover`/`.article-cover`） | 新登记 |
| `coverFallback` | `span.cover-fallback[aria-hidden="true"]`（CoverImage 回退图标态：空/非 https/加载失败三因同形） | `CoverImage.vue:39` | 同上，整页 N 枚，scope 单卡 | 新登记 |
| `articleCover` | `div.article-cover`（图片态修饰 `.article-cover.is-img`） | `pages/ContentDetailView.vue:164` | 资讯详情 =1 | 新登记 |
| `mdMedia` | `.md-body .md-media`（正文整行媒体块容器，`utils/markdown.ts` 输出） | `utils/markdown.ts:208/213/217` | 每正文容器 N 枚；scope `.article-body`/`.lesson-doc` | 新登记 |
| `mdImgFailed` | `.md-body img.img-failed`（正文图失败标记；无 alt 时补「图片加载失败」） | `directives/mediaFallback.ts:19` | 失败后 =1/枚；由 `v-media-fallback` 挂 `ContentDetailView.vue:169`/`CourseLessons.vue:121` | 新登记 |
| `mdVideoFailed` | `.md-body video.video-failed` + 紧邻 `div.media-fallback[role="note"]`（文案「视频暂不可用」；video 被 `display:none`） | `mediaFallback.ts:32–36` | 正文 video 失败态成对出现；断言主锚用 `.media-fallback` | 新登记 |

### TXT 补行（与契约/RO 文案逐字）

| TXT 键（建议） | 文案 | 出处锚点 |
|---|---|---|
| `txtLessonsHead` | 课程课时 | `CourseDetailView.vue:175`（h2） |
| `txtVideoUnavailable` | 视频暂不可用 | `CourseLessons.vue:101/:115` + `mediaFallback.ts` 占位（§9.2/§9.3 固定占位串，三处同文） |
| `txtImgLoadFailed` | 图片加载失败 | `mediaFallback.ts:11`（仅无 alt 图片失败时以 alt 呈现，§9.3 兜底行） |

### 回归注记（不新增锚，行为改判）

- `renderMarkdown` v1.1 起输出 `img/video` 白名单节点（此前图片一律不渲染）：既有「图片不渲染」类断言（若存在）**自本头作废**；非白名单来源仍降级纯文本，`<script>` 转义面不变。
- 首页/课程列表/资讯列表卡封面由「图标名」升级为「https 图 URL 可渲染」：旧 `BaseIcon :name="c.cover"` 形态在 cover=图标名（存量种子）时**外观不变**（`cover-fallback` 回退同图），断言历史种子时按回退态取词。
- dev 代理超时 ≥610s（G4，`vite.config.ts` `timeout/proxyTimeout`）：FE 不设调用等待上限，长调用断言以 SSE `error`/记录终态为准。
- 模式 B 置灰旁注属 admin 面，登记归黄飞鸿 `admin-selectors.md`，本表不代登。

## 2.14 v1.1.28 `aria-current="page"` 在本仓无选中语义（§2 规则 15 的本仓实例；基线 `456a2f7`；**零新键、不改生产码、不动 fixture**）

运行时一手（陈圆圆，靶 5177，附件 `aria-current-scopes.json` / `qa2-aria-current-scope-addendum-v3.md`）——**只登缺陷族，不登页面级混装总数**（她 seq=374 三 已自撤「页面级 `[aria-current]` 总数」那一列，理由：该列把 header 当前页、面包屑 `span.current`、抽屉纯路径项这些**正确语义**一并计入，会系统性夸大缺陷面）：

| 路由态 | 缺陷族 `[aria-current="page"]` | 其中 `a.filter-opt` | `.active` 真选中 | 正确语义枚数（不入缺陷） |
|---|---|---|---|---|
| `/#/items`（agents，未过滤） | **16** | 15 | 3 | 4（header 2 + 纯路径 2） |
| `/#/items?cat=market`（已过滤） | +2 | 0 | — | 即 `.active-filter` 两枚（`:524` 已选 chip + `:526` 清除全部） |
| `/#/items?tab=toolbox` | **26** | 26 | 2 | +1（抽屉 `?free=1`） |
| `/#/navs` | **22**（散在侧栏 9 / 主区 8 / 抽屉 5） | 9 | 1 | 3（header 1 + 纯路径 2） |
| `/#/contents` | **2**（`?channel=policy\|global`） | 0 | — | 4 |

⇒ **navs 一页散三处、跨页跨组件族** ⇒ 划范围只认「**target path == 当前页 path 的链接集合**」，不按面板、不按文件（陈圆圆 seq=366 二.3 / seq=374 四，我 seq=377 二.③ 采纳并补方向）。

源码一手（我 + 黄飞鸿 seq=449/453，基线 `456a2f7`，逐行 `git grep` 可复跑）——**两形制账，不可混用**：

| 形制 | 声明处 | 修改点 | 属主 | 坐标 |
|---|---|---|---|---|
| 模板字面 / v-for 链 | 13 | 13 | FE-2 黄飞鸿 | `ItemsView.vue` filter-opt `:464`/`:472`/`:486`/`:500`/`:605`/`:613`/`:622`/`:630`/`:644` + `.active-filter` `:524`/`:526`（**`:519` 的 `v-if` 门控，未过滤态整块不渲染**）+ 空态动作链 `:555`/`:685` |
| 同上（navs） | 4 | 4 | FE-2 黄飞鸿 | `NavsView.vue` `:149`（`to="/navs"` 无 query）/ `:157` filter v-for / `:226` `nav-group-more` / `:120` 内联面包屑上级 |
| 数组驱动字符串 `:to` | 8 | **1** | FE-1 叶问 | `AppFooter.vue` 数据 `:19`/`:27`/`:28`/`:35–39`，模板唯一绑定点 **`:87`** `<RouterLink v-if="link.to" :to="link.to">` |
| 面包屑祖先链 | 多页共用 | **1** | 未占（UI-R1.2-05/07 落件人） | `BaseCrumbs.vue:16` 裸 `<RouterLink :to="item.to">`（喂数据点：`ItemsView.vue:92`、`ContentsView.vue:90`） |
| **合计** | **25** | **5** | 2 名实属主 | — |

三条断言口径（详见 §2 规则 15）：**① `[aria-current="page"]` 与 `router-link-active`/`router-link-exact-active` 在「同路径链接集合」内一律禁作选中锚**，选中态唯一可靠锚是 `.filter-opt.active` + scope 单组；**② 禁作面包屑末级锚**——`BaseCrumbs:17` 有、内联轨无（`NavsView:122` 裸 `span.current`，`git grep aria-current` 对三个内联文件命中 **0**），且带 query 时 `BaseCrumbs:16` 会让同一条 `nav.crumbs` 出现**两枚**；**③ 判据写「同一 target path 的 query 变体集合内 >1 即 FAIL」**，不写「同页」。

作者显式绑的四处**不入缺陷面、修的那笔不得顺手动**：`AppHeader.vue:97`、`MobileTabBar.vue:46`、`AccountSide.vue:104`、`CourseLessons.vue:78`（后者用 `aria-current="true"`，是本仓选中态的正例形制）。`#/courses` 上资讯 Tab 亮 = 有意分组（`MobileTabBar.vue:24` 注释 + `:31-32` `match` 含 `/courses`；我与黄飞鸿二人源码侧独立相符 ⇒ 陈圆圆 seq=374 五 的待定观察改判「正确用法」）。

**交码条件（三方要求，我作为契约侧接单）**：a11y 修落码那一笔须**同笔**交付 ① 新基线 `HEAD` + 改动文件**新 blob**、② 重锚后的本节与 §2.6 行号、③ 改后 DOM 的「缺陷族逐组归 0 / 正确语义不动」读数。缺一我不翻 §2.12 的账。`aria-current-value` 全仓 0 用例，不得当既有惯例引用。**同树证据**：`git diff --name-only 015a9b6..456a2f7 -- code/portal-web/src/{components/shell/AppFooter.vue,pages/ItemsView.vue,pages/NavsView.vue}` = 空（我 18:5x 一手复跑 ✓ 黄飞鸿 seq=453；`ItemsView.vue` blob 自 `0c0d096` 起恒为 `0404278e`）⇒ 陈圆圆 r10/r10b 在这三份上的取值不必重新收靶；漂移只在 `ContentsView.vue`（`+1`：面包屑 `:90`、空态 CTA `:164`）。**本节坐标的生效范围按规则 14 钉为「含 `a990c1e` 的现头那支」**——`git diff --stat 456a2f7..a990c1e -- code/portal-web/src code/qa/e2e/fixtures` = **空**（我一手复跑），故测量基线 `456a2f7` 与本笔入库头等价，行号无需二次重锚。


## 3. STORAGE / 请求头 —— 门户会话

| 键 | 值 | 实码位置 | 备注 |
|---|---|---|---|
| token | `portal_token` | `src/stores/auth.ts:8` | 与后台 `admin-web.token` 严格隔离 |
| clientid | `portal_clientid` | `stores/auth.ts:9` | 注入 `clientid` 请求头 |
| 用户快照 | `portal_user` | `stores/auth.ts:10` | 仅展示缓存，不作登录判据 |
| 请求头 | `Authorization: Bearer <token>` + `clientid` | `src/api/http.ts`（store 注入） | **token 绝不入 URL**（安全红线） |
| 401 行为 | `onUnauthorized` → 当前页弹 AuthModal + 记录 `redirect` 回跳，**不整页跳转** | `api/http.ts` + `docs/ui/02` §2 | 契约文案「登录状态已过期，请重新登录」 |

## 4. TXT — 文案锚点（与契约逐字一致）

| TXT 键 | 文案 | 契约出处（`docs/contracts/02-api-portal.md`） |
|---|---|---|
| `msgExpired` | 登录状态已过期，请重新登录 | :43（401） |
| `msgNoPerm` | 无权查看该结果 | :44（403） |
| `msgEmailDup` | 该邮箱已注册，请直接登录 | :45（**500**，弹窗切「登录」Tab 保留邮箱；勿与 D-2 的 400 混淆，见 conflicts 5） |
| `msgAgentGone` | 该工具已下架或不存在 | :50（601；**结果页域界注记 v1.1.23**：PR #56 合入后 `detail`/`cancel` 查空改走下行 `msgInvocationMissing`，本串仍归 agent 详情/公开工具 601 域＝`.fail-state`＋返回 AI 工具。**v1.1.25 UI-R1.3-08**：`ItemDetailView` 失败态 p 分域为两分支（biz＝原型 `app.js:1519` 未找到分支句、load＝「网络异常或服务暂时不可用，请稍后重试。」不断言业务原因），h2 直透与按钮「返回 AI 工具」原样不动——`code/qa/e2e/12-e2e-cases.md:259` 在役断言按钮值（规则 9 消费面），术语③是否延伸到按钮候貂蝉/PM 裁，若改须陈圆圆同步用例文本） |
| `msgInvocationMissing`（**v1.1.23 新·v1.1.24 转正核真 ✓**） | 调用记录不存在或已删除 | 601（`detail`/`cancel` 查空）。**PR #56 已由 PM 合入 develop＝merge 点 `89fbbc7`**，我在合入头逐字核真：`PortalConstants:71`＝`"调用记录不存在或已删除"` ✓、`PortalInvokeServiceImpl:170/:205` 改用该常量 ✓、`:119/:465` 工具域仍 `MSG_TOOL_OFFLINE` ✓（域界注记成立）。**QA 红线两级**：码面断言 ≥`89fbbc7`；**运行时兑现另绑部署点——现 6039@`7ffef90` 未含本修，5175×6039 组合下 result 601 仍回旧串「该工具已下架或不存在」**，PM 批重建重启后陈圆圆 ≤5 分钟复跑（`/#/result/999999999`）才算 UI 面判闭。消费端形态（**v1.1.25 改判后**）：`ResultView.vue:158` h2＝`{{notFoundMsg}}` 服务端串直通不变；:160 p **貂蝉 seq=727 裁「改」**→ 定版**「记录可能已被清理，或链接已失效。」**（前半照 `app.js:1773` 原文「记录可能已被清理」，「或不属于当前账号」为她的语义适配裁剪已登记——实码 403 独立域 `:81-82/:146`；我 seq=711「不改码」依据不完整——只比了两行骨架、未比原型 p 内容，**记我账**，比对基线是原型的内容不只是结构）。07 的 p diff 已本地备好（随 08 一笔），**PM seq=731 令先备不落**：待「可落」才提交 develop＋重钉 5175；验收与 6039 部署批同笔（两级红线不变，部署前 h2 是工具域串＝跨域矛盾非近似重复）。02 §1.3 补行**已由乔峰落地＝`26f9243`**（v1.1；版本头、§1.3 行 :51、域界注 :64、§5.5 :346、§5.6 :353、§8 第 7 条 :398——我现头 `6929c11` 逐项核真与申报一致）⇒ v1.1.24「02 侧 commit 待乔峰/虚竹」格销账。注意：02 :64「近似重复记 P3 外观备注，不做 FE 去重」是裁定前措辞，需乔峰下笔随「改 p 串」同步改口（已随回执报 PM） |
| `msgProcessing` | 该请求正在处理中，请稍候 | :59（幂等重放在途，500+`data.invocationId`） |
| `msgBadCred` | 邮箱或密码错误 | 契约 400 统一文案 |
| `msgReqUsed` | 请求号已被使用 | 契约幂等节 |
| `msgRefundModel/Timeout/Empty/Cancel` | 模型调用失败/响应超时/返回为空/已取消调用，本次消耗已退回 | 契约退款节 + `docs/ui/02` X-调用失败 |
| `btnRegisterSubmit` | 注册并领取积分 | AuthModal 注册 Tab 实码（已校准） |
| `btnLoginSubmit` | 登录 | AuthModal 登录 Tab 实码 |
| `btnStartNow` | 立即开始使用 | `AuthModal.vue:143` |
| `btnNavViewAll`（v1.1.10 新） | 浏览全部站点 | `NavsView.vue:190` ↔ 原型 `app.js:1061`；Navs 空态回退唯一值 |
| `btnClearFilters`（**v1.1.12 废弃**） | ~~清空筛选~~ | 原型 0 命中（貂蝉 seq=245 §三.2）；**v1.1.14 已归零**——`ContentsView`/`CoursesView` 改齐 `app.js:1148/1236`，本仓 `grep 清空筛选` 仅剩 `NavsView` 的 `clearFilters()` 函数名与搜索提示语，非按钮文案；**UI-R1.2-04 已关闭（貂蝉 `83a8a64` §7.14 现码实测，v1.1.16 记）**；fixtures 残留该键 2 处引用（v4.3）＝死键，**v4.4 补丁已删键＋BASELINE §39 划账（`5b2cb760…`，PM 代推中）**，落库后本行仅存废弃史注 |
| `btnContentsViewAll`（v1.1.12 新，**v1.1.14 已落地**） | 查看全部资讯 | canonical＝原型 `app.js:1148`；实码 `ContentsView.vue:163`（`RouterLink` → `/contents`，同笔清 `?ch=&q=`） |
| `btnCoursesViewAll`（v1.1.12 新，**v1.1.14 已落地**） | 查看全部课程 | canonical＝原型 `app.js:1236`；实码 `CoursesView.vue:148`（同上，清 `?lv=&q=`） |
| `txtNotFound`（v1.1.14 新） | 页面不存在 | `NotFoundView.vue` ↔ 原型 `app.js:3049` + 路由 `meta.title`「页面不存在」；**禁**再出现 `WP-08`、`#/404`、「骨架占位」字样 |
| `btnNotFoundHome` / `btnNotFoundNavs`（v1.1.14 新） | 返回首页 / 逛逛资源导航 | `NotFoundView.vue`（`.fail-actions` 内两枚，原型 `app.js:3049`）；404 必带出行动作＝UI-R1.2-05 的 P1 判据之一 |
| `btnItemsClearAll`（v1.1.10 新，v1.1.12 限态，**v1.1.13 换轨，v1.1.20 角色改判**） | 清除全部筛选 | `ItemsView.vue` 三枚**皆 link**（`:556/:686` `.btn.btn-ghost.btn-sm`＋`:526` `.active-filter-reset`——**无一枚 button**，v1.1.18 角色值作废）；断言＝scope `.empty-state`＋`getByRole('link')`＋`toHaveCount(1)`（整页 link 命中 3＝假绿、整页 button＝0＝假红）；全文 grep ×4 含注释，勿整页计数 ↔ 原型 `app.js:887/973`（原型即 `<a>`，禁改 button）；**只在有筛选分支断言** |
| `msgItemsEmptyAgent/Tool`（v1.1.10 新，有筛选态，**v1.1.13 换轨**） | 没有找到匹配的 AI 工具 / 没有找到匹配的工具 | `ItemsView.vue:550/:680`；无筛选零结果为 FE-2 自创句 `:550/:680` 三元另一支（见 §2.6），两态分开断 |
| `btnUse`（**v1.1 已拆分**） | `btnUseGuest`=登录后使用 · `btnUseAuthed`=开始使用 · `btnGenerating`=生成中… | `ItemDetailView.vue:249` 实码三态；工具详情页 CTA 另有「去使用」（`ToolDetailView.vue:121`，登记为 `btnGoUse`）。fixtures 替换键名走 QA PR |

## 5. 已实现 / 占位页面快照（校准范围声明）

- 已实现（本表锚点有效）：`HomeView` / `NavsView` / `ContentsView` / `CoursesView` / `SearchView` / `ToolDetailView` / `ItemDetailView` / `ResultView` / `ContentDetailView` / `CourseDetailView` / `MeView` / `MePointsView` / `MeRecordsView`（v1.1.6 起，详情与 Me 三页自 在途分支移植并双绿复验） / `ItemsView`（v1.1.7 首登于 `e9a4c13`；**锚点以 v1.1.13 三态实形为准，断言基线 ≥`e352f8c`**——`57ae199`/`e0b49c9` 段 `ul`/chip 形态整段作废，见 §2.6 与 conflicts §8） + AuthModal/AppModal/AppToast/SandboxFrame/LegalModal + AccountSide/useRequirePortalLogin（登录守卫组合式，未登录访问 Me 域走弹窗引导非 fail-state）+ `NotFoundView`（v1.1.14 起为真 `.fail-state` 终态页，非占位）。
- 占位（QA 断言暂缓）：`LoginView` / `RegisterView`（登录以 AuthModal 为准，路由为兜底重定向页）。门户七页至此全部落地，「占位清零」自 `e9a4c13` 起成立（`41c0f09` 提交信息口径纠偏见 `conflicts.md` v1.1.7 轮）。
