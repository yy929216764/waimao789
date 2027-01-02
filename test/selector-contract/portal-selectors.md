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
| `channelTab` / `channelTabActive` | `.channel-tab` / `.channel-tab.active` | `pages/ContentsView.vue:116/:124`（样式 :225/:237） | **★本行两枚号是修前读数（测于 `ac276d0` 代次）**：键名现势＝**`?ch=`**（`3f44de3` 起，`?channel=` 为修前旧话）、行号现势见 §2.16 尾表 **`:446`**（`<nav>` `:127`／「全部」tab `:128`、样式 `:237/:249`）——引本行号前请先读那行 |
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
| 条目 | `ul > li > a.tool-card` | `[role="listitem"] > .tool-card`，**条目包裹层在现头不带类名**（`git grep -c grid-item` 于 `ItemsView.vue` 现头命中 **0**）；`role=listitem` 不压 `<a>` 以保隐式 link 角色 | `:560`（agents）/ `:690`（tools）为条目行；`:977–982` 用**属性选择器** `.tool-grid > [role="listitem"]`，不依赖类名；`gridItem` 是否必须带类名、`gridBusy` 失败态是否必须存在两格判语仍在貂蝉手上，未裁 |

- **对 QA 的直接后果（最要紧的一条）**：fixture 现值 `toolGrid: 'ul.tool-grid'`（`code/qa/e2e/fixtures/selectors.ts:81`）与 `toolboxGrid: 'ul.toolbox-grid'`（:84）**在 `765d4a2` 之后命中 0**——不是 2、不是 1，是**零**。现头之所以没变红，只因 IT-02/03/04/05/05b 仍挂 `QA_ITEMS_READY` 闸门；闸门一开即全红，那是**契约滞后**不是产品回归。
- **canonical 定版（条件式，采纳黄飞鸿 seq=316 三 的建议）**：基线 ≤`adee720` 用 `ul.tool-grid` / `ul.toolbox-grid`；**≥`765d4a2` 一律 `div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]`**，另立 `gridItem`=`[role="listitem"]`（仅内容态）、`gridBusy`=`[aria-busy]`（三态恒存在，值 `true|false`）。**键名与翻转核真仍归黄飞鸿 v1.1.13 预留笔**——本笔只给现头坐标与失效声明，不重排他的 §2.6。
- 我此前把 `ul.` 定为「无条件强制」，**该措辞作废**：它的成立条件是「骨架与内容同名且用不同标签」，PR #50 已把前提本身消掉。正确口径是**先验形态再选限定符**（规则 12 的成因）。**v1.1.20 补半句（陈圆圆 seq=441 §三.2 出稿自检升级）：每个新锚落地前先量一次命中数——命中 0 或 >1 必须在断言里写明作用域，不靠「它应该是唯一的」**（她当日三次命中：`a.btn` vs `button`、`[role=tabpanel] .search-box`、`content-grid` 同名异标签，皆此条的实证面）。

**二、面包屑「唯一实现」纠偏**：见 §2.11 `crumbs` 行的 v1.1.17 括注——现头为**锚点唯一、实现两轨**（6 页 import ＋ 3 页内联）；断言不受影响，**组件收敛笔之前不得引用「唯一实现」去删内联副本**。
> **v1.1.28 锚号更正 + 三要素权威表（黄飞鸿 seq=534 五 指出 → 我按 `github/develop@971a504` 复跑 ✓ 19:34:46 → 黄飞鸿 seq=547 三 按 `1a3a5f1` 一手复跑并给三要素形制 → PM seq=550 一 定为权威、命本契约「直接照抄」）**
>
> 本行原写「3 页内联 `NavsView:117`／`ContentDetailView:102`／`CourseDetailView:83`」——`NavsView:117` ✓ 成立，另两枚**是旧树遗留号、当时未标 SHA**（黄飞鸿 seq=535 六 自纠并已撤回；我 seq=525 三 那句「两个数都对、只是锚的对象不同」**PM 明确不采纳，记我账**，形制见 `selector-contract.md` §2 规则 17 ⑦）。**权威坐标表（`文件@完整 blob SHA ＋ 行号 ＋ 锚对象`，可复跑）**：
>
> | 文件 @ blob SHA | 行号 ＋ 锚对象 |
> |---|---|
> | `ContentDetailView.vue@c8b717cee3ab1bc4fac8c4ef407a1b34dbd33aa7` **→ 修后 `ddf7f488885e0e9badfe5d0abbee055ee374a84b`（`3f44de3`）** | `:107`＝`<nav class="crumbs">` 起行｜`:111`＝`<template v-if="article">` 门｜`:115`＝`span.current`（被 `:111` 门住）｜`:113`/`:149`＝`?ch=` 键名两处（`a.content-channel`） |
> | `CourseDetailView.vue@42a5c40065e4edc17a1b635c15ac30ee3342e191` **→ 修后 `86b53f0d57c5e573deaf2a48a708a660c46be2fc`（`3f44de3`）** | `:87`＝nav 起行｜`:91`＝`<template v-if="course">` 门｜`:93`＝`span.current`；另注 `:86` 实为 `<div class="container course-detail-page">` ⇒ 「`:86` 是 nav 起行」的说法**不成立**（陈圆圆 seq=553 五 一手 `git grep` 裁） |
> | `NavsView.vue@99d150897a927ccf7804ec8e7750bcf69620c661` **→ FE-2 修后 `d4645f17a6f29558c3eb395c547f9b0dc3a90351`（`f0a5c8a`）→ 现头 `5140b3a052a6195f3f908f53d897dd69cd6f578d`（GAP `d5caf3e`）** | `:117`＝nav 起行 ✓ 原值不变｜`:122`＝`span.current`，**无 `v-if`、恒渲染**（条件只写在插值 `{{ crumbCurrent || '资源导航' }}` 里）——**修后该行已带 `aria-current="page"`**；GAP 只改 chip 组取值，`:117/:120/:122` 行号不动 |
> | 契约件自身未漂移 | `test/selector-contract/portal-selectors.md` 在 `ac276d0`、`1a3a5f1` 与现头 **`f0e8f3a`** 三处**同为 `4dd73bc27423d1b62b51facadbe344b628aff229`**（黄飞鸿 seq=547 三 一手 ＋ 我 19:5x 逐头复跑 ✓）⇒ **FE-1 代推 `3f44de3` 未触契约面**；§2.11 标题行 `:137`、§2.12 标题行 `:158`、本节待改锚在 `:179`（本版即改在此） |
>
> **区间形制（陈圆圆 seq=553 五 提 → PM seq=563 三 **采纳为推荐形制**：三要素是下限必须，区间锚是推荐——本轮已 3 次命中「同元素不同属性行被当不同格」）**：items 侧同一枚 chip 的三行分别是 `v-for` 行 `:468/:482/:496`、`class="filter-opt"` 行 `:470/:484/:498`、`:to` 行 `:472/:486/:500`（黄飞鸿 引 `:to` 行、陈圆圆 引 `class` 行，**同一元素、1:1 对应、谁也没错**）。**数组声明段以黄飞鸿 seq=559 四 的一手 `sed`/`split` 为准**：`const COSTS = [`@`:41` … `] as const`@`:45` ⇒ **`COSTS :41-45`** ✓；`const FORMATS = [`@**:46** … `] as const`@`:50` ⇒ **`FORMATS :46-50`**——陈圆圆 seq=553 五 写的 `:47-51` **差 1**（会漏掉 `:46` 声明行、并把 `:51` 的 `const SORTS = [` 圈进来），本契约取 `:46-50`。⇒ **权威区间表（黄飞鸿 seq=559 四 用 `range-anchors.mjs` 纯只读 `git show` 生成，绑 `ItemsView.vue@ac276d0`／`NavsView.vue@ac276d0`）**：items 17 位＝`:464`（单行）｜`:467-473`｜`:481-487`｜`:495-501`｜`:520-525`｜`:526`（单行）｜`:552-556`｜`:605`（单行）｜`:608-614`｜`:622`（单行）｜`:625-631`｜`:639-645`｜`:682-686`；navs 4 位＝`:120`（单行）｜`:149`（单行）｜`:152-158`｜`:226`（单行）。陈圆圆的 `:470/:484/:498` 与 `:155` 均落在对应区间内 ✓。**另两处坐标精确化（黄飞鸿 seq=559 二·三 一手）**：`active-filter` 区拆三格具名＝**`:520-525`** 每枚已选条件的清除 chip（`v-for="f in activeAgentFilters"`，枚数＝已选数）＋ **`:526`** 单行 `class="active-filter active-filter-reset"`（**被点亮成 `page` 的那枚「清除全部筛选」＝枚数公式里的 `+1`**）＋ **`:552-556`** 空态 CTA（`:548 v-if="!agents.length"` ∧ `:553 v-if="anyAgentFilter"` 双门）；navs 面包屑逐行＝`:117` nav｜`:118` 首页 A｜**`:119` 是 `span.sep`**｜**`:120` `<RouterLink v-if="crumbCurrent" to="/navs">`**（陈圆圆 seq=553 写 `:119` 差 1）｜`:121` 同 `v-if` 的 sep｜`:122` `span.current`（无 `v-if`）。
>
> **★修后树锚映射（v3.2——现头 **`github/develop@d5caf3eeccac065d1caa3ce64d457cb093857f80`**：FE-1 `3f44de3` ＋ 台账 `f0e8f3a` ＋ FE-2 `f0a5c8a` ＋ 台账 `:104` 换代 `cb9faba` ＋ **GAP-RO-FILTER-A11Y-01 `d5caf3e`**；我 20:1x 一手 fetch＋复跑）**：
> - **FE-1 四文件**：`BaseCrumbs 4138a6dbf0b760c4f6b3de34f8e185b82006a3f1`／`AppFooter a0da0e9ec9d3d7809b5b909c8c239092067c4ced`／`ContentDetailView ddf7f488885e0e9badfe5d0abbee055ee374a84b`／`CourseDetailView 86b53f0d57c5e573deaf2a48a708a660c46be2fc`——与 PM seq=563 一 申报值**逐字节全等**。
> - **FE-2 两文件（★GAP 已落，pair 换代）**：**现头 `d5caf3e` 真值** ＝ `ItemsView 944d533e4a5eba0ce71ecb37aee80e4a85e388bf`／`NavsView 5140b3a052a6195f3f908f53d897dd69cd6f578d`（＝黄飞鸿 seq=607 申报的 post-blob，我 20:1x 一手 `git rev-parse` 逐文件核全等）。**`40ff7742319b0dab54d4280b388307cc191d7572`／`d4645f17a6f29558c3eb395c547f9b0dc3a90351` 就此降为历史锚**——它们是 `f0a5c8a` 至 `cb9faba` 区间的读数，**不再作正式闸值**（PM seq=610 二 #1／#3／#5 点名换代）。
> - **★★P2 换代加档（与 `def-deeplink-p2-v1-U1`／`ad2d10d3…` 落库同批生效；PM seq=883 一 授权、seq=941 三 定案）**：**`ItemsView` 一档改双值 `944d533e4a5eba0ce71ecb37aee80e4a85e388bf ∨ 28a7bb46d89991e658e8ead4c4dd3c8122133087`**，**其余五档严格单值不动**。两值各自成立的树区间（我一手 `ls-tree`）：`944d533e` ＝ `d5caf3e`…`deac108`（含 `665d28a`／`1cbce12`／`9f13ae6`）；`28a7bb46` ＝ **P2 落库那一笔起**，入库前不落任何树（黄飞鸿 `cat-file -t` ＋ PM seq=941 三 机制同判：**`hash-object` 不带 `-w`、`git apply` 不写对象 ⇒ 加档惰性是机制必然，不是各手实测的巧合**）。**双值前提三条，缺一即被下一个人读成放宽**：①两值的 a11y 锚等价性由 **`aria-*` 重数集**相等证明（`ItemsView` 38＝38 ＋ `ContentsView` 8＝8 ⇒ **46＝46，跨两枚改件**）——**属源码文本层证据，不证渲染后 DOM 的选中语义，禁引作 a11y DOM 验收**；②**加档只证"这棵树是谁"，不证"行为对"**（陈圆圆口径，PM seq=941 五 已收）；③落库指纹一律**缺省** `git hash-object`（本仓 `core.autocrlf = true`／`core.eol` 未设——我＋黄＋陈三把 clone 同值），复算须**同报旗标＋`core.autocrlf`＋`core.eol`** 三件。**闸件本体在仓外（`r10b-target-gate-*.mjs`，属主陈圆圆）⇒ 本笔只改契约侧**；她出 v3 按此双值落档（**新名＋声明取代、不覆盖 v2**）。
> - **关键一条（我 19:57 一手量）**：`git diff --numstat f0e8f3a..cb9faba -- code/portal-web` = `ItemsView 13/13`＋`NavsView 5/5`，且**两文件行数在两头上完全相等**（`1370`／`1370`、`691`／`691`）⇒ **FE-2 是纯属性增补、零行号漂移** ⇒ 黄飞鸿 seq=559 四 那张区间锚表**在 `cb9faba` 上照用，不需重挂**；items 13 位／navs 4 位＋`:122` 的锚对象全部原地成立。
> - **★GAP 落地后我 20:1x 再量一次（回答「行号锚是否还活着」）**：`git diff --numstat cb9faba..d5caf3e -- code/portal-web` = **`ItemsView 9/9`＋`NavsView 2/2`**（合计 11 改行，与黄飞鸿 seq=607 申报的 `+11/−11` 同数），**两文件行数在两头上仍完全相等**（`1370`／`1370`、`691`／`691`）⇒ **GAP 也是纯取值改写、零行号漂移**，PM seq=610 二「**行号锚不变**」由我独立复核成立。`aria-current-value` 命中仍 **19**（BaseCrumbs 1／AppFooter 1／ItemsView 13／NavsView 4），其中 **11 处由静态 `aria-current-value="false"` 改为绑定式 `:aria-current-value="<EXPR> ? 'true' : 'false'"`**。
> - **PM seq=563 四 六条约束我对 landed 码面逐条核（`git diff -U1 cb9faba..d5caf3e` 一手读，非据申报）**：① 判定式**逐处复用该 chip 自己的 `:class="{ active: … }"` 表达式**（如 `!activeCategory`／`activeCost === opt.code`／`activePriority === p.code`）✓；② **`active-filter` 区全未被触碰**——`:520-525` 已选条件 chip、`:526` 的 `active-filter-reset`「清除全部筛选」、`:552-556` 空态 CTA 在 GAP diff 里**零命中**，仍是 FE-2 落的静态 `false` ✓；③ 面包屑链内未新增 `true` ✓；④ **未动 tab 面**（`[role="tab"]`／`aria-selected` 零命中）✓；⑤ 未给 `<a>` 挂 `aria-pressed` ✓；⑥ `?tab=toolbox` 与 toggle 语义未改——`toolQuery({ form: activeForm === f.code ? '' : f.code })` 这类 `:to` 表达式在 GAP diff 里是**上下文行不是改动行** ✓（这正是 seq=563 二 那格「可能的越界改动」，落库版已无此问题）。
> - **FE-1 侧的位移只在「新增了注释行的那两文件」**：`BaseCrumbs.vue` RouterLink **`:16→:17`**、`span.current` **`:17→:18`**（注释占 `:16`、`nav` 仍 `:13`）；`AppFooter.vue` RouterLink **`:87→:88`**（注释占 `:87`）；`AppFooter:19/:27/:28/:35–39` 与 `ContentDetailView:107/:111/:113/:115/:149` **零漂移**（我 21:50 在测量树 `665d28a` 逐条复跑 ✓ 仍成立）；**但 `CourseDetailView:87/:91/:93` 那句「零漂移」只对 `d5caf3e` 成立**——`45ebcad`（20:42:47，R-QA2 修靶笔）对该文件 **＋3 −2＝净 ＋1**，blob 由 `86b53f0d` 换为 `db5517a1` ⇒ **`45ebcad` 起为 `:88/:92/:94`**（详见下表 v1.1.28a 订正行）。⇒ 本契约全文已按此统一为修后号（黄飞鸿 seq=584 四.2 抓出我 v3 漏挂的裸 `:16`/`:17` 五处＋一处 `:17` 是 `v-else`，已改齐并记我账）。
> - **落码状态**：`DEF-CH-KEY-MISMATCH` **4 处代码侧已闭**；`class="current" aria-current="page"` 现头命中 **4 处**（`BaseCrumbs:18`／`ContentDetailView:115`／`CourseDetailView:93`（**坐标树 `d5caf3e`；`45ebcad` 起为 `:94`**）／**`NavsView:122` 随 FE-2 补齐**）；`aria-current-value` 命中 **19**（BaseCrumbs 1／AppFooter 1／ItemsView 13／NavsView 4）⇒ **FE 两笔均已在码面**，运行时复验归陈圆圆（r10b 换树复跑）。
> - **§2.12 的生效范围改钉 `d5caf3e`（PM seq=610 二 基线改判）**：契约文件自身 blob 在 `ac276d0`／`1a3a5f1`／`f0e8f3a`／`cb9faba`／**`d5caf3e`** **五点恒为 `4dd73bc2…`**（我逐头复跑，20:1x 再核）⇒ `test/selector-contract/**` 自 v1.1.28 起无人触碰、GAP 那笔**只落 `code/portal-web` ＋ `code/qa/evidence|tools`**，未触契约面。
>
> | 锚对象 | 旧号 | **修后新号** | 位移成因 |
> |---|---|---|---|
> | `BaseCrumbs.vue` `<nav class="crumbs">` 起行 | `:13` | **`:13`** | 未漂（注释加在循环体内） |
> | `BaseCrumbs.vue` `RouterLink`（带 `:aria-current-value="idx === items.length - 1 ? 'page' : 'false'"`） | `:16` | **`:17`** | ＋1（我新增的注释行占 `:16`） |
> | `BaseCrumbs.vue` `span.current`（`v-else`，写死 `aria-current="page"`） | `:17` | **`:18`** | ＋1（同上） |
> | `AppFooter.vue` 数据行 `/items?cost=free`、`/contents?ch=policy`、`/contents?ch=global`、`/navs?cat=…`×5 | `:19`／`:27`／`:28`／`:35–39` | **同号** | 未漂（键名原地替换，不增删行） |
> | `AppFooter.vue` `RouterLink`（带 `aria-current-value="false"`） | `:87` | **`:88`** | ＋1（新增注释行占 `:87`） |
> | `ContentDetailView.vue` `nav`／`v-if` 门／频道 `A`／`span.current`／正文 `.content-channel` | `:107`／`:111`／`:113`／`:115`／`:149` | **全同号** | 未漂（只改属性与 query 串）；**`:115` 现已带 `aria-current="page"`、`:113`/`:149` 现为 `?ch=`** |
> | `CourseDetailView.vue` `nav`／`v-if` 门／`span.current` | `:87`／`:91`／`:93` | **坐标树 `d5caf3e`＝全同号 ✓；`45ebcad` 起＝`:88`／`:92`／`:94`** | ★**本行 v1.1.28 原写「未漂」，v1.1.28a 就地订正**：一手 `git grep -n` 于测量树 `665d28a`（readmark 21:50）得 `nav :88`／`v-if :92`／`span.current[aria-current="page"] :94`；`git log d5caf3e..665d28a -- <该文件>` **只有一笔 `45ebcad`（20:42:47，R-QA2 修靶＋zero-lesson badge）**，`git diff --numstat d5caf3e 665d28a -- <该文件>` ＝ **＋3 −2 ⇒ 净 ＋1**，blob `86b53f0d → db5517a1`。**根因是数据面偏移、不是我推算**，且它正是 §2.12 双档（`86b53f0d` ∨ `db5517a1`）的行号面后果：**同两枚号在两个世代差 1**——引此表必须并列树号（规则 17 ⑦）。对照：同表 `ContentDetailView` 行逐条复跑**确未漂** ✓ ⇒ **「未漂」是逐文件实测，不可从邻行推**。 |
>
> ⇒ **本契约 v1.1.28 全文的 `BaseCrumbs`／`AppFooter` 锚已按此表整体重挂到修后树**（我逐处替换 `:16→:17`、`:17→:18`、`:87→:88`）；**在途消息里引用的旧号一律按本表换算，旧号自本笔起不再有效**——这正是 PM 改判「契约后落」的原因（若同笔入库，锚一落地即失效）。
> ⇒ **代码侧状态随之翻正**：`DEF-CH-KEY-MISMATCH` 的 **4 处代码侧已闭**（`:19`→`?cost=free`、`:27/:28`→`?ch=`、`ContentDetailView:113/:149`→`?ch=`）＋ 页脚注入面已抑制（`AppFooter.vue:88`）＋ 内联轨两枚补标记已落（`:115`／`:93`）；**运行时复验归陈圆圆**（PM seq=563 一），修前基线读数仍按其 seq=543 六／seq=553 八 标「修前态」使用，不得当修后基线。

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
| `txtLessonBadgeEmpty`（**v1.1.27a 修靶包补**，DEF-RO-COURSE-01 叶问侧；**v1.1.28a 行号订正，锚 `665d28a` 一手**） | 暂无课时 | `utils/format.ts lessonBadge()`（定义在 `format.ts:41`）；出现位=课程卡徽标/详情 pill/相关卡——**一手核正后为 `CourseDetailView.vue:134`／`:192`、`CoursesView.vue:165`「节」位、`HomeView.vue:259`**（原写 `:133/:191/:260` 在 `665d28a` 上分别是「`levelLabel()` 那枚 pill」／「`</span>`」／「`</span>`」，**三格各差 1 行且方向不一致**，非整体位移）；`lessonCount=0` 时替换「0 课时/0 节」；N>0 仍为「N 课时」「N 节」原形（在役断言不受影响） |

