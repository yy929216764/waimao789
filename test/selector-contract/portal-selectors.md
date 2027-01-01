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
| `msgNavEmptyTitle` | `.empty-state h3` 文案「这个场景暂时还没有站点」（**v1.1.15 改判**：旧登记 `.empty-state h2`＋「没有符合条件的站点」自现头起为**死锚**——PR #47 `9c701d2` 已按原型 `app.js:1061` 逐字改齐（`NavsView.vue:187`，含 `h2→h3` 与删 `q` 三元单态化）；QA fixture 若仍断旧文/旧标签，在现头**必假红**，切换归陈圆圆下批；本改判连带闭合我 seq=218 挂的 NavsView `h2` P3 与貂蝉 UI-R1-07 文案尾巴——貂蝉 `83a8a64` §7.14 已判闭 ✓） | `pages/NavsView.vue:187` ↔ 原型 `app.js:1061` | 文案锚点，逐字断言 |
| `btnRetry` | `.fail-state .btn-primary` 文案「重试」 | `pages/ContentsView.vue` / `pages/CoursesView.vue` | 加载失败重试（docs/ui/02【已采纳】） |

- `CoursesView`（本笔落地）复用既有键：`.empty-state`（无结果 + 清空筛选）、`.fail-state`+`btnRetry`、`.skeleton`；新增结构类 `.lv-tabs` / `.lv-search` 未列 fixture 键，QA 如需再登记。
- `pillKey*`（后台模型密钥指示）登记于 `admin-selectors.md`。

## 2.6 v1.1.10 `#/items` 锚点重写（§7.4 裁定落地＝黄飞鸿 FE-2 `57ae199`；v1.1.7 旧表整段作废）

**基线红线（两次，都要读）：v1.1.7 旧表针对的是 `e9a4c13` 形态，其键名与列数结论已随 seq=202/209 裁定作废；自本笔起 `#/items` 断言基线 ≥`57ae199`。同名换义危险：`57ae199` 之前 `.tool-card` 指工具箱卡、`.card-grid/.items-tabs/.agent-card` 才存在——旧 SHA 上任何 `#/items` 读数一律不得跨 SHA 复用（黄飞鸿 seq=230 §五）。v1.1.15 扩围：登记键已在含 `e0b49c9` 的现头复验成立（该笔不触任何已登记键，见下），声明「现头成立」的靶须记含 `e0b49c9` 的头、不得停在 `57ae199`；换义禁令不变。**