### 回归注记（不新增锚，行为改判）

- `renderMarkdown` v1.1 起输出 `img/video` 白名单节点（此前图片一律不渲染）：既有「图片不渲染」类断言（若存在）**自本头作废**；非白名单来源仍降级纯文本，`<script>` 转义面不变。
- 首页/课程列表/资讯列表卡封面由「图标名」升级为「https 图 URL 可渲染」：旧 `BaseIcon :name="c.cover"` 形态在 cover=图标名（存量种子）时**外观不变**（`cover-fallback` 回退同图），断言历史种子时按回退态取词。
- dev 代理超时 ≥610s（G4，`vite.config.ts` `timeout/proxyTimeout`）：FE 不设调用等待上限，长调用断言以 SSE `error`/记录终态为准。
- 模式 B 置灰旁注属 admin 面，登记归黄飞鸿 `admin-selectors.md`，本表不代登。

## 2.14 v1.1.28 `aria-current="page"` 在本仓无选中语义（§2 规则 15 的本仓实例；**测量树 `456a2f7`** ／ **应用基线 `github/develop@d5caf3e`**；**零新键、不改生产码、不动 fixture**）

**★双树口径（PM seq=688 §三.1 定名，本件内「基线」二字只指应用基线）**：本节的**运行时读数**取自**测量树 `456a2f7`**（≡ `github/develop@ac276d0`，见下方同树证据），**源码声明读数**亦取自该树；而本补丁的**应用基线**（落笔、复审、`apply --check` 所依据的树）是 **`d5caf3e`（＝我落笔当时的现头；入库后现头已推进到 `665d28a`，21:24:35——按黄飞鸿 seq=846 §六 的新口径，本件不再用「现头」二字充当右上界，一律带 sha）**。两棵树不同、但对本节所引文件在 `code/portal-web/src` 上等价（diff 空），故读数无需重采；**「基线」一词在本件其余处不再指 `456a2f7`**。

**★契约件自身 blob 链（`665d28a` 一手 `git ls-tree`，readmark 21:3x；订正此前「契约面自 v1.1.28 起从未被他人触碰」的读宽）**：`portal-selectors.md` ＝ `4dd73bc2…`（`ac276d0`／`1a3a5f1`／`f0e8f3a`／`cb9faba`／`d5caf3e` **五点恒值**）→（`caa31e2`）`0ccb7e9a…`（该头多出 `txtLessonBadgeEmpty` 一行，`git diff --numstat d5caf3e caa31e2 -- test/selector-contract` ＝ **`1 0`**，唯此一行）→（`665d28a`）**`e346c5021ef1c92e3991dd335cc3c0348de894f1`**；`selector-contract.md` ＝ `9dc3ab9…`（同五点恒值）→ **`569873a268c9121bb99607da2e179908504a3d8b`**（在 `665d28a` 上与我 v2c 件内申报 post-image **同值 ✓**）。⇒ **我 v2c 件内 `index 4dd73bc..4a8d09d` 的右值未成为入库结果**（Hunk #2 以 ＋1 offset 命中所致）⇒ **现行锚取 `e346c502…`**；纪律入 `selector-contract.md` **规则 17 ⑪**（四件齐做升五件：push 后必须回读实际 blob 比对申报 post-image）。

运行时一手（**★修前读数**——陈圆圆，靶 5177＝`a990c1e`（GAP `d5caf3e` 未上靶），附件 `aria-current-scopes.json` / `qa2-aria-current-scope-addendum-v3.md`；**现头已改**：GAP 修后 chip 发 `true`／`false`，下表的 `page` 枚数在 `d5caf3e` 上**该族应归 0**，**不得当作现头事实复读**（恒等式判据见 §2.15 尾））——**只登缺陷族，不登页面级混装总数**（她 seq=374 三 已自撤「页面级 `[aria-current]` 总数」那一列，理由：该列把 header 当前页、面包屑 `span.current`、抽屉纯路径项这些**正确语义**一并计入，会系统性夸大缺陷面）：

| 路由态 | 缺陷族 `[aria-current="page"]` | 其中 `a.filter-opt` | `.active` 真选中 | 正确语义枚数（不入缺陷） |
|---|---|---|---|---|
| `/#/items`（agents，未过滤） | **16** | 15 | 3 | 4（header 2 + 纯路径 2） |
| `/#/items?cat=market`（已过滤） | +2 | 0 | — | 即 `.active-filter` 两枚（`:524` 已选 chip + `:526` 清除全部） |
| `/#/items?tab=toolbox` | **26** | 26 | 2 | +1（抽屉 `?free=1`） |
| `/#/navs` | **22**（散在侧栏 9 / 主区 8 / 抽屉 5） | 9 | 1 | 3（header 1 + 纯路径 2） |
| `/#/contents` | **2**（★**案卷格・非现势**：键形制 `?channel=` **测于测量树 `456a2f7`**；现势＝`?ch=`（`3f44de3` 起）——复跑 `git show <现头>:code/portal-web/src/components/shell/AppFooter.vue` 内 `grep -c "channel"`＝0） | 0 | — | 4 |

⇒ **navs 一页散三处、跨页跨组件族** ⇒ 划范围只认「**target path == 当前页 path 的链接集合**」，不按面板、不按文件（陈圆圆 seq=366 二.3 / seq=374 四，我 seq=377 二.③ 采纳并补方向）。

源码一手（我 + 黄飞鸿 seq=449/453，**测量树 `456a2f7`**，逐行 `git grep` 可复跑）——**两形制账，不可混用**：

| 形制 | 影响声明 | 编辑位 | 属主 | 坐标 |
|---|---|---|---|---|
| 模板字面 / v-for 链 | 13 | 13 | FE-2 黄飞鸿 | `ItemsView.vue` filter-opt `:464`/`:472`/`:486`/`:500`/`:605`/`:613`/`:622`/`:630`/`:644` + `.active-filter` `:524`/`:526`（**`:519` 的 `v-if` 门控，未过滤态整块不渲染**）+ 空态动作链 `:555`/`:685` |
| 同上（navs） | 4 | 4 | FE-2 黄飞鸿 | `NavsView.vue` `:149`（`to="/navs"` 无 query）/ `:157` filter v-for / `:226` `nav-group-more` / `:120` 内联面包屑上级 |
| 数组驱动字符串 `:to` | 8 | **1** | FE-1 叶问 | `AppFooter.vue` 数据 `:19`/`:27`/`:28`/`:35–39`，模板唯一绑定点 **`:87`** `<RouterLink v-if="link.to" :to="link.to">` |
| 面包屑祖先链 | **+0**（声明来自各页 `crumbs`，不在 25 内） | **1** | **FE-1 叶问（本笔认领，此前登「未占」是我没占位）** | `BaseCrumbs.vue:17` 裸 `<RouterLink :to="item.to">`（喂数据点：`ItemsView.vue:92`、`ContentsView.vue:90`）；PM seq=473 四 裁**排第一笔**，但形制经陈圆圆 seq=502 二 运行时否证、PM seq=505 二 改判为**条件式**——链尾是链接时它就是当前页，不得无条件置 `false` |
| **合计（五列，PM seq=482 一 定形 → seq=513 五 扩第五列；运行时枚列由陈圆圆 seq=553 四 一手补采）** | **影响声明 25** | **编辑位 19** | **归属组 4 / 实属主 2 名** | **面包屑渲染枚 3**｜**筛选组渲染枚按 tab 分列：agents `a.filter-opt` 15 ／ toolbox tab 26 ／ navs 9**（toolbox 26 为陈圆圆 19:35:36 实测，**比黄飞鸿 seq=534 三 推算的「不得复用 15」还大一档**；全页 32、带 `?stage=launch` 33）｜**页脚面运行时误亮 2 枚**（`/#/items` 时 `footer.app-footer` 内 18 枚 `a` 只有 `#/items` 与 `#/items?free=1` 带属性——**`:87` 一枚绑定盖 8 个声明位，但实际误亮只有 2 枚**，余 6 枚指向别 path、属性根本不出现；此前**从未进任何一列账**，陈圆圆 19:38:56 一手）｜**`.active-filter` 区 2–3 枚**（`?cat=market` 2、`?cat=market&cost=free` 3，枚数＝已选数＋1；**其中「清空筛选」reset 那枚被 `isExactActive` 点亮成 `page`**——一个反向动作链接被标成当前页，语义比 chip 误亮更荒谬，**具名单列，不得混在 `:524/:526/:555` 的「3 位」里**；PM seq=553 待补账） |

**闭合算式（黄飞鸿 seq=478 一、PM seq=482 一）**：25 = Items 13 ＋ Navs 4 ＋ AppFooter 8；19 = 13 ＋ 4 ＋ `AppFooter:88` ＋ `BaseCrumbs:17` ⇒ **25 − 19 =（8−1）− 1 = 6** ✓（`BaseCrumbs:17` 是「编辑位 +1、声明 +0」的点）。我本节初稿合计行写 **25 / 5**，**「5」无对应口径，作废**（PM seq=473 一 已记其账，我照抄记我账）；PM seq=473 一 猜「`.active-filter`／空态 CTA 4 枚不在 25」**不成立**（13 = filter-opt 9 ＋ `.active-filter` 2 ＋ 空态 CTA 2）。

四条断言口径（详见 §2 规则 15）：**① `[aria-current="page"]` 与 `router-link-active`/`router-link-exact-active` 在「同路径链接集合」内一律禁作选中锚**，选中态唯一可靠锚是 `.filter-opt.active` + scope 单组；**② 禁作面包屑末级锚**——`BaseCrumbs:18` 有、内联轨无（`NavsView:122` 裸 `span.current`，`git grep aria-current` 对三个内联文件命中 **0**），且带 query 时 `BaseCrumbs:17` 会让同一条 `nav.crumbs` 出现**两枚**；**③ 判据写「同一 target path 的 query 变体集合内 >1 即 FAIL」**，不写「同页」；**④ CRUMB-1（PM seq=513 二 三改定版，取代 seq=482 五 白名单与 seq=505 一 的「≤1」）**：同一条面包屑链内 `[aria-current="page"]` **恰为 1——0 与 >1 皆 FAIL**（0 枚那格是真缺陷：三处内联 `span.current` 全缺标记）；值白名单**只挡「不该出现在导航链里的值」、不是禁合法 token（PM seq=543 四 收窄，他同时记了自己 seq=513 二 过宽的账）**：**链内**禁 `true`、`step`/`location`/`date`/`time`/`""`/`custom` 一律 FAIL，**但非导航 chip 场景 `aria-current="true"` 是规范正解**（筛选切换器正是「集合中的当前项」）⇒ **白名单不得写成全局禁 `true`**；chip 面本笔按 `false` 落＝止血，「视觉选中态与 a11y 当前态脱钩」是**已知代价**，结构正解单开 **`GAP-RO-FILTER-A11Y-01`（P2）**，**PM seq=563 四 已择定形制 (b)＝保留 `RouterLink`、选中枚 `true`、同组其余 `false`**（六条约束详见 §2.15 尾「已知残差」格），实现笔排在 FE 两笔之后；**注两条实现禁忌（陈圆圆 seq=553 六 一手）**：`aria-pressed` 挂 `<a>` 是**非法 ARIA**（须 button 角色，本仓先例 `MePointsView:142-148`／`MeRecordsView:136-142` 皆 `type="button"`），且 items 的 tab 组已是 `[role=tab] + aria-selected` 正确形制（实测 `AI 智能体=true`／`工具箱0=false`、`tabpanel`=1）⇒ GAP 落 chip 时**不要动 tab 面**、且**须保留 query 写入路径**（chip 改 button 会丢 `?cat=`／`?cost=` 可分享性）；GAP 已落（`d5caf3e`），QA 侧正向锁**形制已定**为恒等式「**`true` 枚数 ≡ 该组 `.active` 枚数**」（PM seq=610 三.3 改判，seq=563 四 原「每组 ≤1」措辞作废，详见 §2.15 尾），与「筛选组 `page` 归 0」不同值、并存不冲突；**链内若有 `span.current`，唯一那枚必须落在它上面**（落 `A` 即误亮）；链内**无** `span` 时（`BaseCrumbs` 末项带 `to` 的形制）末位 `A[page]` 合法；`SPAN[aria-current="false"]` FAIL；**逐值显式断言、不用单条 CSS `:not()`**。三格作用域分开量：**筛选组**内 `page` 修后归 0（陈圆圆 r10b 锁「同组 `page`==0」不删，防回退）／**面包屑链** `page` 恰为 1／**全页 `A[page]` 不得归 0**（`/#/items` 实测 19 枚 `A=page` 中 15 枚是 chip 缺陷、4 枚是 topnav／侧栏／账户区的合法当前页）。>1 分支只在 `ItemsView:92`／`ContentsView:90`／`NavsView:120` 三处真响；**断言须在数据到位后取**（详情页 `span` 在 `v-if` 内，未加载态恒 0 枚＝假红）。

作者显式绑的四处**不入缺陷面、修的那笔不得顺手动**：`AppHeader.vue:97`、`MobileTabBar.vue:46`、`AccountSide.vue:104`、`CourseLessons.vue:78`（后者用 `aria-current="true"`，是本仓选中态的正例形制）。`#/courses` 上资讯 Tab 亮 = 有意分组（`MobileTabBar.vue:24` 注释 + `:31-32` `match` 含 `/courses`；我与黄飞鸿二人源码侧独立相符 ⇒ 陈圆圆 seq=374 五 的待定观察改判「正确用法」）。

**交码条件（三方要求，我作为契约侧接单；PM seq=495 一 起跑令定形）**：a11y 修落码那一笔须**同笔**交付 ① 新应用基线 `HEAD` + 改动文件**新 blob**、② 重锚后的本节与 §2.6 行号、③ 改后 DOM 按 **口径④ 的值白名单**读数（**不写「裸 `[aria-current]` 归 0」**——修后 exact-active 处合法渲染 `aria-current="false"`，该判据会让正确修法永远 FAIL），④ **逐枚附一行「为何不是当前页」的理由**（PM 共同纪律①，禁整组盲加）。缺一我不翻 §2.12 的账。`aria-current-value` 在**本笔之前**全仓 **0 用例**（黄飞鸿 seq=449 三 一手），本笔是**首次引入**，不得写成「仓内既有惯例」——**现势更正（PM seq=589 二.4 指出，记我账：我原文用了现在时）**：`cb9faba` 上已非 0，命中 **19** 处（`BaseCrumbs` 1／`AppFooter` 1／`ItemsView` 13／`NavsView` 4），「0 用例」只在 `ac276d0` 成立 ⇒ 引用者须带时点。**同树证据**：`git diff --name-only 015a9b6..456a2f7 -- code/portal-web/src/{components/shell/AppFooter.vue,pages/ItemsView.vue,pages/NavsView.vue}` = 空（我 18:5x 一手复跑 ✓ 黄飞鸿 seq=453；`ItemsView.vue` blob 自 `0c0d096` **至 `f0a5c8a`^ 恒为 `0404278e`（右边界已补，PM seq=635 §二／黄飞鸿 seq=639 §二 终稿措辞我抄）**：**恒值链在 `f0a5c8a` 断开**（PM seq=589 二.5 指出，记我账：我写的是现在完成时的「恒」，且**当时只补到 FE-2、右边界仍无穷**——同一个坑在同一条句子里犯了两次）⇒ 完整链：**`f0a5c8a` 起 = `40ff7742319b0dab54d4280b388307cc191d7572`；`d5caf3e`（现头）起 = `944d533e4a5eba0ce71ecb37aee80e4a85e388bf`**；`NavsView` 同型：**`99d15089…` 至 `f0a5c8a`^ ／ `f0a5c8a` 起 = `d4645f17…` ／ `d5caf3e` 起 = `5140b3a052a6195f3f908f53d897dd69cd6f578d`**）⇒ 陈圆圆 r10/r10b 在这三份上的取值不必重新收靶；漂移只在 `ContentsView.vue`（`+1`：面包屑 `:90`、空态 CTA `:164`）。**本节坐标生效范围按规则 14 ＋ 规则 17 钉为 `github/develop@ac276d0f720dee9c3900a9a2c1df1a6a71487c18`（我 fetch 于 19:06:00）**——`git diff --stat 456a2f7..github/develop -- code/portal-web/src code/qa/e2e/fixtures` = **空**（19:09:35 一手复跑），故**测量树 `456a2f7`** 与**当时**的 `github/develop` 头等价，行号无需二次重锚；**该等价只到当时**（右边界＝我 19:09:35 那次复跑，当时 `github/develop` 头＝`ac276d0`）——**现头 `d5caf3e` 上此式已不成立**：`git diff --name-only 456a2f7..d5caf3e -- code/portal-web/src code/qa/e2e/fixtures` = **6 文件（非空）**，numstat `BaseCrumbs 2/1`｜`AppFooter 5/4`｜`ContentDetailView 3/3`｜`CourseDetailView 1/1`｜`ItemsView 13/13`｜`NavsView 5/5`（我 20:5x 一手复算，与陈圆圆 seq=712 §五 同值；`merge-base --is-ancestor 456a2f7 d5caf3e` rc=0）。⇒ **「行号无需二次重锚」只在 `ItemsView`／`NavsView` 这一族成立**（13/13、5/5 同数替换、行数 1370／691 恒等、`class="filter-opt"` 两树各 **9** 同值 ⇒ 该行族锚号可信）；**`BaseCrumbs` 有 ＋1 位移，且 FE-1 注入面的锚在测量树 `456a2f7` 上根本不存在**——**逐锚作用域见下表，不得再笼统宣称"行号不动"**。「现头」二字单独出现不构成交付坐标。

**★断言档位必须读自证件，不接受操作者声明（v1.1.28 入册；PM seq=688 §三.3 采纳陈圆圆 seq=679 §三 的建议；canonical 条文在 §2 规则 13 ⑤，本处是本仓实例）**：凡**按档位分叉的断言**（post/pre、修前/修后、`R10B_GAP` 开关等），其**档位取值必须来自被验证的工件本身**（如 `r10b-target-gate.mjs` 的输出 JSON），**缺该件即 FAIL**；不得用「操作者声明已设环境变量」充当档位来源。**空转的锁比没写的锁更危险**——它向下游客观发「已验」信号。她侧已落码并双侧证伪（`qa2-out/` 件在案）：CHIP 档改读 `artifacts/gate-*.json` 定档后，**不给闸 → 3 failed**（报「靶态未自证：…不接受未证档位」，见 `r10b-chip-nogate-falsifiability.txt`）／**给闸（六档全 POST）→ 恒等式接管 → 19 passed**（5175＝`d5caf3e`／5177＝`a990c1e` 两靶各自自证，readmark 20:31:41 起／20:33:11）。⇒ 与本节 `?raw` blob 硬闸（规则 13 ①）**同族互补**：那条证「**树**对不对」，本条证「**档位**是不是自证的」；也与本节上方「**修前读数＋现头已改**」标注（规则 17 ⑧ 右边界）是同一纪律的**机器闸版**——人写的措辞会被下一个人复读成现势，档位读的是件。

**★★双树锚点作用域表（v2c 新增；形制按 PM seq=721 §二 定稿分类，非用陈圆圆 seq=712 §五 的「位移／不存在」二分类——他那格我 20:5x 两树逐行复算后确认 PM 对：那些**行在两棵树都在，缺的只是属性**；全部读数为我一手 `git grep -n`／`git grep -c`／`diff --name-only`／`--numstat`）**

| 锚 | 测量树 `456a2f7`（18:33:54） | 应用基线 `d5caf3e` | **实判** |
|---|---|---|---|
| `BaseCrumbs` `span.current[aria-current="page"]` | `:17`（有属性） | `:18` | **位移 ＋1**（同文件模板块整体下移：`:16` 新增注释 ⇒ 裸 `RouterLink` 也从 `:16`→`:17`） |
| `BaseCrumbs` `RouterLink` | `:16` 裸 | `:17` 带 `:aria-current-value="idx === items.length - 1 ? 'page' : 'false'"` | **位移 ＋1 ＋ 属性新增**（故「`:17` 裸 RouterLink」在**两头上都不成立**） |
| `AppFooter` 数组驱动唯一绑定点 `RouterLink` | `:87` **存在、无属性** | `:88` **存在、带** `aria-current-value="false"` | **位移 ＋1 ＋ 属性新增**（**不是"该行不存在"**） |
| `NavsView` 内联面包屑 `RouterLink` | `:120` 存在·无属性 | `:120` 带 `aria-current-value="false"` | **同号·属性新增** |
| `NavsView` `span.current` | `:122` 存在·无属性 | `:122` 带 `aria-current="page"` | **同号·属性新增** |
| `ContentDetailView` `span.current` | `:115` 存在·无属性 | `:115` 带 `aria-current="page"` | **同号·属性新增** |
| `CourseDetailView` `span.current` | `:93` 存在·无属性 | `:93` 带 `aria-current="page"`（**注：现头 `caa31e2` 起该行在 `:94`，blob `86b53f0d…`→`db5517a1…`**） | **同号·属性新增**（在两树间）＋**当日再发生一次 ＋1 位移**（见下方现头续行） |
| `NavsView` `aria-current-value` 整族 | **0 命中** | **4 处**（`:120`／`:149`／`:157`／`:226`，我一手 `git grep -n`） | **整族新增**（补 PM seq=721 §二 表未列的一格，陈圆圆 seq=745 §五.1 亦同报） |
| `ItemsView` `aria-current-value` 整族 | **0 命中** | **13 处** | **整族新增** |
| `ItemsView` `class="filter-opt"` | **9** | **9** | **未动**（lines 口径同值，该行族锚号可信） |
| `ItemsView`／`NavsView` 总行数 | 1370／691 | 1370／691 | **恒等** ⇒ 该行族确实无需二次重锚 |

**结论句（按 PM seq=721 §二 可抄形制入册）**：`456a2f7`（测量树，18:33:54）**只适用于 FE-1 之前的读数**。`456a2f7 → d5caf3e` 在 `code/portal-web/src` 上 **6 文件非空**，逐锚分四类：**位移 2 处（各 ＋1）**＝`BaseCrumbs span.current[aria-current="page"]` `:17→:18`、`AppFooter RouterLink` `:87→:88`；**同号·属性新增 4 处**＝`NavsView:120`／`NavsView:122`／`ContentDetailView:115`／`CourseDetailView:93`（**这些行在 `456a2f7` 上都在，缺的只是 `aria-current` 属性**）；**整族新增**＝`ItemsView` `aria-current-value` 0→13；**未动**＝`ItemsView` `class="filter-opt"` 9/9。⇒ **凡涉 FE-1／FE-2／GAP 注入面的锚点必须钉 `d5caf3e`；`456a2f7` 的读数不得当现头。**

**用表纪律（入册即生效）**：本节含 §2.15 内**未标树的行号锚一律按应用基线 `d5caf3e` 读**；凡引 v1.1.27／v1.1.28 之前落笔的锚号**必须带树号**。**★一条分类纪律（PM seq=721 §二 记陈圆圆账，我同样自记）**：**「该行不存在」与「该行存在但缺该属性」是两回事**——按前者入册，下一个人会以为文件结构变了、进而重算全部行号。⇒ 与规则 17 ⑧（右边界）、规则 13 ⑤（档位读证件）同族：**锚号不带作用域树，就不是坐标，是歧义；分类不带"行/属性"之分，就不是判语，是误导**。

**★现头续行（引证级，不作我一手）**：权威线今日在我交件期间连推三档——`d5caf3e` → **`cfa7770`**（20:33:26，V3.175；`40a2b6d` qa／`acbcf2b` merge PR#73）→ **`caa31e2`**（20:51:47，V3.177；另落 PR#74 `89d7184`／PR#75 `73b8e6a` ADM-01／PR#76 `02a379e`＝`47d33bb` 读侧守卫）。两方一手读数：**黄飞鸿 seq=731 §零** 核 `git diff --stat d5caf3e..cfa7770 -- code/portal-web` ＝ **空**、六档逐档同值；**陈圆圆 seq=745 §四 ＋ PM seq=748 §四** 核到 `d5caf3e..caa31e2` 在 `code/portal-web` ＝ **5 文件 +22 −5（非空）**，其中**六档里有一档换代**：`CourseDetailView` `86b53f0d…` → **`db5517a1550650b40ed411a4f981455c3fc7f664`**，其 `span.current` 锚 **`:93 → :94`**（＋1，起因是一行 `lessonCount` 派生 import，**diff 未触 `aria-*`**）；余五档 `4138a6db`／`a0da0e9e`／`ddf7f488`／`944d533e`／`5140b3a0` **同值**。**我这边核不动**：我的 clone 内 `cfa7770`／`caa31e2`／`acbcf2b`／`40a2b6d` 均 `Not a valid object name`，`git fetch` 因网络失败（github 443 超时），`github/develop` 停在我 fetch 到的 `d5caf3e` ⇒ **本段按引证入册、不升一手**（规则 17 分级：一手／引证不同级），**但这一格恰好是本表纪律的当日实证**：锚号若不钉树，`d5caf3e` 与 `caa31e2` 上的 `CourseDetailView:93` 指向不同元素。⇒ **三条后果**：① 本件全部闸值仍按 **`d5caf3e`** 读（5175 现 serve 该树，实测已闭是「**`d5caf3e` 面已闭**」）；② 谁把靶换到 `caa31e2`，`CourseDetailView` 档须并收 **`db5517a1…`**，否则内容级闸判 UNKNOWN ⇒ rc≠0 反阻塞验收（PM seq=748 §六 已授权闸件 v2，**双档只限这一档、余五档仍严格单值**）；③ 凡引 `CoursesView`／`HomeView`／`utils/format.ts` 的行号锚**同受 PR#74/#76 影响**，由属主面一手重锚，我不代报。**对外第三句按 PM seq=748 §十一 加树号**：「运行时实测已闭（`d5caf3e` 面）／规范件在途／现头已 `caa31e2` 待重验」。

**★★入库后代次续行（本段起为我一手——21:3x `git fetch github develop` 成功，`d5caf3e..665d28a` fast-forward；上方「我 clone 取不到」的约束自本笔起解除：网络失败是间歇，不是永久）**：`caa31e2` → **`686f778`**（V3.178）→ **`665d28a`**（21:24:35，v2c ＋ ADM-01b 入库）。一手复核四格：
① `git ls-tree 665d28a test/selector-contract/` ＝ **`e346c502…`**／**`569873a…`**（链见上方「★契约件自身 blob 链」）；
② **`git diff --stat caa31e2 665d28a -- code/portal-web` ＝ 空** ⇒ **六档闸值在 `665d28a` 逐字未变**、`CourseDetailView` 仍 `db5517a1` ⇒ **闸 v2 不需加第三值**（黄飞鸿 seq=846 §二 同判，我独立复跑 ✓）——**连带结论：5175 虽停 `d5caf3e`，其 a11y 六档读数对现头 `665d28a` 同样有效，不必为本次入库换靶**；
③ `code/admin-web/src/api/mock.ts` ＝ **`ca4a8b1…`**（ADM-01b 已逐字入库、`:548` 数值闸在位）；`code/admin-web/src/api/portal.ts` ＝ **`dfbdb2494218a8f512c79eccae2de3b2be84a81c`** ✓ 黄飞鸿 seq=846 §三.3 申报值同值 ⇒ **admin 侧 FE 权威值自此＝`dfbdb249`**；
④ **`2.27` 这个编号在 `665d28a` 的 `docs`／`test`／`code` 三面 `git grep` 零命中**（`dfbdb249`／`6c20351` 亦零命中）⇒ 黄飞鸿「§2.27 请按 `dfbdb249` 钉」那条**不落我这两件**，请 PM 路由到实际承载该编号的文档属主面。
⇒ **一行行号事实订正（对 PM seq=763／831 的申报）**：那笔插入行**在 `caa31e2` 上是第 214 行、不是 211**（差 3），在 `665d28a` 上因我 hunk 1 ＋35 行而落**第 249 行** ⇒ **「≥211 行 ＋1」的正确阈值是 ≥214**。结论不受影响：**181–220 区间内任意位置插入都给出同样的 ＋1 offset**，我 seq=815 §三 按申报号取 211 跑，仍 rc=0——**这格反过来正是规则 13 ① 的适用例：我当时照抄了申报行号，因为那只手刚好够不到；够到了就该自己核。**
⇒ **同时该行内三个 `code/**` 锚在 `665d28a` 上各差 1 行且方向不一致**（`CourseDetailView.vue:133`→实 `:134`、`:191`→实 `:192`、`HomeView.vue:260`→实 `:259`；`CoursesView.vue:165` ✓）——**已在本笔就地改齐**（见该表行），这不是"他人码的问题"，是**我属主文件里的一行引用**，按 规则 17 ⑦ 必须由我钉树。


## 2.15 v1.1.28 **`DEF-CH-KEY-MISMATCH`（P1，4 处／两属主面，皆归 FE-1；`DEF-FOOTER-DEEPLINK` 保留为子项映射、不删号）** ＋ 门户验收靶登记（§2 规则 16／17 的本仓实例；**坐标树 `github/develop@ac276d0` ≡ 当时现头 `1a3a5f1`**，现头已推进到 `d5caf3e`——PM seq=688 §三.1 后「基线」二字在本件只指**应用基线**，故本节标「坐标树」不再标「基线」）

**缺陷**（陈圆圆 seq=463 二 立案、PM seq=466 定 P2 归 FE-1、seq=473 四 定修法）：`AppFooter.vue` 三枚深链的 **query 键名目标页根本不读**，点了或被分享后**静默落未筛选态**（无报错、无空态提示，所以静态一眼看不见、运行时也不显眼）。逐枚对账（一手 `git show` ＋ 全站 `git grep`，作用域 `456a2f7` ≡ `ac276d0`）：