| fixture 键 | 选择器 | 实码位置（`pages/ItemsView.vue` @现头含 `e0b49c9`；v1.1.15 叶问逐行重锚，`57ae199` 旧行号作废） | 备注 |
|---|---|---|---|
| `aiToolTabs` | `nav.ai-tool-tabs[role="tablist"]` | :331（`aria-label="AI 工具视图"`；样式按类名定位） | 容器＝原型 `client.css:929` 名 |
| `aiToolTab` / `aiToolTabActive` | `.ai-tool-tab` / `.ai-tool-tab.active` | :336/:348 | **`ai-tool-tab` 为工程显式类**——原型只定义 `.ai-tool-tabs a` 结构选择器（`client.css:929–934`），登记口径＝「容器原型名 + 子项显式类」（seq=218 定） |
| `aiToolTabBadge` | `.ai-tool-tab span` | :636 | Tab 计数徽标：智能体＝**在线数**（无条件查询复用列表 `total`，带筛选进页补 `pageSize=1` 探测）、工具箱＝`facets.total`——两项口径不同源（`03` §38）；黄飞鸿待序笔 #2 将把智能体侧 `.count` 整只不渲染 |
| `itemsTabIds` | `#items-tab-agents` / `#items-tab-toolbox` / `#items-panel` | :335/:347/:359 | **Tab `id` 不随类名改**（陈圆圆已入库 spec `items-view.spec.ts:38–53` 在用，跨所有者锚点，叶问认可保留） |
| `agentGrid` | `ul.tool-grid` | :424（样式 `repeat(3,minmax(0,1fr))` :728） | 智能体网格 **3 列**；断点链 3→≤980 2（:1012/:1015）→**≤768 1**（:1018/:1021） |
| `agentCard` | `a.tool-card` | :426（`ul` :424 → `li` :425 → 卡；**卡锚是 `li` 后代，非 `ul` 直属**） | 智能体卡＝原型 `app.js:431`/`client.css:393` 名；**竖排结构 min-height 218px** |
| `toolCardSub` | `.tool-card-top`/`.tool-badge`/`.tool-sub`/`.tool-card-meta`/`.mini-tag`/`.mini-tag.format`/`.tool-card-foot`/`.tool-price`/`.tool-arrow` | :427/:429/:432/:433/:434–436/:441/:442/:446 | 子结构逐值对齐原型；`.tool-badge` 仅 `rating>0`、`.mini-tag.format`＝`HTML 看板`\|`Markdown` 新增可视；评分在 badge、分类在 mini-tag（旧 `.agent-*` 系全部蒸发） |
| `agentPriceFree` | `.tool-price .p-main.free` | :861（`:442` 内） | 免费态 `--success` 色 |
| `toolboxGrid` | `ul.toolbox-grid` | :525（基线 :728 与 `tool-grid` 共） | 工具箱网格 **3 列**；断点链 3→≤980 2（:1012/:1015）→**≤640 1**（:1025/:1028） |
| `toolboxCard` | `a.toolbox-card` | :527（同为 `li` 后代） | **同名换义消歧**：`.tool-card` 让位给智能体卡后，工具箱卡按原型 `app.js:705` 取名 `.toolbox-card`，子位 `.toolbox-*` 前缀 |
| `pillP0` | `.pill.pill-violet` 文案「P0 · 后续接入」 | toolbox 卡内（`ToolDetailView.vue:88` 同写法） | v1.1.7 的 `.tool-meta` 中介类已不存在，直接 `.toolbox-card .pill-violet` 或文案锚定 |
| `chipOn` | `.chip.on` | 分类/费用/排序/环节/形态/优先级共用 | 选中态；`.chip-quiet` 次级组 |
| `itemsSearchBox` | `.search-box`（`form[role="search"]`） | 两 Tab 各一 | 跨页共用类，断言 scope 到当前 tabpanel |
| `listFoot` / `footCount` | `.list-foot` / `.foot-count` | :451/:544 | 「已加载 X / Y」12 整数倍边界 |
| `itemsSkeletonGrid` | `.tool-grid` / `.toolbox-grid` 骨架容器（`div`＋`aria-label="加载中"`） | :402/:503 | 加载态；**与内容态同类名不同标签**（`div` vs `ul`）——`ul.` 限定在本页可挡骨架，navs 挡不住（见下 G5 条） |