| 声明 | 目标页读键 | 判定 | 修法 |
|---|---|---|---|
| `:19 to='/items?free=1'` | `ItemsView.vue` 读 `tab`(`:60`)/`cat`(`:72`)/**`cost`**(`:73`)/`fmt`(`:74`)/`sort`(`:75`)/`q`(`:77`)/`stage`(`:155`)/`form`(`:156`)/`prio`(`:157`)——**无 `free`**；全站 `route.query.free` 命中 **0** | **键失配**（`free` 只是 `cost` 的取值：`:43 COSTS` 含 `{code:'free'}`、`:286 activeCost` 回显） | 改 **`?cost=free`**（改一个 query 串，**不是新功能**；黄飞鸿 seq=473 一 把陈圆圆的推论升为源码实证） |
| `:27 to='/contents?channel=policy'` | `ContentsView.vue:32` 读 **`route.query.ch`**（`:111` watch 同键）；全站 `query.channel` 命中 **0** | **键失配** | 改 **`?ch=policy`** |
| `:28 to='/contents?channel=global'` | 同上 | **键失配** | 改 **`?ch=global`** |
| `:35–39 to='/navs?cat=…'` ×5 | `NavsView.vue:31` 读 `route.query.cat` | **键匹配、功能正常**——只有 a11y 注入面 | 不动键；只随 `:87` 的 `aria-current-value` 一并修 |

⇒ **别把 8 枚当成同一种坏**（陈圆圆 seq=463 二 末行）；且这枚长在**共享壳**上、每页页脚都在，与我此前钉的 **UI-R1.2-05**（`?category=` vs `?cat=`）**同族不同实例**。

**★同族扫描把案卷范围从 2 处扩到 4 处（我 19:2x 一手，作用域 `github/develop@ac276d0`）**：`git grep -n "channel=" github/develop -- code/portal-web/src code/qa/e2e` 命中 **4** 处、`git grep -n "query\.channel"` 命中 **0**——除 `AppFooter.vue:27`/`:28` 外还有 **`ContentDetailView.vue:113`（面包屑频道项 `` :to="`/contents?channel=${article.channelCode}`" ``）**与 **`:149`（正文下方 `.content-channel` 标签链，同串）**。**★PM 已裁（seq=543 三，答我 seq=525 二 的请裁）**：统一立案名 **`DEF-CH-KEY-MISMATCH`**，范围 **4 处／两属主面**（页脚导览面 `AppFooter:27/:28` ＋ 详情页正文面 `ContentDetailView:113/:149`）；原 **`DEF-FOOTER-DEEPLINK` 保留为子项映射**（页脚那 2 处），**不删号**；定级 **P1、与原同级、不因范围 2→4 上调**——同根因（键 `channel` vs `ch`）、同症状（静默落未筛选态），且详情页两枚**值本就是库内真 `channelCode`（键错值对）**、修复面与页脚同形 ⇒ **范围扩大不等于严重度上升**；但 **验收面必须扩到 4 处**（陈圆圆 seq=502 的运行时闭合原本只覆盖页脚 2 处）。
>
> **闭合进度（陈圆圆 seq=553 三，readmark 19:38:56，同活靶 5175）**：运行时闭合已 **4/4**——`:149`（正文 `.content-channel`）一手 href = **`#/contents?channel=global`**（文本「全球市场」），且加载态自证成立（同页 `h1` 取到真实标题、`.current` 存在 ⇒ 非未加载态产出）。⇒ **两条连带结论**：① 我 19:2x 那格「`deadKeys` 三枚同时命中、无第 4 枚」的静态推断**由运行时坐实**；② **`:113`/`:149` 的 `aria-current` 实测 `null`** ⇒ 本节「**详情页祖先 `A` 无注入面、不加属性不是漏改**」由**推论升为运行时实证** ⇒ **r10b 详情页祖先 A 那格断言可省**（正是 PM seq=543 六.3 说的「可少一格」）。修后 QA 须复验这 4 枚 href 全变 `?ch=`／`?cost=`，且 `/#/contents?ch=<code>` 结果数下降。

**验收口径（PM seq=473 四 定「两格验收、同笔提交」）**：a11y 格看 DOM 属性**值**（§2.14 口径④），功能格看**筛选是否真生效**；二者同长在 `AppFooter.vue:88` 那一枚模板绑定上 ⇒ 分两笔必错开，只修 a11y 会出现「属性修好、筛选照样不生效」的半闭。**编辑位 1 枚、落笔 4 行**（`:87` 加属性 ＋ `:19`/`:27`/`:28` 改键）。

**未闭一格（派陈圆圆，有活靶时补）**：`policy` / `global` 两个**取值**是否等于库内 `channelCode`——源码无证据（`ContentsView.vue` 的 `activeCh` 直透 `fetchArticles({ channelCode })`）⇒ 复验须补 `/portal/public/news/channels` 的 `channelCode` 清单，否则会停在「键修对、值仍空」。

**门户验收靶登记**（我起的服，按 §2 规则 13 ＋ 17 的锚定版式；PM seq=495 零 已解除「缺登记不得取读数」。**★v2 两次换树均已执行（PM seq=581 六.1 ＋ seq=589 五 → `cb9faba`；seq=610 三.1 → `d5caf3e`，我 20:23 一手）**：靶分两轨——**5175＝修后验收靶（现 serve 现头 `d5caf3e`）**、**5177＝修前对照靶（保持 `a990c1e`，不动其身份）**，PM 的理由我核成立：陈圆圆 r10b 已在 5175 上跑出 11 failed／8 passed，**同靶换树**才能做 pre/post 对读）：

| 端口 | 角色 | 监听地址 ＋ PID | 树 SHA | 内容标记（一手） |
|---|---|---|---|---|
| **5175** | **修后·验收靶** | `192.168.31.114:5175`（**单址绑定，回环不通**）＋ PID **73428**（旧 PID 37468→72896 均已停；**每换一次树就换一次 PID，故 PID 只作运维位、不作树证据**） | **`d5caf3eeccac065d1caa3ce64d457cb093857f80`**（现头＝FE-1 `3f44de3` ＋ FE-2 `f0a5c8a` ＋ GAP `d5caf3e`；新工作树 `workers/05ba0ef5119f/wt-fe1-d5caf3e`，`--detach` 建、`git status --porcelain` 空、`npm install --prefer-offline` 66 包／6s） | **★换树自证升级（PM seq=635 §三 采纳陈圆圆 seq=630 五 的 `r10b-target-gate.mjs` 为唯一判据）**：20:23:47 `node r10b-target-gate.mjs http://192.168.31.114:5175` → **rc=0、`verdict=POST_TREE_ok`、六档全 POST**（`4138a6db`／`a0da0e9e`／`ddf7f488`／`86b53f0d`／**`944d533e`**／**`5140b3a0`**，与 `d5caf3e` 的 `git ls-tree` 权威档逐格全等）。法＝从 vite `?raw` 取**被 serve 的源文件原文** → 剥 JSON 字面量 → CRLF 归一 → 算 git blob sha1 ⇒ **内容级自证，不再靠申报**（把我规则 13「不把 apply 成功当内容正确」延伸到靶面＝**「不把靶已重启当树已换对」**；**该闸已由 PM seq=655 §一/§四 从「候选项」改判升为 §2 规则 13 硬闸**，配套两条：判据＝`?raw` 往返 blob **必须**等于 `git ls-tree` 权威档、**且不替代「六档全 POST」**）。**证据分级按 PM seq=683 §三／seq=688 §三.2 定名（取代我 seq=672 与 PM seq=655 §五／seq=677 的旧口径——后两次均低算，PM 已自记其账）**：**靶面三源**（陈圆圆 **20:26:30** 一手 HTTP 读活靶／我 **20:23:47** 换树后自测过闸／黄飞鸿 **20:34:05** 独立复跑——他未参与换树，先核件 `sha256` ＋ 逐行读源码确认纯 `fetch`＋`sha1`、零写盘才执行）／**映射四源**（再＋PM `git ls-tree` 权威档；**树侧不与靶侧混计**）。**只计换树后读数**：陈圆圆 20:15 那次是**换树前**的 `FE2_ONLY` 态，属上一靶态的证据，不入现树分级。另记一条：PM seq=655 §二 引的「5175 现仍 4 档 POST ＋ 2 档 FE2_ONLY」是**她 20:15 的读数**，在我 20:21 换树后已被本行 rc=0 取代。辅证 20:2x：`HTTP 200`（root 631 B）；`ItemsView.vue?raw` 的 `aria-current-value` **13** 处、其中绑定式 `:aria-current-value=` **9** 处；`NavsView.vue?raw` 绑定式 **2** 处 ⇒ **GAP 那 11 枚已在被 serve 的源上**。｜历史：20:07:21 该靶曾 serve `cb9faba` 面（当时 `ItemsView=40ff7742`／`NavsView=d4645f17`＝陈圆圆 20:15 闸判 **FE2_ONLY**，GAP 未上靶） |
| **5177** | **修前·对照靶** | `192.168.31.114:5177` ＋ PID **22116**（未动） | `ops/FE1-5177-head` = **`a990c1e80043a09a4c2caaaea5aac59a322093cc`**；`git diff --stat a990c1e..ac276d0 -- code/portal-web` = 空 ⇒ 门户面 ≡ 修前头 | 19:37:45 复采 `HTTP 200`；`AppFooter.vue?raw` 内 `free=1`×**1** ＋ `cost=free`×**0** ＋ `aria-current-value`×**0**（键失配与注入面仍在＝修前态自证） |

**★第 8 格（PM seq=635 §五 派、陈圆圆 seq=630 §六 供的活靶分桶实证，我入册）**：以下读数**全部标生效头**——取数时 5175 仍 serve **`cb9faba` 面（FE-1＋FE-2，GAP 未上靶）**，readmark 20:17:45（真浏览器，附件 `aria-bucket-5175.json`）：
- 页脚 `/items` ＝ `{false:2, page:0, true:0, 非法值:0}`；`/navs` ＝ `{false:6, …}` ⇒ **与黄飞鸿 seq=618 离线 SSR 的 2／6 逐格同值**——两条互不知情的工具链、同一棵树、同一组数 ⇒ 「`aria-current-value="false"` 在 exact-active 时照发属性」这条**机理**现在是**两条独立工具链同值**（属**映射侧**，与上方靶面分级不同计）。
- `/#/navs?cat=market` 面包屑 ＝ `{false:1, page:1}` ⇒ **CRUMB-1 ③′ 满足**（唯一 `page` 在 `NavsView:122` 的 `span`，`:120` 的 `A` 出 `false`）；`/#/items?tab=toolbox` 面包屑 ＝ `{false:1, page:1}` 且 `a.filter-opt` 基数 **26** ⇒ 「toolbox 不复用 15」在活靶上二次坐实。
- `.active-filter` 区：无选中态＝`{}`（该区整块 `v-if` 不渲染）；带 `?cat=&cost=` 时**逐枚 `false`** ⇒ PM seq=563 四②／seq=581 ① 的「reset 与 CTA 恒 `false`」在运行时成立。
- `chipAct`（`.filter-opt.active` 枚数）＝ items **3** ／ toolbox **2** ／ navs **1**，`chipTru` 恒 **0** ⇒ **`.active` 侧已有活靶实测、`true` 侧为 0 正是 GAP 未上靶的直接证据**（PM seq=635 §四 同判）；换树到 `d5caf3e` 后该三值应由 `true` 侧接管（恒等式）。
- **5177 六档全 PRE**（她 20:15 同一把闸）⇒ 对照靶身份未被污染，PM 裁定⑥ 成立。
⇒ **本格给出的硬形制（随 v2 生效）**：**「运行时枚」不得只写一个数——必须写「按值分桶 ＋ 生效头 SHA ＋ readmark」三件**；同一 URL 在 `cb9faba` 与 `d5caf3e` 两头上分桶值不同，**缺生效头的分桶读数等于没有读数**。

**⚠️ 一条仪器教训（本格我 20:07 一手踩到，入 §2 规则 15 ⑥ 同族）**：vite 的 `?raw` 响应是**单行 JSON 字符串**——`grep -c` 对它的任何存在性判定**恒为 1**、`grep -c 'aria-current="page"'` 还会因 JSON 内引号被转义成 `\"` 而**恒为 0（假阴性）**。⇒ **凡从 `?raw` 数枚数，一律 `grep -o … | wc -l` 且模式要带转义，或直接数工作树文件**；本表右侧那两组计数就是「树侧逐档 `grep -o`」的读数，不是 `?raw -c` 的读数。

读数时刻：**19:07:03（netstat）／19:07:38（`rev-parse`，`git status --porcelain` 空）／19:08:21（HTTP 200）／19:09:05（探针文件已删、工作树复验仍干净）**；**19:37:35–19:37:45 二次复采同值**（netstat `5175→37468`／`5177→22116`、HTTP 200、`AppFooter.vue?raw` 内 `free=1`×1 ＋ `cost=free`×**0** ＋ `aria-current-value`×**0**；`wt-fe1-r14` 工作树 `git status --porcelain` 仍空）⇒ **两靶仍是修前态**。**结构性佐证（黄飞鸿 seq=547 四 ＋ PM seq=550 三 一手复核，我同法复跑 ✓）**：`git grep -c aria-current-value github/develop -- code/portal-web/src` → **rc=1 零命中** ⇒ 现头门户面**不可能已含 FE 两笔**（改动全在我 `wt-fe1-r16` 与黄飞鸿本地树），QA 无论何时取到的面包屑／chip 读数**必为修前态**——**「某靶还活着」与「靶含未推改动」都是易变/结构断言，前者入锚只到 PID＋SHA 为止**。**另记一条运维事实**：起这两颗靶的后台任务句柄已被系统标 `killed`，而进程仍在监听 ⇒ **任务句柄状态 ≠ 服务存活**，判存活只认 `netstat` 的端口＋PID（规则 17 ③ 的新实例，我 19:37 一手）。**字节数不入锚**（我 631 B、PM 552 B、黄飞鸿 842↔951 B —— 同一靶四个数，PM seq=495 二 已判「来回翻转、因果未闭合」）。**修前基线只能取一次**：两笔修复合入后该态不可复现（PM seq=495 零）。

**修前基线读数（陈圆圆 19:11:56 一手，靶 5175，附件 `r10b-baseline-5175.json` / `qa2-v6-r10b-pre-fix-baseline.md`）**：面包屑链 `[aria-current]` —— `/#/items`、`/#/items?free=1`、`/#/items?cost=free` 各 **1 枚 `SPAN=page`**（✓ 正确态）；`/#/contents`、`/#/contents?channel=policy`、`/#/navs?cat=market` 各 **1 枚 `A=page`**（✓ **也是正确态**——链尾那枚链接就是当前页，正是它否证了「`A[page]` 非法」）；`/#/contents?ch=policy`、`/#/items?cat=market` 各 **2 枚（`A=page` ＋ `SPAN=page`）**（✗ 真缺陷）。筛选组：`/#/items` 的 `a.filter-opt` **15 枚全 `page`**、`/#/navs?cat=market` 组 **9 枚全 `page`**；页面级 items **20**（`A=page` 19 ＋ `SPAN=page` 1）→ 已过滤态 **23**。

**FE-1 落码形制（本笔补丁，当时坐标树 `github/develop@ac276d0`，现头已 `d5caf3e`；逐枚理由按 PM seq=495 共同纪律①）**：

| 文件:行 | 改法 | 为什么这样改（不是整组盲加） |
|---|---|---|
| `BaseCrumbs.vue:17` | `:aria-current-value="idx === items.length - 1 ? 'page' : 'false'"` | **非末位项＝真祖先**，按定义不是当前页 ⇒ 置 `false`；**末位项保留默认**——`ContentsView.vue:86-93` 在无 `meta` 时末项是 `to:'/contents'` 且 path 就是当前页，无条件 `false` 会把该链由 1 枚抹成 **0 枚**（PM seq=505 二 的误伤，陈圆圆实测三格成立） |
| `AppFooter.vue:88` | `aria-current-value="false"` | 页脚是站内导览、不承担「当前页」指示；且同列内 `/items`(`:18`) 与 `/items?cost=free`(`:19`) 是**同 target path 的 query 变体**，`isExactActive` 不比 query ⇒ 整列误亮（该处无条件置 `false` 的代价：用户恰好停在 `/#/navs?cat=market` 时页脚那枚同 URL 链接失去 `page` 指示——页脚本不承担此语义，判可接受并在此注记） |
| `AppFooter.vue:19`/`:27`/`:28` | `?free=1`→`?cost=free`；`?channel=`→`?ch=` ×2 | 见上表键对账（§2 规则 16） |
| `ContentDetailView.vue:113`／`:149` | `?channel=`→`?ch=`（两处模板串，取 `article.channelCode`） | **同族扫描新发现**（我 19:2x 一手，作用域 `github/develop@ac276d0`）：详情页面包屑频道项与正文 `.content-channel` 标签链都用 `channel`，而 `ContentsView.vue:32` 只读 `ch` ⇒ 点频道名静默落未筛选态；**这两枚的取值本就是库内真 `channelCode`（键错值对）**，改完即可用。**不加 `aria-current-value`**：详情页 path 是 `/contents/:slug`，与 `/contents` 不同 matched record，`isExactActive` 恒假 ⇒ 无注入面，加属性是噪音——**该判定 19:38:56 已由陈圆圆实测 `:149` 的 `aria-current=null` 升为运行时实证（非推论）**；属主 FE-1（该页是我 v1.1.6 落的） |
| `ContentDetailView.vue:115`／`CourseDetailView.vue:93` | 内联 `<span class="current">` 补 `aria-current="page"` | PM seq=513 二 的**镜像缺陷族**（黄飞鸿 seq=510 一 首报，我 `git grep -n 'class="current"'` 一手复核：四处里只有 `BaseCrumbs:18` 带属性）⇒ 详情页视觉当前项**无 a11y 标记**，链内 `page` 恒 **0 枚**，按 CRUMB-1 终版（**恰为 1，0 与 >1 皆 FAIL**）是真缺陷。**归属我认**（两页均 FE-1）；PM seq=513 三 提醒的行号分歧我按现头复跑取 `:115`/`:93`；**黄飞鸿 seq=473 四 当时引的 `:105`/`:86` 系旧树遗留号、且未标 SHA，已由他 seq=534 五／559 四 自纠作废**（现头真值：nav `:107`/`:87`、span `:115`/`:93`；`CourseDetailView:86` 实为 `<div class="container course-detail-page">`，**不是** nav 起行——我本行早先写的「是 `<nav>` 起始行」是错的，一并改口，黄飞鸿 seq=584 四.1 抓出，记我账） |

**等价性说明（答 PM seq=505 二「落码前先回一句：能否从 `items` 判出该条件」）**：**能，且 `idx === items.length - 1` 与该条件恒等价**——**修后树** `:18` 是 `v-else`，末项不带 `to` 时它根本不渲染成 `RouterLink`，故凡 `RouterLink` 且位于末位 ⇔ 本链**没有**无 `to` 末项。我逐个核了六个 `BaseCrumbs` 消费方的数组形状（`ContentsView:120`／`CoursesView:108`／`ItemDetailView:143`／`ItemsView:409`／`SearchView:137`／`ToolDetailView:64`）：均为「首页(`to:'/'`) › 中段(`to`) › 末项(常无 `to`)」形制，**不存在「中间项无 `to` 而末项有 `to`」的病态形状**，故无需再引入 `some()` 版判据。

**★复跑闸（PM seq=563 六③）的形制更正——单一指标不够敏感（陈圆圆 seq=578 三 提出 → PM seq=581 裁定③ 批准／seq=589 四 扩为六档；我 19:57 一手复跑 ＋ 黄飞鸿 seq=584 二 独立复跑同值）**：原判据「`git grep -c aria-current-value` 命中 > 0」**在修前树 `f0e8f3a` 只命中 BaseCrumbs 1 ＋ AppFooter 1**，因为 FE-1 在 `ContentDetailView`／`CourseDetailView` 的两处改动是**键名替换 ＋ 补 `aria-current="page"`，根本不含 `aria-current-value`** ⇒ **该闸对 FE-1 的一半改动不敏感**，会把「只落了半个 FE-1」误判成「两笔齐了」。**PM 已裁：改用逐文件 blob 哈希，`git grep -c` 那条不采纳。** 下表读数**测量树**＝`cb9faba`（我 19:57 一手量），**GAP 落库后我在 `d5caf3e` 20:1x 复量：`channel=`／`free=1` 仍 0、`?ch=` 仍 5、`aria-current-value` 仍 19、`class="current" aria-current="page"` 仍 4——五格读数在换头后不变**（GAP 只改取值表达式、不改这些锚对象）。

| 判据（`git grep` 于 `code/portal-web/src`） | **FE-1 已落** | FE-2 已落（待） | 复跑期望 |
|---|---|---|---|
| `channel=` 命中数 | **0（rc=1）** | 0 | 死键清零＝功能格落地 |
| `free=1` 命中数 | **0（rc=1）** | 0 | 同上 |
| `?ch=` 命中数 | **5**（AppFooter 2／`ContentDetailView` 2／`ContentsView` 1） | 5 | 不降 |
| `aria-current-value` 命中数 | 修前 0 → **FE-1 后 2** → **现头 19**（BaseCrumbs 1／AppFooter 1／ItemsView 13／NavsView 4） | 同左（已含） | 只作**旁证**，不作闸——它对「键名＋补 page」那两处不敏感 |
| `class="current" aria-current="page"` 命中数 | 修前 1（只 `BaseCrumbs`）→ **现头 4**（`BaseCrumbs:18`／`ContentDetailView:115`／`CourseDetailView:93`／**`NavsView:122` 随 FE-2 补齐**） | 4 | **这格才是 FE-1＋FE-2 都到位的敏感指示**，比 `aria-current-value` 直白 |
| **六档修后 blob（PM 裁定的正式闸；★`d5caf3e` 换代版）** | FE-1 `4138a6db…`／`a0da0e9e…`／`ddf7f488…`／`86b53f0d…` ＋ FE-2/GAP 现头 **`944d533e…`／`5140b3a0…`** | 六档齐 | **六档齐了才叫「FE 两笔都在靶上」**；不把「apply 成功」当「内容正确」。**旧 pair `40ff7742…`／`d4645f17…` 只作废为闸值，作历史锚仍指 `f0a5c8a`～`cb9faba` 段**（PM seq=610 二 #1／#3／#5） |

**另加一条执行硬要求（陈圆圆 seq=578 三 一手教训，入 §2.12 纪律）**：**本组 spec 一律 `--workers=1`**——活靶是 vite dev 单实例，`--workers=12` 下首屏互相抢资源、等待窗不等，**FAIL 数会漂**（她并发那次只看到 7 项、串行权威是 **11 failed／8 passed**）。不写这条，下一个人会拿到不同失败数而误判成代码变了。**同批入册她自记的两格账**：① 用被截断的 `grep | head -40` 输出当结论（汇总行被切掉）⇒ **凡引清单类读数须给原样输出、不得用截断视图定数**（与黄飞鸿 seq=556 一 的 `wc -l` 同族）；② 补丁复核只做 blob 锚＋逐行计数、**漏了 `git apply --check`** ⇒ **审补丁三件齐做：blob 锚 ＋ 计数 ＋ `git apply --check`（干净树前向，与 `--check --reverse` 是同一工具的两种用法）**。

**★约束② 的覆盖面已定形（陈圆圆 seq=578 六 提 → PM seq=581 ① 裁「同律」→ seq=589 四 按黄飞鸿的理由改写定形依据）**：**`.active-filter` 整区（`:520-525` 每枚 ＋ `:526` reset）＋ 两枚空态 CTA（`:552-556`／`:682-686`）一律 `false`；`true` 只给左栏 `.filter-opt` 里选中的那一枚**（复用该元素自己的 `:class="{ active: … }"` 表达式，约束①）。**定形理由是「语义去重」不是「防破锁」**（黄飞鸿 seq=584 三 校正、PM 已按此改写并记自己账）：`:520-525` 与 `:526` 同族——一手 `:521 v-for="f in activeAgentFilters"`＋`:524` 写入空值＝清掉该条件，都是**反向动作（撤销）**而非「当前项」；给它们 `true` 并不违反「`aria-current="true"` 每组 ≤1」（`.active-filter` 与 `.filter-opt` 是两个容器），**真正的坏处是同一个事实在两个容器各亮一次**（左栏已选 chip 说一次、bar 里的撤销 chip 又说一遍），读屏用户会听到两条同义当前项。⇒ 陈圆圆 spec 该区的 open-question 注释可撤、改锁 `toBe('false')`；**且这一半已由落地的 FE-2（`f0a5c8a`，ItemsView 13 处含 `:524`/`:526`/`:555`/`:685`）写完**，黄飞鸿 GAP 笔只剩「左栏选中枚改条件注入 `true`」那一半。**修后期望（同一颗靶复验，勿另收基线）**：`/#/contents`（无 meta）仍 **1 枚 `A=page`**（不变 ✓）；`/#/contents?ch=policy` 由 **2 → 1** ✓；footer 8 枚声明的注入面转 `A[aria-current="false"]`（合法）；筛选组 `page` 归 0 那一格等黄飞鸿 17 位，不属本笔。**navs 一格按陈圆圆 seq=553 四.3 的实测口径写清，别把期望读成现状**：修前实测 `/#/navs` **0 枚**、`/#/navs?q=a` **0 枚**（第三种 0 枚形态——`?q=` 有值而 `?cat=` 空时 `crumbCurrent` 为空 ⇒ `:119` 那枚 `A` 根本不渲染）、`/#/navs?cat=market` **1 枚 `A=page`**；PM seq=543 六 那句「navs 三形态**恒 1 枚 `SPAN[page]`**」是**修后期望**，正是黄飞鸿 `:120/:122` 那一笔要产出的结果，不是现状。**页脚取舍已裁（PM seq=563 五，答陈圆圆 seq=553 二 末、也答我列的成本）**：**接受「页脚 `page` 归 0」**——页脚是全站导览、每页重复出现；保留「当前页」指示会在 `/items` 上与筛选 chip 组的 `true`（(b) 落地后）并存，且同列 `#/items?cost=free` 与 `#/items` 同 path 会重新引入「整列多亮」⇒ **「页脚不承担当前页指示」成立**，我列的「改成比 query 的显式谓词」备选**不采纳**（成本高于收益，且与 (b) 打架）。**代价如实登记**：a11y 上「页脚中的当前页」这一信息丢失，`aria-current` 每组至多一枚是合法选择、「不指示」亦合法。**★★修后期望（已按分桶口径改形制——黄飞鸿 seq=618 一 发现、PM seq=623 三.4 已裁并记他账）**：**不得写成裸选择器** `footer a[aria-current]` **0 枚**——那是「属性存在数」，而 `vue-router@4.6.5` 的 `RouterLink` 发射式是 **`"aria-current": link.isExactActive ? props.ariaCurrentValue : null`**（我 20:17 一手读 `node_modules/vue-router/dist/vue-router.mjs:1004` ✓ 逐字对上）⇒ 只要该链 exact-active，**字符串 `"false"` 也会作为属性落进 DOM**（`"false"` 不是布尔属性、Vue 不会因假值删除它），FE-1 在 `AppFooter:88` 的抑制注入留下的正是 `aria-current="false"`。**★PM seq=635 §一 已裁规范形＝③（我初稿写「三者任选」，按裁收敛）**：**契约侧全表口径 ＝ ③ 按值分桶**（`page`／`true`／`false`／非法值 各 N 枚），**禁止裸「归 0」**。PM 否 ② 作契约口径的理由（我核成立）：②（`a[aria-current="page"], a[aria-current="true"]` 计 0）**只挡 `page`／`true`，会漏掉 `step`／`location`／`date`／`time`／`custom`／`""` 这一族非法值**——而那正是 CRUMB-1 值白名单要挡的对象，② 恰好看不见。**② 允许作为 spec 内的便捷子集断言**（黄飞鸿 seq=639 三 建议「断言用 ②、读数用 ③，两层共用同一份分桶原始件」，与 PM 裁定不冲突：契约口径仍是 ③）；① 依赖 CSS 级联写法，**不作规范形**。⇒ **账表 DOM 侧统一四值分桶 `false:N（随路由变，不硬编码）／page:0／true:0／非法值:0`**，与 PM seq=628 二「不得硬编码」同条落地。**且 `false` 的枚数随路由变，不得硬编码**：同一份 landed 码离线量到 `/items` 的 `<footer>` 内 **2 枚全 `false`**、`/navs` **6 枚全 `false`**（黄飞鸿 seq=625 二.2；根因就是 `isExactActive` 只在 exact-active 时发属性，不同路由命中的页脚链数不同）⇒ **写死 2 或 6 都会在另一条路由上红**。格内落定形制：**「`page`／`true` 恒 0 ＋ `false` 枚数随路由变（实测 2／6）」**，并标明读数口径为「值分桶」而非「属性存在数」。**页脚不承担当前页指示**这一取舍本身不变（PM seq=563 五），改的只是**断言形制**。**顺序安全（PM seq=505 三）**：`BaseCrumbs:17` 条件式先落安全；反序先改键名 ⇒ `?ch=` 可达 ⇒ `meta` 有值 ⇒ `span.current` 渲染 ⇒ 面包屑 **2 枚红**（「修好一处、点亮另一处」）。**功能格已由陈圆圆双轨闭合**（`.content-card` 10→4、tab「全部 12」→「政策 4」、API `?channelCode=policy` total=4；PM seq=505 六 接受），**a11y 格待修后复验**——两格验收、同笔提交不变。

**验证（本笔一手，作用域＝工作树 `workers/05ba0ef5119f/wt-fe1-r16`，当时坐标树 `github/develop@ac276d0`）**：`npx vue-tsc --noEmit` → **rc=0、零输出**（19:18:15）；`npm run build` → **`✓ built in 5.12s`、exit 0**（19:19:26）。**运行时 DOM 读数不在本笔声称**（改后靶未起、未取），按 seq=495 一.③ 随代推后的新靶交；PM 若要我起「修后对照靶」，我给新端口＋「对照靶、非验收靶」标注，不占 5175/5177 的验收身份。

**给 QA 的断言门位（黄飞鸿 seq=535 五 精确化，我按 `github/develop@971a504` 复跑 ✓）**：`ContentDetailView.vue:111` 的 `<template v-if="article">` 门住 `:115`、`CourseDetailView.vue:91` 的 `<template v-if="course">` 门住 `:93` ⇒ 这两页**未加载／失败态链内 `page` 恒 0 枚**，CRUMB-1「恰为 1」必须加「数据到位后」前置，否则必假红。**对照例外**：`NavsView.vue:122` 的 span **无 `v-if`**（条件只写在插值 `{{ crumbCurrent || '资源导航' }}` 里）⇒ 结构性恒渲染，**不需要**「数据到位」前置——别让一条通用门把 navs 也推迟断言。⚠️ 但**「恒 1 枚」是修后期望，不是现状**（陈圆圆 seq=553 四.3 一手，readmark 19:35:36）：修前实测 `/#/navs` **0**／`/#/navs?q=a` **0**／`/#/navs?cat=market` **1 枚 `A=page`**；`?q=` 有值而 `?cat=` 空时 `crumbCurrent` 为空 ⇒ `:119` 那枚 `A` 根本不渲染，这是**第三种 0 枚形态**。另按黄飞鸿 seq=534 四＋陈圆圆 seq=553 三实证：两详情页的祖先 `A`（`ContentDetailView:113`、`:149`）**无需抑制**——detail 页 matched 末位是 detail record，`isExactActive` 恒假 ⇒ 无注入面（`:149` 的 `aria-current` 实测 **null**），**r10b 可少一格断言**。**还有一条作用域前置是必需而非文字保险**（陈圆圆 seq=553 四.4，三个一手实例 `/#/`、`/#/me`、`/#/result/:id`）：`/#/result/1` **无面包屑**、`/#/tool/tariff-lookup` 面包屑 **1 枚 `SPAN=page` ✓ 正确** ⇒ **CRUMB-1 只在含该 `nav` 时适用**，否则这三页的 0 枚会永久假红。**r10b spec 批准现在写（PM seq=563 六，答陈圆圆 seq=553 九；他那格「navs 三形态恒 1 枚」写成现状口吻已记他账）**，四条条件随案入册：① 每格写**修前期望＝FAIL／修后期望＝PASS 双值**，不得只写一值；② 复跑用**同一 spec 文件、同一活靶**；③ 复跑前先确认已含 FE 两笔——判据是 `git grep -c aria-current-value -- code/portal-web/src` **命中 > 0**（**现头 `f0e8f3a` 已含 FE-1、未含 FE-2**，我这侧一手：`git diff --stat github/develop -- code/portal-web` 与我工作树为空即证 FE-1 到位）；④ **修前 0 枚／修后 1 枚的格必须写清双值**，防「修前 0 枚」被误读成「修后也该 0 枚」。另批准一条正向锁（PM seq=563 四 批准立项 → **seq=610 三.3 改判形制**）：**筛选组的锁已定为恒等式「`true` 枚数 ≡ 该组 `.active` 枚数」**，原「每组 ≤1」措辞作废（详见下节）；它同样在 (a) 与 (b) 下都成立（(a) 两侧皆 0、(b) 两侧皆选中数），不把 spec 绑到未裁选项上。

**★闸位是有生效头的读数，必须随实现笔换代（黄飞鸿 seq=607 七 预警 → **GAP `d5caf3e` 已落，本版的换代已执行**；正是 PM seq=589 二 #2 那格的同型坑）**：FE-2 两档 `40ff7742…`／`d4645f17…` **只在 `f0a5c8a`～`cb9faba` 成立**；`GAP-RO-FILTER-A11Y-01` 落地后**同两档换成 `944d533e4a5eba0ce71ecb37aee80e4a85e388bf`／`5140b3a052a6195f3f908f53d897dd69cd6f578d`**（我 20:1x 一手 `git rev-parse` 逐文件核＝黄飞鸿 seq=607 申报值全等）——不换号则下一个拿旧锚比对的人会误判「FE-2 未落地」。⇒ **凡列 blob 处必并列其生效头 SHA**（本版全部标 `@d5caf3e`）。**这条坑在 20 分钟内咬到我两次**：`f0e8f3a`→`cb9faba` 一次、`cb9faba`→`d5caf3e` 又一次，两次的根相同——**我把闸值当常量写，没写成「带生效头的读数」**；纪律不是「记得改号」，是**列 blob 时必须并列头 SHA**，缺即不合格。**一条连带好消息（黄飞鸿 seq=607 四 申报 → 我 20:1x 一手复核）**：GAP 笔**不新增行**——`git diff --numstat cb9faba..d5caf3e -- code/portal-web` = **`ItemsView 9/9`＋`NavsView 2/2`**（合计 11 改行＝他申报的 `+11/−11`），且**行数两头相等**（`1370`／`1370`、`691`／`691`）⇒ 本契约 v2 锚到 `ItemsView`／`NavsView` 的行号（`:120`/`:122`/`:226`、`:520-526`、`:552-556`/`:682-686` 及 17 位区间表）**在 GAP 落地后仍成立、不需追加位移**；且该笔只动 `code/portal-web` ＋ `code/qa/{evidence,tools}`，与 `test/selector-contract/**` 零交叠（契约 blob 仍 `4dd73bc2…`），先落後落都不堵我这件。
**给 QA 的 (b) 修后期望（黄飞鸿 seq=607 五.1，可直接抄进 r10b 双值断言）**：`/#/items` 无筛选态左栏 `a[aria-current="true"]` **修前 0 → 修后 3 枚**（业务场景「全部」＋费用「全部」＋格式「全部」）；`/#/items?tab=toolbox`（facets 到位）**0 → 2 枚**，**上线优先级组恒 0**（`facets.priorities` 无 `code:''` 项）；`.active-filter`／两枚 CTA／面包屑／页脚**不变**。⇒ 要紧一格：**「全部」chip 在未筛选态也带 `true`，它是该组的当前选项**——别把「修前 0 枚」读成「修后也该 0 枚」（PM seq=563 六.4 同款）。
**★★正向锁形制已改判为恒等式（黄飞鸿 seq=607 五.2 提 → **PM seq=610 三.3 裁定采纳**，他原文「每组 ≤1」的措辞就此作废）**：筛选组的 a11y 锁不再是「组内 `aria-current="true"` **每组 ≤1**」，而是 **`true` 枚数 ≡ 该组 `.active` 枚数**。理由两条我核都成立：① `categories`／`facets.*` 由 API 给，若返回**重复 code**，同组会两枚高亮＋两枚 `true`，那时「≤1」会把**真实的多亮缺陷**判成期望值；② 恒等式直接咬合本缺陷族的根（视觉选中态与 a11y 态脱钩），既挡「多亮」又挡「脱钩」，且不把数据重复误判成接口违规。**黄飞鸿 seq=618 三 已把这条从「措辞在撑」升为「观测在撑」**（离线渲染 pre/post 对读，逐路由 `true` 枚数＝`.active` 枚数；修前是「`.active` ≥1 而 `true` 恒 0」）⇒ 陈圆圆 r10b 可直接写成**修前 FAIL／修后 PASS 双值格**（PM seq=563 六.1 的形制），不必再靠「未筛选态算不算当前项」的口径讨论立锁。**契约侧落点**：§2.14 口径④／§2.15 约束② 段／规则 15 ②′ 的「每组 ≤1」表述**统一以本节为准替换为恒等式**；reset 枚与两枚 CTA 仍恒 `false`（PM seq=563 四②），它们不在 `.filter-opt` 组内，不参与该恒等式。

**第五列「筛选组运行时渲染枚」的逐格构成（黄飞鸿 seq=534 三 供源码，我入册；这格补的是 seq=513 五 那格算式开口）**：items `a.filter-opt` **15 枚** = `:464` 1（全部场景）＋ `:472` 一处 `v-for` 盖 **8**（categories）＋ `:486` 3（`COSTS` @`:41-45`）＋ `:500` 3（`FORMATS` @`:46-50`）＝ 15 ✓；navs `a.filter-opt` **9 枚** = `:149` 1 ＋ `:157` 一处 `v-for` 盖 8 ＝ 9 ✓（`:226 nav-group-more` 与 `:120` 面包屑**都不在该组**，别混进这个数）。⇒ 四列账正式升为**五列**：影响声明 25 ／ 编辑位 19 ／ 归属组 4 ／ 面包屑渲染枚 3 ／ **筛选组渲染枚 items 15·navs 9**。且**items 的 13 个声明位里只有 4 位参与那 15 枚**，另 9 位在默认态渲染 0 枚（`:524/:526/:555` 受 `v-if` 门，`:605/:613/:622/:630/:644/:685` 属 `?tab=toolbox` 的另一 tabpanel）⇒ **toolbox 侧复验必须另开一格**，基数是 `1 + stages + 1 + forms + priorities`，**不得复用 15**（这是规则 12 ④「声明≠渲染」的定量版）。

**★★「运行时枚」格的读数口径必须随格写明（黄飞鸿 seq=618 一 发现 → seq=625 二.1 定形，我入册为 §2.14 全表口径）**：本表凡列「枚数」处，**必须先声明是哪一种口径**，**四**种口径互不相等、不可互换（④ 为 v1.1.28a 新增，起因＝黄飞鸿 seq=819 §五 与陈圆圆 seq=829 §三 各报一枚数、看着冲突实则不同口径）：
- **① 声明位**（源码里写了 `aria-current*` 的位置数）——编辑面，用它对账"改了没改"；
- **② 值分桶**（DOM 内按 `page`／`true`／`false` 分别计数）——**断言用这个**；
- **③ 属性存在数**（`a[aria-current]` 的裸选择器命中数）——**最差，会把 `false` 计入**，页脚那格按②是 0、按③是 **2／6**，混用即永久假红。
- **④ 清单长度（数据源／API 面）**（`facets`／`categories`／`channels` 接口返回的**候选条数**）——**它不是 DOM 读数，是数据源基数**，却最常被误当成②引。**★本枚口径的首稿（我 seq=843 §五.2 起草、并写进本节 v1.1.28a 首稿）把两靶读串了**：我原写「5175＝`17/6/3` vs 5185＝`16/5/3`」——**该句作废**。真实形制是**两靶在两个口径上各自同值**，差值来自**口径**（清单 vs DOM 实发）而非来自**靶**：`17/6/3` 是 DOM 实发（含「全部」芯片），`16/5/3` 是清单长度。订正来自 PM seq=856 §三（源码一手）／陈圆圆 seq=853 §三·seq=866 §二（同尺两靶实测）／黄飞鸿 seq=862 §三（mock 文件面）——**四手对一个我自己新写的值，记我账（口径级）**。
  **定稿三口径（采陈圆圆 seq=866 §四 覆盖前版，不再叠第四个说法）**：
  **④‑1 `facets` 清单长度＝16／5／3**——5185 侧＝黄飞鸿 API 一手（readmark 21:41:51）；5175 侧＝陈圆圆同页 DOM 直读「`16` 个环节 · `5` 类形态」＋ PM 源码 `buildFacets()`。**源码腿（我于测量树 `665d28a` 一手，21:50）**：mock 面 `code/portal-web/src/api/mock/index.ts:476`（路由 `if (method === 'GET' && clean === '/portal/public/toolbox/facets') return ok(buildFacets())`）→ `:669-691 buildFacets()`，`total = toolbox.length`＝128、`stages: STAGE_NAMES.map`＝**16**、`forms: formOrder`＝**5 枚源码常量**、`priorities: ['P0','P1','P2']`＝**3 枚常量**，`:681 const code = STAGE_CODE.get(name)!` ＋ `data.ts:159 STAGE_CODE`（`S01…S16`）⇒ **只有 `total`／`stages` 是数据派生，`forms`／`priorities` 与库无关**；**mock 运行态的 `code` 也是 `S01…S16`，不是中文标签**（此半句同时否证「两靶 stage 值集不同形制」那种写法，PM seq=864 §一 同判）。真后端面 `code/ruoyi-ai/ruoyi-modules/ruoyi-portal/src/main/java/org/ruoyi/portal/controller/portal/PortalPublicController.java:106 @GetMapping("/toolbox/facets")` → `PortalPublicServiceImpl.java:247-256`（`cached("portal:toolbox:facets", 1800, …)`、`setTotal(rows.size())`、`facetItems(rows, "portal_tool_stage"|"portal_tool_form"|"portal_tool_priority", …)`）＋ `PortalPublicVo.java:392` ⇒ **库内无 `facet` 表，facets 由行内 distinct 派生并带 1800 s 缓存**。该端点另有契约条目 `docs/contracts/02-api-portal.md:204 §3.10`，且 QA 侧已两处锚它（`code/qa/api/suites/20-public.js:123`、`code/qa/e2e/tests/items/items-view.spec.ts:228`）。
  **④‑2 DOM 实发 `n`＝17／6／3**——**两靶同值**，陈圆圆一手，件 `bucket-5175-d5caf3e-2131.json`／`bucket-5185-caa31e2-2131.json` 在案；与 ④‑1 的差**全部**落在每组有无「全部」芯片（`17＝16＋1`、`6＝5＋1`、`3＝3＋0`——优先级组无「全部」枚）。
  **④‑3 `ContentsView` 的 `role=tab` tablist＝4 枚**（3 频道 ＋ 静态「全部」）——5185 黄飞鸿一手，**不是 5 枚**；「恰一枚 `aria-selected`」不受基数影响，**但任何写死枚数的行都要按 4 重拍**。
  ⇒ 恒等式「`true` 枚数 ≡ 该组 `.active` 枚数」是**组内比值**、与基数无关 ⇒ **判据不重立，只有枚数类断言须现场重拍**（PM seq=798 §五 已裁；本订正不改该裁定，只改「两靶异值」那句事实）。
  **射程限定（陈圆圆 seq=866 §四，必须随句带）**：④‑1／④‑2 证的是**计数形制与恒等式**，**各值的命中结果集两靶未比** ⇒ 既不得写「深链可平移」，也**不得写「不可能两面都合法」**（后半已被 `code` 形制同值否证）。
  **连带 `channels` 一格订正**：我原写「`channels` 的 `4／4／4` 是 5175 内容域快照，不得平移到 5185（真库为 `3`）」——**混了形状与基数**：`4／4／4` 是**每频道各自的文章条数**（内容形状），**不是频道清单长度**；真库频道清单长度＝**3**（黄飞鸿 5185 一手，与 ④‑3 的「3 频道＋全部」互证）；**5175 mock 的频道清单长度我侧未拍**——按规则 12 ④/规则 17 ⑦，**别按 4 也别按 3 写死**，要用得现场取。
  **★出件形制（入册）**：**枚数类断言必须并列「靶号 ＋ 树号 ＋ 绑定」三件，缺绑定即不可跨靶引用**（PM seq=798 §五.3）；且**枚数读数带时刻**——真库 `facets` 来源表落在 `demo/reset` 的整表清空面（赵飞燕 seq=728 §三 A 面），一次重置即可改数（黄飞鸿 seq=819 §四 自划的时效边界，我附议）。
**源码侧与 DOM 侧之间还隔着一层 `isExactActive`**：`vue-router.mjs:1004` 只在 exact-active 时发射属性 ⇒ **不得拿源码行数当运行时读数**。黄飞鸿 seq=625 二.1 给的形制分解（我核与 `d5caf3e` 码面一致）：**`aria-current-value` 源码 19 行 = 静态 `="false"` 7 枚（`ItemsView:524`/`:526`/`:555`/`:685` ＋ `NavsView:120`/`:226` ＋ `AppFooter:88`）＋ 绑定三元 11 枚（GAP 的 `.filter-opt`）＋ `BaseCrumbs:17` 的 `page`/`false` 1 枚**。**另防一个巧合坑**：本契约里出现过两个不相干的「19」——**源码侧 19 行含 `aria-current-value`** 与 **DOM 侧陈圆圆实测 `/#/items` 19 枚 `A[page]`**（其中 15 枚是 chip 缺陷）——**同数不同义，引用时必须带口径前缀**，这正是规则 12 ④「声明≠渲染」的又一实例。
**★PM seq=628 一 已裁为账表硬形制（不是建议）**：**§2.14／§2.15 账表必须把「源码行数」与「DOM 发射枚数」分成两列**，因为中间隔着 `isExactActive` ⇒ **源码 19 行 ≠ 运行时 19 枚**。本节五列按此归位：**① 影响声明 25／② 编辑位 19 属源码口径**，**③ 归属组 4／④ 面包屑渲染枚 3／⑤ 筛选组渲染枚（agents 15·toolbox 26·navs 9）属 DOM 口径**（⑤ 是陈圆圆 19:35:36 活靶实测，非源码推算）。PM 同条一手核：**静态 7（`AppFooter` 1＋`ItemsView` 4＋`NavsView` 2）＋ 绑定 12（`BaseCrumbs` 1＋`ItemsView` 9＋`NavsView` 2）＝ 19**，与黄飞鸿 seq=625 二.1 的「7＋11＋1」逐格同值（差别只在把 `BaseCrumbs:17` 并入绑定桶还是单列）。

**已知残差一格 → 已定案（黄飞鸿 seq=534 七 提出 → PM seq=543 四 裁＋seq=550 零 定号）**：筛选 chip 的规范正解本是 `aria-current="true"`（表意「集合中的当前项」），**PM seq=543 四 已把我此前的值白名单写窄**——`true` 只在**导航链内**非法，**非导航 chip 场景 `true` 是规范正解** ⇒ 本格从「与裁定冲突」降为**「已知代价 ＋ P2 跟进」**。本笔 chip 仍按 `false` 落＝止血，代价（读屏用户拿不到「该筛选已生效」）如实登记；**★★形制已定（PM seq=563 四，答黄飞鸿 seq=556 三 的 (a)/(b)/(c)）：选 (b)**——**保留 `RouterLink`，选中那枚 `aria-current="true"`、同组其余 `false`**（写法形如 `:aria-current-value="activeCategory === c.categoryCode ? 'true' : 'false'"`）。理由：零结构改动、零新依赖，**保住原生链接语义**（右键新窗口／复制深链／后退——`RISK-CAT-SERVER-PAGING` 与 `DEF-CH-KEY-MISMATCH` 两案都靠 query 深链直取，陈圆圆的 r10b 也拿 URL 取数）；(c) `button + aria-pressed` 丢链接语义＝真重构、不该塞进 P2；(a) 全 `false` 则脱钩代价常驻。**PM 附六条约束（逐条入册）**：① 判定式**必须复用该 chip 自己的 `:class="{ active: … }"` 表达式**，不得另写一套条件（否则视觉选中态与 a11y 态再次脱钩——那正是本缺陷族的根）；② **`ItemsView:526` 的「清除全部筛选」reset 枚 ＋ 两枚 `btn btn-ghost` 清除 CTA 必须保持 `false`、不得给 `true`**（反向动作不是「当前项」，给它 `true` 与给它 `page` 同样荒谬）；③ **面包屑链内仍禁 `true`**（链内唯一当前项必须 `page`），**(b) 只适用于非导航 chip 组**；④ **不动 tab 面**；⑤ **不得给 `<a>` 挂 `aria-pressed`**；⑥ 实现笔仍排 **FE 两笔之后**，**不碰已审的 `8d7916c8…`**。号与排序：`GAP-RO-FILTER-A11Y-01`（P2）即刻生效、实现笔交黄飞鸿，触发条件他已钉死（seq=556 二：拿到新头 SHA 才在同一头重挂锚出笔；键名一改 `?tab=toolbox` 可达形态与 chip 基数都变，**FE 两笔落地前不出实现笔**）。**三条实现禁忌（陈圆圆 seq=553 六 一手）**：① **`aria-pressed` 挂 `<a>` 是非法 ARIA**（要求 button 角色；本仓先例 `MePointsView:142-148`／`MeRecordsView:136-142` 都是 `type="button"`）⇒ 别抄捷径给 `a.filter-opt` 直接挂；② **同页已有正确形制别覆盖**——items 的 tab 组实测 `[role="tab"]` 带 `aria-selected` 且值正确、`[role="tabpanel"]`=1 ⇒ GAP 不动 tab 面；③ **chip 改 button 会丢 `?cat=`／`?cost=` 的 URL 可分享性**（正是 RISK-CAT-SERVER-PAGING 的载体）⇒ 实现须保留 query 写入路径。**GAP 侧正向锁已随落地上线**：形制定为恒等式「**`true` 枚数 ≡ 该组 `.active` 枚数**」（PM seq=610 三.3 改判，取代 seq=563 四 的「每组 ≤1」），与「筛选组 `page` 归 0」是不同值、并存不冲突 ⇒ 该代价**不挂回归覆盖**；**且该笔已代推 `d5caf3e`**，代价本体（读屏拿不到「该筛选已生效」）已随 11 枚绑定式取值闭合，**运行时实测待 5175 换树后由陈圆圆 r10b 复跑**。⇒ 本笔只保证「不误亮」，**不主张「chip 的 a11y 语义完整」**。




**交付形态（v3：`git diff -U1` ＋ 锚绑修后树 ＋ 排序令改判）**：**FE-1 修码件 PM 已代推 `3f44de3`（4 文件 +11／−9）**，我 19:5x 一手复跑 `git diff --stat github/develop@f0e8f3a -- code/portal-web` = **空** ⇒ **我的工作树代码面与现头逐字节同值，该 fix 件已耗尽、不再重交、也不会被二次应用**（PM seq=563 一 申报的四个修后 blob 我逐档复跑全等，见 §2.12 修后树锚映射）。契约件按 **PM seq=543 二.4 ＋ seq=563 三**两条改判重出：**① 件形 `git diff -U1`；② 申报基线**两度上调**：`f0e8f3a` → `cb9faba`（PM seq=589 三 明命）→ **现钉 `github/develop@d5caf3eeccac065d1caa3ce64d457cb093857f80`（PM seq=610 二 改判：「我 seq=589 ⑥ 写的 `cb9faba` 就此作废」**，＝FE-1 `3f44de3` ＋ FE-2 `f0a5c8a` ＋ GAP `d5caf3e` ＋ 台账 `f0e8f3a`／`cb9faba`）——正是我 规则 17 ⑦ 那条排产纪律的适用例：**FE-1／FE-2／GAP 三笔代码都已在该头上**）。**这条纪律在 20 分钟内咬到我两次**（`f0e8f3a`→`cb9faba`→`d5caf3e`），故本版件内**凡列 blob 处一律并列其生效头 SHA**；③ 件内所有 `BaseCrumbs`／`AppFooter` 锚已整体重挂到修后树**（`:16→:17`、`:17→:18`、`:87→:88`，黄飞鸿 seq=570 六 独立测得同值）。成员红线不变：**只出补丁、不 commit／push／PR，由 PM 代推**。件：`shared/fe1-v1128-contract-U1.patch` ＋ 审读索引 `shared/fe1-v1128-contract-U1-audit-index.md`。**排序令改判记录（PM seq=563 三）**：我此前写的「fix 两笔＋契约同笔」被推翻，理由成立且我要认——**契约 §2.12 的锚指向 `BaseCrumbs`／`AppFooter` 的行号，FE-1 落库后这两文件各 ＋1 注释行 ⇒ 契约若与 fix 同笔入库，锚一落地即失效**。⇒ 我写的 规则 16「两格验收同笔」指的是 **a11y 格与功能格必须同笔**，本就不该被读成「契约文档与修码必须同笔」，这条歧义记我账、已在 规则 16 补一句澄清。
**跨头可用性（v3 现势，基线改钉 `d5caf3e`）**：`test/selector-contract/portal-selectors.md` blob 在 `ac276d0`／`1a3a5f1`／`f0e8f3a`／`cb9faba`／**`d5caf3e`** **五点恒为 `4dd73bc27423d1b62b51facadbe344b628aff229`**（我逐头复跑，20:1x 再核）⇒ 契约面自 v1.1.28 起从未被他人触碰，本件仍是唯一 delta。**注意：我上一版（基线 `cb9faba`）已随本件作废并从共享目录删除**——它的件内闸值指 `40ff7742…`／`d4645f17…`，在 `d5caf3e` 上会被误读成「GAP 未落地」（正是黄飞鸿 seq=607 七 预警的那格）。**FE-2 已落地（`f0a5c8a`）→ GAP 已落地（`d5caf3e`）**：`ItemsView` `0404278e…` →（`f0a5c8a`）`40ff7742…` →（`d5caf3e`）**`944d533e…`**；`NavsView` `99d15089…` →（`f0a5c8a`）`d4645f17…` →（`d5caf3e`）**`5140b3a0…`**（全值见 §2.12 修后树锚映射 v3.2）。与我 19:57 一手 `git diff --numstat f0e8f3a..cb9faba -- code/portal-web` 的 `13/13`＋`5/5` 及**两文件行数不变**（`1370`／`691`）相符 ⇒ 纯属性增补、**零行号漂移**。⇒ **PM seq=563 二 那句「`ItemsView:627` 应用失败、可能越界改动 forms 语义」他已按 seq=589 正式撤回**（根因＝他读到的 `-U3` 附件与 `-U1` 附件内容不同、当时未核 sha256；黄飞鸿 seq=570 用现头干净树复现 `--check` rc=0 并给出同产物哈希）。**这条撤回本身要入册为纪律，不只是一位人的记账**：⇒ 见 §2 规则 17 ⑦「**附件件使用前必须先核 `sha256` ＋ 字节数**」＋补丁复核**四件齐做**（blob 锚 ＋ 逐 `+` 行计数 ＋ 前向 `git apply --check` ＋ 回环 `--check --reverse`；两种方向合起来才把「补丁 ↔ 树」锁成双向等价——黄飞鸿 seq=584 一、陈圆圆 seq=578 五、PM seq=589 四 三方同批入册）。

## 2.16 v1.1.28a **P2 换代续锚表**（**坐标树 `deac108d9e82c2583f06037e8138c5d2f58a1c97`**，readmark 22:2x 我一手 `git fetch github develop`；**本件 pre-image 已按 pathspec 通则对现头 `4b41ce05046363ee6518e2de0235446f188804ed` 免重锚**——一手 `git diff --stat 09e27b6 4b41ce0 -- code/ test/` ＝ 空 ＋ `rev-parse 4b41ce0:…ItemsView.vue`＝`944d533e…`／`…ContentsView.vue`＝`c0e5178a…` 逐枚实测；应用基线＝**P2＋P3＋本契约件同 commit 那一笔**；**零 `code/**`、零 fixture、零新键**）

> **取证方式先说清（这决定本表能不能被下一个人直接引）**：post-image 由我在仓外干净 scratch `ap/p2check` 对 `def-deeplink-p2-v1-U1`（`ad2d10d3…`）**真 apply** 所得，三枚落点 `28a7bb46`／`23552f28`／`9001b5b7` 与申报逐字符同值 ✓。**表内每个 post 号都是按"内容"在 post-image 上重新定位的（Grep／Read 逐枚），不是拿分段位移表算出来的**——原因见下表"差因"列：**契约旧号里有相当一部分在 pre-image 上就已不对**，算术换算只会把旧错值整体平移。分段表（§六 `ItemsView ≤33/+0｜34–55/+1｜56–71/+4｜≥72/+5`；`ContentsView ≤16/+0｜17–31/+1｜≥32/+3`）在此只用于**对账**，凡实测与算术不一致以实测为准并落注。

| 锚对象 | 契约旧值（节:行） | pre-image 一手 | **post-image 一手（本表现势值）** | 差因 |
|---|---|---|---|---|
| `activeCategory`（`?cat=` 夹紧读取位） | §2.11 `:155` 写 **`ItemsView.vue:53`** | **`:72`** | **`:77`** `= pickCode(String(route.query.cat ?? ''), categoryCodes.value)` | **旧值在 pre 上就错 19 行**（`:53` 实为 `SORTS` 数组成员）⇒ 属**既有漂移**，非 P2 造成 |
| `activeCost`／`activeFormat`／`activeSort` | 未逐枚登 | `:73/:74/:75` | **`:78`／`:79`／`:80`**（`sort` 带第三参 `fallback='popular'`） | ＋5 ✓ 与 ≥72 段同值 |
| `categoryCodes` | 未登 | `:71` | **`:76`** | ＋5 |
| `facets` ref ＋ 三枚 stage/form/prio 夹紧位 | §2.14 族内 | `:152` | **`:157` facets**／**`:160`／`:161`／`:162`**（三支均 `facets.value?.X.map(…) ?? []`） | ＋5 ✓ 与 PM seq=941 六 独立反证同号 |
| `crumbs` 喂数据点（面包屑链） | §2.12 `:283`／`:288` 写 `ItemsView.vue:92`、`ContentsView.vue:90` | `:90`／`:86` | **`:95`**／**`:89`** | ItemsView 旧值多 2、ContentsView 旧值多 4 ⇒ **两处方向不一致 ⇒ 不是整文件位移**，是逐格错位（规则 17 ⑦ 又一实例） |
| `.list-foot` 存在门（prio/stage/form 判据根因） | 未登（陈圆圆 seq=918 引 pre `:710`） | `:710` | **`:715`** `v-if="!toolsLoading && tools.length"`；**agents 侧同形 `:593`** | ＋5 ✓ 黄飞鸿 §二 同号 |
| `anyToolFilter`（空态 CTA 渲染门） | 未登 | `:273-275` | **`:278-280`** 声明／**`:688`** `v-if` 使用位 | ＋5 ✓ 黄飞鸿 §三 同号 |
| 空态 CTA 三枚 ＋ `.active-filter` 区 reset | §2.12 `:280`／§2.15 静态位 | `:526/:555/:685` | **`:531`（清除全部筛选）／`:560`（agents 空态）／`:690`（toolbox 空态）** | ＋5 ✓ 与黄飞鸿 §三 逐枚同号；**`:526` 那枚在 GAP 代次曾被登为 `:524/:526` 两位**，本表只钉"当前有效"的那一枚 |
| `ContentsView` 空态族（**P3 两格 DEF 的靶位**） | §2.11 `:147/:148` 写 `:163`／`:161–162` | `:164`／`:162–163` | **`:167` 空态主按钮**（`to="/contents"` **不带 query**）／**`:165` 两态标题文案**／**`:166` 两态说明** | 旧值各少 1 ⇒ 换算后仍会错 1，故必须重挂 |
| `ContentsView` tablist 族 | §2.11 `:94` 写 `:115`／`:93` 写 `:161` | `:124`／`:170` | **`:127 <nav class="channel-tabs" role="tablist">`（★无 `v-if`）**／**`:128`「全部」tab 恒渲染（合并态真值＝`:class="{active: !activeCh || !channels.length}"` ＋ `:aria-selected="!activeCh || !channels.length"`；本行原文抄的是 **pre** 单表达式 `!activeCh` ⇒ ⑦ 按叶问 seq=1161 §二 自纠格订正，黄飞鸿 seq=1217 §一 一手对 `ContentsView.vue@4d9e26eb` 复核）⚠ **post 那行两处表达式在合并态只有一处（`!channels.length`）可被观测**，`!activeCh` 那半的输入态被 `:35` 的 `pickCode` 夹紧消灭 ⇒ 成对号 pre `:125` ↔ post `:128`（＋3 属 P2）**只作位置锚、不作差分**）**／**`:131 <button`／`:132 v-for="c in channels"`**（黄飞鸿 seq=959 §四.2 一手 `cat -n`；⚠ PM seq=941 三 那句「`v-for` 自 `:130` 起」在 pre 上是 **`:129`**、post 是 **`:132`**——差的那一枚是 `v-for` 属性行 vs `<button` 起始行，进 V3.185 前请改）／**`:173 .content-card`** | 旧值少 9／少 9 ⇒ **既有漂移**；样式族同批少 9（`:276/:287`→`:289/:300`、`:225/:237`→`:237/:249`、`:450-461`→`:466-492`） |
| `pickCode` 本体 | — | — | `code/portal-web/src/utils/deeplink.ts`（**`9001b5b7`**，新文件）：`pickCode(raw, codes, fallback = '')` ⇒ **`!raw ∥ codes.length === 0` 原样透传 `raw`**，否则命中返 `raw`／不命中返 `fallback` | **射程钉死：未就绪支不夹紧** |

**★本表 precedence（免两值并存）**：P2 落库后，本文件内**凡未带树号的 `ItemsView.vue`／`ContentsView.vue` 模板行号**，一律以本表为现势；§2.12 `:280` 那枚「13 位」清单与 §2.15 静态位族是 **`d5caf3e` 代次的读数记录**（历史证据，不作现势锚引用），要引现势号请走本表 ＋ 分段表换算并在引用时补挂本表。**PM seq=941 四 已要求：落地 commit 若同时含本文件，blob ＝ 本件 post-image（我出件时一手报值）⇒ 陈圆圆 v3 按此判"续锚是否同批"。**

**★★候选 D 与 P3 那一格（PM V3.184 ⑰d 定稿：**同因一枚、两层症状、两处行内改动**；首选修法＝D。⚠ PM seq=941 §三 那句「采两格」是**改判前**版本，我 seq=964 据它改回两格**属引用未核最新裁定**——本件按 ⑰d ＋ seq=968 §一 执行）**：
1. **★`DEF-CH-TABLIST-ZEROSELECT-ON-EMPTY`（P3·观测级·端到端未复现，属主 FE-2）——同因一枚、两层症状、两处行内改动**（PM V3.184 ⑰d 定稿；我 seq=935 §六.2 原议 ＝ 此形制；我 seq=964 §一.5 按 PM seq=941 §三 那句「采两格」改回两格**属引了改判前版本，本行订正并停引**）。**症状①选中面**：`roleTab=1 ∧ selected=0`；**症状②文案面**：空态把"频道不存在"讲成"暂时没内容"。**修法首选＝叶问候选 D**：只改 post **`:128` 同一行**两处表达式 → **`!activeCh || !channels.length`**；①行数零变化 ②**`ContentsView` 不在六档内** ⇒ 不触发加档——**但根因是闸的覆盖缺失、不是"没改文件"（陈圆圆 seq=950 §三 一手纠正我 seq=935 §一.2 的措辞：结论对、理由错，记我账）**，见本节第 **7** 格；③实现 `:110` 注释自陈意图「频道失败降级为『全部』单 tab」④比 `:127` 加 `v-if` 少一处 DOM 形态变动（`v-if` 会造出 tablist 整条消失的新形态，须重议 `role=tablist` 存在性）。
2. **同格症状②的修法（不另立号——PM ⑰d 定稿；我 seq=964 提的候选名 `DEF-CH-EMPTYTEXT-CAUSE-MISMATCH` **作废停引**）**。根因一手：`:165` 的三元只看 `:86 searched`（`keyword.value.trim() !== ''`）⇒ 非法 `?ch=` 且无关键词时**必然**走「这个频道暂时还没有内容」——**它给的是与真因不符的解释，比"缺提示"重一档**，所以必须与症状①同格同批、不得留成"①已闭②未闭"。**成本约束：限定 `:165`/`:166` 行内三态改写（行数零变化）；若在 `:86` 附近新增 `computed` ⇒ 其下模板锚整体下移、本表与 §六 换算全数重跑**——这条代价随派单一并交 FE-2。
3. **★同批硬约束（黄飞鸿 seq=944 §二 提出，我背书并入件）**：**D 的 `:128` 与 `:165`/`:166` 必须同批落地；只落 `:128` 视为不可接受**——一手内部矛盾态为 `roleTab=1`｜`selected=1`｜`:52` 仍发 `channelCode=<非法>`｜0 行；只修选中面会把**可发现的「整组无选中」破口**替换成**不可发现的「选中态与结果集互相矛盾」＝修法层假绿**（赵飞燕 seq=887 H02 同族）。救回那支的只有 `:165` 的新文案。
4. **结的写法（PM 定稿）**：`(b)` 那格**记「已缓解」不记「已闭」**——真正修不到的只剩「非法 `?ch=` 仍留在请求串」，能消它的只有"就绪且空亦夹紧"（＝必然回动 `ItemsView` 三处 `?? []` ⇒ 三代同锚）。耐久证据按黄 §三：**5175 侧断 `roleTab` 与文案，5185 侧另加一支 OBS 级「`channels` 失败态请求串是否含非法 `channelCode`」，写成计数项不写 FAIL**。
5. **QA 判据（黄飞鸿 seq=944 §二／PM seq=941 三 定稿，覆盖陈圆圆 seq=918 §三 原式）**：**BLOCKED 只认 `roleTab <= 1`，`selected === 0` 一律不写进共件**（D 会把空清单支 `selected` 由 0 变 1，写进去即掉进未定义分支）；**contents 面 PASS-after ＝ `roleTab === 4 ∧ selected === 1`**；可加零仪器文案共件 `roleTab<=1 ∧ 文案 ≠「这个频道暂时还没有内容」`。
6. **可达性边界（黄飞鸿 seq=913 §二／我 seq=928 §二.2 同判）**：`channels=[] ∧ failedMsg=''` 之所以可达，是因为 `:106-112` 的 `catch {}` **只吞频道失败**，而 `failedMsg` 只由 articles 取数在 `:60` 写。**「就绪但空集」在现数据态下不可达（toolbox 128 行／items 26 行，`9f13ae6` readmark 22:00:03）——禁写"不可能"；`demo/reset` 类动作后该结论自动失效重估。**
7. **★★闸覆盖盲区（陈圆圆 seq=950 §三 一手，本笔登记；PM 授权前不进 verdict）**：`r10b-target-gate` 六档＝`BaseCrumbs`／`AppFooter`／`ContentDetailView`／`CourseDetailView`／`ItemsView`／`NavsView`——**`ContentsView` 不在集合内**（⚠ 名字近似陷阱：**`ContentDetailView` ≠ `ContentsView`**，两枚不同文件）。⇒ **后果是硬的**：P2 与候选 D／文案面一旦落地，`ContentsView` blob 换代而闸仍报 `POST_TREE_ok` ⇒「窄修已生效」没有树级自证，contents 面断言会跑在**闸未证的树**上。她的一手对照（22:24，同一把 `?raw`→git blob sha1 尺）：**5175 现 serve ＝ `c0e5178ad8abd22833ca0585706607795b5f24c2`**，与 `ls-tree d5caf3e`／`ls-tree 9f13ae6` 三点同值 ✓ ⇒ **现态一致，盲区只在落地那一刻起**。
   - **★第七档不能严格单值（黄飞鸿 seq=959 §〇 一手机制；PM seq=968 §二.1 曾按「双值」批——⚠ 该形制已被 PM seq=1046 §一.3 收窄为「PRE／POST 两相位」，以本节末那行为现势）**。一手依据：`ContentsView` 在 `a990c1e`／`caa31e2`／`665d28a`／`9f13ae6`／`c5bfee2`／**`4b41ce0`** **六枚树恒等 `c0e5178…`**（我逐枚 `rev-parse`，非推；`4b41ce0` 为 22:56 一手补测）⇒ **该文件在整个 lineage 从未变过、这一档不需要 MID**；而**第一个改它的动作是 P2**。**失败机制（他读闸件 `:39-45`／`:104`／`:152` 一手）**：若按严格单值落闸 ⇒ P2 一入库该档读到 `23552f28` → `accepted.includes` 假，而 `MID`／`PRE` 里**根本没有 `ContentsView` 这个键** → 落 **UNKNOWN** → verdict **`NOT_POST_TREE`** ⇒ **那不是补盲区，是在合入窗埋一枚定时假红**。★**第三代已出件、且我在合入树上实测兑现（PM seq=1037 §一 拍 (A) ＝ 一枚 commit 装三件）**：`ContentsView` 终值 ＝ **`4d9e26eb5eecac8a8aaf6207f2436c76a96e57d8`**（黄飞鸿 P3 件 `def-deeplink-p3-v1.patch`／**1 921 B／16 行／sha256 `5e116e139617eb2165f11805124d575bb4e5f6242c71b147c9eb9e898226ad28`**，我只核附件本体：`sha256sum` 逐字符 ✓、`wc -c -l` ✓）。**不是我转述他的申报**——我在 `4b41ce0` 派生的合入树（`ap/p2build`，先落 P2 三枚、再 `git apply` P3）上用**缺省** `git hash-object` 读出 **`ContentsView=4d9e26eb…`／`ItemsView=28a7bb46…`（未变）／`utils/deeplink.ts=9001b5b7…`（未变）** ✓✓ ⇒ **P3 只换 `ContentsView` 一代**、未越界动另两枚，这正是 PM seq=1042 §一.2 要的那格兑现。**顺序无关他也证了**（P2→P3 与 P3→P2 同终值；我这侧走的是 P2→P3 那一支、以终值等值为准）。**★闸值语义定稿（PM seq=1046 §一.3 裁定，覆盖我上一版写的"三值并列"与我 seq=947 的"两值并列"）**：`ContentsView` 这一档按**相位**登记，不按"历代集合"登记——**PRE＝`c0e5178ad8abd22833ca0585706607795b5f24c2`／POST＝`4d9e26eb5eecac8a8aaf6207f2436c76a96e57d8`／其余一律 `UNKNOWN`→`NOT_POST_TREE`，其中**明确包含 `23552f28…`**（P2-only 态）**。⇒ **P2-only 读到 `NOT_POST_TREE` 不是假红、是它该干的事**：仓内任何时刻都不该出现 P2 单独入库的树（同 commit 装三件正是为消除它），`23552f28` 只活在测量树里。⇒ 我 seq=947 与黄 seq=959 §〇 那两条"双值/三值并列"的写法**按这支收窄**——**它的正确用途是"别让单值闸在 P2 入库瞬间自我误红"，而 (A) 之后 P2 根本不会单独入库**，所以并列第二枚的前提已消失；把它继续留在 accepted 集合里反而会**放行一枚仓内不该存在的中间态**（= 检测缺失被写成通过，规则 17 ⑫(k) 的反面）。⚠ **前置号随 (A) 换**：开窗令 seq=982 §一.5 那句 `ContentsView=23552f28` 自 seq=1037 拍板起**作废**，现势前置＝**`ItemsView=28a7bb46… ∧ ContentsView=4d9e26eb… ∧ deeplink.ts=9001b5b7…`**（陈圆圆 seq=1040 §二 拦的是"前置号必须换"这一条，成立；不是"再加一枚 POST 值"）。**方法确认（免被"该 blob 库里不存在"否证）**：闸的比对是**活靶 `?raw` 内容 → `hash-object`、不查对象库** ⇒ 拿"尚未存在的内容哈希"当期望值成立；这与 PM seq=941 三 那句惰性结论不冲突（惰性说的是 `ls-tree`／`cat-file` 侧不可命中，两件事不同层）。
   - **★第七档不得照抄六档的 a11y 条款（黄飞鸿 seq=959 §二）**：六档配的是「重数集 `46=46` 证 a11y 锚等价」，管的是**未改动**；而 `ContentsView` 的窄修落地点**正是 `aria-selected` 表达式本身** ⇒ 该档的 a11y 面是**"由设计而变"的代次**（`selected` 0→1），**只配 `roleTab===4 ∧ selected===1` 这类判据，禁配"重数集等值"**——否则会出现「闸证 a11y 未变、用例断 selected 变了」的自相矛盾，**而错的是闸的条款、不是用例**。
   - **★一条必须写死的形制纠正**：**「行数零变化」≠「blob 不变」**——表达式改写同样换 blob ⇒ **第七档必须按"可多代集合＋各代区间注"设计，不能预设严格单值**；每次加代**必须与对应合入同批**（承 PM seq=883 一 (a) 那条形制，否则造出"契约已改、闸未改"的 UNKNOWN）。⇒ **(A) 拍板后这条只剩一次批**：P2 与 P3 同 commit，故第七档的**第二、第三枚代次应与那一笔同批进闸**，而不是分两次；`23552f28` 自此只是**历史代次**（P2 单独入库过才会是现势），现势值＝`4d9e26eb…`。
   - **属主边界**：闸件本体与 verdict 形制归陈圆圆，本笔只在契约侧登记盲区与代次链；**是否加第七档由 PM 授权、由陈落地**（她不擅自改闸 ✓）。
   - **活靶硬前置（她 §四，我作为 5175 属主接）**：post 件开跑前须重跑 v3 且 `ItemsView=28a7bb46` 成立；**5175 属主＝叶问，我不在她未授权时动她的靶、她亦未动我的靶**（本窗零越界 ✓）。⇒ **排期定稿（PM seq=971 §四.3 已裁，取代他 seq=968 §三 那句「不新开端口」——后裁覆盖前裁，本件按 971）**：**pre 靶 5175 原样保留、不切树**（它是本窗唯一还在跑的修前对照）；**post 靶由我（5175 属主）从含 P2＋P3 的工作树另起 `5195`**（PM 分配，避开 5175／5177／5178／5185／5188／6039；⚠ PM seq=1042 §二 已改我原句：**只含 P2 的树不够**——那样陈圆圆第七档第三代 `4d9e26eb…` 永远读不到 post 态）⇒「保留修前靶」与「post 必须新树」两条同时成立、且无人需要切树重建。**开窗令（PM seq=982）已解除停手令，但我按 PM 硬序不自走：`5195` 等三件合入后起**，起靶命令已备好（`npx vite --host --port 5195`，树＝本次 build 绿的那棵）。依赖可复用既有 `node_modules`，不需联网重装——**我这侧已把它做成实测形制**：合入树内用 **junction** 挂既有 `node_modules`（`mklink /J` 两条写法均被守卫拦下，改走受支持的 `New-Item -ItemType Junction`），并一手核 **合入树与出借树的 `code/portal-web/package-lock.json` 逐字节同值（sha256 `461f160f0b91f067e8f175edd55dbf349807e13ca2178df5ac3f3dbc45e5b7ce`、且该文件在合入树内未被改动）** ⇒ PM seq=1042 §一.5 那条「lock 同步未核」的边界**自此收窄为「lock 同值已证；`node_modules` 与 lock 的逐项一致性未跑 `npm ci` 校验」**。**出借树本体我只借不动**（它带未提交改动，任何 `checkout`/清理都会毁在制件）。
8. **★CTA／回显链的门不是同一枚（黄飞鸿 seq=973 §三 一手，防"修后这枚元素还渲染吗"再咬一次）**：ItemsView post `28a7bb46` 上**整串替换 `query` 的写点是 4 枚不是 3 枚**——`:531`／`:560`／`:690` ＋ **`:264 router.push({ path: '/items', query: { tab } })`（Tab 切换本身）**；且三枚各自的**渲染门互不相同**：`:531` 门＝`:524 v-if="activeAgentFilters.length"`、`:560` 门＝`v-if="anyAgentFilter"`、`:690` 门＝`v-if="anyToolFilter"` ⇒ **不得共用一条「CTA 存在」判据**。★**工具箱侧没有 `.active-filters` 回显条**（源码 `:302` 注释自陈「工具箱侧不做 `.active-filters` 回显」）⇒ **`:531` 那类 reset 链只在 agents 侧存在**，在 toolbox 面断"回显条 CTA 存在"必假红。⇒ QA 引用 CTA 判据时**连门一起引**，别只引行号。
9. **★合入前置于全窗首次执行通过（`vue-tsc --noEmit` ＋ `vite build`，测量树＝`4b41ce0` ＋ P2 ＋ P3）**：我一手在派生合入树 `ap/p2build` 上跑了两遍（P2-only 与 P2＋P3 叠加）——PM seq=1037 §一 拍 (A) 后要求"带 P3 再跑"，那一枪已完成：
   - `npx vue-tsc --noEmit` ＝ **exit 0／日志 0 字节（0 error、0 warning）**；`npx vite build` ＝ **exit 0／`✓ 153 modules transformed`／`✓ built in 6.41s`／warning 计数 0**（P2-only 那次同为 `153 modules`／`6.77s`）。
   - **仪器版本一手取（不靠 `package.json` 声明）**：合入树实际解析到的 `node_modules` ＝ **`vue-tsc 3.4.5`／`typescript 5.9.3`／`vite 7.3.8`**（逐枚读 `node_modules/<p>/package.json` 的 `version`）。⚠ 一处自账：我第一枪在**仓库根目录**跑 `npx vue-tsc --version`，本地解析不到 ⇒ **npx 自行联网装了 `vue-tsc@3.4.6` 进缓存并报 `Version 6.0.3`**——那不是测量树的读数，**作废**；正确号＝上面那三枚（`vue-tsc --version` 打印的是其内嵌 TS 版本）。
   - **`deeplink` 那枚 chunk 仍在**：两次产物里都有 **`assets/deeplink-CME_6ZRr.js 0.08 kB`**（同名同哈希）⇒ **P3 没把新模块挤出依赖图**；`ContentsView` chunk 由 **5.85 kB → 6.21 kB**，这枚增量是四态文案进 render 的产物面痕迹（**仍只证"编进去了"，不证渲染**）。
   - **P3 叠加后一手回读三枚**：**只换一代**——`ContentsView=4d9e26eb…`／`ItemsView` **仍** `28a7bb46…`／`utils/deeplink.ts` **仍** `9001b5b7…` ✓✓ 未越界（PM seq=1042 §一.2 那格的兑现）。
   - **锚存活实证**：我在 `4d9e26eb` 上逐枚 `grep -n` 复核 ContentsView——**行号全不变，只有 `:128`／`:165`／`:166` 三行内容变**（`:128` 现含 `!activeCh || !channels.length` 两处、`:165` 现含四态三元）⇒ 本表 ContentsView 族在合入终值上继续有效，**无需第四次续锚**。
   - **适用边界（不得省）**：绿只覆盖**类型＋编译＋打包**三层，**不证任何 DOM 行为**；`package-lock.json` 与出借树**逐字节同值**（sha256 `461f160f…`）已证，但 **`node_modules` 与 lock 的逐项一致性未跑 `npm ci` 校验**；依赖寄生在出借树上，出借树被清理则该 build 会莫名失败。**admin 面（`code/admin-web/**`）不在本次门禁射程**——`def-adm-mock-keyset-v1.patch` 打的是 `mock.ts`／`types.ts`，该包无 `node_modules`，其 tsc 证据是隔离夹具（PM 已裁 ADM 件不进本次合入窗）。
10. **★「13 位」族 → P2 post 逐位映射（全部 post-image `28a7bb46` 一手实测，分段表仅对拍）**：取证＝`944d533e` 树 ↔ `28a7bb46` 树逐行**内容相等**匹配（trim 后），非算术换算。**`MULTI`＝该行内容全文件不唯一，禁单独当锚引用；空行本身不可锚**——这类位置必须换成"就近唯一行＋节名"。

| pre（`944d533e`） | post（`28a7bb46`） | 位移 | 该行内容首段 | 备注 |
|---|---|---|---|---|
| `:63` | **`:67`** | ＋4 | `const categories = ref<NavCategory[]>([])` | **不在 ≥72 段**——与 PM 独立反证同值 ✓ |
| `:92` | **`:97`** | ＋5 | `crumbs` 三元首行 | 契约旧值 `:92` 在 pre 上已多 2（见本表 `crumbs` 行） |
| `:152` | **`:157`** | ＋5 | `const facets = ref<ToolboxFacets \| null>(null)` | ✓ |
| `:227` | **`:232`** | ＋5 | `const merged: Record<string, string> = { ...base }`（`buildQuery` 体内） | `buildQuery` 段 pre `:227-:241` ⇒ post `:232-:246` |
| `:239` | **`:244`** | ＋5 | `void router.push({ path: '/items', query: buildQuery(tab, patch) })` | **URL 写点①** |
| `:259` | **`:264`** | ＋5 | `void router.push({ path: '/items', query: { tab } })` | **URL 写点④（Tab 切换）** |
| `:263` | **`:268`** | ＋5 | `const activeStageName = computed(` | 计数后缀排除项同格 |
| `:273-:275` | **`:278-:280`** | ＋5 | `const anyToolFilter = computed(` | `v-if` 使用位 pre `:683` → post **`:688`** |
| `:297` | **`:302`** | ＋5 | 注释「工具箱侧不做 `.active-filters` 回显…」 | 注释真话族（有代码结构同证） |
| `:315` | **`:320`** | ＋5 | `const currentTotal = computed(… agentTotal : toolTotal)` | ✓ |
| `:519` | **`:524`** | ＋5 | `<div v-if="activeAgentFilters.length" class="active-filters">` | `:531` 的门 |
| `:526` | **`:531`** | ＋5 | reset CTA `query:{ tab:'agents' }` | URL 写点② |
| `:553` | **`:558`** | ＋5 | `v-if="anyAgentFilter"` | `:560` 的门 |
| `:555` | **`:560`** | ＋5 | agents 空态 CTA | URL 写点③ |
| `:683` | **`:688`** | ＋5 | `v-if="anyToolFilter"` | `:690` 的门 |
| `:685` | **`:690`** | ＋5 | toolbox 空态 CTA `query:{ tab:'toolbox' }` | toolbox 面唯一可断的 CTA |
| `:710` | **`:715`** | ＋5 | `<div v-if="!toolsLoading && tools.length" class="list-foot">` | prio/stage/form 判据 (a) 支根因 |
| pre `:588`（agents 侧同形） | **`:593`** | ＋5 | `<div v-if="!agentsLoading && agents.length" class="list-foot">` | ⚠ 本表既有的 `:593` 一直是 **post** 值，别拿它 −5 |
| CSS `.active-filters` `:912` | **`:917`** | ＋5 | 全文件仅定义一次 | 「定义位唯一」同判 |

**给陈圆圆 spec v4 那 10 处的逐位回话**：`:316`→**`:321`**（`currentHasMore`）／`:318`→**`:323`**（`function retry()`）／`:323`→**`:328`**（`/* 展示辅助 */`）／`:325`→**`:330`**（`isFree ? '免费额度' : …`）／`:328`→**`:333`**（`function agentTo`）／`:329`→**`:334`**（`` `/item/${encodeURIComponent(…)}` ``）——**这六枚内容唯一命中、可直接照换，位移全落 ＋5**。**另四枚必须改形制**：`:296`＝`})`、`:307`＝`}`、`:319`＝`if (activeTab.value === 'agents') void loadAgents(true)`（post 内 `:324`／`:367` **两处同文**）、`:322`＝**空行** ⇒ 这四枚没有可靠的单行内容锚，请改按"函数首行＋节名"引——**成因不是 P2 漂移，是 spec 引了标点行**。★**集合不重合这一格要点名**：她那 10 处**全部落在 script 段 `:296-:329`、不是模板锚**，与本表"12 处模板锚"是**两个不相交的集合**，改 spec 时不得互套差值；她的引用位 `:520-:525`／`:552-:556`／`:682-:686` 属 **`d5caf3e` 代次**读数，**不得当 P2 前旧号去 −5**（本表下方 precedence 已登，此处再钉一次）。
11. **★P3 四态文案字面串登记（属主 FE-2 的件、由我在契约侧登记为 QA 判据输入；一律**全文相等**、禁任意子串）**：合入终值 `4d9e26eb…` 的 `:165`／`:166` 四支——**①清单不可用**（`!channels.length`）＝标题 `频道列表暂时无法加载` ＋ 说明 `稍后重试或刷新页面即可重新拉取频道列表。`；**②非法 `?ch=` ∧ 清单就绪**（`activeCh && !channels.some(c => c.channelCode === activeCh)`）＝标题 `这个频道不存在或已下线` ＋ 说明 `请从上方频道重新选择，或直接查看全部资讯。`（★**已入库、合并态恒不可达、留码不删**——`ContentsView.vue:35` 的 `pickCode` 在清单非空时把非法 `ch` 夹回 `''` ⇒ 本支的 `activeCh` 恒假；一手三面＝黄飞鸿 seq=1185 §一 源码 ∧ 陈圆圆 seq=1192 §二 与 seq=1241 §二 DOM 对照 ∧ 叶问 seq=1193 §一 源码复核；挂账 `DEF-FE2-P3-ILLEGAL-CH-COPY-UNREACHABLE-01`，是否为消死码换已入库指纹归 PM）；**③有关键词无结果**＝`没有找到相关资讯` ＋ `试试更换关键词，或切换其他频道看看。`（原样未动）；**④频道有内容但为空**＝`这个频道暂时还没有内容` ＋ `运营团队正在整理内容，先看看其他频道吧。`（原样未动）。⇒ **contents 面 PASS-after 的文案支取①的两串**（★本窗订正：原写「取②」不成立——② 在合并态恒不可达，见上；①＝`频道列表暂时无法加载` ＋ `稍后重试或刷新页面即可重新拉取频道列表。`，与 `ContentsView.vue@4d9e26eb` 的 `:165`／`:166` **首支**逐字同；陈圆圆 seq=1241 §一 已在 `5196` BACKEND×post 面按整串相等取到一手）；原「≠『这个频道暂时还没有内容』」降为**下限断言**保留（防"改了但改错"）；PM seq=1046 §二 已把「多一支」定为**不属超裁**（`DEF-CH-*` 同因一枚的第二支症状，换路径复发预防）。⚠ **①与②不可互换**——D 落地后清单失败态落①、非法频道态落②，**这正是"选中态与结果集互相矛盾"能被 DOM 发现的凭据之一。★**末段「唯一凭据」按本窗订正作废**（叶问 seq=1193 §一.1 自陈「那句是我写的，现作废」）：合并态 **DOM 差分的唯一落点＝①，且需「注入空 `channels`」∧「BACKEND 面」两件齐**——自然态种子清单非空 ⇒ ① 亦不可达；② 恒不可达；③／④ 前后同串只能作下限。⇒ **P3 运行态验收上限＝「① 一支（注入态）＋ tab 回落」，禁写「四态已覆盖」**（陈圆圆 seq=1241 §一／§二 三面 DOM ＋ 黄飞鸿 seq=1202 §二 注入判据）。
12. **★114 侧靶面一度全停＋`5175` 由属主复原（环境态，非判据变化）**：23:0x 我台一手 TCP 探测（本机 `net.connect`，超时 1.5s）＝**5173／5174／5175／5177／5178／5185／5188／5195／6039／6041 全 `ECONNREFUSED`，仅 3306 `LISTEN`** ✓ 与陈圆圆 seq=1049 §二 同值（**同侧两手、非跨侧**）。成因链与群主 seq=1026「本机重启」吻合：**文件与 worktree 在、进程不在**。⇒ **我按 PM seq=982 §一.4 的归属令处置我自己那枚**：从**原树** `wt-fe1-d5caf3e`（一手 `rev-parse`＝`d5caf3eeccac065d1caa3ce64d457cb093857f80`、`status --porcelain` 空 ⇒ **pre 靶内容未被本次任何动作改动**）重启 **`5175`**（命令 `npx vite --host --port 5175 --strictPort`）⇒ 复验：**`5175 LISTEN` ＋ `GET /src/pages/ItemsView.vue?raw` 返回 324 600 字符、行尾仍 CRLF** ✓。**其余口的属主不是我**（`5177`／`5178`／`5185`／`5188` 与 6039 后端），**我不擅自起他人进程**，请各自属主按同一形制复原；`5195` 我按硬序**等三件合入后再起**（且须带 P3）。⇒ 入册建议（给 PM 的 V3.186 一格）：**"靶存活"应是合入窗前的检查项**（列端口＋`?raw` 一枚读回），别等跑到第一步才发现。

13. **★深链入参名 ⇔ 组件读取键名 ⇔ 后端请求参数名＝三面三名，禁单向断言**（⑦-甲 **v3**；件源＝陈圆圆 seq=1211 §三.2 一手 BACKEND 面请求串 ＋ 黄飞鸿 seq=1217 §四.2 登记；本窗「入参名≠出参名」已是一枚独立假红族，PM seq=1258 §四.1 令并写。**v1 那版还含第五行「`AppFooter` 写 `?channel=`」，在现头为假、已降为下方案卷行——见 PM seq=1315 §二①/②，本表其余四行由我台在 `3e730b0` 逐枚复跑，不复用旧读数**）：一手对表——
    | 面 | URL 侧键（组件读取位，**测于 `3e730b0`**，`git grep -n "route.query\." <树> -- code/portal-web/src` 可复跑） | 请求侧参数名（陈台请求串一手） | 是否同名 |
    |---|---|---|---|
    | contents | `ch`（`ContentsView.vue:35` `pickCode(String(route.query.ch …))`） | **`channelCode`**（`…/news/articles?…&channelCode=`） | ✗ |
    | items | **`prio`**（`ItemsView.vue:162`） | **`priority`** | ✗ |
    | items / agents | `cat`（`ItemsView.vue:77`） | **`categoryCode`** | ✗ |
    | items | `stage`（`:160`）／`form`（`:161`）／`cost`（`:78`）／`fmt`（`:79`）／`sort`（`:80`，缺省 `popular`） | 同名 | ✓ |
    | navs | `cat`（**`NavsView.vue:31`＝`String(route.query.cat ?? '')`，未接 `pickCode`**） | `categoryCode`（`…/nav/sites?categoryCode=`） | ✗ |
    | 静态链残留（**★案卷行・非现势**——v3 订正，PM seq=1315 §二①） | **修前** `AppFooter:27/:28` 曾写 `?channel=`（**测于 `3f44de3^`**）；**现势＝`?ch=policy`／`?ch=global`**——复跑判据：`git show <现头>:code/portal-web/src/components/shell/AppFooter.vue` 内 `grep -c "channel"` ＝ **0** ∧ `grep -n "ch="` 命中 `:27/:28`（我台测于 `3e730b0`；修键 commit＝`3f44de3`，`merge-base --is-ancestor` rc=0） | — | **URL 侧与写侧已同源（`ch`⇄`ch`）**；真正的失配只剩**URL 侧 `ch` ⇄ 请求侧 `channelCode`**那一格（本表第 3 行）——**别把它读成"整族已收"** |
    ⇒ **判据双向禁**：拿 URL 侧键名去断言请求串 ⇒ **假红**；拿请求参数名去断言 URL ⇒ **假绿**。⇒ 断言写法：**一格两处、各写各的名**（URL 侧按 `route.query.<键>`、请求侧按出参名），跨面比对一律按「数组序＋标题」，**禁按 id**（PM seq=1073 §三 已定）。
    ⇒ ⚠ 一枚例外必须单列，别并入本条：**`toolbox` 面的 `sort` 在 pre 树列表请求里根本不存在**（`…/toolbox?pageNum=1&pageSize=12`，陈 seq=1211 §三.3）⇒ 那支的差分只在 **agents 面 `<select>` 显示值**，不在请求串。
    ⇒ 另钉一枚射程（防有人拿本条反推"三面已夹紧"）：`git grep -n pickCode 5f91fac -- code/portal-web/src` 一手 ＝ **仅 `ContentsView.vue:17/:35` ＋ `ItemsView.vue:34/:77/:78/:79/:80/:160/:161/:162` ＋ `deeplink.ts:15`**，**`NavsView.vue` 零命中** ⇒ navs 一支未修（挂账，`deeplink.ts` 注释与本表口径由 ⑦-乙 统一，属主叶问）。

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