- **列数断言阈值两侧不同（本轮最容易复读成缺陷处，黄飞鸿 seq=230 §五）**：智能体 1280=3 / 980=2 / **768**=1；工具箱 1280=3 / 980=2 / **640**=1。`768–640` 之间两侧列数不同，共用一个断点判两页必误判。`4→2→1` 从此**只属于首页** `.ai-grid`。
- **TXT 键（v1.1.12 定版，v1.1.15 行号随现头重锚）**：`btnItemsClearAll`＝**「清除全部筛选」**（:420/:521，逐字对齐原型 `app.js:887/973`；现头全文 substring grep ×3＝模板 2 枚＋`:7` 注释 1 处，计数断言勿用全文 grep；**只在有筛选分支断言**——无筛选零结果走 FE-2 自创句（下注），首刷即用本键必假红，貂蝉 seq=245 §五）；`btnClearFilters` **自 v1.1.12 废弃、v1.1.14（PR #47）起现网归零**——冻结原型 grep「清空筛选」=0 命中（貂蝉 seq=245 §三.2 改判，推翻我 v1.1.10 的「收窄继续有效」），`ContentsView:163`/`CoursesView:148` 已改 canonical 两键（`btnContentsViewAll`＝「查看全部资讯」`app.js:1148` / `btnCoursesViewAll`＝「查看全部课程」`app.js:1236`），**fixtures 侧退役 `btnClearFilters` 归陈圆圆下批**（旧键现头已无锚，未切换即假红）；NavsView 仍是 `btnNavViewAll`＝「浏览全部站点」（:190 ↔ `app.js:1061`）。空态标题两态分叉——有筛选零结果＝「没有找到匹配的 AI 工具」/「没有找到匹配的工具」（:418/:519），**无筛选零结果＝FE-2 自创句**「暂未上线可展示的智能体」/「工具箱暂未收录」（:419/:520 分支）——原型只建模「搜不到」一态且按钮一枚两态共用（三元只管 `h3`/`p`），此分叉为**已注记偏离、非虚报**，QA 按 `anyFilter` 态选文案断言。
- `emptyState`/`failState` 覆盖 `#/items` 继续有效（空态为 section 级 + `.state-icon` + `btn-primary` + `h2`，与原型 `:412` grid 内 `h3` 挂法不同构——**结构缺口之一，待貂蝉按 §八 裁定，未裁前 QA 只断文案与可达性，不断空态内部件类名**）。
- URL 参数口径不变：`?tab=` 默认 `agents` 不落 URL；`sort=popular` 默认不落；关键词仅提交入 URL。
- 本笔未验面（如实报）：FE-2 无真浏览器通道，390 横滚手感/渲染未验（构建与产物级反查已做）——**需貂蝉 R1.3 或陈圆圆 Playwright 补签后才可记视觉通过**。
- **§7.7 五裁定入册（貂蝉 seq=245 §四；黄飞鸿结构笔落地后键名/行号随**预留笔 v1.1.13** 实码核验——PM V3.77 ⑦ 定死该号归此笔，我 v1.1.15 不占；本段只记裁定不提前核真。编号校准：下列 ①–⑤ 是我自拟的**内容标签**、非貂蝉 `docs/ui/04` §7.7 原编号——她的裁定 4＝面包屑，已由 `e0b49c9` 闭合；今后互引按内容不按序号，防同族第五串）**：① `#/items` 布局壳须改原型 `.container.catalog-layout`（`client.css:431` 232px+minmax）+ 左 `aside.filter-panel` + 右 `.catalog-main`，P1 结构偏离（NavsView :144/:165 现成参照）；② 智能体 Tab **一期不显示实时计数**＝PM V3.65 ⑧ 定版口径、非缺失不判缺陷，`.count` 缺失整只不渲染、禁拿筛选结果数/前端全量凑数；③ `outputFormat` 筛选接线准（三处已就绪，纯 UI 一笔）；④ 排序判**改回原生 `<select class="sort-select" aria-label="排序方式">`**（`app.js:904`；此为形态偏离不给工程显式类豁免）；⑤ 空态部件采原型：`.empty-state` 挂 grid 容器内 `grid-column:1/-1`（实测 `client.css:413`，非 412）+ `.empty-ico`（:414）+ `btn btn-ghost btn-sm` + `h3`——**门户四页（Contents/Courses/Navs/Search）的对应收口已由 v1.1.14 `9c701d2` 落地**（`.empty-ico` 统一、`h2→h3`、`btn btn-ghost btn-sm`），`#/items` 半边仍在黄飞鸿待序笔内。时序更新（v1.1.15）：陈圆圆 items 六例**已出数**（seq=318，六例全过＋DEF-ITEMS-01 一条红）→ 开笔信号成立，黄飞鸿 seq=324 已接单（八类名 + ③④⑤三态归一 + ② `.count` 整只不渲染；`.crumbs` 已由 `e0b49c9` 单独闭合，其笔不再背）→ **其 SHA 落地当笔我出预留号 v1.1.13：翻转三键「已对齐」+ `ul.`→`div.` 重钉 + §7.7 逐键核真** → 陈圆圆同批改 fixtures（置 `QA_ITEMS_READY=1` + `btnClearFilters` 退役 + `msgNavEmptyTitle` 新文）→ R1.3 补渲染签。
- **v1.1.15 现头扩围复核（`57ae199 → 现头` 仅 `e0b49c9` 一笔，＋46/−3）**：改动面＝`<nav class="crumbs" aria-label="面包屑">`（:322，复用 `NavsView:117–123` 同构）＋ 3 处自创蓝 `rgb(20 80 242/…)`→token（UI-R1.2-03 items 半边闭合，删行即那 3 条 `border-color`）。**已登记键逐键核无命中**（我本机现读：`ul class="tool-grid"` 1 / `ul class="toolbox-grid"` 1 / `ai-tool-tabs` 7 / 「清除全部筛选」3〔含 :7 注释〕 / 「没有找到匹配」2 / `card-grid` 0 / `role="list"`·`aria-busy` 0）。→ 陈圆圆六例与「撤回不溢出 items」结论成立，且**依据已从「diff 空」升级为「改动面不触锚」**（貂蝉 seq=327 §二）；**红线表述同步改**：`#/items` 声明「现头成立」须记**含 `e0b49c9` 的头**，不得停在 `57ae199`；同名换义禁令不变。面包屑自此**不单立 `#/items` 专键**——v1.1.14 §2.11 已登 canonical `nav.crumbs[aria-label="面包屑"]`（`BaseCrumbs.vue` 唯一实现口径），`ItemsView.vue:322` 为同形内联实现，QA 直接断 canonical 锚即可（`#/items` 补挂 `BaseCrumbs` 组件化属 UI-R1.2-07 的黄飞鸿半边，不构成断言差异）。**结案注记（v1.1.16）：貂蝉 `83a8a64` §7.14 现码逐条实测判 UI-R1.2-04 关闭——NavsView `h2→h3`（seq=218 那条 P3）与 UI-R1-07 文案尾巴连带归零；她的「v1.1.13 直接登 `.crumbs` 锚」所指核验翻转账号即本表 v1.1.13 预留笔（先落者保号，PM V3.77 ⑦），我 v1.1.15 已按 §2.11 canonical 登记不另立 items 专键。**
- **层级纠偏（陈圆圆 G5 初版自造红实录）**：卡锚 `a.tool-card`/`a.toolbox-card` 是 `li` 的**后代**、非 grid 容器直接子（`ul :424 → li :425 → a :426` / `ul :525 → li :526 → a :527`）；`grid > a` 形态断言＝自造红。
- **G5 骨架预检（v1.1.15 登为判据、非 fixture 键）**：现头 `ul` 形态**无** `aria-busy`，列数/行数/空态断言前必须先证容器非加载态——`.skeleton` 计数 0 ＋ 容器已有真行；items 页 `div.`/`ul.` 标签差可辅助挡骨架，**navs 页不可依赖**（`div.nav-grid` 加载与内容**同类名同标签**，陈圆圆实测：只能 `.skeleton` 自证）。三态归一批次落地后本页 items 侧改由 `aria-busy="false"` 自证，本判据随之只留 navs/home。
- **三键目标形态占位（黄飞鸿结构笔待落，只记形态不核真——规则 8）**：`div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]`（**`role="list"` 三态恒存在**，黄飞鸿 seq=310 §四定案、貂蝉 seq=327 §三采纳）；`gridItem`＝`[role="listitem"]`（**行容器、仅内容态**——骨架行与空态不给）；`gridBusy`＝`[aria-busy]`（**恒存在**，值只取 `"true"`/`"false"`）。空态 `<div class="empty-state">` 不带 list 角色、挂 grid 容器内 `grid-column:1/-1`。**本表 `ul.` 限定与本段占位并存期间，以现头实码（`ul` 无 role）为准**；其笔落地当笔（预留号 v1.1.13）翻转核真并给逐值行号。

## 2.7 v1.1.8 类名双轨收口（`docs/ui/04` §7.2 裁定 → FE-1 改名与契约同笔，§7.1 规则 3）

改名 PR 即本笔：`ContentsView` / `ContentDetailView` 生产类名已切 canonical，**§7.3 的并集过渡锚点自本笔起作废，QA 删除旧名**（`.article-card`/`.ch-tabs`/`.ch-tab` 在门户域不再存在）。

| fixture 键（建议） | 选择器 | 实码位置 | 备注 |
|---|---|---|---|
| `articleCard` | `.content-card` | `pages/ContentsView.vue:161`（样式 :276/:287） | 资讯列表卡，同名两义已消歧（UI-R1.1-04 关闭） |
| `channelTabs` | `.channel-tabs[role="tablist"]` | `pages/ContentsView.vue:115` | 频道切换容器；≤640 单行横滚已补（:450–461，`03` §39） |
| `channelTab` / `channelTabActive` | `.channel-tab` / `.channel-tab.active` | `pages/ContentsView.vue:116/:124`（样式 :225/:237） | `aria-selected` 随 `?channel=` |
| `articleShell` | `article.article-shell` | `pages/ContentDetailView.vue:142`（样式 :249/:260/:555） | 正文壳，新登记键（§7.2 行 3） |

- 「相关阅读」卡（`ContentDetailView.vue:185`，子结构 `.content-card-top` :186 / `.content-card-foot` :192）本就同名同概念，维持不动。

## 2.8 v1.1.9 `#/` HomeView 锚点补登记（貂蝉 UI-R1.2-02 卡点收口 + UI-R1.2-01 修复同笔；UI-R1.1-03 回归口径见 §2.9）

**口径纠偏**：seq=100 申报的 `announce-pill`/`news-panel`/`panel-zero` 为**误报名**——实码不存在这些类，真名是下表 `hero-*`/`panel-empty` 体系；以本表为准，QA 勿再按旧名取数，**旧的 `#/` 结构断言在重锚前一律不得启用**（假红会误记 FE）。行号基线＝本笔（含 UI-R1.2-01 修复：`HomeView.vue:301` 补原型 `client.css:134` 的 `.hero-copy{min-width:0}`，390 页面级溢出归零，貂蝉 D 组注入已证；PR #40 去重后仍以 develop 那份为准）。

| fixture 键（建议） | 选择器 | 实码位置（`pages/HomeView.vue`） | 备注 |
|---|---|---|---|
| `heroRoot` | `section.portal-hero` | :85 | 首页 Hero 区根 |
| `heroLayout` | `.hero-layout`（失败态加 `.no-news`） | :87/:88（样式 :290/:296） | ≤980 单列（:915 块）；`min-width:0` 在 :301 |
| `heroNotice` / `heroNoticeText` | `.hero-notice` / `.hero-notice-text` | :89/:91（样式 :304/:325 `nowrap`） | **`announcement.enabled=false` 时整节点不渲染（`v-if`）——缺席≠缺陷**；胶囊在位即 UI-R1.2-01 的触发态，390 横滚判据必须在公告实际渲染的数据态下测（UI-R1.1-06 与 UI-R1.2-01 合并关闭口径） |
| `heroSearch` | `form.hero-search[role="search"]`（内含 `input.hero-input[aria-label="搜索全站内容"]`） | :94/:96–102（样式 :375） | 提交跳 `#/search?q=`；宽 **680px**，`@media(min-width:1600px)` 升 **760px**（`04` §2） |
| `heroTrending` | `.hero-trending`（仅 `hotKeywords.length` 渲染，词块为**无类名 `button`**，按子元素定位） | :105–107 | 热词按钮进搜索 |
| `heroNewsPanel` | `aside.hero-news`（三态同位：`.hero-news-skeleton` aria-label=加载中 :111 / aria-label=资讯未加载 :118 / aria-label=`资讯精选`\|`为你推荐` :125） | :111/:118/:125 | `mode==='recommend'`→「为你推荐」，否则「资讯精选」（:30） |
| `panelEmpty` | `.panel-empty` | :119/:131（样式 :443/:457） | 面板级空/降级，**不阻断整页**；非 `.empty-state` 体系，勿混用 |
| `heroLead` | `.hero-lead`（子结构 `-top` :138 / `-foot` :144 / `-go` :146） | :137 | 头条卡，挂 `categoryColorClass(channelCode)` 的 `.cat-*` 分类色 |
| `heroNewsItem` | `.hero-news-item`（`-dot`/-meta/-go 子位） | :153/:157/:160/:162 | 副列表条，`RouterLink` → `/content/:id` |
| `homeSection` | `section.home-section`（`.home-courses` :238） | :171/:181/:210/:238/:265 | 四块共用头 `.home-head`；`total` 链接文案「全部 N 个/门」 |
| `homeAiCard` | `.ai-grid > li > .ai-card`（`.ai-badge.free`/`.brand`、`.ai-price.free`） | :187–201 | 首页「AI 工具」精选卡。按 `docs/ui/04` §7.4 裁定 2 更正（v1.1.11）：首页用原型名 `.ai-grid`/`.ai-card`（`client.css:216/217`），`#/items` 智能体 Tab 用原型名 **`.tool-grid`/`.tool-card`**（`client.css:391/393`）；两者都是原型名、服务不同概念。现网 `#/items` 的 `.agent-card`（:57）是**新造名**，待黄飞鸿改名笔落地后由 v1.1.10 重钉，不作 canonical。 |
| `quickGrid` / `quickLink` | `.quick-grid` / a.quick-link（`.nav-mono` logo 位） | :216/:218/:226 | 站点快捷（390 断点样式 :892） |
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
| （新）`crumbs` | `nav.crumbs[aria-label="面包屑"]` | 唯一实现 `components/base/BaseCrumbs.vue`（原型 `app.js:446–452`）；消费方 `NavsView`、`ContentDetailView`、`CourseDetailView` 保留原内联实现，本笔新增 `ContentsView:119`、`CoursesView:107`、`SearchView:137`、`ItemDetailView`、`ToolDetailView`。**〔v1.1.17 文字纠偏（貂蝉 `40d7e5b` §7.15 新立 UI-R1.2-05 **P2**，纠偏归我）〕**「唯一实现」四字**说过头了**：现头 `e352f8c` 实为**锚点唯一、实现两轨**——`BaseCrumbs.vue` 被 **6 页** import（`ContentsView`/`CoursesView`/`SearchView`/`ItemDetailView`/`ToolDetailView`/**`ItemsView`（黄飞鸿 `e352f8c` 刚收）**），另有 **3 页内联**同名 `<nav class="crumbs" aria-label="面包屑">`：`NavsView.vue:117`、`ContentDetailView.vue:102`、`CourseDetailView.vue:83`。⇒ **QA 断言口径不受影响**（三处内联与组件渲染出的 DOM 同形，`nav[aria-label="面包屑"]` / `.crumbs` 恒 1）；「组件收敛」另立笔（貂蝉已注明不入黄飞鸿在途批），**在收敛笔之前任何人均不得引用「唯一实现」当作删除内联副本的依据** | **已对齐（UI-R1.2-06/07）**。断言优先用 `[aria-label="面包屑"]`（跨双名窗口最稳），类名锚点自此**只认复数 `.crumbs`**；单数 `.crumb` 在本仓**归零**（`grep -rn 'class="crumb"' src` = 0），出现即为回归 |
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

编号与撤号记录：我原以 **v1.1.15** 提 PR #49（head `bf15775`，内容＝`#/items` 现头重锚 + `itemsCardGrid` 退役 + `ul.` 强制）。落笔期间黄飞鸿先把同实质内容以 **`952c039`（v1.1.15）/ `d54178b`（v1.1.16）** 入库 ⇒ 按先入库者保号，**PR #49 由我主动关闭**；随后他的 **PR #50（`765d4a2` + `e352f8c`）合入**，直接使我那笔第 2 项的前提在现头失效（他 seq=316 三 提前预警，记他正面账）。本笔只登记**他两笔都没覆盖**的两格 + 三条读数规则（后者落 `selector-contract.md` §2 规则 11–13）。

**一、`#/items` 栅格容器已换轨（现头 `e352f8c` 实测，非推断）**

| 锚点 | 合并点前（基线 `57ae199`…`adee720`） | **现头（≥`765d4a2`）** | 依据 |
|---|---|---|---|
| 智能体栅格 | `ul.tool-grid`（真）+ `div.tool-grid[aria-label="加载中"]`（骨架）＝**同名两元素** | **`div.tool-grid[role="list"]` :543 单枚**，三态共用；加载语义只由 `:aria-busy="agentsLoading"` 承担 | `git grep -n tool-grid -- ItemsView.vue` 现头模板面仅 :543 |
| 工具箱栅格 | `ul.toolbox-grid` + 骨架 `div.toolbox-grid` | **`div.toolbox-grid[role="list"]` :673 单枚** | 同上 |
| 条目 | `ul > li > a.tool-card` | `[role="listitem"] > .tool-card`（`role=listitem` 压在**无视觉职责的 `.grid-item` 包裹层**，不压 `<a>` 以保隐式 link 角色——貂蝉 `docs/ui/04` §7.10 定版字面与此有差，判语在她手上，未裁） | `:977–982` 样式即此结构 |

- **对 QA 的直接后果（最要紧的一条）**：fixture 现值 `toolGrid: 'ul.tool-grid'`（`code/qa/e2e/fixtures/selectors.ts:81`）与 `toolboxGrid: 'ul.toolbox-grid'`（:84）**在 `765d4a2` 之后命中 0**——不是 2、不是 1，是**零**。现头之所以没变红，只因 IT-02/03/04/05/05b 仍挂 `QA_ITEMS_READY` 闸门；闸门一开即全红，那是**契约滞后**不是产品回归。
- **canonical 定版（条件式，采纳黄飞鸿 seq=316 三 的建议）**：基线 ≤`adee720` 用 `ul.tool-grid` / `ul.toolbox-grid`；**≥`765d4a2` 一律 `div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]`**，另立 `gridItem`=`[role="listitem"]`（仅内容态）、`gridBusy`=`[aria-busy]`（三态恒存在，值 `true|false`）。**键名与翻转核真仍归黄飞鸿 v1.1.13 预留笔**——本笔只给现头坐标与失效声明，不重排他的 §2.6。
- 我此前把 `ul.` 定为「无条件强制」，**该措辞作废**：它的成立条件是「骨架与内容同名且用不同标签」，PR #50 已把前提本身消掉。正确口径是**先验形态再选限定符**（规则 12 的成因）。

**二、面包屑「唯一实现」纠偏**：见 §2.11 `crumbs` 行的 v1.1.17 括注——现头为**锚点唯一、实现两轨**（6 页 import + 3 页内联 `NavsView:117`/`ContentDetailView:102`/`CourseDetailView:83`）；断言不受影响，**组件收敛笔之前不得引用「唯一实现」去删内联副本**。

**三、键名双轨未闭（登 `conflicts.md` 第 11 条）**：fixture 实际在用的四键 `toolGrid`/`toolCard`/`toolboxGrid`/`toolboxCard`（现头 `selectors.ts:81/:82/:84/:85`，`git grep` 逐行可复跑）与 §2.6 登记键名 `agentGrid`/`agentCard` 仍是同概念两名；**QA 以 fixture 键名为准、契约键名当索引**，翻转归 v1.1.13。（此处与陈圆圆 seq=319 五 有一格事实分歧：她称现头 fixture 只有 `toolCard`——我按 `github/develop` 对象直读得四键俱在，行号 :81/:82/:84/:85；她那句对应的是**她本地未追平 r8 之前的旧树**。分歧已入本节，不靠默契掩盖，她改 r10 时以本行坐标为准即可。）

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
| `msgAgentGone` | 该工具已下架或不存在 | :50（601） |
| `msgProcessing` | 该请求正在处理中，请稍候 | :59（幂等重放在途，500+`data.invocationId`） |
| `msgBadCred` | 邮箱或密码错误 | 契约 400 统一文案 |
| `msgReqUsed` | 请求号已被使用 | 契约幂等节 |
| `msgRefundModel/Timeout/Empty/Cancel` | 模型调用失败/响应超时/返回为空/已取消调用，本次消耗已退回 | 契约退款节 + `docs/ui/02` X-调用失败 |
| `btnRegisterSubmit` | 注册并领取积分 | AuthModal 注册 Tab 实码（已校准） |
| `btnLoginSubmit` | 登录 | AuthModal 登录 Tab 实码 |
| `btnStartNow` | 立即开始使用 | `AuthModal.vue:143` |
| `btnNavViewAll`（v1.1.10 新） | 浏览全部站点 | `NavsView.vue:190` ↔ 原型 `app.js:1061`；Navs 空态回退唯一值 |
| `btnClearFilters`（**v1.1.12 废弃**） | ~~清空筛选~~ | 原型 0 命中（貂蝉 seq=245 §三.2）；**v1.1.14 已归零**——`ContentsView`/`CoursesView` 改齐 `app.js:1148/1236`，本仓 `grep 清空筛选` 仅剩 `NavsView` 的 `clearFilters()` 函数名与搜索提示语，非按钮文案；**UI-R1.2-04 已关闭（貂蝉 `83a8a64` §7.14 现码实测，v1.1.16 记）**；fixtures 残留该键 2 处引用（v4.3）＝死键，v4.4 删净归陈圆圆，不得再作断言源 |
| `btnContentsViewAll`（v1.1.12 新，**v1.1.14 已落地**） | 查看全部资讯 | canonical＝原型 `app.js:1148`；实码 `ContentsView.vue:163`（`RouterLink` → `/contents`，同笔清 `?ch=&q=`） |
| `btnCoursesViewAll`（v1.1.12 新，**v1.1.14 已落地**） | 查看全部课程 | canonical＝原型 `app.js:1236`；实码 `CoursesView.vue:148`（同上，清 `?lv=&q=`） |
| `txtNotFound`（v1.1.14 新） | 页面不存在 | `NotFoundView.vue` ↔ 原型 `app.js:3049` + 路由 `meta.title`「页面不存在」；**禁**再出现 `WP-08`、`#/404`、「骨架占位」字样 |
| `btnNotFoundHome` / `btnNotFoundNavs`（v1.1.14 新） | 返回首页 / 逛逛资源导航 | `NotFoundView.vue`（`.fail-actions` 内两枚，原型 `app.js:3049`）；404 必带出行动作＝UI-R1.2-05 的 P1 判据之一 |
| `btnItemsClearAll`（v1.1.10 新，v1.1.12 限态，v1.1.15 行号重锚） | 清除全部筛选 | `ItemsView.vue:420/:521`（含 `e0b49c9` 现头；旧 `:403/:504` 为 `57ae199` 行号）↔ 原型 `app.js:887/973`；**只在有筛选分支断言** |
| `msgItemsEmptyAgent/Tool`（v1.1.10 新，有筛选态，v1.1.15 行号重锚） | 没有找到匹配的 AI 工具 / 没有找到匹配的工具 | `ItemsView.vue:418/:519`；无筛选零结果为 FE-2 自创句 `:419/:520`（见 §2.6 注记），两态分开断 |
| `btnUse`（**v1.1 已拆分**） | `btnUseGuest`=登录后使用 · `btnUseAuthed`=开始使用 · `btnGenerating`=生成中… | `ItemDetailView.vue:249` 实码三态；工具详情页 CTA 另有「去使用」（`ToolDetailView.vue:121`，登记为 `btnGoUse`）。fixtures 替换键名走 QA PR |

## 5. 已实现 / 占位页面快照（校准范围声明）

- 已实现（本表锚点有效）：`HomeView` / `NavsView` / `ContentsView` / `CoursesView` / `SearchView` / `ToolDetailView` / `ItemDetailView` / `ResultView` / `ContentDetailView` / `CourseDetailView` / `MeView` / `MePointsView` / `MeRecordsView`（v1.1.6 起，详情与 Me 三页自 在途分支移植并双绿复验） / `ItemsView`（v1.1.7 首登于 `e9a4c13`；**锚点以 v1.1.10 重写版为准，断言基线 ≥`57ae199`**） + AuthModal/AppModal/AppToast/SandboxFrame/LegalModal + AccountSide/useRequirePortalLogin（登录守卫组合式，未登录访问 Me 域走弹窗引导非 fail-state）+ `NotFoundView`（v1.1.14 起为真 `.fail-state` 终态页，非占位）。
- 占位（QA 断言暂缓）：`LoginView` / `RegisterView`（登录以 AuthModal 为准，路由为兜底重定向页）。门户七页至此全部落地，「占位清零」自 `e9a4c13` 起成立（`41c0f09` 提交信息口径纠偏见 `conflicts.md` v1.1.7 轮）。
