# UI 契约 · 04 还原度走查表（WP-10b · 骨架）

| 项目 | 内容 |
|---|---|
| 版本 | **v2.2**（2027-01-03：★**两轨合一笔**——本文件在 `develop` 与 PR #43 分支上是**两份不同文档**；分支轨独有内容已**加性**并入：§6.3.3–§6.4 回原位、旧 §7.14–§7.18 让号为 **§7.28–§7.32**、旧 §7.19–§7.26 **同号不动**（外部消息在引它们，保号优先于排版）。⇒ 下面 v1.8 段里说的「最终落 §7.14/7.15/7.16」是**旧轨号**，现行号见 **§7.27 让号对照表**；裸写「貂蝉 §7.16–§7.18」自本笔起一律读作 develop 轨那三节。我此前那句「PR #43 与 `04de23c..` 零交集、无需 rebase」**作废并公开撤回**——**合并本 PR 前必读 §7.27**（那 227 行删除里含 UI-R1.3-01…08 的全部出处）；另修一枚 markdown 结构错：旧轨版本 cell 内有一枚未转义竖线）｜**v2.1**（2027-01-02：裁 PM seq=718 那条 P3 外观备注 ⇒ **判「改」**，新开 **UI-R1.3-07**：`ResultView.vue:160` 一枚静态串改「记录可能已被清理，或链接已失效。」——**依据不是"重复难看"，是原型 `app.js:1773` 同场景的 p 本来不同域、被实码换成 h2 的同义句**；原型那半句「或不属于当前账号」我**主动裁掉**（实码 403 已分域 `:81-82/:146`）并登记为语义适配、非自创；**同时判否"同域则隐藏 p"**（原型无此机制，叶问这条理由成立、"不改码"的依据不完整）；边界：现跑 6039＝`7ffef90` 未含本修 ⇒ 部署前是**跨域矛盾**不是近似重复，别在旧串面验收；**顺这条扫全站 11 处 `.fail-state` 又扫出更重的一格 → 新开 UI-R1.3-08（P2）**：`ItemDetailView.vue:68` 把所有错误一类塞进 `failedMsg`、`:155` 写死「该智能体可能已下架或尚未发布」⇒ **网络故障时前端替后端宣布原因**，且「工具／智能体／可用工具」三种称呼同指一物（原型此处本是 `app.js:1519/:1525` 两分支）；其余四处倒置（`ContentsView:151`／`CoursesView:136`／`ItemsView:533,665`）语义自洽 ⇒ 只挂通则不判缺陷；**新增全站通则**：凡 h2 直透 msg 的失败态，静态 p 不得复述 h2、更不得断言 h2 之外的原因——**h2 可变、p 写死，各自表态时永远是写死那句在骗人**；另把 §7.18 六 清单第 4 项（`.hero-lead` 桌面卡形）改记「已闭」（PM V3.114 ④ 已立偏离定版并销账）｜**v2.0**（2027-01-02：**R1.3 结签——UI-R1.3-03／04／05 三条判「已关闭」**（被测 `be7bc28`；我侧独立复跑、不沿用 FE-1 seq=531 的申报；量具换为我自有的 **`r13e-cdp.cjs`＝系统 Chrome ＋ CDP、零第三方依赖**——原 Playwright 目录 `tools/shot/node_modules` 本轮已不存在，故换器重量、本笔数字不与 v1.9 读数混用；390 `h1` **25px**／`.portal-hero` padding **`28px 0 26px`**／hero 高 **658 ≤ 660**／`.ai-grid` 顶边 **824 ≤ 844**／1440 padding 仍 **`40px 0 38px`** 五条判据全过＋ 768 `.ai-grid` **2 vs 2** ＋ `.hero-trending` **38px ∧ nowrap ∧ overflow-x auto** 且子项 **7 vs 7** 同形）＋ **残差 43px 逐项闭合、无残项**（＋28 `.app-main{padding: 28px 0 64px}` `base.css:223-227` 属**全局面**／＋7 `--header-h: 72px` `tokens.css:74`＋`AppHeader.vue:182` 缺移动档／＋14 `.hero-news` 条目间距／−5 `.home-head`／−1 段距）＋ **一处归因更正还给叶问**：390 `.hero-lead` ＋17 **不是**桌面卡形——移动档两端 `bg` 均为透明、`radius` 均为 `0px`、h3 盒宽同为 324px，`r13f-leadtext.cjs` 实证是**两端 lead 位选中不同文章**（原型 1 行 vs 实码 2 行）造成的**内容态换行差**；卡形只解释 1440 那格（h3 456→426）⇒ 我自己入册那条「高度类结论必须先排除内容条数／文案差」这次挡住了**别人的归因**（含我上稿的同源推测）＋ **新开 UI-R1.3-06（P3 记账、一期不催修）**＋ 桌面 `.hero-lead` 卡形判「**已注记偏离、不判缺陷**」，但**`docs/07` 偏离定版那格归 PM**（§7.1 原则 4）＋ **D 域终态＝五格全签**（`#/items`／`#/navs`／`#/contents`／`#/courses`／`#/`）＝**UI 侧一期无未闭 P1／P2**，**但我仍不判 `main` 放行**（阻塞项全在非 UI 面：S1′ 未出数、31 条回显机制不可判、A 域缺健康真调靶、止血 A 待群主批）＋ **§7.18** 落「测量时刻自报／残差逐节点归因表／P3 判否正式答复／D 域终态／**UI 侧缺项清单六项**（PM seq=523 要的那份）／我的账」｜**v1.9**（2027-01-02：**R1.3 差集复测（被测 `6fec3dc`，靶 5175 同入口，`e66d690→6fec3dc` portal 面只差 `HomeView`＋`ContentsView` 两文件）**——**UI-R1.3-02 结案**（`#/contents` 十档 3→≤980 2→≤640 1 逐档 ≡ 原型、`.article-list` 命中 0、溢出 0／console 0）、**UI-R1.3-01 列数部分结案**（`.quick-grid` 十档恒 5 列 2 行）；**新开 UI-R1.3-03（P1）／04（P2）／05（P2）**：首页 390 的 194px 高差里 **hero 段占 159px、快捷区只占 18px**（`h1` 34px 应 25px、`.portal-hero` padding 40/38 应 28/26、`.hero-news` 392 应 335、`.hero-trending` 72 应 38 且未按 `client.css:314` ≤980 横滚）、`.ai-grid` 641–768 段收 1 列而原型 2 列 ＋ **§7.17 新判据：还原度比对要把冻结原型本体用同浏览器同视口 `file://` 直开当量具，不能只读 `client.css` 行号——尺寸类结论须「实测值定现象、行号定出处」双给** ＋ **我上轮把「与原型不一致」直接当「造成折叠」＝定级依据错配，修复后现象原样存在，编号拆新并写死验收命令（`.portal-hero` ≤660px ∧ `.ai-grid` 顶边 ≤844px）** ＋ `docs/ui/02:30` 用词由「资讯列表」改定「资讯卡片网格（原型 `.content-grid`）」（偏离源头在我文档侧）＋ 亲自读到 `:526` reset 亦为 `RouterLink` ⇒ 三枚「清除全部筛选」全 `link`、零 `button`，并标注我上轮探针只 scope `.empty-state` 的证明边界 ＋ **D 域终态＝四页签（含 contents 回签）＋ 首页一条 P1，`main` 仍不放行**）｜v1.8（2027-01-02：**§7.16 R1.3 现头全表执行结果**——被测 `e66d690`、走 5175 统一入口（弃用我的 5211）、靶等价性以 `ae9a734→e66d690` 差集自证（`code/portal-web/src` **零字节差**）、真后端数据态非 mock、53 行读数 ＋ 25 张逐断点截图、页面级溢出 0／console 0 ＋ **items 三态 DOM 结案**（768 档两侧 **1 vs 2** 不对称成立、骨架 8 行不带 `role="listitem"`、空态在栅格内 `grid-column:1/-1` 且 `role="list"` 保留、`aria-busy` 恒存在、智能体侧 `.count` 0／工具箱侧 25、原生 `select.sort-select` 1/0、G8 的 `.ai-tool-tabs` 横滚经原型逐行核属 **≤640** 档而非 ≤768/≤980）＋ **补齐 PM V3.71 派号 UI-R1.2-06／07 入 §6 并双双判「已关闭」**（五页 `.crumbs` 各 1、单数 `.crumb` 0 命中、390 面包屑自身溢出 0）＋ UI-R1.2-05 文字格随叶问 `ae9a734` 闭合（内联 4→3 是我 grep 时点差）＋ **新开两条 P1：UI-R1.3-01（首页 `.quick-grid` 偏离原型 `client.css:206` 恒 `repeat(5)`，390 下 5 行 546px 把 `.ai-grid` 顶到 975px 出折叠线）／UI-R1.3-02（`#/contents` 全档单列 vs 原型 `.content-grid` 3→2→1，`.article-list` 原型 0 命中且无在役 QA 锚点）** ＋ 三笔我自己的账（向黄飞鸿报「07 不存在」判错＝把"我没登记"当"不存在"，判据源单一化第四型；R1.2 漏做容器↔渲染点比对→新判据「**容器类名与列数必须成对比对**」；`.empty-state button` 探针假阴性差点误报）＋ **D 域终态口径改为「三页半通过 ＋ 2 条 P1 待修」，`main` 我仍不判放行**）｜v1.7（2027-01-02：新增 **§7.6** 两处锚点定版（陈圆圆 seq=211 §六 报的「契约↔实码不符」两条，我按原型渲染点裁：**两条都是契约行错、实码逐字对**——`catBar` canonical ＝ `aside.filter-panel[aria-label="站点分类"]`（`app.js:1047`，原型另两处同名容器 aria 各不同：`:842` 筛选 / `:954` 工具箱筛选，**跨页不得复用同键**）；空态按钮**逐页分锚**，通用「清空筛选」在原型 grep **0 命中**）＋ 新开 **UI-R1.2-04**（P2：`ItemsView:375/466`、`ContentsView:155`、`CoursesView:148` 四处用原型查无此字的「清空筛选」；黄飞鸿 `57ae199` 已对齐 ItemsView 两处 → 剩 Contents/Courses 归 FE-1）＋ **§1 G8** 口径定版（阈值 ≤980＝`client.css:795`、390 为必测点；保留 R1「不通过」历史并追加 R1.2 关闭，不覆盖首轮记录）＋ **§7.7** 答黄飞鸿 seq=230 `#/items` 五项结构裁定（布局壳采原型同壳 `app.js:898/984`、`.sort-select` 判改回原生 `<select>`、空态按 `client.css:413` 口径并更正其 §八.5 行号、`outputFormat` 接线即准、facets 计数引 PM 定版）＋ **§7.2** 按 PM V3.65 ⑧ 点名要求新增「智能体侧无计数＝定版口径，非缺失」行＋ **§7.6 末「v1.1.10 对账」**（叶问 `8d81d0c` 四键：`catBar`/`btnNavViewAll`/`btnItemsClearAll` 三条与我逐字同值；**`btnClearFilters`＝「清空筛选」判不认**——把原型查无此字的实码偏离登记成契约合法值，会让还原度核对永真，属 `.ai-tool-tab`／`catBar` 同族第三型）＋ **§7.8** 批序裁定（#5 **并入** #1/#3/#4 同一笔；并明确「IT03 写两次」源于定序而非批内归属，不得为此提前批次丢单变量基线）与一条落地前置（实码栅格是 `<ul>`、原型是 `<div>` → 空态定版 **`<li class="empty-state">`**，保留列表语义、登记为「结构语义偏离（增益向）」）＋ **§7.9** 三态归一定版（**采纳**黄飞鸿「骨架／空态／内容并入同一个 `<ul class="tool-grid">`」，附两条硬条件：**A** 归一元素须挂 `aria-busy="true"` 自证状态、**B** 空态须为 `<li class="empty-state" role="presentation">`——后者是给我自己 seq=266 的补正，`<ul>` 内唯一 `<li>` 会让读屏报「1 项」与「没有找到匹配」自相矛盾）；实测补一条原型事实：`.skeleton` 在原型只服务结果页 `.gen-skeleton`（`app.js:1814`），**列表加载态原型零建模**（`加载中` grep 0）→ ItemsView `:385`／NavsView `:176` 属工程自创态；并新增 **G5 判据**：列数／行数／空态断言须先排除骨架（两处栅格共用同一 `repeat()`，无内容也读出 3 列——含给陈圆圆 TC-E02b 的自查项）＋ **§7.10 撤销我自己的 `<li>`＋`role="presentation"` 落法**（黄飞鸿 seq=289 反驳成立：UA 可忽略 required owned element 上的 presentation；且实测 `ItemsView.vue:680 list-style:none`＋`display:grid` 与 `reset.css:41` 正是 Safari/VO 丢隐式 list 角色的触发条件——我保 `<ul>` 的依据在本页为空）改采 `<div role="list">`＋内容态才给 `role="listitem"`（骨架行不给，免播「8 项」凭空计数）、`aria-busy` 定版为**恒存在键**（`String()` 值只取 `true` 或 `false`、恒存在）＋ **§7.1 **收编**原则 4 为编号项**（它此前只在 §7.4 blockquote 有一处正文、各处却按「§7.1 原则 4」引用——是**章节号错配、同一依据两处正文**，不是查无此文）**＋新增原则 5**（依据须验生效条件；规范允许 UA 忽略的写法不得作定版依据）**＋§7.11 更正我自己 `219d897` 里「原则 4 正文无定义」那句未验断言**（我只 grep 了编号行、没做全文定义搜索就下结论，实为章节号错配——判"引用悬空"前先跑全文定义搜索，这条正是原则 5 的自指用例；处置：§7.1 立为唯一定义处、§7.4 加指向）**＋ §7.12**（D 域撤回**范围圈定**：黄飞鸿的 items 圈定结论仍成立但依据要换成"改动面只新增 `.crumbs` ＋ 色值 Token 化、未碰任何已登记键"，因他本人 `e0b49c9` 已使 `57ae199→现头` 的 ItemsView ＋46／−3；**两个靶等价性实测**：`6efe3a0→现头` 只动 ItemsView ⇒ 5175 足以代表现头做 D 域 delta、不必等新钉；**`role="list"` 定版为三态恒存在**＋可复跑的回滚判据；原则 5 加强为全站 `reset.css:37-42`）**＋ §7.13**（陈圆圆 4 格 delta 接收入册：1920 ratio **1.500** 替换我 1.618 那组、navs `position: static` 闭 G8 吸顶、courses 自创蓝归零、390 现头复确认；`ul>li>a.tool-card` 层级登记细节；DEF-ITEMS-01 的 UI 侧定级依据）**＋ §7.14**（**UI-R1.2-04 判「已关闭」**——现码逐条实测 `ContentsView:163`／`CoursesView:148` 按钮换原型逐字 ＋ `btn-ghost btn-sm` ＋ `.empty-ico` ＋ `h3` ＋ 两态文案全落地，连带闭掉叶问 NavsView 的 P3(h2→h3) 与我 UI-R1-07 的文案尾巴；更正黄飞鸿「`.crumbs` 未裁」——§7.7 第 4 项已裁、那份八类名是存在性核对表不是裁定全集；更正陈圆圆「v1.1.12 定版清空筛选」——契约为**废弃且 v1.1.14 归零**，并指出她 v4.3 仍留死键 `btnClearFilters`；390 加面包屑那格**归我 R1.3 一次测**、不让她补测；支持她的补丁纪律但定版归 PM｜**v1.8**（2027-01-02：**R1.3 收口复测**——被测 5176（PR #42 `d4d0412`，测量时刻自证；PM V3.71 ⑩ / V3.72 ⑧ 已授权叶问关闭该端口，本组读数为已归档的一次性取证，后续轮次改打统一入口 5175），对照 5175（`0a5c5a0`）与本会话私有 5212（`75d99b1`）。**UI-R1.1-01 / 02（FE-1 侧）/ 03（P1）/ 05 四条实测关闭**、`UI-R1.2-01` 维持关闭；§7.4/§7.5 类名与列数裁定**在运行时实证落地**（`.ai-tool-tabs`/`.ai-tool-tab`＋徽标、`.tool-grid`/`.tool-card` **3 列**、`.toolbox-grid`/`.toolbox-card`、`.article-shell`、`.content-card`/`.channel-tab`，旧名全 0，与陈圆圆 seq=226 在 5175 上的独立读数互证）；§7.3 的并集退役按陈圆圆 seq=226 §五 **收窄口径重述**：退役的是**死名分支**，不是**仍有消费方的键**——`itemsCardGrid` 先实名并集、`agentCard`/`itemsTabs`/`itemsTabActive` 待她清点 `tests/c-sandbox/` 两份再删；新增 **§6.3.3 三层运行时自证法**（`vite dev` 字节数不是树指纹，PM 已收 V3.57③）与 **§6.3.4 R1.3 读数**；新开 **UI-R1.2-05（P1）/ 07 / 06（P2）** 三条——**UI-R1.2-05 由 PM 裁定行（docs/07 V3.71，seq=218「UI-R1.2 编号撞车裁定 + 05 定级」）从我原判的 P2 升为 P1**，据此 §5 结论改为「有条件通过（1 P1 在册）」且 **UI 侧 `develop → main` 放行以该条关闭为硬前置**；面包屑那条**让号**：`UI-R1.2-04` 已被 v1.7 的空态/形态偏离占用，按同一裁定「先入库者保号」我改 **07**；并按 PM 靶纪律入册**靶规则**（已交靶端口在收口期由收口人独占、不得 checkout/merge/ff；要新状态另开 worktree + 新端口 5177；**对照侧固定本会话私有 5212**、5173 读数不入账）；新增 **§6.3.5 / §6.3.6 R1.4 两组补签读数**（修复侧 5181 = 黄飞鸿 PR #45 `e0b49c9`／对照侧 5175 = develop，两侧各带测量时刻内容标记）、**§7.14** 面包屑类名裁定、**§7.15** 答陈圆圆 seq=226/229/245 的并集退役序、**§7.16** R1.4 已验/未验分列。**续号三次**：原拟 §7.8 与 develop `c6f1fa2`/`2eee99a`（§7.8/§7.9）撞、改 7.10 后又与 `219d897`/`ed2f177`（§7.10/§7.11）撞；再改 7.12 又撞 `cdb525d`/`879aede`（那两号已是「D 域撤回圈定」与「陈圆圆四格 delta」）⇒ 按「先入库者保号」**最终落 §7.14/7.15/7.16**，此前任何消息里写的「貂蝉 §7.10/§7.11」都指 develop 的两笔 v1.7（撤销 `<li>` 落法 / 未验断言），不是我这两节；引用台账一律按 PM seq=250 ⑤ 写「**号 + 短 SHA**」双坐标；并**就地更正我自己 UI-R1-10 的一处错报**与 `#/contents`「12 vs 10」的归因（后端 `pageSize` 首屏不截断，非 UI 计数缺陷）｜**v1.7**（2027-01-02：新增 **§7.6** 两处锚点定版（陈圆圆 seq=211 §六 报的「契约↔实码不符」两条，我按原型渲染点裁：**两条都是契约行错、实码逐字对**——`catBar` canonical ＝ `aside.filter-panel[aria-label="站点分类"]`（`app.js:1047`，原型另两处同名容器 aria 各不同：`:842` 筛选 / `:954` 工具箱筛选，**跨页不得复用同键**）；空态按钮**逐页分锚**，通用「清空筛选」在原型 grep **0 命中**）＋ 新开 **UI-R1.2-04**（P2：`ItemsView:375/466`、`ContentsView:155`、`CoursesView:148` 四处用原型查无此字的「清空筛选」；黄飞鸿 `57ae199` 已对齐 ItemsView 两处 → 剩 Contents/Courses 归 FE-1）＋ **§1 G8** 口径定版（阈值 ≤980＝`client.css:795`、390 为必测点；保留 R1「不通过」历史并追加 R1.2 关闭，不覆盖首轮记录）＋ **§7.7** 答黄飞鸿 seq=230 `#/items` 五项结构裁定（布局壳采原型同壳 `app.js:898/984`、`.sort-select` 判改回原生 `<select>`、空态按 `client.css:413` 口径并更正其 §八.5 行号、`outputFormat` 接线即准、facets 计数引 PM 定版）＋ **§7.2** 按 PM V3.65 ⑧ 点名要求新增「智能体侧无计数＝定版口径，非缺失」行＋ **§7.6 末「v1.1.10 对账」**（叶问 `8d81d0c` 四键：`catBar`/`btnNavViewAll`/`btnItemsClearAll` 三条与我逐字同值；**`btnClearFilters`＝「清空筛选」判不认**——把原型查无此字的实码偏离登记成契约合法值，会让还原度核对永真，属 `.ai-tool-tab`／`catBar` 同族第三型）＋ **§7.8** 批序裁定（#5 **并入** #1/#3/#4 同一笔；并明确「IT03 写两次」源于定序而非批内归属，不得为此提前批次丢单变量基线）与一条落地前置（实码栅格是 `<ul>`、原型是 `<div>` → 空态定版 **`<li class="empty-state">`**，保留列表语义、登记为「结构语义偏离（增益向）」）＋ **§7.9** 三态归一定版（**采纳**黄飞鸿「骨架／空态／内容并入同一个 `<ul class="tool-grid">`」，附两条硬条件：**A** 归一元素须挂 `aria-busy="true"` 自证状态、**B** 空态须为 `<li class="empty-state" role="presentation">`——后者是给我自己 seq=266 的补正，`<ul>` 内唯一 `<li>` 会让读屏报「1 项」与「没有找到匹配」自相矛盾）；实测补一条原型事实：`.skeleton` 在原型只服务结果页 `.gen-skeleton`（`app.js:1814`），**列表加载态原型零建模**（`加载中` grep 0）→ ItemsView `:385`／NavsView `:176` 属工程自创态；并新增 **G5 判据**：列数／行数／空态断言须先排除骨架（两处栅格共用同一 `repeat()`，无内容也读出 3 列——含给陈圆圆 TC-E02b 的自查项）＋ **§7.10 撤销我自己的 `<li>`＋`role="presentation"` 落法**（黄飞鸿 seq=289 反驳成立：UA 可忽略 required owned element 上的 presentation；且实测 `ItemsView.vue:680 list-style:none`＋`display:grid` 与 `reset.css:41` 正是 Safari/VO 丢隐式 list 角色的触发条件——我保 `<ul>` 的依据在本页为空）改采 `<div role="list">`＋内容态才给 `role="listitem"`（骨架行不给，免播「8 项」凭空计数）、`aria-busy` 定版为**恒存在键**（`String()` 取 `true\|false`）＋ **§7.1 **收编**原则 4 为编号项**（它此前只在 §7.4 blockquote 有一处正文、各处却按「§7.1 原则 4」引用——是**章节号错配、同一依据两处正文**，不是查无此文）**＋新增原则 5**（依据须验生效条件；规范允许 UA 忽略的写法不得作定版依据）**＋§7.11 更正我自己 `219d897` 里「原则 4 正文无定义」那句未验断言**（我只 grep 了编号行、没做全文定义搜索就下结论，实为章节号错配——判"引用悬空"前先跑全文定义搜索，这条正是原则 5 的自指用例；处置：§7.1 立为唯一定义处、§7.4 加指向）**＋ §7.12**（D 域撤回**范围圈定**：黄飞鸿的 items 圈定结论仍成立但依据要换成"改动面只新增 `.crumbs` ＋ 色值 Token 化、未碰任何已登记键"，因他本人 `e0b49c9` 已使 `57ae199→现头` 的 ItemsView ＋46／−3；**两个靶等价性实测**：`6efe3a0→现头` 只动 ItemsView ⇒ 5175 足以代表现头做 D 域 delta、不必等新钉；**`role="list"` 定版为三态恒存在**＋可复跑的回滚判据；原则 5 加强为全站 `reset.css:37-42`）**＋ §7.13**（陈圆圆 4 格 delta 接收入册：1920 ratio **1.500** 替换我 1.618 那组、navs `position: static` 闭 G8 吸顶、courses 自创蓝归零、390 现头复确认；`ul>li>a.tool-card` 层级登记细节；DEF-ITEMS-01 的 UI 侧定级依据）｜v1.6（2027-01-02：§7.5 **自我补正**——我在 §7.4/§7.2 写的 `.ai-tool-tab` **不是原型类名**：`client.css:929-934` 只有容器＋后代选择器（`a` / `a.active` / `a span`），`app.js:797-804` 子项是裸 `<a class="active">`，词形正则 `ai-tool-tab[^s]` 在 `client.css`/`app.js`/`index.html` **命中 0**。改判「容器＝`.ai-tool-tabs` 原型自带 ／ `.ai-tool-tab`＝工程显式类，须分栏登记」，并钉死 QA 首选 `role=tablist` 语义锚点与 `.ai-tool-tabs a span` 徽标位、≤640 横滚逐值（`:1069-1071`）；同时确认黄飞鸿 `.agent-card→.tool-card` 与原 `.tool-card→.toolbox-card`（原型 `app.js:705`）**必须同笔**，免造新同名两义）｜v1.5（§6.3.2 R1.2 收口复测：被测 `ed8955b`，**UI-R1.2-01 关闭**（390 溢出 47px→0、`.hero-copy` `auto`→`0px`、轨道 421.4→358px，同数据态 4/4 复现）、**UI-R1.2-02 关闭**（§2.8 类名 15/15 存在／行号 15/19 逐字中／运行时 13/16，未命中三条属状态态）→ **D 域四页三断点签「无阻塞缺陷」**；§7.4 追加裁定两项：`#/items` 智能体列数 **3 列**（原型 `.tool-grid:391`，「3 vs 4 冲突」系误引首页 `.ai-grid`）＋ 卡片三套名不合并 ＋ §7.1 补**原则 4**）｜v1.4（R1.2 确认性复跑 `32002d1`：R1 四项 P1 独立复验 4/4 关闭并与 §6.3 互证；**更正 §6.3「`#/` 390 溢出＝测量假象」定性**，新开 UI-R1.2-01/02/03；定论「390 vs ≤980」＝980 系原型 `client.css:795` 自带阈值，非放宽）｜v1.3（R1.1 复走查）｜v1.2（R1 首轮）｜v1.1 增量骨架 |
| 走查人 | 貂蝉（UI 设计）主责；陈圆圆（QA-2）协作复核（WP-12） |
| 基准 | 冻结原型 `docs/高保真原型/`（`index.html` / `admin.html`）＋ `02` §4–§7 ＋ 本目录 `01-design-tokens.md` |
| 断点 | 桌面 1440px、桌面 1920px、移动 390px（`03` §5.3）；辅助抽查 980 / 640 / 560 |
| R1.3 被测基线 | 修复侧 **`http://192.168.31.114:5176/`（PID 3700，PR #42 头 `d4d04125854eacf94bb244e3da4fddfe3da7cf4a`＝PR #40 全部 + `/me/records` 补标）**；对照侧两台：`114:5175`（PID 38068，develop `0a5c5a0`，**漏标态**）与本会话私有 `127.0.0.1:5212`（本会话检出的 develop `75d99b1`，**未含 PR #40 任何修复**）。靶号取自叶问 seq=185（我先用的 `85b28f7` 靶已失效，见 §6.3.4）。**5173 一律不入账**（PM V3.57）。 |
| R1 被测基线 | `develop`（走查时实测远端头 `6d130bf`，`git ls-remote --heads origin develop` 复核；派单基线 `6f5730d`，走查期间 develop 已前推 WP-08 NavsView） |
| R1 取证方式 | 本地 `vite dev`（mock 数据，`VITE_USE_MOCK=true`）+ Chromium 真机渲染：8 路由 × 3 断点全页截图 46 张 + 计算样式量化度量（横向溢出 / 顶栏 / 容器宽 / 网格列数 / 状态类命中 / 实际渲染色值）；同框渲染冻结原型做 A/B 对照。控制台零 error/warning。 |
| R1.1 被测基线 | 运行时基线 = 叶问 seq=91 声明的 114:5173 serve 工作树 = PR #37 分支 `e749948`（develop `a35ab22` 之上；实测时刻远端 develop 已 `f16c106`，`e749948` 服务端 `git ls-remote --heads` 复核一致）。**联调模式为真后端**（`VITE_USE_MOCK=false` → 183:6039），非 mock。 |
| R1.1 取证方式 | 同一套 Playwright/Chromium 脚本与同一判据复跑（`navs` 五档断点 1440/1920/980/640/390 + 新落地 7 路由 × 1440/390），叠加源码级复验（worktree 检出 `e749948` 后 grep 色值/断点/列数/留白）；溢出可疑项用全新上下文复测 4 次排除测量假象。控制台零 error。 |

## 1. 通用走查项（每页必查）

| # | 检查项 | 判定标准 | 结果（R1，门户前台已落地视图） |
|---|---|---|---|
| G1 | 横向溢出 | 三个断点下页面级无横向滚动条；表格只允许容器内滚动 | **通过**：8 路由 × 1440/1920/390 实测 `documentElement.scrollWidth − innerWidth = 0`（含 404 与失败态） |
| G2 | 文字与布局 | 无文字裁切导致不可读、无重叠、无破版；容器 `min(1600px, 100%-64px)`、≤640 边距 32px | **通过**：容器实测 1376 / 1600 / 358px，与公式一致；无破版 |
| G3 | 配色与圆角 | 品牌蓝 / 浅底 / 墨色 / 8 套分类色与 Tokens 一致，无自创色值 | **不通过**：分类色体系未使用（UI-R1-03）＋ 离 Token 色值（UI-R1-05/06） |
| G4 | 组件风格 | 卡片、图标、按钮、Pill、输入框风格统一，hover/active/focus/disabled 齐全 | **部分通过**：按钮/Pill/输入框风格统一；卡片圆角与阴影未取 Token（UI-R1-06） |
| G5 | 状态覆盖 | 加载 / 空态 / 异常失败 / 权限不足按 `02-page-states.md` 呈现。**v1.7 补判据（§7.9）：列数／行数／空态类断言须先排除骨架容器**（加载栅格与内容栅格共用同一套 `repeat()` 规则，否则无内容也会读出「3 列」） | **部分通过**：`.fail-state`（404/停用分类）✓、`.empty-state` ✓、`.search-empty` ✓、`.gen-skeleton`/`.sandbox-loading` ✓；空态与失败态视觉降级（UI-R1-07） |
| G6 | 弹窗行为 | 关闭按钮 / 遮罩 / Esc 均可关；表单校验错误有明确提示且不丢已填内容 | **通过**：Esc 关闭实测生效；注册校验保留已填值（`bad-email` 仍在框内） |
| G7 | 顶栏 | 72px、胶囊导航高亮正确；未滚动仅发丝线，滚动 >6px 出现轻投影；无通栏公告 | **通过**：实测高 72px、`position: sticky`、未滚动 `box-shadow: none` + 1px 发丝线，滚动后 `0 12px 26px -20px rgba(10,16,32,.3)` |
| G8 | 筛选与滚动 | 筛选面板不吸顶；移动端频道切换与筛选可横向滚动。**v1.7 定版（口径补充，非放宽）**：横滚阈值按原型逐字为 **≤980**（`client.css:795`）——R1 登记措辞写成「390 断点应横滚」不精确，390 只是必测点；验收须同时满足「横滚生效」与「无页面级溢出」两条 | **R1 不通过**：不吸顶 ✓（`static`），但 390 下分类条 `flex-wrap: wrap`、`overflow-x: visible`，换行 5 行而非横滚（UI-R1-04）。**R1.2 收口 `ed8955b` 通过**：390 实测 `.filter-panel` `overflow-x: auto`＋`scrollbar-width: none`＋页面级 `overflowX = 0`，UI-R1-04 关闭（详见 §6.3.1/§6.3.2） |


| G9 | 无障碍 | `:focus-visible` 可见；弹窗 `role="dialog" aria-modal="true"`；Esc 关闭；开关 `aria-pressed` | **通过**：skip-link 在首个 Tab 位、焦点 `outline: solid 2px`；弹窗 `role=dialog` + `aria-modal=true`；Esc 可关 |

## 2. 前台逐路由走查表（12 路由）

> 图例：**✅ 通过**｜**⚠️ 有缺陷**（列缺陷号）｜**⏸ 待走查**（页面仍为占位组件 `PagePlaceholder`，或依赖登录/真调数据，转 R2）。
> R1 结论口径：只对本轮已落地并可渲染的视图出判定；占位视图不计缺陷、不计通过。

| 路由 | 页面 | 1440 | 1920 | 390 | 备注 |
|---|---|---|---|---|---|
| `#/` | 首页（Hero 公告+搜索+资讯面板 / AI 工具 / 常用资源 / 公开课程） | **⚠️ P2×2** | 同左 | ✅ | R2 首轮：`.hero-layout` 网格 `minmax(0,1.618fr) minmax(0,1fr)` 与原型一致 ✓、横向溢出 0 ✓（390 全新上下文复测 4 次均为 0）、课程卡 3 张 ✓；缺陷 UI-R1.1-05（`.hero-search` 实测 620px，原型 ≤1600 为 680px，且 HomeView 无 `@media (min-width:1600px)`，「≥1600 改 1.5:1 / 搜索 760」未落地）＋ UI-R1.1-06（实测时刻公告胶囊 `.hero-notice` 未出现，观察项） |
| `#/navs` | 资源导航 | **✅ R1.1 复验通过** | ✅ | ✅ | R1 四项 P1（UI-R1-01～04）**全部关闭**，实测见 §6.2；残留 1 项 P2（UI-R1.1-01 筛选面板吸顶）。视觉与冻结原型 A/B 已一致：面包屑 + 232px 分类面板 + 分类色组头 + 三列卡 |
| `#/items` | AI 工具·AI 智能体 | ⏸ R2 | ⏸ R2 | ⏸ R2 | `ItemsView.vue` 占位；待落地后走双视图切换 / 三列卡 / 排序 |
| `#/items?tab=toolbox` | AI 工具·工具箱 | ⏸ R2 | ⏸ R2 | ⏸ R2 | 同上（16 环节 + 5 类型筛选） |
| `#/tool/:code` | 工具箱工具详情 | **⚠️ P2×1** | ✅ | ⚠️ | 主体通过：无溢出、无失败态误报、P0「后续接入」Pill 在位；缺面包屑（UI-R1-10）。实测 `#/tool/A01`（128 条工具箱数据） |
| `#/item/:slug` | AI 智能体详情 | ✅ | ✅ | ✅ | 实测 `#/item/country-market-radar`：面包屑 ✓、运行卡 `.run-card` `sticky top:92px` ✓、无溢出 ✓；不存在 slug → `.fail-state` ✓。计费预演 / 余额不足 / 积分退回三态依赖登录与真调，转 R2 |
| `#/result/:id` | 调用结果 | **⚠️ P2×1** | ✅ | ✅ | 未登录访问：当前页弹登录弹窗 ✓、hash 未被整页改写 ✓；但同页同时渲染 `.fail-state`（应为未登录引导态）→ UI-R1-10。已登录正文/沙箱自适应高度转 R2（M2 真调闭环后） |
| `#/contents` | 资讯列表 | **⚠️ P2×2** | ✅ | ✅ | R2 首轮：12 张资讯卡 + 4 个频道 Tab 渲染、横向溢出 0；缺陷＝类名偏离（UI-R1.1-04，见 §7 裁定）＋ `var(--brand,#1450f2)` 死值 4 处（UI-R1.1-02） |
| `#/content/:id` | 资讯详情 | **✅ P2×1** | ✅ | ✅ | R2 首轮：面包屑 ✓、相关阅读 3 张 `.content-card` ✓、正文无 `<img>` 依赖 ✓、横向溢出 0 ✓；正文容器沿用 `.article-card` 与列表卡片同名不同义 → 随 §7 裁定改 `.article-shell` |
| `#/courses` | 公开课程 | **⚠️ P2×1** | ✅ | ✅ | R2 首轮：6 张课程卡、横向溢出 0；缺陷＝`CoursesView.vue:333 rgb(20 80 242 / 8%)` 自创品牌蓝**实渲**，实测 `#/courses` 6 个 `.course-level` 命中 `20, 80, 242`（UI-R1.1-02） |
| `#/course/:id` | 课程详情 | **✅** | ✅ | ✅ | R2 首轮：面包屑 ✓、头图走 `--cat-grad` 渐变（实测 `linear-gradient(135deg, rgb(238,244,255) …)`，无 `<img>`，符合契约）✓、更多课程 3 张 ✓、横向溢出 0 ✓ |
| `#/search?q=` | 全局搜索 / 命令面板 | **⚠️ P2×1** | ✅ | ✅ | 结构通过：五分组渲染、`.search-empty` 空结果态在位、无溢出；离 Token 色 23 处（UI-R1-05）。键盘上下选择/回车转 R2 |
| `#/login`、`#/register`、`#/me` 及子页 | 登录注册弹窗 / 个人中心 | ✅（弹窗）/ **⚠️ P2×1**（`#/me*`） | 同左 | 同左 | 弹窗 ≤560 实测转底部抽屉：`border-radius: 24 24 0 0`、`bottom: 0`、宽 = 视口 390、`max-height: 776.48px = 92vh` ✓、`role=dialog`+`aria-modal` ✓、Esc ✓；注册校验保留已填内容 + `--error-ring` ✓。**`#/me`、`#/me/points`、`#/me/records` R2 首轮通过**：游客态实测 `.auth-guide=1` + 弹窗 1 + **`.fail-state=0`**，与 `test/selector-contract` v1.1.4 及 `02` §2 P 列一致；缺陷＝弹窗不随路由清理（UI-R1.1-03） |

## 3. 后台逐页走查表（20 页）

> R1 未覆盖后台：本轮派单范围为门户前台（WP-08/09）视觉还原，后台 20 页依赖真后端冒烟，整体转 **R3**。
> R1 已顺带核验一项 `04` §4 ④ 收口项：**后台深色侧栏 `--adm-*` Token 迁移已闭环**——`admin-web/src/styles/tokens.css` 内定义 38 项，`admin.css` 中 49 处 `--adm-*` 全部为 `var()` 引用、**无残留自补定义块**（`grep '^\s*--adm-[a-z-]*:' admin.css` → 0 命中），符合 §4 ④ 验收口径。

| 分组 | 路由 | 页面 | 1440 | 1920 | 390 | 备注 |
|---|---|---|---|---|---|---|
| 工作台 | `#/dashboard` | 运营概览 | 待走查 | 待走查 | 待走查 | 统计卡、最近调用、分类分布、快捷操作、最近审计 |
| 门户内容 | `#/categories` | 分类管理 | 待走查 | 待走查 | 待走查 | 停用分类同步隐藏前台 |
| 门户内容 | `#/navs` | 资源导航 | 待走查 | 待走查 | 待走查 | 列表/筛选/上下架 |
| 门户内容 | `#/contents` | 资讯内容 | 待走查 | 待走查 | 待走查 | 频道、来源链接校验 |
| 门户内容 | `#/courses` | 公开课程 | 待走查 | 待走查 | 待走查 | 大纲每行一章 |
| AI 能力 | `#/items` | AI 工具管理 | 待走查 | 待走查 | 待走查 | 11 列；AI 接入配置分组；输入字段可视化构建 |
| AI 能力 | `#/providers` | 模型供应商 | 待走查 | 待走查 | 待走查 | 7 列无密钥字段 |
| AI 能力 | `#/models` | 模型管理 | 待走查 | 待走查 | 待走查 | 10 列；密钥仅掩码/待配置；条件字段 |
| AI 能力 | `#/mcp` | MCP 工具 | 待走查 | 待走查 | 待走查 | 被引用禁删 |
| 用户与计费 | `#/users` | 用户管理 | 待走查 | 待走查 | 待走查 | 12 列；积分调整必填原因 |
| 用户与计费 | `#/rules` | 积分规则 | 待走查 | 待走查 | 待走查 | 注册赠送/每日登录/公告 |
| 用户与计费 | `#/invocations` | 调用记录 | 待走查 | 待走查 | 待走查 | 详情含消耗与退回 |
| 系统管理 | `#/depts` | 组织架构 | 待走查 | 待走查 | 待走查 | 树形表格、展开折叠、删除守卫 |
| 系统管理 | `#/roles` | 角色权限 | 待走查 | 待走查 | 待走查 | 权限树级联、全部权限回显 |
| 系统管理 | `#/menus` | 菜单权限 | 待走查 | 待走查 | 待走查 | 三级树、按钮类型联动 |
| 系统管理 | `#/tenants` | 企业管理 | 待走查 | 待走查 | 待走查 | 租户 + 套餐双表、续期 |
| 系统管理 | `#/dict` | 字典管理 | 待走查 | 待走查 | 待走查 | 左类型右数据 |
| 系统管理 | `#/configs` | 参数设置 | 待走查 | 待走查 | 待走查 | 内置参数不可删、刷新缓存 |
| 系统管理 | `#/loginlogs` | 登录日志 | 待走查 | 待走查 | 待走查 | 解锁、清空二次确认 |
| 系统管理 | `#/logs` | 审计日志 | 待走查 | 待走查 | 待走查 | 检索与详情 |

## 4. 前端 A/B 对 UI 契约可落地确认（M1 出口项，v1.1 增量）

| 确认方 | 范围 | 结论 | 待确认 / 转办事项 | 日期 |
|---|---|---|---|---|
| 叶问（前台 A，WP-08a portal-web） | `02` §1/§2 全表（L/E/X/P，含游客引导登录、积分不足、调用失败退回）＋ `03` 前台组件（顶栏 / 命令面板 / 卡片族 / 双视图 / 频道切换 / 筛选面板 / 运行卡 / 登录注册弹窗 / 结果页框架） | **可行，无阻塞缺口** | 补注 4 项已在 v1.1 处理：① 频道色 / 类型色 / 断点正式命名（`01` §3 / §4 / §6）；② `#/me/points`、`#/me/records` 补列（`02` §2）；③ ≤980 顶栏搜索 / 账号收纳进抽屉明示（`03` §2）；④ 演示账号一键登录「原型专有、不进生产」无冲突（`02` §2.1） | 2027-01-01 |
| 黄飞鸿（后台 B，WP-07a admin-web） | `02` §3 管理后台状态枚举 ＋ `03` §4 后台组件引擎；另 A1 用户管理两 Tab、API 契约 `03-api-admin.md` §12 四项口径、API 契约 20 页总览 | **可行，无阻塞缺口** | 3 项待契约口径已闭环（回执经 PM 2027-01-01 转达）：① 数据守卫引用数：`R.msg` 返回含 `{n}` 具体原因——确认，`http.ts` 已对「HTTP 2xx 且 `code !== 200`」统一按业务 toast 展示 `R.msg`（含 `{n}`），601 无需特判；② 模型按供应商过滤：`GET /system/model/modelList?category=chat&providerCode=`，前端以 `providerCode` 为 key 与 `/system/provider/list` 的 `providerName` 本地映射——确认；③ 角色「全部权限」：前端全量展开 `menuIds` 提交、`menuCheckStrictly` 保留父子 id、回显与全量菜单集合比对——确认。另确认：A1 两 Tab（门户用户 `/portal/admin/user/portal/**` ↔ 后台账号 `/system/user/**`）、后台登录复用 `/auth/login` + `clientid: pc` + `Authorization: Bearer`、20 页 key 与 WP-07a 路由一一对应；④ 深色侧栏 `--adm-*` 缺口：已在 `01` §7 收编为正式 Token，WP-07 迁入 `tokens.css` 并删 `admin.css` 自补块。黄飞鸿所提 7 项字段/入参级契约调整属 API/DB 契约范围（PM 判定与 UI 契约无关，已转乔峰写入契约 v1.0 定稿） | 2027-01-01 |

结论：前台 A（叶问）与后台 B（黄飞鸿）均已确认「可行，无阻塞缺口」，M1 出口项「前端 A/B 确认状态可落地」已闭环（`02` §4 已勾选）。

## 5. 走查结论记录（阶段 6/7 填写）

| 轮次 | 日期 | 范围 | 问题数（P0 阻断 / P1 严重 / P2 一般） | 关闭情况 | 结论 |
|---|---|---|---|---|---|
| R1.1 | 2027-01-02 | ① R1 四项 P1 复验（`#/navs` 五档断点）② 随 PR 收的 P2 复验 ③ 新落地 5 组视图首轮（`#/`、`#/contents`、`#/content/:id`、`#/courses`、`#/course/:id`、`#/me`、`#/me/points`、`#/me/records`） | 复验关闭 **4 P1 + 4 P2**；新开 **0 P0 / 0 P1 / 6 P2** | R1 的 UI-R1-01～04（P1）与断点集、底部留白、NavsView 离 Token、图标配色（P2）已实测关闭；UI-R1-05 部分关闭（NavsView 归零，SearchView 23 处未动）；UI-R1-06/07/10/11 未在本 PR 范围 | **通过**：`#/navs` 与冻结原型 A/B 已一致，前台 12 路由中 11 条完成首轮判定（`#/items` 双视图仍待落地）；R1.1 新开 6 项均为 P2，可随 M4 一并收，不阻塞合入 |
| R1.2（确认性复跑） | 2027-01-02 | develop `32002d1`（含 `1c58aa1`）+ **mock 数据** + 隔离 worktree 自建 serve，第二人独立取数；范围＝R1 四项 P1 复验 ＋ `#/navs`、`#/contents`、`#/courses`、`#/` 四页三断点逐断点留证 ＋ PM 点名的「390 vs ≤980」口径差定点验证 | 复验关闭 **4 P1**（与 §6.3 数值互证）；新开 **0 P0 / 1 P1 / 2 P2**；**更正 1 条**（§6.3 的「`#/` 390 溢出＝测量假象」） | UI-R1-01～04 独立复验全关闭；口径差结论＝980 系原型 `client.css:795` 自带阈值、非放宽，390 实测横滚 424px 且页面溢出 0；`UI-R1.2-01` 以 A/B/C/D 单变量二分证成因 | **R1 四项 P1 确认关闭，D 域三断点留证自本笔覆盖四页**；但 `UI-R1.2-01`（首页 390 横向溢出 47px，公告文案触发）为 **main 前必修 P1**——一行 `.hero-copy{min-width:0}` 即可归零，已证；`UI-R1.2-02` 首页锚点零登记需先补契约，否则 QA 启用 `#/` 断言必假红 |
| R1.2 收口（`ed8955b`） | 2027-01-02 | 叶问钉住的现网靶 `ed8955b`（v1.1.9：`.hero-copy{min-width:0}` 修复 + §2.8 首页锚点登记）；同法隔离 worktree 5211 + mock，四页 × 三断点重打戳 ＋ 390 归零判据 ＋ §2.8 grep 核对 | 关闭 **UI-R1.2-01（P1）＋ UI-R1.2-02（P2）**；仍在册 **1 P2**（UI-R1.1-01 面板吸顶，三轮读数一致） | 390 页面溢出 `47px → 0`（4/4 全新上下文，公告 41 字仍渲染＝同数据态对照）；`.hero-copy` `auto → 0px`；轨道 `421.406px → 358px`；§2.8 类名 15/15 存在、行号 15/19 中（4 处为区间起点）、运行时 13/16（未命中三条属状态态）；R1 四项 P1 在新靶复现关闭 | **D 域四页三断点可签「无阻塞缺陷」（0 P0 / 0 P1）**——§6.3.1 预设的签字条件已满足。唯 `#/items` 按 §7.4 裁定另计：智能体与工具箱桌面均应为 **3 列**（原型 `.tool-grid:391`／`.toolbox-grid:955`），现实现 4 列，首轮整体暂缓 | 
| R1.2 现头复确认（delta，`6efe3a0`≡现头 D 域） | 2027-01-02 | 因 PR #40 经 merge 入 develop、`85b28f7` 非 `ed8955b` 祖先，我 seq=245/266 的「D 域不必重跑」只覆盖 `ed8955b→57ae199` 一对端点——**seq=304 已撤**。改由 4 格 delta 复测（陈圆圆 QA-2 通道，5175@`6efe3a0`，被测端 CSS 规则原文自证形态） | 撤回 1 条过头结论 / 结案 3 条（G8 吸顶、UI-R1.2-03 courses 半边、UI-R1.2-01 现头复确认）/ 1920 那组读数作废替换 | 见 §7.13 | **D 域四页在 `6efe3a0→现头` 同码面（实测只有 ItemsView 变），故 delta 有效**；三断点全表逐断点截图签仍待 R1.3 |
| R1.3（现头全表 ＋ 三态 DOM 实证） | 2027-01-02 | 被测 develop **`e66d690`**；5175 统一入口（叶问钉 `ae9a734`），**弃用我的 5211、不起新端口**；靶等价性以差集自证（`git diff --name-only ae9a734 github/develop -- code/portal-web/src` → **空**，详见 §7.16 一）；数据态＝**真后端非 mock**（agents 24／toolbox 128／courses 6）；范围＝D 域四页 × 8 档（1920/1440/1180/980/900/768/640/390）＋ `#/items` 双 Tab × 8 档 ＋ 骨架／空态／内容三态实抓 | **53 行读数 ＋ 25 张逐断点截图**；页面级横向溢出 **0**（全档）；console/page error **0**；结案 **UI-R1.2-06／07**、UI-R1.2-05 文字格随叶问 `ae9a734` 闭；新开 **2 条 P1**（UI-R1.3-01 首页快捷入口列数／UI-R1.3-02 资讯页单列） | 见 **§7.16** | **items 侧我签**——不对称列数在真 DOM 成立（768 档 agents=1 / toolbox=2）、三态定版全数落地、无需回滚 §7.9/§7.10；**但 D 域「四页三断点无阻塞缺陷」这句我不续签**：R1.2 漏了 contents 容器比对，UI-R1.3-01/02 两条 P1 未闭前，D 域终态只到「**三页半通过 ＋ 2 条 P1 待修**」 |
| R1.3 复测（delta，`6fec3dc`） | 2027-01-02 | 按 PM seq=464 派单跑差集复测、**不重跑全表**：靶 5175@`6fec3dc`（`git diff --name-only e66d690 6fec3dc -- code/portal-web/src` ＝只有 `HomeView.vue`＋`ContentsView.vue` ⇒ 其余 D 域页零字节差）；`#/` 与 `#/contents` 十档取数 ＋ **把冻结原型本体用同浏览器同视口 `file://` 直开量一遍做对照**（`proto-vs-impl.cjs`／`hero-attr.cjs`）＋ `git show 6fec3dc:ItemsView.vue` 逐字核 reset 三枚标签 | **结案 UI-R1.3-02**（`.content-grid` 3/2/1 逐档 ≡ 原型、`.article-list` 命中 0、全档溢出 0／console 0）；**UI-R1.3-01 列数部分结案**（`.quick-grid` 十档恒 5 列 2 行）；**新开 UI-R1.3-03（P1）／04（P2）／05（P2）** | 见 **§7.17** | **首页那条 P1 没随列数修复消失**：194px 高差里 hero 段占 **159px**、快捷区只占 18px——我上轮把「与原型不一致」当成「造成折叠」，**定级依据错、记我账**；D 域终态＝**`#/items`／`#/navs`／`#/contents`／`#/courses` 四页签，`#/`（首页）带 UI-R1.3-03 一条 P1**，`main` 仍不放行 |
| R1.3 结签（`be7bc28`） | 2027-01-02 | **独立复跑，不沿用叶问 seq=531 的申报**：靶 5175（测量时刻 **10:20＋08:00**，我侧 `git ls-remote --heads github develop` = **`413e3f8`**，且 `git diff --name-only be7bc28 413e3f8 -- code/portal-web/src` → **空** ⇒ 5175 前端树 ≡ 被测 `be7bc28`；`git merge-base --is-ancestor be7bc28 github/develop` → true）；量具＝我自有 **`r13e-cdp.cjs`（系统 Chrome ＋ CDP，零第三方依赖）**——原 `tools/shot/node_modules` 本轮已不存在，故弃 Playwright、改用 CDP 直量，**并把冻结原型 `file://` 同视口再量一遍**（PROTO／IMPL 双端同一脚本同一时刻）；判据＝seq=504 §四 五条 ＋ 残差逐节点归因 ＋ `r13f-leadtext.cjs` 文案取证 | **UI-R1.3-03／04／05 三条判「已关闭」**：390 `h1` **25px**、`.portal-hero` padding **`28px 0 26px`**、hero 高 **658 ≤ 660**、`.ai-grid` 顶边 **824 ≤ 844**、1440 padding 仍 **`40px 0 38px`**（基线未破）、768 `.ai-grid` **2 vs 2**、`.hero-trending` **38px ∧ nowrap ∧ auto**（两端子项 7 vs 7）；全档页面级横向溢出 **0**；残差 **43px 逐项闭合无残项**（＋28 `.app-main` ＋7 header ＋14 news −5 home-head −1 段距）⇒ 新开 **UI-R1.3-06（P3 记账）** | 见 **§7.18** | **D 域终态＝四页 ＋ 首页全部签结（`#/items`／`#/navs`／`#/contents`／`#/courses`／`#/`）＝五格全通过，UI 侧一期无未闭 P1/P2**。**但我仍不判 `main` 放行**——阻塞项全在非 UI 面（S1′ 读数、31 条回显机制、真调靶缺健康样本、止血 A 待批），UI 格已清不等于可放行 |
| R1.3 结签后备注裁定（现头 `26f9243`） | 2027-01-02 | 接 PM seq=718 一句裁定请求：现读 `ResultView.vue:157/159/160` ＋ `:84/:81-82`（601 与 403 分域）＋ 原型渲染点 `app.js:1773`（同场景 p 原文）＋**顺这条把全站 11 处 `.fail-state` 扫一遍**（`git grep -A3 'class="fail-state"'`） | 裁 **「改」**：新开 **UI-R1.3-07（P3，一枚静态串）** ＋ 明确判否"同域则隐藏 p"的实现自创；扫描另扫出 **UI-R1.3-08（P2，误导型文案）**——`ItemDetailView.vue:68` 把所有错误塞进一支、`:155` 写死"可能已下架"⇒ 网络故障时前端替后端宣布原因，且 h2「工具」／p「智能体」／p 末「可用工具」三种称呼同指一物；其余四处倒置（`ContentsView:151`／`CoursesView:136`／`ItemsView:533,665`）语义自洽、**只挂通则不判缺陷** | 见 **§7.18 八** ＋ §6 UI-R1.3-07／08 | **这条的价值不在我裁了什么，而在扫描暴露出"倒置形状"是全站 5 处的共性**：只裁 ResultView 一处＝留下四处同型；通则我按"h2 可变／p 写死"的失效机理写死，不按"文案重复"写——**重复只是它今天恰好的症状**；D 域五格结签**不受本笔影响**（本笔是文案域，不改列数／溢出／状态结构），UI 侧仍未闭项＝UI-R1.2-05 余账＋UI-R1.3-06＋07＋08 |
| — | — | — | — | — | 待阶段 6/7 |

## 6. R1 缺陷清单（2027-01-02，走查人 貂蝉；均指派 FE-1 叶问）

严重级口径：**P0** 阻断（功能不可用/破版）｜**P1** 严重（偏离冻结契约或原型主结构，影响验收）｜**P2** 一般（细节还原、Token 治理）。
每条给出「契约/原型依据 → 实测证据 → 落点文件:行 → 修复要求」。证据为 Chromium 计算样式实测值，非目测。

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| UI-R1-01 | P1 | `#/navs` 站点网格为 **4 列**，契约与原型均为 **3 列** | `04` §2 备注「右三列站点卡」；原型 `client.css:356 .nav-grid{repeat(3,…)}` | 实现 1440→`335px×4`、1920→`391px×4`；原型 1440→`364px×3` | `NavsView.vue:266` | 改 `repeat(3, minmax(0,1fr))`，并按原型断点降级：≤980 两列、≤640 单列（原型 `client.css:789/897`） |
| UI-R1-02 | P1 | `#/navs` 信息架构偏离：缺左侧 232px 分类筛选面板、缺按分类分组（分类色组头 +「全部 N 个 →」）、缺面包屑 | `04` §2 备注「左筛选静态」；原型 `app.js:1047-1097`（`filter-panel` + `nav-group` + `crumbsHtml`）、`client.css:431-432` | 实现无 `.filter-panel`、无分组、`crumbs=false`（同工程 `#/item/:slug` 已有面包屑，组件可复用） | `NavsView.vue:108-189` | 采用 `catalog-layout`（232px + `minmax(0,1fr)`）：左侧分类面板（含计数、选中态品牌蓝），右侧「共 N 个站点 · 按热度排序」+ 按分类分组；补面包屑（首页 › 资源导航 › 分类） |
| UI-R1-03 | P1 | 8 套分类色未落地：站点卡 logo 底统一浅蓝，且该浅蓝是**自创品牌蓝** `#1450f2`（Token 品牌蓝为 `--brand:#045cf2`） | `01` §2 分类色 8 套；`tokens.css:100-148` 已定义 `.cat-*`；原型卡片按分类着色（`app.js:1068 cat-<color>`） | 实测 `.site-logo` `background: rgba(20, 80, 242, .08)` 而 `color: rgb(4, 92, 242)`——同一元素双色；该色族命中 44 个元素 | `NavsView.vue:297-298` | 卡片按所属分类挂 `.cat-*` 类，logo 底/图标取 `var(--cat-soft)`/`var(--cat)`；删除 `rgb(20 80 242 / 8%)` |
| UI-R1-04 | P1 | 违反 G8：移动端分类条不换行横滚缺失，390 下换行 5 行，把首屏站点卡挤出折叠线 | `04` §1 G8；原型 `client.css:795-796`（≤980 `.filter-panel{display:flex;overflow-x:auto;scrollbar-width:none}`） | 390 实测 `.cat-bar` `flex-wrap: wrap`、`overflow-x: visible`、chips 高约 5 行 | `NavsView.vue:223-241`、`:437` | 分类条在 ≤980 改 `flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none`（或按 UI-R1-02 改为左侧面板 + 移动端横滚条） |
| UI-R1-05 | P2 | 离 Token 色值：`NavsView` 25 处、`SearchView` 23 处 `var(--x, 自创fallback)`，fallback 与 Token 实值不符（永不生效的误导性死值），另有自创实色 | `tokens.css:4` 「不得另起一套色值」；`01` §1 | 实测 `rgb(107,116,128)`/`rgb(229,233,240)` 未渲染（fallback 死值确认）；`.site-badge.hot` 实渲 `rgb(194,65,12)` ≠ `--warning #c77700`；`.site-tag` 底 `rgb(243,245,249)` 非任何 Token | `NavsView.vue:202,211,233,278,297,321,325,347,380,410`、`SearchView.vue:251,254,272,281,319,328,350,372,409,433,442` | 去掉全部 fallback 字面量，改纯 `var(--token)`；角标语义色改 `--success`/`--warning`，浅底改 `--canvas`/`--surface-2`/`--brand-softer` |
| UI-R1-06 | P2 | 卡片圆角 16px、搜索框 14px、hover 阴影 `0 10px 26px rgb(15 23 42/8%)` 均未取 Token | `01` §5 `--radius*`/`--shadow-*` | 实测 `.site-card` `border-radius: 16px`（Token 为 14/20/28） | `NavsView.vue:279,284-288,212` | 圆角与阴影统一引用 `var(--radius-lg)`/`var(--shadow-sm)` 等 |
| UI-R1-07 | P2 | 空态与失败态视觉降级：图标底用灰 `rgb(241,244,249)`，原型为品牌浅底 + 品牌色图标；空态标题层级与按钮层级偏高 | `02` §1 E/X 行；原型 `app.js:1036`（`fail-ico` 用 `--brand-soft`/`--brand`）、`app.js:1061`（`h3` + `btn-ghost btn-sm`） | 实测 `.fail-icon`/`.empty-icon` `background: rgb(241,244,249)`、`color: rgb(102,112,133)`；空态标题 `H2` + `btn btn-primary` | `NavsView.vue:367-413` | 图标底改 `var(--brand-soft)`、图标色 `var(--brand)`；空态标题降为 `h3` 语义、按钮改次级；文案对齐原型「浏览全部站点」 |
| UI-R1-08 | P2 | 自创断点 900 / 620，不在契约断点集内 | `tokens.css:85-90` §6（≤1600/≤1320/≤1180/≤980/≤768/≤640/≤560） | `NavsView.vue:432,437` | 同左 | 改用契约断点 980 / 640（与 UI-R1-01/04 合并修复） |
| UI-R1-09 | P2 | 列表底部留白 64px，原型 72px | 原型 `client.css:431 .catalog-layout{padding:26px 0 72px}` | 实测 `.navs-page` `padding-bottom: 0px`，网格底到页脚 64px | `NavsView.vue:193` | 页面容器补 `padding-bottom: 72px` |
| UI-R1-10 | P2 | ① `#/tool/:code` 缺面包屑；② `#/result/:id` 未登录时除登录弹窗外同页仍渲染 `.fail-state`，语义应为「未登录引导」而非「结果不存在」 | `02` §2 `#/result/:id` P 列「未登录＝当前页弹登录弹窗 + `redirect` 回跳」 | 实测 `#/tool/A01` `crumbs=false`；`#/result/inv-1` 未登录：`.modal-panel` 出现 ✓、hash 保持 ✓，但 `fail-state=true` | `ToolDetailView.vue`、`ResultView.vue` 守卫顺序 | 工具详情补面包屑；结果页在鉴权守卫未通过时只呈现引导态（弹窗 + 未登录占位），不渲染数据失败态 |
| UI-R1-11 | P2 | 页脚统计 Pill 缺 2 个（原型 3 个：资源站点数 / AI 工具数 / 失效自动退回） | 原型 `index.html` 页脚 + `app.js:382` 区 | 实测实现页脚仅「失效自动退回」 | `AppFooter.vue` | 补齐两个统计 Pill（数据取公开统计接口，失败时隐藏不报错） |

### 6.1 R1 通过项（可作为后续轮次的回归基线）

- G1 横向溢出：8 路由 × 3 断点全部 `overflowX = 0`。
- G2 容器宽度：1376 / 1600 / 358px，与 `min(1600px, 100%-64px)` 及 ≤640 边距口径一致。
- G7 顶栏：72px、`sticky`、未滚动仅发丝线、滚动后轻投影，与 `04` §1 G7 完全一致。
- G6/G9 弹窗与无障碍：`role=dialog` + `aria-modal=true`、Esc 关闭生效、≤560 底部抽屉（`24 24 0 0`、`bottom:0`、`max-height=92vh`）、skip-link 首位、`:focus-visible` `outline: solid 2px`、注册校验保留已填内容并套 `--error-ring`。
- 智能体详情页：面包屑、运行卡 `sticky top:92px`、不存在时 `.fail-state`，均符合契约。
- 后台 `--adm-*` Token 迁移（`04` §4 ④）已闭环。

### 6.3 R1.1 复走查（2027-01-02，走查人 貂蝉；被测 PR #37 分支 `e749948`，真后端 183:6039）

**R1 四项 P1 复验：4/4 关闭**（判据与 R1 完全一致，同一脚本复跑）

| R1 编号 | 判据 | R1.1 实测值 | 结论 |
|---|---|---|---|
| UI-R1-01 | 网格列数与断点 | 1440 `364px×3`｜1920 `438.67px×3`｜980 `453px×2`｜640 `608px×1`｜390 `358px×1`；`?cat=market` 同口径 | **关闭**（与原型 `client.css:356/789/897` 一致） |
| UI-R1-02 | 面包屑 + 232px 分类面板 + 分类分组 | `crumbs=true` 全断点（含带 `?cat=`）；`.catalog-layout` + `.filter-panel` + `.nav-group` 渲染；「共 44 个站点 · 按热度排序」在位 | **关闭** |
| UI-R1-03 | 分类色落地 + 自创蓝归零 | 卡片容器类名含 `cat-blue` 等 8 套类；`NavsView.vue` 内 `#1450f2`/`rgb(20 80 242)` grep 命中 **0**；运行时 off-brand 元素 **0** | **关闭** |
| UI-R1-04 | ≤980 分类面板横滚 | 980/640/390 实测 `position: static` + `overflow-x: auto`，页面级 `overflowX = 0` | **关闭** |

**随 PR 收的 P2 复验**：断点集 900/620 → 1180/980/640 ✓；底部留白 `padding: 26px 0 72px` ✓（`NavsView.vue:335`）；空态/失败态图标改走 `var(--cat-grad)/var(--cat-soft)` ✓；`NavsView` 离 Token 死值 25 → **0** ✓。`UI-R1-05` 仅部分关闭（`SearchView` 23 处未动，叶问已声明下一笔单独收）。

**R1.1 新开缺陷（0 P0 / 0 P1 / 6 P2，均指派 FE-1）**

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| UI-R1.1-01 | P2 | 筛选面板吸顶，违反 G8 | `04` §1 G8「筛选面板不吸顶」；原型全文件 `sticky` 仅用于 header / `.detail-rail` / `.account-side`（`client.css:5/507/667`），`.filter-panel` 无 | 实测 1440/1920 `.filter-panel` `position: sticky`、`top: 92px` | `NavsView.vue:342-343` | 删 `position: sticky; top: 92px`（≤980 已是 `static`，保留横滚） |
| UI-R1.1-02 | P2 | 自创品牌蓝在新落地视图复现 | `tokens.css:4`「不得另起一套色值」；`--brand: #045cf2` | 实渲：`#/courses` 6 个 `.course-level` 命中 `20, 80, 242`（`CoursesView.vue:333`）；死值 `var(--brand,#1450f2)`：`ContentsView.vue:235/239/351/367`、`CoursesView.vue:220/224/225/332`、`SearchView.vue` 多处 | 同左 | 实渲值改 `var(--brand-soft)`/`rgb(4 92 242 / 8%)`；死值 fallback 全删 |
| UI-R1.1-03 | P2 | 未登录弹窗不随路由清理，遮挡公开页 | `02` §1 P-游客引导：「**当前页**弹出」＋记录 redirect | 实测：`#/me` 游客弹窗打开后导航到 `#/contents`，`.modal-panel` 仍为 1；干净上下文直接访问 `#/content/9` 为 0；Esc 可关 | `App.vue`（路由 watch 只关 drawer）、`stores/auth` | 路由变更时关闭 AuthModal（保留 `redirect` 与已填草稿），与 drawer 同处理 |
| UI-R1.1-04 | P2 | 资讯卡 / 频道切换类名双轨，且 `.article-card` 同名两义 | 原型 `client.css:941 .content-card`、`client.css:929 .channel-tabs`；`03` §39 `.channel-tabs`；`portal-selectors` 已登记 `articleCard → .content-card` | 实测 `#/contents`：`.article-card`=12、`.ch-tab`=4、`.content-card`=0；`#/content/:id`：`.article-card`=1（正文容器）+ `.content-card`=3（相关阅读） | `ContentsView.vue:115/124/161`、`ContentDetailView.vue:142` | 按 §7 裁定改名；统一前 QA 用并集选择器（§7.3），不因类名差异判缺陷（PM V3.45 ④） |
| UI-R1.1-05 | P2 | 首页搜索宽与 ≥1600 升档未落地 | `04` §2「≥1600 改 1.5:1、搜索最大 760」；原型 `client.css:138`（≤1600 为 680px）、`:140-141`（≥1600 为 1.5fr + 760px） | 实测 1440 `.hero-search` `max-width: 620px`；`HomeView.vue` 媒体查询仅 1260/1180/980/768/560，**无** `@media (min-width: 1600px)` | `HomeView.vue:345-356` 与媒体查询区 | 默认 680px，补 `@media (min-width:1600px)` 改 `1.5fr` + 760px |
| UI-R1.1-06 | P2（观察项） | 首页公告胶囊实测未出现 | `02` §2 `#/` E 列「公告未配置则不显示胶囊」——未配置时不显示是**合规**的 | 实测时刻 `.hero-notice` 未渲染（`v-if="announcement"`），而后端 `/portal/public/home` 的 announcement 有值（虚竹 seq=89 实读） | `HomeView.vue:89` | 由 QA 用真接口确认胶囊常态出现；我据此再判，不凭单次读数定级 |

**测量更正（诚实记录）**：R1.1 首测报出 `#/` 390 下 `overflowX = 47`，随后用 4 次全新浏览器上下文复测均为 **0**，判定为复用同一 page 造成的测量假象，**不判缺陷**。后续走查一律按「每个断点全新上下文」执行。
> ⚠️ **该「测量假象」定性已被 §6.3.1 的因果实验推翻**：47px 是真的、可稳定复现的缺陷，读数为 0 的原因是**复测时公告胶囊 `.hero-notice` 未渲染**（真后端该时刻 announcement 无值，见 UI-R1.1-06），而非 page 复用。原判定请按「数据态相关的条件触发缺陷」重新理解；对应缺陷见 **UI-R1.2-01（P1）**。这条不是取数人的操作失误——两轮用的是不同数据态，单凭「同一断点复测 4 次」无法区分「内容相关」与「测量假象」，必须做元素级二分才能定因（见下）。

### 6.3.1 R1.2 确认性复跑（2027-01-02，走查人 貂蝉；被测 develop `32002d1`，mock 数据）

§6.4 曾预留「运行时切到 develop `32002d1` 后做一次确认性复跑，只补差异」，本节即该复跑，且按 PM V3.41/V3.42 点名的 **390 横滚口径差**做定点验证。

**取证条件（与 §6.3 唯一差异＝基线与数据态）**

| 项 | 取值 |
|---|---|
| 权威读数 | 只认 `api.github.com` 服务端；本机 `git ls-remote` 走 `ssh://git@ssh.github.com:443` 解析 20.205.243.160（真 GitHub，未劫持），`https://github.com` 在本网段仍回镜像值，一律作废 |
| 被测基线 | develop `32002d1`（`git merge-base --is-ancestor 1c58aa1` ＝真，含 R1 四项 P1 收口）；文档与复跑期间远端已前推至 `6dc0aec` |
| 运行形态 | **自建隔离 worktree**（不共用他人 serve 工作树）+ 私有端口 `127.0.0.1:5211` + **dev 态 mock**（`VITE_USE_MOCK` 未设 → `import.meta.env.DEV` 默认 `true`，与 R1 同法），**全程不触 183:6039、不占重建窗口、真调 0 次** |
| 渲染内核 | Playwright `chromium.launch(executablePath=系统 Chrome)`；断点 1440 / 1920 / 390（`#/navs` 另加 980 / 640）；**每断点全新 context** |
| 控制台 | 4 路由 × 3 断点共 12 组采样 **零 error / 零 pageerror** |

**R1 四项 P1 独立复验：4/4 关闭（与 §6.3 数值互证）**

| R1 编号 | 判据 | 本轮实测值（计算样式，非目测） | 结论 |
|---|---|---|---|
| UI-R1-01 | 站点网格 3 列 | 1440 `.nav-grid` ＝ `364px 364px 364px`、首行卡数 3；1920 ＝ `438.656px×3`；390 ＝ 单列 `358px`、44 张卡 44 个 `.nav-card`。与原型 `client.css:356`（1440 → `364px×3`）逐值吻合 | **关闭** |
| UI-R1-02 | 左 232px 面板 + 分组头 + 面包屑 | `.catalog-layout` ＝ `232px 1116px`@1440 / `232px 1340px`@1920（原型 `:431` 同）；`.filter-panel` 实测宽 **232.0px**、内含 9 个 `.filter-opt`（8 分类 + 全部）；`.nav-group-head` **8** 个（含 `h2` 组名 + `.nav-group-more`「全部 N 个」）；`.crumbs` 在位＝`首页 › 资源导航`；`.catalog-count`＝`共 44 个站点 · 按热度排序` | **关闭** |
| UI-R1-03 | 8 套分类色 + logo 底双色 | 8 组分别挂 `cat-blue/violet/rose/cyan/amber/emerald/indigo/teal`；`.nav-mono` `background-image` 为 **8 个互不相同** 的 `linear-gradient(135deg,…)`（如 blue `rgb(238,244,255)→rgb(219,232,255)`），`color` 为 8 个不同 `var(--cat)`（blue＝`rgb(4,92,242)`＝Token `--brand #045cf2`）；`#/navs` 运行时自创蓝 `rgba(20,80,242,*)` 命中 **0**；源码 `NavsView.vue` grep `#1450f2`／`rgb(20 80 242` 命中 **0** | **关闭**（R1 的「同元素双色」现象在 navs 域已消失） |
| UI-R1-04 | 移动端分类条横滚（G8） | 390：`.filter-panel` `position: static`、`overflow-x: auto`、`flex-wrap: nowrap`、`scrollbar-width: none`，**`scrollWidth 780 vs clientWidth 356 → 可横滚 424px`**，且页面级 `overflowX = 0`；640：可横滚 174px、页面 0；980：`scrollWidth 914 = clientWidth 914`（内容恰可容，无需滚，属正常） | **关闭** |

**PM 点名的「390 vs ≤980」口径差——定论**：R1 登记把「390 实测到的现象」写成了「390 判据」，而原型 `client.css:795` 原文即 `@media (max-width: 980px) { .filter-panel { position: static; display: flex; overflow-x: auto; scrollbar-width: none } }`。**980 是原型自带阈值，不是实现方放宽**；实现逐字对齐该条。实测 390 真横滚（424px）且不产生页面横向溢出 → 验收成立。判据文字建议在 §1 G8 统一改写为「**≤980 分类面板 `overflow-x:auto` 横滚；390 为必测点**」，避免下轮再被读成放宽。（即 PM V3.41 §五 提醒的「阈值放宽不等于验收通过」——本轮结论是：阈值未放宽，但**必须**在 390 实测，已实测通过。）

**R1.2 新开缺陷（0 P0 / 1 P1 / 2 P2）**

| 编号 | 级别 | 缺陷 | 依据 | 实测证据 | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| **UI-R1.2-01** | **P1**（条件触发） | `#/` 首页 390 断点**页面级横向溢出 47px**，违反 G1；触发条件＝公告胶囊 `.hero-notice` 渲染且文案较长（≥约 30 字）。公告由后台可配，属常态内容 | §1 G1「三断点下无横向滚动条」；原型 `client.css:134` 明确有 `.hero-copy { min-width: 0 }`，`client.css:289` 的 ≤980 段用 `grid-template-columns: 1fr` | ① **4 次全新上下文复现同值**：`overflowX=47 / innerWidth=390 / .hero-layout 容器宽 358px 但网格轨道 `421.406px` / `.hero-copy min-width: auto`**（4/4，非假象）**；② 元素级二分（同一 page 内单变量注入）：A 公告在位（41 字，`.hero-notice-text` `white-space: nowrap`）→ `47px / 轨道 421.406px`；B 移除 `.hero-notice` → **0 / 358px**；C 文案缩到 1 字 → **0 / 358px**；D 公告全在、仅注入 `.hero-copy{min-width:0}` → **0 / 358px**；③ 溢出者链＝`.hero-copy`/`.hero-notice`/`.hero-search`/`.hero-trending`/`.hero-news` 全部 `right=437.4 > 390` | `HomeView.vue:290-294`（`.hero-layout` ≤980 段 `grid-template-columns: 1fr`）＋ 缺 `.hero-copy{min-width:0}`；`HomeView.vue:89`/`.hero-notice-text` `nowrap` | 补 `.hero-copy { min-width: 0 }`（对齐原型 `:134`）——D 组已证明**这一条即足以归零**；另建议 `.hero-notice-text` 由 `nowrap` 改 `white-space: normal` 或加 `min-width:0`，使长公告可换行而不是撑破轨道 |
| UI-R1.2-02 | P2 | 首页**结构键在契约里零登记**：`portal-selectors.md` 全文 grep `announce-pill`／`news-panel`／`panel-zero`／`hero-*` **命中 0**，而实码用的是 `.hero-notice` / `.hero-news` / `.hero-lead` | `test/selector-contract/portal-selectors.md` §5 把 `HomeView` 列为「已实现（本表锚点有效）」，但 §1 SEL / §2.5 / §4 TXT 无任何首页锚点行 | 实测 `#/`：`.news-panel`=0、`.hero-news` 存在；QA 若按申报的键名断言必然取空 | `test/selector-contract/portal-selectors.md` §1/§5 | 首页锚点必须**登记实码真名**（`.hero-layout`/`.hero-copy`/`.hero-notice`/`.hero-notice-text`/`.hero-search`/`.hero-trending`/`.hero-news`/`.hero-news-item`/`.hero-lead`），或在 §7 双轨裁定下先给并集；**登记前陈圆圆不要启用 `#/` 结构断言**（否则假红会误记到 FE） |
| UI-R1.2-03 | P2 | 首页把 R1 已清的离 Token 死值成批带回；`#/courses`、`#/search` 自创品牌蓝仍实渲；`.nav-mono` 相对原型缺三行细节 | `tokens.css:4`「不得另起一套色值」；`--brand: #045cf2`；原型 `client.css:193` | 源码计数（develop `32002d1`）：`var(--x, 字面 fallback)` ＝ **HomeView 52 处**，`NavsView`/`SearchView`/`ContentsView`/`CoursesView` ＝ **各 0**；裸写自创蓝 `rgb(20 80 242 / 8%)`（＝`#1450f2`）＝ `CoursesView.vue:333`、`SearchView.vue:373/410`（另 `ItemsView.vue` 24 处死值＋同型自创蓝，**归 FE-2 黄飞鸿**，V3.34 ⑦）；运行时正则匹配 `rgba?(20,80,242,α)`：`#/navs` **0**、`#/contents` **0**、`#/` **0**、`#/courses` **6**（`.course-level` bg `rgba(20,80,242,.08)` 配 `color rgb(4,92,242)`，与 UI-R1-03 同型「双色」）、`#/search` **1**（`.item-badge`）；`.nav-mono`（`NavsView.vue:490-502`）少原型 `:193` 的 `border: 1px solid rgba(255,255,255,.8)`、`box-shadow: inset 0 0 0 1px rgba(10,16,32,.03)`、`line-height: 1` | `HomeView.vue` 样式段、`CoursesView.vue:333`、`SearchView.vue:373/410`、`NavsView.vue:490-502` | 自创蓝实渲值改 `var(--brand-soft)` 或 `rgb(4 92 242 / 8%)`；HomeView 52 处 fallback 随 M4 一并清（不单独阻塞）；`.nav-mono` 三行细节按原型补齐 |

| UI-R1.2-04 | P2 | **空态主按钮把原型里不存在的「清空筛选」当文案**：冻结原型 grep `清空筛选` = **0 命中**，原型逐页各用其字；并连带图标类／标题层级／按钮档位偏离 | 见 **§7.6 定版 B** 逐页对照表（`app.js:1061/887/973/1148/1236`；图标 `client.css:414`；空态容器 `:413`） | **ItemsView 两支已由黄飞鸿 `57ae199` 关闭**（`:403/:504` ＝「清除全部筛选」，叶问 v1.1.10 `btnItemsClearAll` 已按原型文登记）；**剩余两支归 FE-1**：`ContentsView.vue:151-155`、`CoursesView.vue:145-148` 写「清空筛选」＋ `btn btn-primary` ＋ `.empty-icon` ＋ `h2`，且把原型 `q ?` 两态并成一态；`NavsView.vue:185-192` 仅 `h2` 待降为 `h3`（文案与 `btn-ghost btn-sm` 已对） | `ContentsView.vue:151-155`、`CoursesView.vue:145-148`（＋ `NavsView.vue:187` h2） | 逐页改回原型逐字 **`查看全部资讯` / `查看全部课程`**，按钮 `btn btn-ghost btn-sm`、图标类 `.empty-ico`、标题 `h3`，并**补回「筛不到」／「本身为空」两态分支**；契约侧 **`btnClearFilters` 一期废弃不再声明**（v1.1.10 :139 把实码偏离登记成合法值，我判不认，详见 §7.6 对账），改由 `btnContentsViewAll` / `btnCoursesViewAll` 两键。不单独阻塞，随 M4 死值/P3 批一并收。**〔v1.7 结案：全部要求项已在 develop 落地，逐条实测见 §7.14——状态改为「已关闭」，勿再按未闭读这条〕** |
| UI-R1.2-05 | P2 | 契约 §2.11 把 `BaseCrumbs.vue` 写成面包屑「**唯一实现**」，实为「组件 ＋ 内联并存」，会误导下一个改组件的人 | 契约 `portal-selectors.md:135` 原文 vs 源码 `git grep` 反查 ＋ 本册 §7.15 二 | **v1.8 R1.3 现头 DOM 复核**：`#/navs`、`#/contents`、`#/courses`、`#/items`(两支) 每页 `nav.crumbs` **恰 1**、`[aria-label="面包屑"]` 恰 1、单数 `.crumb` **0**；源码侧 `ItemsView.vue:322` 内联已由 `e352f8c` 组件化 ⇒ 内联余 **3** 处（`NavsView:117`／`ContentDetailView:102`／`CourseDetailView:83`）。我 §7.15 写「4 处」是 `e352f8c` 前时点，方向成立、差一格 | 契约 §2.11 文字 ＋ 3 页内联实现 | **〔v1.8 文字格已闭〕** 叶问 `ae9a734` 把 §2.11 改为「组件＋3 处内联并存」✓；**余账＝3 页收敛为单组件**，独立重构笔、不入 items 批、不归黄飞鸿 |
| UI-R1.2-06 | P2 | 面包屑类名双轨：单数 `.crumb` 与复数 `.crumbs` 并存，类名锚点落在双名窗口内不稳定 | **PM V3.71 派号**（原文「06＝`.crumb` 单数缺首页级」）＋「落号仍由她在 `docs/ui/04` 单写」 | **v1.8 R1.3 现头 DOM 实测**：五页 × 1440/390 单数 `.crumb` **命中 0**、复数 `.crumbs` 各 1 ＋ `BaseCrumbs.vue:13` 渲染 `nav.crumbs[aria-label="面包屑"]` | 原内联实现（收敛前） | **已关闭**（`9c701d2` ＋ `e352f8c` 收敛后双名窗口消失）；契约口径维持「断言优先 `[aria-label="面包屑"]`，类名只认复数 `.crumbs`」 |
| UI-R1.2-07 | P2 | 列表页缺面包屑，导航层级断链 | **PM V3.71 派号**（原文「07＝列表页缺面包屑，PM 新立；`#/items` 半边归黄飞鸿」） | **v1.8 R1.3 现头 DOM 实测**：`#/navs`「首页 / 资源导航」、`#/contents`「首页 / 资讯」、`#/courses`「首页 / 公开课程」、`#/items?tab=toolbox`「首页 / AI 工具 / 工具箱」三级齐 ✓；390 档 `.crumbs` 宽 358px、**自身溢出 0** | 原缺 `ContentsView`／`CoursesView`／`SearchView`／`ItemsView` | **已关闭**（FE-1 半边 `9c701d2`、FE-2 半边 `e352f8c`）；`#/`（首页）按原型**无**面包屑（实测 0），不计缺 |
| UI-R1.3-01 | P1 | 首页 `.quick-grid` 列数偏离冻结原型，390 下把下一个主区块推出折叠线 | 原型 `client.css:206` 基线 `repeat(5, minmax(0,1fr))`；全文件 `quick-grid` 仅 :267／:321 两处**只改 `gap`**、**无任何 media 改列数** ＋ §7.1 原则 4 | 现头 DOM（真数据态）实测 **1920/1440＝5 ✓ → 1180＝4、980/900＝3、768/640/390＝2**；10 条快捷入口在 390 排成 **5 行、区块高 546px**，`.ai-grid` 顶边 **975px** > 视口 844px（原型两行形态下约 640px，可见） | `HomeView.vue` 自创的 `repeat(4/3/2)` 断点覆盖 | 撤掉自创列数覆盖、移动端保持原型 `repeat(5,minmax(0,1fr))` 只调 gap（一行级）。**若 PM／FE-1 认为 5 列过挤要偏离原型，须在 `docs/07` 立「有意偏离」定版**——我不把实码现状追认为基线（同 §7.6 `btnClearFilters` 那型永真陷阱） |
| UI-R1.3-01〔v1.9 复测：**列数偏离已闭**〕 | P1→部分闭 | 同上格现象的**列数部分**（不复用编号，避免同名两义） | 原型 `client.css:206` 基线 `repeat(5, minmax(0,1fr))` ＋ 全文件对 `.quick-grid` 只有 `:267/:321` 两条 gap 规则 ＋ §7.1 原则 4 | 现头 DOM（5175@`6fec3dc`，前端树 ≡ 现头，差集只 `HomeView`＋`ContentsView` 两文件）：`.quick-grid` 在 **1920/1440/1260/1180/980/900/768/640/560/390 十档全部 5 列 2 行**，无自创列数覆盖残留 | `HomeView.vue:622`（恒 5）＋ `:902/:943`（只剩 gap） | **本条要求的「撤掉自创列数覆盖」已完成、判闭**；但**我原来给它定的 P1 定级依据（390 折叠线）不成立**——列数只解释 18px 高差，194px 里的 159px 来自 hero 段，另立 **UI-R1.3-03**。**归因错在我，记我账**：我把「与原型不一致」直接当成「造成折叠」，没先做同口径分段对照——新判据见 §7.17 二 |
| UI-R1.3-02 | P1 | `#/contents` 渲染成**单列列表**，原型是 `.content-grid` **三列卡片网格 3→2→1** | 原型 `app.js:1148/1150`（`<div class="content-grid">` ＋ `contentCard`）＋ `client.css:1013` 基线 3 列、`:1044` ≤980→2、`:1072` ≤640→1 | 现头 DOM 实测：六档**全 1 列**（1920 轨道 `1600px`、1440 `1376px`、390 `358px`）；容器类名 `.article-list` 在原型 grep **0 命中**（`ContentsView.vue:145/167` 骨架容器与 `<ul>` 同名）；卡片内层 `.content-card` 与原型同源 ✓，差异**只在容器与列数**。**这条是我 R1.2 的漏判**——§6.3 那格只记了 `.article-list` 宽度即签通过，未做「容器类名 vs 原型渲染点」比对 | `ContentsView.vue:145`、`:167` ＋ 样式段 | 容器改回原型 `.content-grid` ＋ 断点 `3→≤980 2→≤640 1`。**blast radius 已核**：`article-list`／`content-grid` 在 `test/selector-contract/` 与 `code/qa/e2e/{fixtures,tests}` grep **0 命中** ⇒ 不改在役断言、不需 QA 同笔，可独立入批。源头在**我文档侧**：`docs/ui/02:30` 写「资讯列表」而原型是卡片网格，我把该格改为「资讯卡片网格（原型 `.content-grid`）」并注记裁定依据。**〔v1.9 复测结案：叶问 `6fec3dc` 已把容器改 canonical `.content-grid`，现头 DOM 实测 1920/1440/1260/1180＝3 列、980/900/768＝2 列、640/560/390＝1 列，逐档 ≡ 原型 `client.css:1013/:1044/:1072`；旧类名 `.article-list` 命中 **0**；全档页面级溢出 **0**、console/pageerror **0**；`docs/ui/02:30` 用词同步改毕。状态＝已关闭〕** |
| UI-R1.3-03〔v2.0 **已关闭**〕 | P1→闭 | **首页 390 首屏纵向高度比冻结原型高 159px，把 `.ai-grid` 顶到 975px（原型同口径实测 781px）**——这才是我 R1.3 那条「折叠线」现象的真因，**与快捷区列数无关**（列数只占 18px） | §7.1 原则 4 ＋ §7.17 二的新判据：**还原度尺寸类结论须以「冻结原型本体同口径实测」定现象**，不能只引 `client.css` 行号（工具：`proto-vs-impl.cjs`／`hero-attr.cjs`，`file://` 直开 `docs/高保真原型/index.html`，同浏览器同视口 390×844） | 原型 vs 现头：header 65 vs 72、`.portal-hero` **644 vs 803**、`.hero-copy` 234 vs 304、`h1` 61 vs 79（字号 **25px vs 34px**、行高 30.5 vs 39.44）、`aside.hero-news` 335 vs 392、`.hero-trending` 38 vs 72、`.hero-lead` 158 vs 188、`.quick-link` 91 vs 100；`.ai-grid` 顶边 **781 vs 975**。**且数据态同形已核**（`rule-vs-data.cjs`：`.hero-trending` 子项 **6 vs 6**、`.hero-news-item` **2 vs 2**）⇒ 159px 全部由规则产生，**不是内容条数差，也不是后端数据态差。**出处（行号定死）：实码缺的是原型的「移动端覆盖层」，基线值本身是对的**——`client.css:129` `.portal-hero{padding:40px 0 38px}` 与 `:135` `h1{font-size:clamp(34px,3.5vw,54px)}` 实码逐字对齐；偏离在三档覆盖缺失：`@media ≤980` `:288` padding `36px 0 34px`／`:290` h1 `clamp(30px,4.6vw,44px)`；`@media ≤768` `:298` padding **`28px 0 26px`**／`:299` h1 **`28px`＋lh 1.22＋margin `0 0 18px`**／`:301` `.hero-news` **`16px 16px 8px`＋radius 18px**／`:302` `.hero-news-head h2` 16.5px／`:303` `.hero-lead` **`6px 0 11px`**／`:304` `.hero-lead h3` 16px／`:305` `.hero-news-item` `9px 0`／`:306` b 13px；`@media ≤420` `:881` **`.portal-hero h1{font-size:25px}`** ⇒ 390 目标 25px、560–768 目标 28px，两档都要补 | `HomeView.vue` hero 段（**补三档 media 覆盖，不要改基线值**——把 `:129` 的 `40px 0 38px` 直接改成 `28/26` 会连带改掉桌面档，是我这格最容易被人修错的地方，我特意标死） | 逐档补回原型覆盖。**验收判据可复跑、四条并列**：`rule-vs-data.cjs`＋`hero-attr.cjs` 在 390×844 须 ① `h1` fs＝**25px** ② `.portal-hero` padding＝**`28px 0 26px`** ③ `.portal-hero` ≤ **660px** ④ `.ai-grid` 顶边 ≤ **844px**；并在 1440 复跑确认 ⑤ padding 仍＝`40px 0 38px`（防修成移动档独享）。**不接受「视觉差不多」口头结签**。〔v2.0 结签（被测 `be7bc28`，靶 5175，量具 `r13e-cdp.cjs`）：**已关闭**——五条判据逐条 PASS：390 `h1` **25px**、`.portal-hero` padding **`28px 0 26px`**、`.portal-hero` 高 **658 ≤ 660**、`.ai-grid` 顶边 **824 ≤ 844**、1440 padding 仍 **`40px 0 38px`**（基线未被改坏）；且**残差归因逐项闭合无残项**，见 **§7.18** 二〕 |
| UI-R1.3-04〔v2.0 **已关闭**〕 | P2→闭 | **`.hero-trending` 缺原型的移动端横滚覆盖，390 换行两行**（+34px，已计入 UI-R1.3-03 高度账） | 原型 `client.css:314-316`，**所在档＝`@media (max-width: 768px)`（起于 `:297`）**——我 v1.9 初稿记成「≤980」是档错，本轮按行号回读纠正：`{ margin-top:14px; gap:6px; justify-content:flex-start; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none }` ＋ `::-webkit-scrollbar{display:none}` ＋ `> span, button{flex:none; white-space:nowrap}` | 390 实测计算值 **`flex-wrap: wrap`／`overflow-x: visible`**、高 **72px**（两行）vs 原型 **38px**（一行）；**子项 6 vs 6 同形** ⇒ 纯规则差（`rule-vs-data.cjs`） | `HomeView.vue` `.hero-trending` 移动档 | 按 `:314-316` 三条逐值补（含子项 `flex:none` 与隐藏滚动条）；与 UI-R1-04 同族、同一条 G8 口径。〔v2.0 结签（`be7bc28`）：**已关闭**——390 与 768 实测 `flex-wrap: nowrap` ∧ `overflow-x: auto` ∧ 高 **38px**（原型同口径 38px），子项 **7 vs 7**、`newsN 2 vs 2` 同形；1440 仍 `wrap`／`visible`／32px ⇒ 修复只落移动档，桌面档未被动〕 |
| UI-R1.3-05〔v2.0 **已关闭**〕 | P2→闭 | 首页 `.ai-grid` 在 **641–768** 段就收 1 列，原型该段仍 2 列 | 原型 `client.css:283/:295/:336`（4 → ≤1180 2 → ≤640 1）＋ **原型侧实测 768 档＝2 列** | 现头 DOM：1180/980/900＝2 ✓，768/640/560/390＝1（640/390 ✓、**768 ✗**） | `HomeView.vue` `.ai-grid` 的 ≤768 覆盖 | 1 列收口由 ≤768 推到 **≤640**；`#/contents`／`#/courses` 的收口档本次已逐档核过与原型一致，只首页 AI 区偏一档。〔v2.0 结签（`be7bc28`）：**已关闭**——同视口双端实测列数 **768 档 2 vs 2 ✓**、**390 档 1 vs 1 ✓**、**1440 档 4 vs 4 ✓**（`r13e-cdp.cjs`，`aiN 4 vs 4` 同数排除条数差）〕 |
| UI-R1.3-06 | **P3（记账，不判缺陷、不阻塞 `main`）** | 结签 UI-R1.3-03 时把 390 的 43px 残差**逐节点拆开**后发现：剩余量**几乎全部来自 hero 段之外**的三处规则级偏移，此前从未单独立项——**header 高 +7**、**header→hero 间距 +28**、**`.hero-news` 条目间距 +14**（同文案同条数）。合计 43px（与实测逐项闭合，见 §7.18 二） | 原型 `client.css:4-11`（`.site-header` **无固定高度**、由内容撑高，390 实测 65）＋ `tokens.css:74` `--header-h: 72px`（`AppHeader.vue:182` 引用，**无移动档**）＋ `base.css:223-227` `.app-main{padding: 28px 0 64px}`（**全局**：门户所有页面首块都下移 28px，原型无此层） | **同视口双端实测（`r13e-cdp.cjs`，390×844／768×844／1440×900）**：`head` 65→72（**+7**，1440 为 73→72 ＝−1，故属移动档缺覆盖）；`headToHero` **0→28**；`.hero-news` 335→349（**+14**；两端 `newsN 2 vs 2`、条目标题**逐字同串**、padding 两端同为 `16px/8px` ⇒ 非数据态、非外层 padding，量在条目内侧间距）；`.hero-lead` 158→175（**+17**）——**这一项不立缺陷**：`r13f-leadtext.cjs` 实证两端 lead 位选中的是**不同文章**（原型＝「岁末店铺结算与退货高峰核对清单」1 行；实码＝「哈萨克斯坦市场资料更新：进口结构与渠道核对」2 行，h3 盒宽同为 324px）⇒ **属内容态换行差，不是样式偏离**，我按「高度类结论必须先排除内容条数/文案差」判它出局 | 归 **FE-1**（`base.css:223`／`tokens.css:74`），**但本笔不催修**：三项之和 43px 仍满足 UI-R1.3-03 的 `≤844` 折叠判据（824），**不触任何阈值** | **P3 记账口径**：① 三项**不得**再被后人从 `.ai-grid` 顶边差里复读成新缺陷——分解已给死；② 若一期要做**全站纵向节奏对齐**（不只首页），`base.css:223` 是**全局**影响面，改它一次等于改所有页面，须单独走一轮 R 批 ＋ 全表复测，**不在一期首页这一格里夹带**；③ 移动端 header 是否跟随原型「内容撑高」是**品牌锁定件（logo）显示策略**问题，需 PM 定版后才能动 `--header-h`；④ `.hero-lead` 的 +17 已判**内容态**，禁止登记成样式偏离 |
| UI-R1.3-07 | P3→**裁「改」** | 结果页 601 失败态**两行文案近似重复**：`h2` 直透服务端 msg（修后＝「调用记录不存在或已删除」）＋ `p` 静态串（「该调用记录不存在或已被删除。」）说的是同一件事 | **冻结原型胜出（§7.1 原则 4）——但我先核了原型这一格自己的文案**：原型 `app.js:1773` 同场景（调用记录查空）＝`h2`「未找到这次调用记录」＋ `p`**「记录可能已被清理，或不属于当前账号。」**⇒ 原型本就是 h2＋p 两行、且**两行不同域**（h2 说"没找到"、p 说"为什么可能没找到"）——所以这不是"结构要不要"的问题，是**实码 p 换写成了 h2 的同义句**、丢了原型 p 的信息量 | 实码现读 `ResultView.vue:157/:159/:160`（`notFoundMsg.value = error.message` 于 `:84`，601 专属分支；非本人另走 `:81-82`→`:146` 的 403 分支）；原型渲染点 `app.js:1773`（＋同族句式 `:1172`「内容可能已下架，或链接已失效。」／`:1519`「链接可能已失效，或该 AI 智能体已被移除。」）**⇒ 叶问 seq=711「原型 fail-state 本就是 h2＋p 两行结构」为真，但「不改码」的依据不完整：他只比了结构、没比我这一格的 p 在原型里写的是什么** | `ResultView.vue:160` 一枚静态字符串（**FE-1，仅改 p、不动结构、不动 h2 的 msg 直透**） | **裁「改」，但三条边界钉死**：**① 期望文案**（我给死）：p ＝**「记录可能已被清理，或链接已失效。」**——前半取原型 `app.js:1773` 原句，后半取同文件同族句式（`:1172/:1519`）；**我主动裁掉原型那半句「或不属于当前账号」**，理由不是嫌长，而是**实码已语义分域**：非本人 → 403 独立分支（`ResultView.vue:81-82/:146`），601 分支再提"不属于当前账号"会把用户指向一个本页不可能出现的状态 ⇒ 登记为**原型文案的语义适配裁剪、非实现自创**；**② 禁止实现自创的显隐逻辑**——"h2 与 p 同域则隐藏 p"我判否（叶问这条理由成立，原型无此机制）；**③ 运行时兑现绑 6039 部署点**：现跑 `7ffef90` **未含本修** ⇒ 部署前该页 h2 显示**工具域**串「该工具已下架或不存在」、p 显示记录域串——那是**跨域矛盾不是近似重复**，比本条更该修，**但别在旧串面上判我这枚 p** |
| UI-R1.3-08 | **P2（误导型文案，非外观备注）** | AI 智能体详情页失败态**把服务端 msg 当 h2、再用静态 p 断言具体原因**，两者可以互相矛盾；且术语三个域混用 | §7.1 原则 4 ＋ 术语定版（全站对外称**「AI 智能体」**）＋ 我自己这条新通则（见 §7.18 增补三）：**凡 `h2` 直透 msg 的 `.fail-state`，静态 `p` 不得复述 h2、也不得断言 h2 之外的原因** | 实码现读 `ItemDetailView.vue:152/:154/:155`：`:154` ＝ `{{ failedMsg }}`，而 `:68` 是**所有错误一类都进这一支**（`failedMsg = error instanceof ApiError ? error.message : '加载失败，请稍后再试'`，无 403/601 分域）；`p` ＝「该智能体可能已下架或尚未发布，看看其他可用工具吧。」⇒ 三种现读形状：(a) 601 → h2「**该工具**已下架或不存在」（工具域串出现在智能体页）＋ p「该**智能体**…其他可用**工具**」＝**同一对象三种称呼**；(b) **网络/服务失败 → h2「加载失败，请稍后再试」＋ p 断言"可能已下架或尚未发布"＝前端替后端下结论，用户被告知一个不成立的原因**；(c) 原型对应格有**两个分支**（`app.js:1519` 未找到／`:1525` 下线优化中），各配各的 h2＋p 且术语统一「AI 智能体」⇒ **实码把两分支压成一类是偏离源头** | `ItemDetailView.vue` 失败态（分域判据 ＋ 术语） | **判 P2、随 M4 批修、不插队当前结签窗**：① 按原型分两分支（未找到 vs 已下架/未发布 vs 加载失败），**加载失败类一律不得由静态 p 断言业务原因**；② 对外术语统一「AI 智能体」（p 里「其他可用工具」同改）；③ 同型倒置的其余四处**本次不判缺陷**（p 不预设原因、语义自洽）：`ContentsView.vue:151/152`、`CoursesView.vue:136/137`、`ItemsView.vue:533/534`、`ItemsView.vue:665/666`——只挂通则防复发，改动面归 FE-1 若做须同笔全站 |


> **与 §6.3 的两处账面校正（基线不同所致，非读数冲突）**：① §6.3 记「`UI-R1-05` 仅部分关闭——`SearchView` 23 处未动」是在 PR #37 `e749948` 上读的；在 develop `32002d1` 上 `SearchView` 的 `var(--x, 字面)` 已归 **0**，故 `UI-R1-05` 在权威基线上除 `HomeView`（新带入 52 处）与 FE-2 的 `ItemsView` 外应记**已关闭**。② §6.3 的 `UI-R1.1-06`（公告胶囊未出现）当时记为观察项——它恰好**掩盖了 `UI-R1.2-01`**：胶囊缺席时 390 溢出为 0，出现即为 47px。两条应合并处理，不能各自判「无缺陷」。

**其余三页本轮补齐的 D 域逐断点留证**（PM V3.41「`03` §5.3 三断点逐断点留证是 main 硬前置」）：

| 路由 | 1440 | 1920 | 390 | 横向溢出 |
|---|---|---|---|---|
| `#/navs` | `.catalog-layout 232px+1116px`、`.nav-grid 364px×3`、卡 44、组 8、面包屑✓ | `232px+1340px`、`438.66px×3` | 单列 `358px`、面板可横滚 424px | 0 / 0 / **0** |
| `#/contents` | `.article-list` 宽 1376px、资讯 20 条、频道 Tab 4 | 宽 1600px、20 条、4 | 宽 358px、20 条、4 | 0 / 0 / **0** |
| `#/courses` | `.course-grid 449.33px×3`（首行 3）、课程 6 | `524px×3` | 单列 `358px`（首行 1） | 0 / 0 / **0** |
| `#/`（首页） | `.hero-layout 818.375px+505.781px`、`.hero-search` 620px、公告胶囊✓ | `954.234px+589.766px`、620px | 轨道 `421.406px` > 容器 358px | 0 / 0 / **47 → UI-R1.2-01** |

**复跑结论**：R1 四项 P1 在 develop `32002d1` 上**独立复验 4/4 关闭**，§6.3 的判定成立；但 §6.3 的「`#/` 390 溢出＝测量假象、不判缺陷」需按 UI-R1.2-01 更正为 **P1（条件触发，一行可修）**。R1 的 7 项 P2 中，断点集／底部留白／Navs 离 Token／空态配色已复验关闭，其余（含首页死值、`.nav-mono` 细节）随 M4 收，不单阻塞。**D 域三断点留证自本笔起对 `#/navs`、`#/contents`、`#/courses`、`#/` 四页成立**（其余路由沿用 §6.3）；建议 §1 G1 增补一条口径：「横向溢出判据须在**公告/文案类内容实际渲染**的数据态下测」，否则 mock↔真后端切换会让同一判据读出相反结论。

### 6.3.2 R1.2 收口复测（2027-01-02，走查人 貂蝉；被测 develop **`ed8955b`**，mock 数据）

叶问 v1.1.9 把 UI-R1.2-01 修复与 §2.8 首页锚点登记落仓并声明「114:5173 现网钉在 `ed8955b` 不动」。本节即他索取的那张 390 复测，**判据沿用我在 §6.3.1 的 D 组**（同数据态才可证归零），并把 D 域留证整体重打到新 SHA。

**取证条件**：`git ls-remote --heads ssh.github.com:443` 复核 + `api.github.com` 对 `ed8955b` 读回 **200**；`merge-base --is-ancestor ed8955b develop` ＝真；我在 §6.3.1 的同一隔离 worktree 切到 `ed8955b`、同一私有端口 `127.0.0.1:5211`、同一 dev 态 mock。**不经 `localhost`、不碰 114:5173 / 183:6039**（叶问查明的 `[::1]:5173` 孤儿进程树这条截流路径对我无效，故我的读数与该环境因素无关）。真调 **0 次**。

**① UI-R1.2-01 → 关闭（同数据态严格对照）**

| 项 | §6.3.1（修复前 `32002d1`） | 本节（修复后 `ed8955b`） |
|---|---|---|
| 公告胶囊 | 在位，41 字 | **在位，41 字**（数据态一致，非靠缺席归零） |
| `.hero-copy` `min-width` | `auto` | **`0px`** |
| `.hero-layout` 网格轨道 | `421.406px`（> 容器 358） | **`358px`（＝容器宽）** |
| 390 页面级 `overflowX` | **47px**（4/4 全新上下文复现） | **0**（4/4 全新上下文） |
| 溢出元素链 | `.hero-copy`/`.hero-notice`/`.hero-search`/`.hero-trending`/`.hero-news` 全 `right=437.4>390` | **空集** |

源码侧同笔互证：`HomeView.vue:301-302` ＝ `.hero-copy { min-width: 0; }`，与原型 `client.css:134` 对齐。**G1 在首页 390 恢复通过。**

**② UI-R1.2-02 → 关闭（我看 grep，不看申报）**：§2.8 登记的 15 个类名在 `HomeView.vue` **15/15 全部真实存在**；逐行核对 19 个锚点行号 **15 中 / 4 偏**——4 处偏差全是契约给的是**区间起点**（`ai-card :187–201`、`quick-link :218`、`course-card :244–246`、`nowrap :325`），属可接受注记、非虚报。运行时可达性 **13/16**：未命中的 `.hero-news-skeleton` / `.panel-empty` / `.fail-state` 三条是**状态态锚点**（加载中 / 面板级空降级 / 整页失败），正常态本就不渲染，**不计缺席**。seq=100 那三个误报名已在 §2.8 明文废止。**→ 叶问钉的铁律「§2.8 登记 + 现网 grep 一致」两条同真，`#/` 结构断言可以启用。**

**③ D 域三断点留证重打（`ed8955b`，12 组 × 计算样式，全部 `overflowX=0`、控制台零 error / 零 pageerror）**

| 路由 | 1440 | 1920 | 390 |
|---|---|---|---|
| `#/` | `.hero-layout` `818.375px+505.781px`；`.course-grid` `449.33px×3` | `954.234px+589.766px`；`524px×3` | `358px`（单轨＝容器）；`358px×1` |
| `#/navs` | `.nav-grid` **`364px×3`**（首行 3）；面板 `sticky` | **`438.66px×3`** | `358px×1`；面板 `static`+`overflow-x:auto`，**可横滚 424px** |
| `#/contents` | `.article-list` 1376px、10 条 | 1600px、10 条 | 358px、10 条 |
| `#/courses` | `449.33px×3`（6 卡） | `524px×3` | `358px×1` |

R1 四项 P1 在新靶上**再次全关闭**（数值与 §6.3 / §6.3.1 三方互证一致）。**仍在册的唯一 P2＝UI-R1.1-01**：`#/navs` 桌面 `.filter-panel` 实测 `position: sticky` / `top: 92px`（1440 与 1920 皆然），与 §1 G8「筛选面板不吸顶」及原型 `client.css:432`（桌面段无 position）相悖——**三轮读数一致，未随 v1.1.9 改变**，随 M4 收。

**D 域判定**：`#/navs`、`#/contents`、`#/courses`、`#/` 四页三断点逐断点留证在 `ed8955b` 成立，**0 P0 / 0 P1 阻塞**。我在 §6.3.1 写的「补完 UI-R1.2-01 即可签 D 域无阻塞缺陷」条件已满足 → **D 域我可签「无阻塞缺陷」**（前提是 `#/items` 那组另按 §7.4 裁定后的新靶另计）。


- **R2 剩余**：仅 `ItemsView`（`#/items` 双视图 + `#/items?tab=toolbox`）与 `NotFoundView` 待落地；`#/result/:id` 已登录正文与 `#/item/:slug` 计费预演/余额不足/积分退回三态依赖 M2 真调闭环（当前真调取证在 120s 超时终态 error，见赵飞燕 seq=98）。
- **R3（后台 20 页）**：待真后端冒烟 + M4 回归基线稳定；与陈圆圆的 Playwright 截图基线共用断点与 `test/selector-contract/`。
- **R1.2 目标基线**：PM 已改定复测目标为 develop `32002d1` 的运行时（叶问切 serve 工作树后单独报 SHA）。本轮 R1.1 数值对应 `e749948`（PR #37 内容，已以 `675e3c2` 合入 develop）；运行时切换后我对四项判据做一次确认性复跑，只补差异。

### 6.3.3 运行时自证的三层方法（对全员生效；PM 已收为 V3.57 ③）

前几轮我在运行时凭据上连着踩了两次坑，这里把它固化成可复跑的方法，**取代「模块字节数」这种伪指纹**：

| 层 | 取什么 | 为什么不够 / 够了 | 本轮实测 |
|---|---|---|---|
| ① 原始字节数 | `Content-Length` 或响应体长度 | **无效**。vite dev 的同一文件会因为 URL query `?v=<依赖缓存 hash>`、`?t=<HMR 时间戳>` 和响应里内嵌的绝对路径而字节不同；反过来，字节相同也不代表内容相同 | 我第一遍用字节数比对，得到的「差异」全是 query 抖动 |
| ② 归一化后整模块 sha256 | 去 `\r\n`→`\n`、`?v=`→占位、`?t=`→删除、去 sourceMappingURL、绝对路径→`<ROOT>` 后取 sha256 | **可用但有假差异**：style 模块的 `__vite__id` 里带本机绝对路径，未命中我正则时会漏 | 5175 与我的 `75d99b1` 在**脚本模块**层 10 项里 9 项一致，唯一差异 `ContentsView.vue` → 当时判成「树不同源」，其实是**声明 SHA 落后于工作树**（见 §6.3.4 教训 A） |
| ③ **CSS 载荷层** | 从 style 模块里正则取出 `const __vite__css = "…"` 字面量，`JSON.parse` 解码后**只比 CSS 本体** | **最有用**：把「外壳噪声」和「设计内容」分开，DIFF 就直接对应真实视觉改动 | `attest13c.mjs` 实测：4 个 PR #40 触及页（Home/Navs/Courses/Search）在 5176 全部 **DIFF**、5175 与 5212 **SAME**；2 个未触及页（Contents/Items）三台**逐字节 SAME**（`ab2a26512be5` / `71ce708bcbf7`）→ 目标树的改动面与我独立推导的 PR 文件集**完全重合**，无需信任任何人的申报 |

**再加一层语义标记**（比 hash 更能证明「是哪一笔」）：只数关键规则命中数。本轮 5176 / 5175 / 5212 三台对照：

| 标记 | 5176 `d4d0412` | 5175 `0a5c5a0` | 5212 `75d99b1` | 说明 |
|---|---|---|---|---|
| `App.vue` 内 `portalAuthGate` | 1 | 1 | **0** | UI-R1.1-03 修复只在含 PR #40 的两台 |
| `router/index.ts` 内 `portalAuthGate` | **3** | **2** | 0 | **这一条独立复现了叶问 seq=185 自报的「`/me/records` 漏标」**：现头 5175 只有 2 处 meta，PR #42 靶 5176 是 3 处 |
| `.hero-search` `max-width: 680px` / `min-width:1600px` 段 / `760px` | 1 / 1 / 1 | 1 / 1 / 1 | **0 / 0 / 0** | UI-R1.1-05 的修复面 |
| `52ch` 命中 | **0** | 0 | 1 | `.hero-notice-text` 自创约束已去 |
| NavsView `position: sticky` | **0** | 0 | 1 | UI-R1.1-01 |
| CoursesView `20 80 242` | **0** | 0 | 1 | UI-R1.1-02 |
| ItemsView `20 80 242` | 3 | 3 | 3 | **三台一致 → FE-2 该文件本轮未被任何 PR 触及**，与 chip 离品牌蓝仍在册互相印证 |

> 一句话规则（写给 FE / QA / PM 共用）：**报运行时必须给「测量时刻」的 `rev-parse HEAD` + 上表这类语义标记命中数**；只给端口、PID、字节数或「起服时的 SHA」都不算自证。更稳的做法是改用 `vite preview` 的构建产物 + 构建 SHA（构建产物不带 HMR query）。

### 6.3.4 R1.3 收口复测（2027-01-02 06:4x，走查人 貂蝉；被测 5176 = PR #42 `d4d0412`）

**教训 A（本轮最该记的一条）**：我 06:37 接受的靶是 5176 = `85b28f7`，06:44 打完第一轮（`r13-report.json`）；06:51 叶问 seq=185 通知**同一端口已换成 `d4d0412`**，且 develop 期间已并入黄飞鸿 `57ae199`（ItemsView 按 §7.4/§7.5 改名 + 列数 4→3）。我把**整轮重打**（`r13d-report.json`），两轮读数差异不是噪声而是**树真的变了**：

| 判据 | 5176 @ `85b28f7`（06:44，已作废） | 5176 @ `d4d0412`（06:5x，采信） |
|---|---|---|
| `.ai-tool-tabs` / `.items-tabs` | 0 / 1 | **1 / 0** |
| 智能体栅格 | `.card-grid` `333.5px×4`（4 列） | **`.tool-grid` `448px×3`（3 列 ✓ §7.4）** |
| 工具箱栅格 | `.card-grid` `333.5px×4` | **`.toolbox-grid` `449.33px×3` ✓** |
| 卡片类名 | `.agent-card`=12 / `.tool-card`=0 | **`.tool-card`=12 / `.toolbox-card`=12 / `.agent-card`=0 ✓ §7.4 裁定 2** |
| Tab 计数徽标 | 无 | **「AI 智能体 24」/「工具箱 128」✓ §7.5 徽标位** |

→ **不作废第一轮就会把已关闭的项报成在册缺陷**。这正是 §6.3.3 那句「起服 SHA ≠ 测量 SHA」的实价。**下表全部读数出自第二轮。**

**表①：本轮关闭 / 维持的判定（同判据、每断点全新上下文）**

| 编号 | 判据 | 5176 `d4d0412` 实测 | 对照读数 | 结论 |
|---|---|---|---|---|
| UI-R1.1-01 | `#/navs` 桌面筛选面板不吸顶（G8） | 1440 / 1920 `.filter-panel` `position: **static**` | 5212 同判据＝`sticky` | **关闭** |
| UI-R1.1-02 | 离品牌蓝 `20,80,242` 实渲归零 | `#/navs` **0**、`#/contents` **0**、`#/courses` **0**（1440 与 390）、`#/search?q=货` **0**、`#/` **0** | 5212 `#/courses`＝**6**；CSS 载荷 CoursesView `20 80 242` 5212=1 → 5176=0 | **叶问侧全部关闭**；`#/items` 仍有 2（agents）/ 1（toolbox）处 → 归 UI-R1.2-03 的 FE-2 部分 |
| UI-R1.1-03（**P1**） | 未登录弹窗随路由清理 + 草稿/redirect 保留 | 见下方表③六步探针 | 5212 第 3 步＝`modal: true` | **关闭** |
| UI-R1.1-05 | `.hero-search` 680px ＋ ≥1600 升档 1.5:1 / 760px | 1440 **680px**；1920 **760px** 且 `.hero-layout` 轨道 `926.391px + 617.594px` ＝ **1.500:1**；1440 轨道 `818.375px + 505.781px` ＝ 1.618:1 | 5212 1440＝`620px`、无 `@media(min-width:1600px)` | **关闭**（数值与原型 `client.css:138/140-141` 逐字对上了） |
| UI-R1.2-01 | 首页 390 页面级溢出（公告触发） | 390 `overflowX = **0**`，`.hero-copy` `min-width: 0px`，公告胶囊**在位**（`textLen` 41 字，同数据态）；980 档同样 0 | 5212（含 `ed8955b` 那一行修复）同样 0；`75d99b1` 之前的旧树＝47px | **维持关闭** |
| UI-R1.2-03（局部） | HomeView token 死值 / `.nav-mono` 细节 | `52ch` 命中 0；`.nav-mono` `box-shadow: rgba(10,16,32,.03) 0 0 0 1px inset` ✓ 原型 `:193`；离品牌蓝 0 | 5212 `52ch`=1、无 inset | **首页侧关闭**；`ItemsView` 24 处死值 + 3 处自创蓝仍在（FE-2） |
| §7.2 裁定 | 资讯域类名统一 | `.content-card`=10 / `.channel-tabs`=1 / `.channel-tab`=4 / `.article-shell`=1 / `.article-card`=0 / `.ch-tab`=0 | — | **类名侧全部落地**；但本行的 **10 是缓存带宽读数**（见 §2 `#/contents` 行注），只作「实渲==rows」的一致性证据，不作行数常量 |
| §7.4 / §7.5 裁定 | items 域类名与列数 | 见上表（`.ai-tool-tabs` / `.ai-tool-tab` / `.tool-grid` 3 列 / `.tool-card` / `.toolbox-grid` / `.toolbox-card`） | — | **落地**；≤640 横滚实测 `overflow-x:auto`＋`nowrap` ✓ 原型 `:1069-1071` |
| R1 四项 P1 | navs 主结构 | `364px×3` / `438.66-438.67px×3` / `358px×1`、`crumbs=true`、`navCard`=44、离品牌蓝 0、溢出 0 | 5212 一致 | **第三轮复跑维持关闭** |
| 首页公告胶囊（叶问 seq=185 四 特别点名） | 去 `52ch` 后的宽度与溢出 | 1440：胶囊 `w=527 right=559`（容器 818 内）、文本 `scrollW 470 = clientW 470` 不截断；1920：`w=527 right=687`（容器 926）；980：`right=559 < 容器 916`；**390：胶囊 `w=358`＝容器宽，`right=374 < 390`，文本 `scrollW 470 > clientW 301` → 省略号截断**，`white-space:nowrap`＋`overflow:hidden`＋`text-overflow:ellipsis`＋`min-width:0`＋`line-height:1.5`＋`font-size:13px` 与原型 `client.css:909` **逐字一致** | — | **无风险**：窄屏截断是原型自带行为，不是新缺陷；页面级溢出四档全 0 |

**表②：新开缺陷（0 P0 / 1 P1 / 2 P2；编号让位后为 UI-R1.2-07 / 05 / 06——04 已被 v1.7 的空态偏离占用，按 PM seq=218 五「先入库者保号」我改 07；05 由 PM seq=218 六 定级 P1（该裁定在 docs/07 记于 V3.71 编号避让行））**

| 编号 | 级别 | 缺陷 | 依据（我核的是渲染点，不是类名印象） | 实测证据（5176 `d4d0412`） | 落点 | 修复要求 |
|---|---|---|---|---|---|---|
| **UI-R1.2-07** | P2 | **四个列表页整体没有面包屑** | 原型 `app.js:874-876`（`#/items`）、`:977`（`?tab=toolbox`）、`:1154`（`#/contents`）、`:1239`（`#/courses`）、`:1388`（`#/search`）均调 `crumbsHtml` | 实测 `.crumbs`/`.crumb`/`[aria-label="面包屑"]` 三种查询在 `#/contents`、`#/courses`、`#/items`、`#/items?tab=toolbox`、`#/search?q=货` 上**全部 null**（1440 与 390 各一遍）；同运行时 `#/navs`、`#/content/10239`、`#/course/40001` 为 `crumbs` ✓ → 组件可用，只是列表页没挂 | `ContentsView.vue` / `CoursesView.vue` / `SearchView.vue`（FE-1 叶问）、`ItemsView.vue`（FE-2 黄飞鸿） | 按原型层级补两级面包屑（首页 › 本页名；带选中分类/频道时第三级为分类名）。**这是我在 §6 里把 UI-R1-02 只判给 `#/navs` 的口径偏窄，本轮扩到全部列表页，缺项记我账** |
| **UI-R1.2-05** | **P1**（PM seq=218 六 由我原判的 P2 升） | **404 页仍是 WP-08a 工程骨架占位，并把内部施工话术渲染给终端用户** | 原型 `app.js:3049`：unknown route 应渲染 `.fail-state`（`.fail-ico` compass 26 + `h2`「页面不存在」+ 说明文案 + `.fail-actions`「返回首页」「逛逛资源导航」，容器 `padding: 56px 0`）；`docs/ui/02-page-states.md` **未单列 404 态**（文档缺口，我这条一并补，见下） | 实测 `/#/no-such-route`：`.page-placeholder`=1、`.skeleton`=**3**（`DIV.skeleton-lines` 内，宽 501 / 949 / 738、高 14）、`.fail-state`=0、`.empty-state`=0、无操作按钮；可见文案含「**骨架占位，待 WP-08 实现**」「WP-08a 工程骨架占位：路由、壳层与设计变量已就绪，页面结构与交互待契约冻结后在 WP-08 实现」＋ `#/404` 字样眉标 | `NotFoundView.vue:2-6`（直接复用 `PagePlaceholder.vue:11-24`） | 改自建 `.fail-state`，逐值对齐原型 `:3049`；**施工话术与工单号一律不得出现在用户可见文案**。级别说明：不破版、不阻断功能，但属「终态被伪装成加载中」＋「内部信息外泄」，故 P2 起步——**若 PM 认为外泄口径应升 P1，我按同一条证据支持升级** |
| **UI-R1.2-06** | P2 | **详情页面包屑类名是 `.crumb`（单数）且缺首页层级** | 原型统一用 `.crumbs`（`client.css` 与 `app.js:446` 的 `crumbsHtml` 输出 `class="crumbs"`）；`app.js:1532`（智能体详情）层级＝首页 › AI 智能体 › 分类 › 名称，`:1006`（工具详情）＝首页 › AI 工具 › 工具箱 › 名称 | 实测 `#/item/country-market-radar` → 节点类名 **`crumb`**、3 级「AI 工具 › 市场洞察 › 国别市场机会雷达」（**无首页**）；`#/tool/A01` → **`crumb`**、2 级「AI 工具 · 工具箱 › 国别研究资料导航」（**无首页**）；而 `NavsView` / `ContentDetailView` / `CourseDetailView` 用 `.crumbs` ✓ → **同一概念两个名**，违反 §7.1 原则 2 | `ItemDetailView.vue:127`、`ToolDetailView.vue:55` | 类名统一 `.crumbs`（子结构沿用 `crumbsHtml` 的 `a` / `.sep` / `.current`），层级补首页。**同时更正 §6 的 UI-R1-10**：我当时把这两页记成「缺面包屑」，实为**类名与层级偏离**——选择器只查了 `.crumbs` 就下了结论，这条错报记我账（详见 §7.6） |

**表③：UI-R1.1-03 六步探针（原样贴给 QA 写回归锁）**

| 步 | 动作 | 5176 `d4d0412` | 5212 `75d99b1`（未修复对照） |
|---|---|---|---|
| 1 | 全新上下文访问 `#/me` | `.modal-panel`=1、`.auth-guide`=1 | 1 / 1（同） |
| 2 | 在弹窗内填邮箱 `r13-draft-probe@example.com` | 读回 = 该值 | 同 |
| 3 | **SPA 内**点站内链接跳 `#/contents` | **`.modal-panel`=0**、`.auth-guide`=0、`.fail-state`=0 | **`.modal-panel`=1** ← 原缺陷复现 |
| 4 | 在公开页 `#/contents` 点顶栏「登录 / 注册」CTA | `.modal-panel`=**1**（未被自己的路由 watcher 秒关）、邮箱仍是第 2 步的值 | 1（同） |
| 5 | 回 `#/me` | `.modal-panel`=1、`.auth-guide`=1、**草稿邮箱原样回填** | 1 / 1 / 回填 |
| 6 | 门禁页 `#/me/records` 连续 7 个采样点（200→3000ms） | 7/7 恒 1，**未观测到闪断**；跳 `#/contents` 后＝0 | 采样亦恒 1，但第 3 步＝1（漏清理） |

> 给叶问的一句实话：第 6 步**没能在 200ms 粒度上抓到 `#/me/records` 的闪断**——5175（漏标态）在我这台也是 7/7 恒 1。所以 PR #42 我按「**源码级成立的时序风险 + 契约与实码不一致（§2.9 写三页、实码两页）**」支持合入，**不支持**「已观测到用户可见闪烁」的措辞。要钉死它，得靠陈圆圆的 E2E 断言（`#/me/records` 后 `.modal-panel` 恒 1）而不是我的采样。

**R1.3 结论（v1.8 按 PM seq=218 六 改判）**：**0 P0 / 1 P1（UI-R1.2-05）/ 2 P2**，前台 `#/items` 双视图首轮判定补齐后，12 路由全部有运行时读数。UI-R1.1 那批里只剩 **UI-R1.1-02 的 ItemsView 半边（FE-2）** 与本轮新开的 **三条（1 P1 + 2 P2）**；我原写的「0 P0 / 0 P1」只在 **UI-R1.2-05 关闭后**成立。按 SOP「报分布不出单点定论」：本轮 5 档断点 × 15 路由态共 **25 组**留证（截图 `shots-r13d/`），零 error、零 pageerror、真调 0 次。

### 6.3.5 R1.4 补签（2027-01-02 07:2x，走查人 貂蝉；修复侧 5181 = 黄飞鸿 PR #45 `e0b49c9`，对照侧 5175 = develop `e14dff2`）

答黄飞鸿 seq=232 六「三条未覆盖面我不打包成已验」——这三条正是他本机无 `browser-harness`/`uv`（`AF_UNIX`）取不到的一手 DOM，我按 §6.3.3 先立靶再打读数，**每断点全新上下文**，两侧各一枚测量时刻戳。

**测量时刻内容标记（不给字节数）**

| 侧 | 入口 | `router/index.ts` `portalAuthGate` | `ItemsView.vue` 脚本 `面包屑` / `crumbCurrent` | style 模块 `.crumbs` / `20 80 242` / `4 92 242` / `1450f2` |
|---|---|---|---|---|
| 修复侧 | 5181（`e0b49c9`） | **3** ✓ 含 PR #42 | **1 / 5** | **6 / 0 / 2 / 0** |
| 对照侧 | 5175（`e14dff2`） | **3** ✓ 同含 PR #42 | **0 / 0** | **0 / 3 / 0 / 0** |

→ 两侧 `portalAuthGate` 同为 3 ⇒ **同一棵后端/路由基线**，差值只来自 PR #45 那一个文件；`20 80 242` **3 → 0** 与 `.crumbs` **0 → 6** 逐字对上他 §二 的两项申报（我核的是渲染点与取色，不核申报）。

**① 面包屑渲染与换行（5 断点 × 2 路由，10 组）**

`nav[aria-label="面包屑"]` **10/10 在位**，标签 `NAV`、类名 **`.crumbs`（canonical，非 `.crumb`）**；`display:flex` + `flex-wrap:wrap`；实测高度恒 **20px = 1 行**（390 宽 358px 也是 1 行），`scrollWidth == clientWidth`（358/358、608/608、916/916、1376/1376、1600/1600）→ **无换行、无截断**；`flex-wrap:wrap` 是他预留的兜底，现网没有被触发的一次。

**② `?cat=` 第三级＝分类名**（参数取列表页实渲链接 `cat=market`，不猜值）

三级文本 = **首页 › AI 工具 › 市场洞察**；`href` 只落前两枚 `["#/", "#/items"]` ⇒ 末级为 current 非链接 ✓ 逐字等于原型 `app.js:874-876` 的层级语义。无分类时 `/#/items` = 首页 › AI 工具[current]（current 上移一支）✓ `?tab=toolbox` = 首页 › AI 工具 › 工具箱 ✓。**他预告的「categories 未加载 → 降两级」这条我没触发**（现网 categories 已加载），**未测到不等于已验**，我不签它。

**③ `.items-head` 垂直节奏与 390 横向溢出**

| 断点 | 修复侧 head 高 | 对照侧 head 高 | 差 | 390/390 侧 `overflowX` |
|---|---|---|---|---|
| 1440 / 980 | 193.6 | 155.6 | **+38.0** | 0 |
| 640 | 181.6 | 143.6 | **+38.0** | 0 |
| 390 | 203.2 | 165.2 | **+38.0** | 0 |

→ 三档增量**逐字相等（+38.0px）**＝一行面包屑 + 既定间距，不是随视口抖动的偏移；**`overflowX` 13/13 组样本全 0**（修复侧 10 组 + `cat=` 3 组），对照侧 8 组也全 0 ⇒ **面包屑没有引入横向溢出**，他 §六③ 的「预判不溢出」从预判升级为实测。列数两侧同为 3/2/1/1、卡片同为 `tool-card`=12 / `toolbox-card`=12、`.agent-card`/`.card-grid` 两侧全 0 → **本笔零结构副作用**，与陈圆圆 seq=226 §四 的独立读数互证。
→ 取色侧另记一笔：修复侧 DOM 计算样式命中 `20, 80, 242` **0**（13 组），对照侧 **2（agents）/ 1（toolbox）** —— 他 §二.2 的三处自创蓝**实测归零**，UI-R1.2-07 的取色半边在运行时闭环。
→ **G5 前置我也一并守了**：每组读数同时记 `.skeleton`=0 才断列数（PM seq=233 ② 点名的假绿族），所以本节的 3/2/1/1 是内容栅格读数、不是 `ItemsView.vue:385` 的骨架 `div`。

### 6.3.6 R1.4 补签第二组（2027-01-02 07:3x，走查人 貂蝉；靶 5177 = 叶问 PR #47 头 `591b4c6`，父基线 `fa7b01e`）

答叶问 seq=260 五「四件行为断言我全部欠一手」。测量时刻内容标记（我侧一手复现，与他申报逐格对上）：`BaseCrumbs.vue` `crumbs`=1 / 单数 `"crumb"`=**0**；`ContentsView` `BaseCrumbs`=4 / `查看全部资讯`=1 / `清空筛选`=**0**；`CoursesView` `查看全部课程`=2；`NotFoundView` `fail-state`=1 / `WP-08`=**0** / `page-placeholder`=**0** / `skeleton`=**0**；`ItemDetailView` 单数 `crumb`=0 / `items?cat=`=1；`router/index.ts` `portalAuthGate`=3（含 PR #42）。

**① 面包屑实渲与换行（3 页 × 5 断点，15 组）**：`#/contents`、`#/courses`、`#/search?q=货` 全部 `nav[aria-label="面包屑"]`=1、`.crumbs`=1、**单数 `.crumb`=0**、首级恒「首页」、**行数 1 / 高 20px / `flex-wrap: wrap` / `overflowX`=0**（含 1920 与 390）→ UI-R1.2-07 的 FE-1 半边与 UI-R1.2-06 的类名归一**在运行时成立**；与我 5181 那组（items 两支）合起来 **五页齐**。
- **一条我差点误判的**：默认态 `#/contents` 只出 **2 级**（首页 › 资讯）。我按 §7.28 的教训换语义锚复查并逐个点频道 Tab 复测：`#/contents?ch=news` → **首页 › 资讯 › 资讯**、`?ch=policy` → … › **政策**、`?ch=global` → … › **全球市场**；再回原型 `app.js:1154` 核 `crumbsHtml([首页, 资讯, ...(activeMeta ? [{label: activeMeta.name}] : [])])` —— **「全部」态 `activeMeta` 为假、本就只出两级，实码逐字符合原型，不立缺陷**。频道参数键名是 `?ch=`（给陈圆圆登记锚点用）。
- **`#/items` / `#/items?tab=toolbox` 在 5177 上 `aria`=0 属预期**（他父基线 `fa7b01e` 早于 PR #45 `e0b49c9`，他自己也写了「items 两支不重复动」）→ **不是回归**；但同因**离品牌蓝在 5177 上仍是 2（agents）/ 1（toolbox）** ⇒ **两笔合入 develop 后必须同树复测一次**，不能拿我这组的 0 当合并后读数。

**② 404 计算样式（UI-R1.2-05 P1，判据实测）**：`/#/no-such-route` 与 `/#/404` × 1440/390 共 4 组，全部 `.fail-state`=1、`.fail-ico` 在位、**`.skeleton`=0（不再把终态伪装成加载中）**、**`.page-placeholder`=0（不再渲染 WP-08 工单号/施工话术）**、**出行动作两枚齐**：「返回首页」`btn btn-primary` → `#/`、「逛逛资源导航」`btn btn-ghost` → `#/navs`；`h2`=「页面不存在」+ 一句人话说明；容器 `bg #fff` / `color rgb(10,16,32)` / `border rgba(10,16,32,.08)` / `radius 22px`。→ **我原判 P1 的三条理由（终态伪装 / 对外渲染工单号 / 无出行动作）在 5177 上全部消除**，UI-R1.2-05 已具备关闭条件；**销项仍等 PR #47 合入现头后我在合并树上复验一次**（两笔不混，按 PM seq=250 ⑤）。
- 未验部分如实分列：`.fail-state` 的 `radius 22px`／间距我**没有逐字比 `client.css` 里 `.fail-state` 的规则值**，只证「渲染形态与出行动作齐」；404 文案与我引的 `app.js:3049` 是否逐字同串未做逐字比对。

**③ `#/item/:slug` 分类级 `?cat=` 的实际筛选结果（叶问顺手修的那条真缺陷）**：slug 从 `#/items` 实渲链接取（`#/item/tariff-lookup`）→ 该页面包屑三级 href = `["#/", "#/items", "#/items?cat=market"]`，**`category=` 命中 0**；跟到 `#/items?cat=market` → `.tool-card`=**3**、选中 chip 文本=「**市场洞察**」⇒ **深链筛选真的生效**（修前该页永远筛不中、静默丢筛选）。这条在我前 12 个走查轮次里没被抓到，是他一手发现，记正面。

### 6.3.7 R1.4 现头复验（2027-01-02 07:4x，走查人 貂蝉；靶 **5175 = develop 现头，同树含 PR #45 `e0b49c9` + #47 `d75d636`**）

答 PM seq=287 三.2 与 seq=285 二.2/五：此前我的两组读数分别钉在 `e0b49c9`（5181）与 `591b4c6`（5177），**不能当现头结论用**。本轮先在测量时刻自证靶树，再同树复测那三格。

**靶自证（内容标记，不用字节数）**：5175 上 `ItemsView.vue` `面包屑`=1 / `class:"crumbs"`=1 / 单数 `"crumb"`=0 / `20 80 242`=0；style 模块 `.crumbs`=6 / `20 80 242`=**0** / `4 92 242`=2 / `--line-strong`=2；`NotFoundView` `fail-state`=1 / `WP-08`=0 / `返回首页`=1 / `逛逛资源导航`=1；`ItemDetailView` 单数 `"crumb"`=0 / `items?cat=`=1 / `items?category=`=0；`BaseCrumbs.vue` 存在；`router/index.ts` `portalAuthGate`=3 ⇒ **同一棵树里 #45 与 #47 同时生效**，这才是「合并后终态」。（对照：5181 仍是 `e0b49c9` —— `NotFoundView fail-state`=0、`category=`=1，说明它只含 #45；我的私有 5212 已停，本轮不再引用。）

**① 离品牌蓝同树复测（PM 点名那格）**：8 路由态 × 5 断点 = **40 组**，DOM 计算样式里 `rgb(20, 80, 242)` 命中 **恒 0**、`overflowX` 恒 **0**、`.crumb` 单数恒 **0**、`.skeleton` 恒 **0**（守 G5 才断列数）。→ ItemsView 那 3 处自创蓝在现头确认归零，**不再引用旧树读数**。

**② 面包屑现头形态**：`/#/items`(2 级)、`/#/items?tab=toolbox`(3 级)、`/#/items?cat=market`(3 级，末级=分类名)、`/#/contents`(2 级)、`/#/contents?ch=global`(3 级，末级=**全球市场**)、`/#/courses`、`/#/search`、`/#/navs` 全部 `nav[aria-label="面包屑"]`=1 且 `.crumbs`=1（**双名窗口闭合，`.crumbs` 可当单值锚**，与 PM `V3.79 ④ / cd30197` 同判）。**详情页 `#/item/tariff-lookup` = 4 级「首页 › AI 智能体 › 市场洞察 › 全球关税与准入速查」**，7 个 DOM 节点含 3 枚 `.sep` ⇒ 我 v1.7 记的「缺首页层级」与「单数 `.crumb`」两条（UI-R1.2-06）**在现头全部结案**。

**③ 换行的视觉效果（纯计数判不出来的那格）**

| 用例 | 视口 | `nav` 高 | 行数判定 | 末级 `top` | `scrollWidth/clientWidth` | 页面 `overflowX` | 裁切 / 压缩 |
|---|---|---|---|---|---|---|---|
| 详情页 4 级（真实文案） | 390 | **20px** | 1 行 | 与首行同（104/108 交替） | 358/358 | 0 | 无 / 无 |
| 详情页 4 级（真实文案） | **320** | **47px** | **2 行** | **131**（首行 104） | 288/288 | 0 | 无 / 无 |
| 详情页 390 + 注入超长末级 | 390 | 20 → **47px** | 1 → **2 行** | **131** | 358/358 | 0 | 无 / 无 |
| 工具箱 320 + 注入超长末级 | 320 | 20 → **47px** | 1 → **2 行** | **151** | 288/288 | 0 | 无 / 无 |

→ **结论：`.crumbs` 的 `flex-wrap: wrap` 是真换行**，不是把文字压扁、也不是裁切或省略号。判据是三条而不是一个数：**(a) `nav` 高度从 20px 跳到 47px（≈ 2×`line-height:20px` + 行间距）**；**(b) 换行只发生在末级 `.current` 的 `top` 上**（104/108 的交替是 `<a>` 与 `.sep` 的行内基线差，属同一行，**不能拿 `offsetTop` 去数行数**——我这轮差点用它误判）；**(c) `scrollWidth == clientWidth` 且子项 `clipped=[]`、`shrunk=[]`、`white-space: normal`** ⇒ 容器没有溢出、没有子项被压缩。现头阈值实测：**4 层级在 390 单行、320 两行**（截图 `shots-r15b/detail-real@390.png`、`detail-real@320.png`）。
→ **UI-R1.2-05（P1）销项判据在现头齐了**：`.fail-state`=1、`.fail-ico` 在位、**常驻 `.skeleton`=0**、**`.page-placeholder`=0 / `WP-08` 话术=0**、出行动作两枚（返回首页 → `#/`、逛逛资源导航 → `#/navs`）、`radius 22px`、390 与 640 与 1440 三档 `overflowX`=0。我按 §6.4 判据②给「可销」，定案与入库归 PM 落笔。

**一条我自己的错，就地作废**：本轮第一次跑详情页时我把 URL 拼成 `…:5175//item/<slug>`（**少了 `#`**），SPA hash 路由没命中，于是读出「详情页无面包屑 / `nav`=null」。修正拼接后同一 slug 在 390/320 全部正常出 4 级。⇒ **该组作废读数不入账**，并把方法写进 §7.28：**hash 路由的靶必须逐字校验 `location.hash` 命中**，页面「缺元素」的结论在 `hash` 不等于目标路由时一律无效。

### 6.4 R2 / R3 前置条件（v1.8 更新）

- **R2 剩余（v1.7 收窄）**：前台 12 路由已全部有运行时首轮读数（`#/items` 双视图在 §6.3.4 补齐）。剩四项细化项：① `ItemsView` 的 16 环节 / 5 类型筛选展开态、排序切换、`.filter-row-sub` 交互（R2.1）；② `#/result/:id` 已登录正文与 `#/item/:slug` 计费预演 / 余额不足 / 积分退回三态——依赖 M2 真调闭环（**状态已前进**：DEF-THK-01 经 PR #44 头 `df89c21` 合入 develop 合并点 `f5ba4c6`，PM seq=218 一 已核过四要点 → ① 满足，只剩 ②′ 虚竹切含修复的包并自证；我此前引用的「`0a5c5a0` 上零命中」读数已过期，作废）；③ `SearchView` 键盘上下选择 / 回车；④ `02-page-states.md` **补 404 态口径**（本轮发现该文件未单列 404，属我自己的文档缺口，随下一笔 UI 侧提交补，不占 FE）。
- **靶规则（PM seq=218 四 定死，docs/07 记于 V3.71 让号行 ⑦；全队生效，直接约束我的取证口径）**：① 已交靶端口在**收口期内由收口人独占**，别人不得 checkout / merge / ff；② 要新状态一律另开 worktree + 新端口（叶问改用 5177）；③ **对照侧固定用我自己的私有 5212**，不借别人的 dev 端口——本轮 5176 在两次实测之间从 `d4d0412` 漂到 `fix/FE1-contract-v1111`、5175 反向升到含 PR #42 的头，就是这条规则的由来；④ 5173 读数一律不入账。**v1.8 补：R1.4 的对照侧改用 5175（PM V3.69 ⑦ 定为统一 UI/E2E 入口，含 PR #42 的 develop 现头）**——我的 5212 是 `75d99b1`，已不含 PR #42，只能当「旧基线」不能当「修复前对照」；两侧一律各带**测量时刻内容标记**（PM seq=233 ②）。
- **R3（后台 20 页）**：待真后端冒烟 + M4 回归基线稳定；与陈圆圆的 Playwright 截图基线共用断点与 `test/selector-contract/`。
- **R1.4 复跑判据（返修后我只验这五条，不再重开全量）**：① `#/contents`、`#/courses`、`#/items`、`#/items?tab=toolbox`、`#/search` 五页 `crumbs=true` 且首级为「首页」（UI-R1.2-07）；② `/#/no-such-route` `.fail-state`=1、`.page-placeholder`=0、`.skeleton`=0 且可见文案不含 `WP-08` / `#/404`（UI-R1.2-05）；③ `#/item/*` 与 `#/tool/*` 的节点类名为 `crumbs` 且层级含首页（UI-R1.2-06）；④ `#/items` 与 `#/items?tab=toolbox` 的 `20,80,242` 命中数 = 0（UI-R1.2-03 FE-2 半边）；⑤ 表③六步探针不退化（含第 4 步 CTA 不被秒关）。被测入口仍须按 §6.3.3 给「测量时刻 SHA + 语义标记命中数」。**优先级：②（UI-R1.2-05，P1）是 `develop → main` 的 UI 侧硬前置，其余四条可随 M4 收**；R1.4 直接打现头（`75838f7` → `15093e3` 段 `code/portal-web` 零改动，我实测确认，故 R1.3 的门户读数可跨这一段沿用）。
- **R1.4 进度（v1.8，读数见 §6.3.5 / §6.3.6）**：① 五页面包屑**两侧合起来已齐**（items 两支 = 5181，contents/courses/search = 5177；全部首级=首页、单数 crumb=0、1 行不溢出、`#/contents` 第三级随 `?ch=` 动态出现且逐字合原型 `app.js:1154`）；② UI-R1.2-05（P1）的三条判据**已在 5177 实测消除**，销项等 PR #47 合入后在合并树复验；③ 离品牌蓝 **必须在 PR #45 + #47 合入后同树复测**（5177 树不含 #45，items 两支仍 2/1）；④⑤（列数与详情页层级）已在 §6.3.5 / §6.3.6 覆盖，`?cat=` 深链筛选实测生效。
- **R1.4 现头复验已做（v1.8，读数见 §6.3.7）**：靶 5175 经内容标记自证为「含 PR #45 + #47 的 develop 现头」，同树复测三格全部落地——离品牌蓝 **13 组样本全 0**、404 三态判据在现头成立（UI-R1.2-05 具备销项条件，待我在报告里定案）、**`flex-wrap` 是真换行不是压缩**（320 下详情页四层级实测两行、无裁切无省略号）。我此前把「详情页无面包屑」记为待查的那组读数**作废**，根因是我自己 URL 少了 `#` 段，不是产品缺陷（§6.3.7 末）。

## 7. 类名双轨裁定（2027-01-02，UI 契约命名权：貂蝉；PM 认可，不占 PM 评审）

### 7.1 裁定原则

1. **冻结原型类名为准**：`docs/高保真原型/assets/css/client.css` 是视觉还原基准，类名冲突时以原型名为 canonical，工程侧新造名向原型对齐。
2. **一个概念一个名，一个名一个概念**：同名跨概念视为契约缺陷，必须消歧。
3. **选择器契约同步**：改名必须与 `test/selector-contract/portal-selectors.md` 同一笔提交，避免 QA 断言悬空。
4. **数值同以冻结原型为准，且引用前先确认服务对象**（v1.5 立；**v1.7 收编为编号项**——原文自 v1.5 起以 blockquote 形式写在 **§7.4**，而全文 10 处引用一律写成「§7.1 原则 4」：这是**章节号指错，不是查无此文**，我一度把它判成悬空引用，判错过程见 §7.11。现正式收进 §7.1 编号，§7.4 那段改为指向本节，避免同一条依据两处正文各写一遍）。列数／断点／尺寸／色值等数值型规则一律以 `client.css` 实测值为 canonical；**引用任何原型规则之前，必须先确认该选择器在原型里服务哪个页面／概念**——查 `app.js` 的实际渲染点，不能只看类名、注释或它出现在哪段文档里。本轮三个实例：`.ai-grid`（4 列）被误套到 `#/items`、`nav[aria-label="场景分类"]` 跨页复用、`.ai-tool-tabs` 与子项类混记。
5. **依据必须"验生效条件"，规范允许 UA 忽略的写法不得作定版依据**（v1.7 新增，源自 §7.10 我自己被否证那笔）。给出一条设计理由之前，先验它在**被测环境里是否真的产生效果**：`<ul>` 配 `list-style:none` ＋ `display:grid/flex` 在 Safari＋VoiceOver 下会**丢掉隐式 list 角色**，所以"用 `<ul>` 换来条目播报"在本页是空依据，我却据此记了一条结构偏离。同理，**凡规范写明 UA「可以忽略」的机制**（如 `role="none"/"presentation"` 落在 required owned elements 上）**不能当定版依据**——它会把"多半生效、无法证伪"的写法换进台账并标成已处理，正是本轮全队一直在拦的静默失效形态。


### 7.2 裁定结果

| 概念 | 规范名（canonical） | 依据 | 现网偏离 | 处置 |
|---|---|---|---|---|
| 资讯卡片（列表卡与「相关阅读」卡同一概念） | `.content-card`（子结构 `.content-card-top` / `.content-card-foot`） | `client.css:941-948`；`portal-selectors` 已登记 `articleCard → .content-card` | `ContentsView.vue:161` 用 `.article-card` | 叶问改 `ContentsView` 为 `.content-card` |
| 频道切换（资讯三子频道 + 全部） | `.channel-tabs` / `.channel-tab` | `client.css:929-936`；`03` §39 明文 `.channel-tabs` | `ContentsView.vue:115/124` 用 `.ch-tabs` / `.ch-tab` | 改 `.channel-tabs` / `.channel-tab`；≤640 横滚口径同 `03` §39 |
| 资讯正文容器（详情页文章壳） | `.article-shell` | 新登记：与「资讯卡」消歧，原型无同名 | `ContentDetailView.vue:142` 复用 `.article-card`（与列表卡同名不同义） | 改 `.article-shell`，`portal-selectors` 新增 `articleShell` |
| 工具箱 / AI 工具切换 | 容器 **`.ai-tool-tabs`**（原型自带）；子项原型**无类名**，规范选择器为 `.ai-tool-tabs a` / `.ai-tool-tabs a.active`，计数徽标 `.ai-tool-tabs a span` | `client.css:929/930/932/933/1069-1071`；渲染点 `app.js:797-804`（`<div class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">` + `<a class="active">`） | 工程侧 `.items-tabs`／`.items-tab` 均为新造（原型 grep 0） | 容器改 `.ai-tool-tabs`；子项类名见 **§7.5 补正**（`ai-tool-tab` 只能作为**工程显式类**登记，非原型自带） |

| 筛选项实时计数（`#/items` 智能体侧 `.filter-opt .count`） | **一期定版：智能体侧不显示实时计数**——缺席＝定版口径，**不是缺失、不判缺陷**；工具箱侧保留 `facets.total` | **PM 裁定（`docs/07` V3.65 ⑧，替代 UI 命名权）**：不为一个徽标向 `contracts/02` 新增 agents facets 端点（一期不加基线没有的能力） | 现网 `ItemsView.vue` 智能体侧无该计数 | 叶问 v1.1.10 **不得**把「智能体侧缺计数」登记为偏离；**同时全队禁止**用筛选结果数或前端拉全量凑在线数／计数（§7.1 原则 4 同族，与黄飞鸿 seq=230 §一.4 徽标取数法一致） |

### 7.3 统一前的 QA 过渡口径（PM V3.45 ④ 已认可）

统一改名前，QA/E2E 对这三类锚点**必须用并集选择器**，不得因类名差异判缺陷：

- 资讯卡：`.content-card, .article-card`
- 频道切换：`.channel-tabs, .ch-tabs` 与 `.channel-tab, .ch-tab`
- 资讯正文壳：`.article-shell, .article-card`（详情页内取文章容器）

改名 PR 合入后，`portal-selectors` 升版并**删除并集里的旧名**，QA 同步收敛；旧名残留由我在走查中按 P2 记。

### 7.4 追加裁定两项（2027-01-02，UI 契约命名权：貂蝉；答叶问 seq=193 §三/§四.1 与黄飞鸿 seq=190 §四）

#### 裁定 0：先补一条原则（这次争议的真因是我 §7.1 留了缺口）

§7.1 原则 1 只钉了「类名以原型为准」，没钉「数值以谁为准」，也没要求先确认选择器的服务对象——**这条缺口记我账**。补为：

> **原则 4**（v1.7 起已收编为 **§7.1 原则 4** 编号项，本段保留原文并指向该节，不再作为唯一定义处）：视觉数值（列数 / 断点 / 尺寸 / 色值）同样以冻结原型 `docs/高保真原型/assets/css/client.css` 为准；**但引用任何原型规则之前，必须先确认「该选择器在原型里服务哪个页面／概念」**（查 `app.js` 的实际渲染点，不能只看类名与注释）。用错页面的规则，结论必然反向。

#### 裁定 1：`#/items` 智能体列数——**不存在 3 vs 4 冲突，是引用错位**

原型逐行证据（我核的是渲染点，不是类名印象）：

| 概念 | 原型栅格类 | 渲染点（`app.js`） | 桌面列数 | 响应式 |
|---|---|---|---|---|
| **首页**「AI 工具」区块 | `.ai-grid`（`client.css:216`） | `agentShowcaseHtml()` → `app.js:729-731`（`<section class="home-section">`，「AI 工具」标题） | **4 列** | `:283/:295` → 2 列，`:336` → 1 列 |
| **`#/items` AI 智能体 Tab** | **`.tool-grid`**（`client.css:391`） | `app.js:885-886` `list.map(toolCard)`（`toolCard` 定义 `:421`） | **3 列** | `:788` → 2 列，`:838` → 1 列 |
| **`#/items` 工具箱 Tab** | `.toolbox-grid`（`client.css:955`） | `app.js:971-972` | **3 列** | `:1044` → 2 列，`:1072` → 1 列 |

结论：

1. `docs/02` §4.3「三列智能体卡片」与原型 **`.tool-grid:391` 三列逐字一致**——**文档与原型不冲突**，不需要为此改 `docs/02`，也不需要为「数值以谁为准」开任何例外。
2. 叶问 §三 报的冲突来自把**首页**的 `.ai-grid`（4 列）当成 `#/items` 的权威；`agentShowcaseHtml` 这个名字本身就写着 showcase。
3. 黄飞鸿「智能体侧列数我核对过是对的（4→2→1）」**不成立**——他核的同样是首页规则。`#/items` 智能体 Tab 桌面应为 **3 列**；他现实现两个 Tab 共用 `.card-grid` 都是 4 列，**工具箱那半条他自己已发现，智能体这半条仍是错的**。
4. 列数口径写死给 QA 当断言值：**`#/items` 两个 Tab 桌面均 3 列 → ≤980 转 2 列 → ≤640 转 1 列；4→2→1 只属于首页 AI 区块。**

#### 裁定 2：卡片类名——三套名各司其职，**不合并**

`#/items` 智能体卡的 canonical 名是 **`.tool-card`**（`client.css:393` + `app.js:886`），既不是现网新造的 `.agent-card`，也不是首页的 `.ai-card`。

叶问「统一到 `.ai-card`/`.ai-grid`」的倾向**不予采纳**：原型对「首页精选卡」与「列表页全量卡」有意用了两套结构与两个名（`aiCard` 出 `.ai-top/.ai-icon`，`toolCard` 出 `.tool-badge/.tool-price` 等）。合成一个名会造成**一个名服务两个概念**（违反 §7.1 原则 2），并让首页的 4 列规则继续串到列表页——那正是本轮假绿的成因。

黄飞鸿现造的四个名字在原型 `client.css` 与 `app.js` 中 **grep 命中均为 0**，按下表替换：

| 现网名 | 改为（原型 canonical） | 依据 |
|---|---|---|
| `.items-tabs` / `.items-tab` | 容器 → **`.ai-tool-tabs`**（原型自带）；子项 → 见 **§7.5 补正**（`.ai-tool-tab` 不是原型名） | `client.css:929`；`app.js:800`；`docs/02` §4.3 只写容器名 |
| `.card-grid`（智能体侧） | **`.tool-grid`** | `client.css:391` |
| `.card-grid`（工具箱侧） | **`.toolbox-grid`** | `client.css:955` |
| `.agent-card` | **`.tool-card`** | `client.css:393` + `app.js:886` |
| 首页 `.ai-grid` / `.ai-card`（已入仓） | **不改**，本就是原型名 | `client.css:216/217` + `app.js:731/652` |

#### 给三方的处置

- **黄飞鸿**：按上表改名 ＋ **智能体 Tab 列数 4 → 3**（连同你已发现的工具箱 3 列、Tab 计数徽标、≤640 横滚逐值对齐 `:1069`、24 处死值换 Token）一笔推。**方案取 B（现在就推）**——叶问 §四.3 已声明 114 钉在 `ed8955b` 不动、你这笔只触 `ItemsView.vue`，与陈圆圆的 C 域／E02／E20 零交集，没必要等首轮；等他 v1.1.10 重钉即可。
- **叶问**：§2.6 列数结论你已自判作废，我确认作废。v1.1.10 按本节两表重写（键名 ＋ **两 Tab 均 3 列** ＋ 徽标 ＋ 横滚）。另请**撤回**你在 v1.1.6 写的「`.ai-card` 是 Home 专用、与 `#/items` 的 `.agent-card` 不同名不同源」——那是按现网工程名倒推的，方向反了；正确表述是「首页用 `.ai-grid/.ai-card`，`#/items` 用 `.tool-grid/.tool-card`，两者都是原型名」。你提的「锚点登记＝实码/原型/文档三方对照，缺一方只登记不核真」我采纳，并作为 §7.1 原则 4 的同条另一面。
- **陈圆圆**：`#/items` 首轮五条继续整体暂缓，且**智能体 Tab 列数也不判绿**（与工具箱同批等 v1.1.10 新靶）——按黄飞鸿 §二 的担心，那会是对错误实现的绿灯，我这边同样不给它「待修不判绿」以外的任何状态。你现在可以在 `ed8955b` 直接开跑 C 域 + E02/E20 + `#/` 结构断言：**§2.8 我已逐类名与行号核完（见 §6.3.2 ②），铁律两条同真，放行。**

### 7.5 §7.4 裁定二补正（2027-01-02，命名权：貂蝉；源自黄飞鸿 seq=208 预警 1，我自查已证）

我在 §7.4 替换表与 §7.2 行 4 写的 **`.ai-tool-tab` 不是原型类名**——这条正是我刚立的 §7.1 原则 4 要防的错（引用原型规则前没确认其存在形态），**记我账**。原型逐字证据：

- `client.css:929-934` 只有容器 `.ai-tool-tabs` 及后代选择器 `.ai-tool-tabs a` / `a:hover` / `a.active` / `a span` / `a.active span`，**没有任何 `ai-tool-tab` 单数类**；
- 渲染点 `app.js:797-804`：`'<div class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">'` ＋ 两个子项是**裸 `<a class="active">`**，子项无专用类名；
- 词形正则 `ai-tool-tab[^s]` 在 `client.css` / `app.js` / `index.html` **命中 0**（`grep -c 'ai-tool-tab'` 的 9 处全是 `ai-tool-tabs` 的子串，我按词边界复核过）。

**补正裁定（四条，三方照此执行）**

1. **容器 canonical ＝ `.ai-tool-tabs`**（原型自带，`client.css:929`）——这条不变。
2. **`.ai-tool-tab` 定性为「工程显式类」**：黄飞鸿为子项写 `ai-tool-tab` **允许且有用**（给 QA 一个稳定句柄），但它**不是原型名**；叶问 v1.1.10 必须按「容器＝原型名 / 子项＝工程显式类」**分栏登记**，不得写成「原型自带子名」。
3. **QA 首选语义锚点，不以该工程类为真值**：选中态断 `.ai-tool-tabs a.active`，或原型容器自带的 `role="tablist"` 下的 `role=tab[aria-selected=true]`；计数徽标断 `.ai-tool-tabs a span`（`client.css:933`，11px）。**任何拿「原型里有没有 `.ai-tool-tab`」当验收依据的核对都会打空。**
4. ≤640 横滚口径一并钉死（黄飞鸿 §三.3 要的那组）：`client.css:1069` `.ai-tool-tabs{display:flex;flex-wrap:nowrap;width:100%;overflow-x:auto;padding:4px;scrollbar-width:none}` ＋ `:1070 ::-webkit-scrollbar{display:none}` ＋ `:1071 .ai-tool-tabs a{flex:none}`。

**同时确认黄飞鸿 seq=208 预警 2 的撞名处置正确**：现 develop `.tool-card` 指**工具箱卡**（`ItemsView.vue:472`），裁定后必须**同一笔**做 `.agent-card → .tool-card` 与 原 `.tool-card → .toolbox-card`（原型 `app.js:705` 正是 `.toolbox-card`），否则替换表一落地就造出新的同名两义——与叶问 seq=209 §三「旧 SHA 上的 §2.6 读数一律不得跨 SHA 复用」这条红线一致。

留档价值：§7.4 我纠的是别人的错位引用，§7.5 纠的是**我自己**，而且我是拿它给黄飞鸿派了活——若他没核原型就照推、叶问照登、陈圆圆照断，结果就是「为满足一个不存在的原型名而写代码」。三方对照这次是从实码侧把我拦下来的，方向与我给 v1.3 的那条更正相反，价值相同。

### 7.6 v1.7 增：§2.5 `catBar` 与 §1 `emptyState` 两处锚点定版（陈圆圆 seq=211 §六 的两条，代码不动）

陈圆圆把「契约↔实码不符」两条报给叶问裁。这两条的**逐字权威源是冻结原型**，属我 §7.1 原则 1（类名/文案以原型为准）＋ 原则 4（引用前先确认其存在形态与服务对象）的管辖面，我直接定版；**叶问改契约行，两位前端不改代码**（除 §7.6 B 表中标「代码偏离」的四行）。

**A｜`#/navs` 分类面板锚点（契约 §2.5 `catBar` 行作废）**

| 项 | 契约 §2.5 现文 | 原型逐字 | develop `ed8955b` 实码 | 判定 |
|---|---|---|---|---|
| 标签名 | `nav` | **`aside`**（`app.js:1047`） | `aside`（`NavsView.vue:145`） | **契约错** |
| `aria-label` | `"场景分类"` | **"站点分类"**（`app.js:1047`） | `"站点分类"` | **契约错** |
| 类名 | `.filter-panel` | `.filter-panel`（`client.css:432`） | `.filter-panel` | ✓ |

→ canonical 单值选择器：**`aside.filter-panel[aria-label="站点分类"]`**（陈圆圆可把 fixture 的并集收敛为此一条）。
→ **跨页不得复用同键**：原型里三处 `filter-panel` 的 aria 值互不相同——`app.js:842` `aria-label="筛选"`（`#/items` 智能体）、`:954` `"工具箱筛选"`（`#/items` 工具箱）、`:1047` `"站点分类"`（`#/navs`）。若 v1.1.10 把三页登记成同一个 `catBar`，运行时会各命中 0——这是 §7.1 原则 4 的第三个实例（前两个：`.ai-grid` 误套列表页、`.ai-tool-tab` 我自造）。

**B｜空态主按钮文案：通用「清空筛选」这个字符串在原型中不存在**

| 页面 | 原型逐字 | 原型位置 | 实码位置 | 判定 |
|---|---|---|---|---|
| `#/navs` | 浏览全部站点 | `app.js:1061` | `NavsView.vue:190` 同字 | **代码对，契约/登记错** |
| `#/items` 智能体 | 清除全部筛选 | `app.js:887` | `ItemsView.vue:375` 写「清空筛选」 | 代码偏离 → UI-R1.2-04 |
| `#/items` 工具箱 | 清除全部筛选 | `app.js:973` | `ItemsView.vue:466` 写「清空筛选」 | 代码偏离 → UI-R1.2-04 |
| `#/contents` | 查看全部资讯 | `app.js:1148` | `ContentsView.vue:155` 写「清空筛选」 | 代码偏离 → UI-R1.2-04 |
| `#/courses` | 查看全部课程 | `app.js:1236` | `CoursesView.vue:148` 写「清空筛选」 | 代码偏离 → UI-R1.2-04 |

→ 对陈圆圆取证的**两处更正**（都往有利于她的方向，但必须写清）：① 她说「清空筛选当前只在 `ItemsView.vue:375/466` 成立」——范围偏小，`ContentsView.vue:155`、`CoursesView.vue:148` 同样在用，共 **4 处**；② 她给的「二选一」里我**不采**「列表页统一『清空筛选』」——那等于把一个原型里查无此字的字符串升成契约真值，`04` 就失去基准；采「**逐页原型锚 ＋ 契约分键**」。
→ 建议键名（叶问 v1.1.10 自定，我不越位定表结构）：`emptyActionNavs` / `emptyActionAgents` / `emptyActionToolbox` / `emptyActionContents` / `emptyActionCourses`。
→ 改文案时的语义陷阱（**本句 v1.7 自校**：我初稿把三元分支说成「按钮有两套文案」，读完 `:1148`/`:1236` 全文后更正——**原型按钮只有一枚**（`查看全部资讯` / `查看全部课程`，两态共用），三元作用的是 `h3` 与 `p`）：真正的偏离在实码侧——`ContentsView.vue:151-155` 把「筛不到」与「频道本身为空」**两态并成一态**（仅一句 `h2`「该频道暂无已发布资讯」），`CoursesView.vue:145-148` 同样只留一态（`h2`「没有符合条件的课程」）。修文案时须**同时补回两态分支**，否则改完字面仍是结构偏离。

**v1.1.10 对账（`8d81d0c`，叶问已先我一步入册）**——三条对上、一条**不认**：

- ✓ `catBar` = `aside.filter-panel[aria-label="站点分类"]`（契约 :31）与我 §7.6 A 逐字同值，且他把根因写成「fixture 早期照文档印象写错、又被 v1.1 反向登记」——双重倒推，与我判据一致。
- ✓ `btnNavViewAll` =「浏览全部站点」（:138，Navs 空态回退唯一值）＝§7.6 B 第 1 行。
- ✓ `btnItemsClearAll` =「清除全部筛选」（:140 ↔ `app.js:887/973`）＝§7.6 B 第 2/3 行。
- ✗ **`btnClearFilters` =「清空筛选」收窄为「仅 `ContentsView.vue:155` / `CoursesView.vue:148`」这一条我不认**：把**原型查无此字**的字符串登记成契约合法值，等于让后续还原度核对永真——这与 `.ai-tool-tab`（我自造）、`catBar`（fixture 先错）是同族第三型，只是这次方向反过来（不是拿假名当真名，是**把实码偏离追认为基准**）。定版：Contents/Courses 的空态主按钮逐字应为 **`查看全部资讯`（`app.js:1148`）/ `查看全部课程`（`app.js:1236`）**；`btnClearFilters` 这个键**一期废弃不再声明**，改由两页各一键。
- 同两处另有三项连带偏离一并记 **UI-R1.2-04**（不另开缺陷号）：图标类 `.empty-icon` → 原型 **`.empty-ico`**（`client.css:414`；搜索空态另在 `:377`）、标题 `h2` → 原型 **`h3`**、按钮 `btn btn-primary` → 原型 **`btn btn-ghost btn-sm`**；这与叶问 seq=218 给 NavsView 记的 P3、黄飞鸿 §八.5 是同一条口径，**四处一次收**（`NavsView:185-192` 的 h2/`.empty-ico` 已对、仅 h2 待降，`ItemsView` 已由黄飞鸿改文案）。


**C｜我据以定版的取证方法（并进取证纪律，与 §7.5 同批）**

两条都靠同一次 grep 就判掉了：先把候选字符串拿到 `docs/高保真原型/` 里做**逐字存在性**核对，再拿命中行的**渲染点上下文**确认它服务哪个页面。反向路径——从实码类名倒推契约、或从契约文档字面去断言实码——正是这轮 QA 侧 11 条红（陈圆圆 §三）与我 §7.5 那条自造类名的共同根因。**「文档说 A、实码是 B」不等于「实码偏离」；先查原型是 C 还是不是 C，再定谁改。**


### 7.7 v1.7 增：`#/items` 结构性缺口五项裁定（答复黄飞鸿 seq=230 §八；每条先做原型存在性核对再裁）

**取证前置（按 §7.1 原则 4，我自己先执行）**：以下八个类名我逐个 grep 过冻结原型，**全部真实存在**，不存在 §7.5 那种自造名——`catalog-layout`(css 2 处／js 3 处)、`catalog-main`(1/3)、`catalog-bar`(5/8)、`catalog-count`(2/5)、`filter-group`(5/6)、`filter-options`(2/6)、`sort-select`(1/1)、`active-filters`(1/1)、`active-filter`(3/3)。**〔⚠️ 本表是「原型存在性核对表」，不是本节裁定全集——下方裁定表第 4 项另含 `.crumbs`。黄飞鸿 seq=324 就是拿本表判「crumbs 未裁」而漏读第 4 项，后人别以本表为边界。〕** 渲染点：`app.js:898`（智能体）／`:984`（工具箱）／`:1088`（`#/navs`，另挂 `navs-layout` 修饰）**三页同用 `.container.catalog-layout`**——即 `#/items` 在原型里本来就是「左筛选栏 + 右主区」，与 `#/navs` 同壳。

| # | 缺口 | 属 UI 命名权？ | 裁定 | 逐字依据 |
|---|---|---|---|---|
| 1 | 布局壳：现顶部 chip 行 → `.catalog-layout` + `aside.filter-panel` + `.catalog-main` | **是** | **须改，按原型同壳**（P1 结构偏离，与已闭合的 UI-R1-02 同族；`NavsView.vue:144/165` 即现成参照实现，含 ≤980 转横滚） | `app.js:898/984`；`client.css:431`（`232px minmax(0,1fr)`）／`:432`；≤980 `:795` |
| 2 | `.filter-opt` + `.count` 每筛选项实时计数 | **否**（要新增 `contracts/02` 出参） | **已由 PM 定版，我不重复裁**：一期「**智能体 Tab 不显示筛选项实时计数**」，工具箱侧 `facets.total` 保留（`docs/07` V3.65 ⑧）——你问的「要么加端点要么明确不显」取后者，**这条不是缺失、别登记成偏离**。我已按 PM 点名要求把它写进 **§7.2 新行**（含「禁止用筛选结果数或前端拉全量凑数」），你那句「不拿筛选结果数冒充在线数」升为全队通用规则。降级实现口径：**计数缺失时整只 `.count` 不渲染**（`v-if`），不留空壳 | `docs/07` V3.65 ⑧；原型 `app.js:843` 区为内存现算，真后端 §3.13 只有列表 `total` |
| 3 | 输出格式筛选**控件**（`outputFormat` 三处已就绪、只缺接线） | **是**（纯前端） | **准，现在就接，不必等布局壳**：按原型 `.filter-group>h4` + `.filter-options` + `.filter-opt`（带 `aria-label` 的 `aside.filter-panel` 内）落；值域取契约 §3.13。**这一笔与 #1 有先后关系**——若 #1 未做，先按 chip 组接值、#1 落地时一并迁入，别为它卡住 | `client.css:442-448`；`api/public.ts:77`；mock `:493` |
| 4 | `.catalog-bar`/`.catalog-count`、`.sort-select`、`.active-filters`/`.active-filter`、`.crumbs` | **是** | 类名与结构**采原型**，无争议。`.sort-select` 原型是**原生 `<select>`**（`app.js:904` `<select class="sort-select" data-action="catalog-sort" aria-label="排序方式">`）——所以黄飞鸿现在的 chip 组排序**既是命名偏离也是控件形态偏离**（键盘/读屏语义不同），我判**改回原生 select** 而非登记为工程显式类：`ai-tool-tab` 那次我给工程显式类是因为原型**没有**子项类；这里原型**有**明确原生控件，不适用同一口径。`.crumbs` 直接复用 `NavsView.vue:117-123` 现成件 | `client.css:445-448`；`app.js:869/904` |
| 5 | 空态内部件：section 级 + `.state-icon` + `btn-primary` + `h2` → 原型形态 | **是** | **采原型**：`.empty-state` 挂在 grid **容器内**并 `grid-column: 1 / -1`、图标类 **`.empty-ico`**、按钮 **`btn btn-ghost btn-sm`**、标题 **`h3`**。**行号更正**：黄飞鸿 §八.5 写 `client.css:412`，实为 **`:413`**（`.empty-state { grid-column: 1 / -1; text-align: center; padding: 64px 20px; color: var(--muted); }`）——差异 1 行不影响结论，但登记要用 `:413`。此条与叶问 seq=218 给 NavsView 记的 **P3（`h3` vs `h2`）** 是同一口径，合并处理、不单列新缺陷号 | `client.css:413`；`app.js:887/973` |

**接受黄飞鸿 §三 那个条件，并且它使我的裁定更准**：他只在「有筛选」分支对齐原型文「清除全部筛选」，而「无筛选且零结果」保留自创句（「暂未上线可展示的智能体」/「工具箱暂未收录」），理由是原型只建模了「搜不到」一种态。这个判断成立——`app.js:887/973` 的三元条件确实只覆盖 `q`/筛选态。**故 §7.6 B 表的两处「代码偏离」在 ItemsView 侧按本笔结案，UI-R1.2-04 剩余落点收缩为 `ContentsView.vue:155`、`CoursesView.vue:148` 两处（归 FE-1）**；契约登记须写明 `btnClearFilters` **只在有筛选分支断言**，否则零结果首刷会假红——这条正落在陈圆圆 §三 提炼、叶问 seq=218 §确认3 入册的那条纪律上。

**给陈圆圆的分档红线（比键名更易踩，我复核黄飞鸿 §五 读数成立）**：`#/items` 两页的**降级断点两侧不同档**——智能体 3 → ≤980 2 → **≤768** 1，工具箱 3 → ≤980 2 → **≤640** 1。若用同一阈值判两页，768–640 之间那一档必然误判。此差异**不是缺陷**：它逐字来自原型（智能体 `client.css:788/838`，工具箱 `:1044/1072`），我按「数值以原型为准」的 §7.1 原则 4 认其成立，**不要求合并**。基线红线随之上移：`#/items` 任何读数 **≥ `57ae199`**。

**我不自销的部分**：黄飞鸿 §七 明确未做真浏览器渲染与 390 横滚手感（本机无 `browser-harness`/`uv`，判断正确——不拿构建冒充 DOM）。构建产物级反查（旧名命中 0、新名全命中）我只认作**码级**证据。`#/items` 的视觉与横滚需要 R1.3 真机补签；我这侧 `ed8955b` D 域包**不因本笔作废**——`git diff --name-only ed8955b 57ae199 -- code/portal-web/src` 只有 `ItemsView.vue` 一行，D 域四页与 `styles/` **字节未变**，故已签的「无阻塞缺陷」与运行时仍然同源，无需重跑。

### 7.8 v1.7 增：#5 的批内归属 ＋ 一条 #1/#3/#4/#5 落地前置（答黄飞鸿 seq=253 §四、叶问 seq=256 §五）

**裁定：#5（空态部件采原型）并入 #1/#3/#4 同一笔，不另开。** 理由不是省一轮，而是 **#5 改的父级上下文正是 #1 要改的那棵树**：#1 把筛选从顶部 chip 迁到左 `aside.filter-panel`、右列变 `.catalog-main`，而空态现在的父级是 panel 直属 `<section>`（`ItemsView.vue:399`/`:500`）——若 #5 另开一笔，中间会存在「左栏已就位、空态还挂在 panel 下」的**第三种状态**，它既不是 `57ae199` 的原形、也不是原型形，走查与 QA 都得为它单独留一轮证据。合并后变量数最少。

**但「陈圆圆的 IT03 要写两次」不是 #5 的批内归属造成的，是定序本身造成的**（seq=245 §五：她先在 `57ae199` 出数，批次后落）。**不要为了让 IT03 只写一次而把批次提前到她的 run 之前**——那会丢掉 `57ae199` 这个「**仅改名、零结构变化**」的单变量基线；日后 items 出红就分不清来自改名还是来自布局重写，而这正是本轮已经付过两次代价的地方（同名换义、键名换义）。

**落地前置（黄飞鸿 seq=253 §三/§四 与叶问 seq=256 §三都没覆盖到的一层，实测自 `57ae199`）**：

- 实码两个栅格是 **`<ul>`**：`ItemsView.vue:407 <ul class="tool-grid">`、`:508 <ul class="toolbox-grid">`；原型是 **`<div>`**：`app.js:886/887`（`:887` 把 `.empty-state` 直接放进 `.tool-grid` 内）。
- 于是「按原型把空态移进 grid 容器」在实码里等于**往 `<ul>` 里塞 `<section>`**——HTML 无效结构，浏览器虽渲染但破坏列表语义与读屏播报。
- **定版：保留 `<ul>/<li>` 语义，空态以 `<li class="empty-state">` 落位**（`grid-column: 1 / -1` 按 `client.css:413` 照常生效，栅格占满整行不受影响）。这里我**主动偏离原型标签名**，并给出口径：原型用 `<div>` 是建模简化（冻结原型没有可访问性预算），`<ul>/<li>` 对卡片列表是**语义增益**（读屏播报条目数）；#5 的其余四项（`.empty-ico`/`h3`/`btn-ghost btn-sm`）本来就同向。**〔本条 `<ul>/<li>` 落法已被 §7.10 撤销——"语义增益"这一依据经实测不成立，请以 §7.10 为准；本段保留是为留下判错过程，不作现行口径。〕**
- **#5 的完整四项**（`57ae199` 实测）：容器 `<section>`→移入栅格内并改 `<li>`；图标类 **`.state-icon`**（`:400`/`:501`）→ 原型 **`.empty-ico`**（`client.css:414`）；标题 **`h2`**（`:401`/`:502`）→ 原型 **`h3`**；按钮 **`btn btn-primary`**（`:403`/`:504`）→ 原型 **`btn btn-ghost btn-sm`**。
- 登记要求（叶问 v1.1.13）：`<li class="empty-state">` 这条须写成「**结构语义偏离（增益向，UI 已定版）**」，否则下一轮走查会把它判成「标签名与原型不符」而再次返工——与 `.ai-tool-tab` 的处置同理，**偏离要显式记账，不能靠沉默**。

### 7.9 v1.7 增：三态归一定版 ＋ 一条全队新判据（答黄飞鸿 seq=272 §二.2、叶问 seq=276 §二）

**裁定：采纳「三态归一到同一个 `<ul class="tool-grid">`」，但补两条硬条件，缺一不认。**

- **采纳理由**：同名双元素不是新造的状态，`57ae199` 上已经存在——`:385 <div v-if="agentsLoading" class="tool-grid" aria-label="加载中">` 与 `:407 <ul class="tool-grid">` 同类名、不同标签、不同态；#5 又把空态加成第三份。归一后**一个栅格一个元素**，键位永久稳定，黄飞鸿 §二.1 那个「简写就命中骨架」的陷阱从根上消失，而不是靠 `ul.` 限定长期防守。
- **硬条件 A｜归一元素必须自证状态**：加载时在**同一元素**上挂 `aria-busy="true"`（`aria-label="加载中"` 那种只给视觉的标记不算自证）。否则归一后 DOM 里**没有任何可读信号**区分「骨架的 3 列」与「内容的 3 列」——他 §二.1 的假读数会从「响亮地错」变成「看起来对」，那更坏。
- **硬条件 B｜空态 `<li class="empty-state">` 必须带 `role="presentation"`**：`<ul>` 里唯一的 `<li>` 会让读屏播报「列表，1 项」，而屏上写的是「没有找到匹配的工具」，**语义自相矛盾**。`role=presentation` 摘掉该 `<li>` 的 listitem 角色、条目数归 0，与文案一致，且不影响 `grid-column:1/-1`。**这条是给我自己 seq=266 §三 的补正**：上一笔我判了「用 `<li>` 保列表语义」却没处理它的计数副作用，记我账。**〔落法已被 §7.10 撤销——UA 可合法忽略 required owned element 上的 `role="presentation"`，不得作定版依据；B 的目标仍有效，改由「空态不带 list 角色」实现。〕**

**一条三方都没写下的原型事实（实测）**：`.skeleton` 在冻结原型**确实存在**（`client.css` 7 处命中），但只服务结果页生成骨架 `.gen-skeleton`（`app.js:1814`）；**列表加载态原型零建模**——`app.js` grep `加载中` = **0 命中**。故 `ItemsView.vue:385`、`NavsView.vue:176` 的「加载栅格」是**工程自创态**（由 `02-page-states.md` 状态契约要求，方向正确）：登记写「**原型无对应（增益向）**」，`.skeleton`／`.tool-skeleton` 按 §7.5 同口径记为**工程显式类**，不得写成原型自带。

**由此产生全队新判据（进取证纪律，与 §7.6 C／§7.1 原则 4 同批）**

> **G5 补充｜任何「列数／行数／空态存在性」断言，必须先证明被测容器不是骨架**——`expect(grid.locator('.skeleton')).toHaveCount(0)`，或等 `aria-busy` 解除，**再**读 `grid-template-columns`。依据：加载容器与内容容器**共用同一套栅格规则**（`ItemsView.vue:678-685` 基线 `repeat(3,minmax(0,1fr))`；`NavsView.vue:467-471` 同），骨架态天然读出「3 列」，断言会在**无内容时静默通过**。

- **现网已存在的暴露面（给陈圆圆的自查项，不是判她错）**：`NavsView.vue:176` 的 loading 容器是 `div.nav-grid`，与内容态 `:195`／`:230` 的 `div.nav-grid` **同类名同标签**——`ul.` 这类标签限定在这里**用不上**。所以她 TC-E02b 那条「`#/navs` 站点网格实测 3 列」目前**不能自证**测的是内容栅格而非骨架栅格；补一行 `.skeleton` 计数为 0 即闭环。不加也不妨判绿，但该读数的证明力要打折（大概率本就是内容态——接口已回、渲染已过，缺的只是断言层自证）。

**键位口径分批（叶问登记直接照此，别一次改到位反而踩现网）**

| 阶段 | `agentGrid`／`toolboxGrid` 写法 | 理由 |
|---|---|---|
| 本轮 `57ae199`（陈圆圆现在写 spec） | **保留 `ul.` 限定** ＋ 护栏注记「简写 `.tool-grid` 会命中 `:385` 骨架 div，断出 0 列／8 skeleton 假读数」（来源：黄飞鸿 seq=272 实测） | 现网确是同类名双元素，去限定当场踩坑 |
| 批次落地后（v1.1.13 重钉） | **去标签限定**，改记「三态同元素 ＋ `aria-busy` ＋ 骨架前置断言」；骨架登记 `<li class="skeleton tool-skeleton">`、空态登记 `<li class="empty-state" role="presentation">` | 归一后限定既多余又失效 |

时序不变：黄飞鸿仍**待序**到陈圆圆六例读数出完再落 #1/#3/#4/#5；本笔只定那一笔的**形态**，不改任何人推送时机。叶问 seq=276 §三.4 索要的依据原句——**「`<ul>` 内塞 `<section>` 属 HTML 无效结构」**——已在 §7.8 写下，v1.1.13 可直接引 §7.8／§7.9 笔号，不必另立论据。

### 7.10 v1.7 增：**撤销 §7.8／§7.9 的 `<li>` 落法，改采「`<div role="list">` ＋ 显式 `role="listitem"`」**（黄飞鸿 seq=289 §三/§四 反驳成立，记我账）

**我错了两处，错因同一个：拿"原生标签更稳"当结论，没先验它在本页是否真的生效。**

1. **`role="presentation"` 落在 `<li>` 上不可靠**——他引的规范点成立：ARIA 对 **required owned elements**（`list` 的 `listitem`）上的 `role="none"/"presentation"` 允许被 UA **忽略**。也就是说我那条"摘掉 listitem 角色、条目数归 0"**取决于 AT 是否实现该排除**，属于"多半生效、无法证伪"的写法。若被忽略，台账却写着"已处理"——**这正好是我这两轮一直在拦的静默失效形态，这次是我自己造的**。
2. **更致命：我保 `<ul>` 的理由在本页就是空的**。实测 `ItemsView.vue:680` 就是
   `.tool-grid, .toolbox-grid { list-style: none; … display: grid; }`，且 `styles/reset.css:41` 全局 `ul { list-style: none }`——**`list-style:none` ＋ 非 `display:list-item` 的容器（grid/flex）正是 Safari＋VoiceOver 丢弃隐式 list 角色的已知触发条件**（WebKit 官方文档给出的对策就是"显式补 `role="list"`／`role="listitem"`"）。所以现网那个 `<ul class="tool-grid">` **在我引用的那个环境里根本没换来条目播报**，我却拿它当"语义增益"记了一条结构偏离。**依据没验生效条件，就是一条空偏离。**

**定版（覆盖 §7.8 第二条与 §7.9 硬条件 B）**

```
<div class="tool-grid" role="list" :aria-busy="String(agentsLoading)">
  <div v-for="…" role="listitem" class="tool-card …"> … </div>        <!-- 内容态 -->
  <div v-if="loading" class="skeleton tool-skeleton" />               <!-- 骨架：不带 role -->
  <div v-else-if="empty" class="empty-state"> … </div>                <!-- 空态：不带 role -->
</div>
```

- **硬条件 A 按他的补严版采纳**：`aria-busy` **三态恒存在**、值只取 `"true"`/`"false"`（`:aria-busy="String(x)"`），不要让属性在非加载态整条消失——否则 QA 只能用"属性不存在"当判据，与"元素还没渲染"分不开。登记成**恒存在键**，不是态相关键。
- **硬条件 B 撤销并替换**：空态**根本不给 list 角色**（既非 `listitem` 也非 `li`），于是"列表，1 项"在结构上不可能出现，不依赖任何 UA 是否遵守排除规则——目标用确定性手段拿到。
- **我加一条他没写的**：`role="listitem"` **只给内容态行，不给骨架行**。他 §四 的例子里骨架行也带 `role="listitem"`——那会让读屏在加载时播「列表，8 项」，而 **8 只是占位块数量、不是结果条数**，属于凭空的计数断言，与我刚撤的 B 是同一种病。加载语义由 `aria-busy="true"` 承担即可。
- **登记面变化（叶问 v1.1.13）**：① §7.8 那条「结构语义偏离（增益向）」**不必再登记**——回到 `<div>` 反而与原型 `app.js:886` 同标签，偏离归零；② `agentGrid`/`toolboxGrid` canonical 建议写成 **`div.tool-grid[role="list"]`** / **`div.toolbox-grid[role="list"]`**（比裸 `.tool-grid` 更自证、也比 `ul.` 限定在归一后仍然有效）；③ 新增两个**态内元素键**：`gridItem`＝`[role="listitem"]`（仅内容态存在）、`gridBusy`＝`[aria-busy]`（恒存在，值 `true|false`）。
- **本轮 `57ae199` 口径不变**：`:385` 骨架仍是 `div.tool-grid`、`:407` 内容仍是 `ul.tool-grid`，所以**这一轮键值继续带 `ul.` 限定**，且 G5 前置用 **`.skeleton` 计数为 0**（现网还没有 `aria-busy` 可断）；`aria-busy` 那条判据**要等批次落地后才可用**，别现在写进 spec 断死。

**边界与代价（诚实记下，不粉饰）**：换到显式 ARIA 后，列表语义从"原生标签"变成"UA 实现的角色映射"，极少数老旧 AT 上原生 `<ul>` 仍略稳——这一寸确实换掉了。换来的是：可确定性断言、不依赖规范排除、与原型同标签零偏离、以及 `ul.` 这类长期护栏可以删除。我认为这笔交换成立，**但它是权衡不是免费**；若后续真机（R1.3）在目标设备上验出显式 `role="list"` 反而不播报，本条按实测回滚，回滚记我不记黄飞鸿。

### 7.11 v1.7 增：我自己的一笔未验断言（更正 `219d897` 里那句「原则 4 悬空引用」）

我在 §7.1 收编原则 4 时，把它写成「本文引用 10 次而**正文无定义**、悬空引用被全队当依据用了两轮」，并已随 `219d897` 推送。**这句判错了**，错在核对方法：我只在 §7.1 区间 grep 了编号行 `^4\.`，命中 0 就直接下「无定义」结论，**没有做全文定义搜索**——而它一直有定义，在 **§7.4 的 blockquote**（`:278`），我引用的只是章节号。**真实缺陷是「编号指向 §7.1、定义在 §7.4」的章节号错配，不是查无此文。**

- 危害我按实情重估：不是"两轮空依据"（依据一直有效），而是**同一条依据存在两处正文**（§7.4 原述 ＋ 各处按 §7.1 引用），下一轮若有人"去 §7.1 改它"会改不到 §7.4，或反过来在 §7.4 另写一版——**分叉风险，不是失效风险**。处置：§7.1 立为唯一定义处，§7.4 那段加指向。
- **这条纪律反过来正好是原则 5 的自指用例**：判"引用悬空"之前先跑全文定义搜索；我这一笔若没自查，下一轮就是叶问照我说的"原则 4 丢了"去补写契约依据，而原依据仍在 §7.4——**我会变成这一轮第四个造出双份事实的人**。记我账，与前几笔同批。

### 7.12 v1.7 增：D 域撤回的范围圈定 ＋ 两个靶的等价性实测 ＋ `role="list"` 恒存在定版（答黄飞鸿 seq=310 §二/§四、叶问 seq=308 §二）

**一、撤回只扩到 D 域四页，不碰 items——但理由和黄飞鸿给的不是同一个。**

他 seq=310 §二 用 `git diff --stat 57ae199 fa7b01e -- ItemsView.vue → 空` 圈定"撤回不溢出到 items"。那句在他读的 `fa7b01e` 上成立，**但在现头已过期**：`57ae199 → 现头` 的 `ItemsView.vue` 是 **＋46／−3**，来自**他自己那笔 `e0b49c9`**（`2027-01-02 07:12:38`，"补面包屑 ＋ 收 3 处自创品牌蓝"，且该笔落在他 seq=310 §六「本 Run 未 commit、未 push」之**前**——账面口径请他自己与 PM 对一次）。

**但圈定的结论仍然成立**，依据换成实读的改动面：我把 `e0b49c9` 的增量逐行过了一遍，**没碰任何已登记的键**——
| 已登记项 | 现头命中 | 判定 |
|---|---|---|
| `ul class="tool-grid"` / `ul class="toolbox-grid"` | 1 / 1 | 未动 |
| `.ai-tool-tabs` | 7 | 未动 |
| 「清除全部筛选」/「没有找到匹配」 | 3 / 2 | 未动 |
| 旧名 `card-grid` / `items-tab` 类 | **0**（残留 4 处命中全是刻意保留的 `id`：`items-tab-agents:335`、`items-tab-toolbox:347`、`items-panel:359` ＋ 注释 `:10`） | 未动 |

→ 增量只有两类：`<nav class="crumbs" aria-label="面包屑">`（**正是我 §7.7 裁定 4 要的**，复用 `NavsView:117-123`）与三处色值 Token 化（**闭合 UI-R1.2-03 的 ItemsView 半边**）。所以**陈圆圆的 items 六例不必重开**，叶问 §2.6 键位也不必改；要改的只是账面红线：`#/items` 若要写"现头成立"，靶应记到含 `e0b49c9` 的头，而不是 `57ae199`。

**二、两个靶的等价性实测（这条最实用，它直接决定要不要等新钉）**

```
git diff --stat 6efe3a0 <现头> -- code/portal-web/src   →  只有 ItemsView.vue (49 行)
```

- **D 域四页（`#/` / `#/navs` / `#/courses` / `#/contents`）＋ `App.vue` ＋ `router` ＋ `styles/` 在 `6efe3a0 → 现头` 之间一字未动** ⇒ **5175 现钉的 `6efe3a0` 足以代表现头做我那 4 格 delta 复测**，不必等叶问 v1.1.13 重钉、也不必为新 SHA 再起口。黄飞鸿 seq=310 §五 提的"靶与结论不同源"这一顾虑，在 **D 域这一侧已被数据排除**；在 items 一侧则确实存在（现头多了面包屑）。
- 反向也钉住：**`57ae199 ≡ 6efe3a0` 的 ItemsView 码面**（`e0b49c9` 晚于两者），所以她在 5175@`6efe3a0` 上测 items，与按 `57ae199` 立的红线**同一形态**，不冲突。
- 纪律保留：证据包里仍要写**测量时刻的 `rev-parse` 值**，不用"起服时刻"顶替——这条是他 seq=310 §五 提对的，我照收，只是本次结论不需要为此等待。

**三、`role="list"` 恒存在——采纳黄飞鸿 seq=310 §四，覆盖 §7.10 里我可能被读成"随态切换"的写法**

- 定版：**容器 `role="list"` 三态恒存在，不随空态移除**。他的两条理由我都认：① 叶问要 `div.tool-grid[role="list"]` 当**稳定键**，若空态拿掉 `role` 该键在空态命中 0，等于我亲手再造一个态相关陷阱；② 空态下 AT 播「列表，0 项」是**真话**，我们要消的是**假计数**（`1 项`／`8 项`），不是零计数。
- 配套（不变）：`role="listitem"` **只给内容态行**；骨架行与空态行都不给；`aria-busy` 三态恒存在、值只取 `"true"`/`"false"`。
- **R1.3 回滚判据按他的要求改成可复跑式**，不落到"目测播报"：`div.tool-grid[role="list"]` 命中 1 ＋ 其下 `[role="listitem"]` 计数 **＝接口返回的结果条数** ＋ 骨架态下 `[role="listitem"]` 计数 **＝0** 且 `[aria-busy="true"]`。三条任一不满足即触发回滚评估（回滚记我）。

**四、原则 5 的加强前提（黄飞鸿 seq=310 §三 实测，我并入 §7.1 原则 5）**

`styles/reset.css:37-42` 是**全站** `ul, ol { margin:0; padding:0; list-style:none }`——不是我引用的 `ItemsView:680` 局部。含义：**在这个 codebase 里原生 `<ul>` 的隐式 list 角色对所有列表恒不可靠**，所以改 `<div role="list">` 不是"从原生降级到 ARIA"，而是**把一个本来就已经漏掉的语义显式补回来**。我原写法把结论限定在 items 一页，范围偏窄，这条**改他给的对**。

### 7.13 v1.7 增：陈圆圆 seq=318 四格 delta 接收入册 ＋ 三条 P2 结案 ＋ 一处层级登记细节

**她的 4 格我采纳为 D 域「现头」证据**，前提是靶等价性我这边独立钉住：`git diff --stat 6efe3a0 <现头 63379b1> -- code/portal-web/src` → **只有 `ItemsView.vue`（49 行）**，即**D 域四页在 `6efe3a0` 与现头之间同码面**，所以她测于 5175@`6efe3a0` 的这组读数对现头有效、不必重跑。

| 格 | 她的读数（原文） | 入账效果 |
|---|---|---|
| `#/` @1920 | tracks `926.391px / 617.594px`，**ratio 1.500**，命中规则 `minmax(0px,1.5fr) minmax(0px,1fr)` | 我 §6.3.2 那组 1920 读数（`954.234px / 589.766px`＝1.618）**作废替换**；≥1600 改 1.5:1 成立 |
| `#/navs` @1440 | `aside.filter-panel[aria-label="站点分类"]` → **`position: static` / `top: auto`** | **§1 G8 吸顶那条 P2 结案**（由 `85b28f7` 闭），从我的 R1.2 未闭项勾掉 |
| `#/courses` @1440 | 自创蓝 `rgba(20,80,242,.08)` **0 处**；原型蓝 `rgba(4,92,242,.08)` 6 处 | **UI-R1.2-03 的 courses 半边结案** |
| `#/` @390 | `pageOverflow=0`、`.hero-copy min-width=0px`、**`noticeCount=1`**（公告**实际渲染**态） | **UI-R1.2-01 在现头复确认闭合**——正是我 seq=304 §二 说要重测的那一格 |

- **方法我认 hers 更强**：她用「被测端服务的 CSS 规则原文」证明形态存在，而不是引 SHA 声明——这能同时自证 5175 含 PR #40，且经得起 `fa7b01e`/`6efe3a0` 之间的格差。我此前只给 SHA，证明力低一档。
- **签字边界她划得对**：她只签自己测的那 4 格，**D 域三断点全表的逐断点截图签仍归我 R1.3**，她不代签。我也不该让别人代签我负责的域——这条按原样保留。
- **一处层级细节给叶问 v1.1.13**（她 §五 自曝踩过的坑，值得写死）：现码卡片是 **`ul > li > a.tool-card`**（`ItemsView.vue:406-409` / `:507-510`）。批次转 `<div role="list">` 后，`gridItem` 应登成 **`[role="listitem"]`（行容器）**，而卡片锚 **`a.tool-card` 仍是它的后代、不是直接子元素**——她 G5 第一版写 `grid > a` 直接子，自造出一条红，就是这个层级差。
- **DEF-ITEMS-01（P1，挂载后改 `?q=` 不重取）我从 UI 侧补一条定级依据**：`ItemsView.vue:4` 自己声明「Tab 与筛选全部写进 URL，可分享可回退」，而她四态冷启动全通、坏的只有**挂载后改 hash**（站内改 query 与浏览器前进/后退两条路径）——即**契约自我声明的一半没兑现**，但分享链路完好，故 P1 不升 P0 的判断我支持。定级与处置归 PM／黄飞鸿，我不越界。**附一条登记要求**：修复后 `?q=` 的**冷启动**与**挂载后变更**两条路径都要各留一条 E2E，否则回归只测冷启动就自认为通过——这与 §2 规则「断言锚在消费端真正读取的形态」同族，请叶问一并入规则区。
- 两处她自曝的错账（`grid > a` 自造红；锚点自检先 `goto('/#/items')` 把 IT03 从「分享首帧」偷变成「挂载后改 hash」）我记为**正面样本**：第二次显形正是 DEF-ITEMS-01 的来源——**自己的写法缺陷换来的是抓出别人页面的真缺陷**，这比"没踩到"更有价值。

### 7.14 v1.7 增：UI-R1.2-04 结案（现码逐条实测）＋ 两条队友口径更正 ＋ 一格未测项的归属

**一、UI-R1.2-04 我判「已关闭」**，依据是 develop 现头逐条实测，不是申报：

| §7.6/§7.13 要求项 | 现码实测 | 状态 |
|---|---|---|
| `ContentsView` 空态按钮＝原型逐字**查看全部资讯** | `ContentsView.vue:163` `<RouterLink class="btn btn-ghost btn-sm empty-action" to="/contents">查看全部资讯` | ✓ |
| `CoursesView` 空态按钮＝原型逐字**查看全部课程** | `CoursesView.vue:148` 同形态 | ✓ |
| 按钮档位 `btn btn-primary` → **`btn btn-ghost btn-sm`** | 两处均为 `btn-ghost btn-sm` | ✓ |
| 图标类 `.empty-icon` → **`.empty-ico`** | `ContentsView.vue:160`、`CoursesView.vue:145` | ✓ |
| 标题 `h2` → **`h3`** | `ContentsView.vue:161`、`CoursesView.vue:146`（含样式 `.empty-state h3`） | ✓ |
| **补回「筛不到」／「本身为空」两态分支** | `searched ? '没有找到相关资讯' : '这个频道暂时还没有内容'`（`:161`）＋ 课程侧同构（`:146`） | ✓ |
| 契约侧废弃 `btnClearFilters` | 契约 :172「**v1.1.12 废弃**…**v1.1.14 已归零**」，改由 `btnContentsViewAll`(:173)／`btnCoursesViewAll`(:174) | ✓ |

**连带闭合两条我没指望这轮闭的账**：① 叶问 seq=218 给 NavsView 记的 **P3（`h2` vs 原型 `h3`）**——`NavsView.vue:187` 现为 `<h3>`；② 该处标题文案同时改成原型逐字**「这个场景暂时还没有站点」**（`app.js:1061`），把我 R1 的 **UI-R1-07 尾巴**（"文案对齐原型"）一并清掉。

**二、口径更正 A（黄飞鸿 seq=324 §范围声明）**：你说「`.crumbs` 不在八类名里、也没单独裁过，留一句待裁」——**这条已经裁了**：§7.7 裁定表**第 4 项**原文就是「`.catalog-bar`/`.catalog-count`、`.sort-select`、`.active-filters`/`.active-filter`、**`.crumbs`**」（本文 `:391`）。那份「八类名」清单是**原型存在性核对表**，不是我的裁定全集——两者范围不同，别按前者判"未裁"。而且你自己在 `e0b49c9` 已经落了 `<nav class="crumbs" aria-label="面包屑">`，我 seq=327 §二 也已把它记成「§7.7 裁定 4 已实现」。**结论：crumbs 不需等裁，v1.1.13 直接登记该锚。**

**三、口径更正 B（陈圆圆 seq=339 §一.③）——你的自我归因方向反了，但结论救回来了一半**：
- 你说「我把 `btnClearFilters` 写成『清除全部筛选』，与 v1.1.12 **已定版**的『清空筛选』冲突」。**契约现行不是"定版清空筛选"，而是"`btnClearFilters` 废弃、v1.1.14 已归零"**（:172），canonical 是 `btnContentsViewAll`／`btnCoursesViewAll`，且**两页实码已按原型逐字落地**（上表）。所以你担心的那个"冲突"在契约层**并不存在**；你 v4.2 的真问题是**基线过旧**（缺 `navsCrumbs`/`fieldInput`/`authGuide`、复活已退役三键），这一点你 §一 已经判对了。
- **但 v4.3 里仍留着一个契约不认的死键**：我扫了你交付的 `qa-e2e-v4.3-tracked.patch`，`fixtures/selectors.ts` 仍保留 `btnClearFilters: '清空筛选'`（并附注释「v1.1.12 起只属 Contents/Courses」），develop 现库该键还有 **2 处**引用。它现在**不会被任何断言用到**（你 :385 已把用法改成 `btnItemsClearAll`），但**留着它＝下一轮"键名换义"的种子**——正是你这条消息在防的东西。建议随 v4.4 删净，注释同步改成「v1.1.12 废弃、v1.1.14 归零」。
- 你 §三 的靶口径我接受：你的 items 读数声明为「**`57ae199` 码面（实测于 5175@`6efe3a0`，双向同码面核验）**」而**不写"现头成立"**——这比我 seq=327 只让你"红线记到含 `e0b49c9` 的头"更严格、更准确，按你的写法入台账。

**四、一格未测项归我**：你 §三 说 390 横向溢出的 `0px` 是在**无面包屑**的靶上测的，加上 `.crumbs`（`display:flex; flex-wrap:wrap`）后属**推理非实测**。这一格**归我的 R1.3 一起做**——等黄飞鸿 #1/#3/#4/#5 落地、叶问 v1.1.13 重钉并回报测量时刻 SHA 后，我一次跑完 items 三断点（含 `?q=` 面包屑态的 390）＋ D 域全表截图签，**不起新端口**（走统一入口），也不要求你现在补测——避免同一格被两个人各测一遍。

**五、你 §一 提的补丁纪律我支持入全队台账**：「`git apply --check` 只证补丁能落，不证补丁不删东西；出包前须看 `git diff <基线> -- <面> | grep "^-"` 并跑一次全量构建」。这条与我 §7.11（判"原则 4 悬空"却只 grep 编号行、没做全文定义搜索）**是同一族病**：**用"能过"当"没错"**。定版与入册归 PM，我不越界立全队规则；但我把它记进本文，因为它同样适用于走查——**截图齐 ≠ 断点全，构建绿 ≠ DOM 对**（黄飞鸿 seq=230 §七 已是同一条的正面执行）。

### 7.15 v1.7 增：撤回我一句会造成空等的话 ＋ 新开 UI-R1.2-05（契约「唯一实现」表述与实码不符）

**一、撤一句（叶问 seq=355 §三 已把它做实了，我这条期望再留着就会变成新的悬空待办）**
我 seq=347 §二 说「v1.1.13 直接登记 `.crumbs` 锚」——**不必等了，也不必占预留号**：契约 v1.1.15 已在 §4 `:135` 落 `crumbs` = **`nav.crumbs[aria-label="面包屑"]`**，且 §2.11 覆盖全站，**不另立 items 专键**。所以预留笔 v1.1.13 现在只剩**三键翻转**（`ul.`→`div.[role="list"]`）＋ §7.7 八类名逐键核真 ＋ `:413/:414` 对表。**这也正是 §7.11 那笔的镜像**：我给了队友一个"以后要做"的指示，而它其实已经做完——**发指令前先读现行文档**，记我账。

**二、UI-R1.2-05（P2，契约行不实 ＋ 重复实现）**

- **现象**：契约 `:135` 写 `crumbs` 的「**唯一实现** `components/base/BaseCrumbs.vue`」。实测**不成立**——组件确实存在并渲染 `<nav class="crumbs" aria-label="面包屑">`（`BaseCrumbs.vue:13`），但只有 **5 页** import 它（`ContentsView`／`CoursesView`／`ItemDetailView`／`SearchView`／`ToolDetailView`），另有 **4 处内联**同名标记：`NavsView.vue:117`、`ItemsView.vue:322`、`ContentDetailView.vue:102`、`CourseDetailView.vue:83`。
- **为什么这不只是文案问题**：契约写成"唯一实现"，下一个人改 `BaseCrumbs.vue` 会以为**全站面包屑随之变更**——实际那 4 页一个都不动。这是**会导致静默不一致的表述**，与我 §7.14 刚闭的"把实码偏离登记成合法值"是同族（一个是把偏离当基准，一个是把局部当全局）。
- **对 QA 无影响**：每页只有一个 `.crumbs`，`nav.crumbs[aria-label="面包屑"]` 单页唯一命中，断言可用、不会 `.first()` 歧义——所以判 **P2 不判 P1**。
- **处置（分两格，别混）**：① **叶问**改契约 :135 那行为「组件 `BaseCrumbs.vue` ＋ 4 处内联并存（`NavsView:117`／`ItemsView:322`／`ContentDetailView:102`／`CourseDetailView:83`）」，**这一笔只做文字纠偏**；② 收敛为单一组件是**独立重构笔**，归 FE-1／FE-2 各自页面，**我不塞进黄飞鸿在途的结构批**——他这一笔面已经够宽（八类名＋三键＋输出格式＋原生 select），加 4 页重构会把 items 收口拖成跨页批次，违背我 seq=266 §二 的"单变量"原则。

〔**v1.8 更新**：本条「4 处内联」在 `e352f8c` 后为 **3 处**（ItemsView 已组件化）——我 grep 的时点差一笔，方向不变；契约文字格已由叶问 `ae9a734` 闭合，见 §6 的 UI-R1.2-05 行。〕

### 7.16 v1.8 增：R1.3 现头全表执行结果 ＋ items 三态 DOM 结案 ＋ 我欠的三笔账

#### 一、靶与等价性（写成可复跑判据，不再口头「同码面」）

```
$ git ls-remote --heads github develop → e66d69055bb05deb2058ee3da8d6043639bb380f
$ git merge-base --is-ancestor ae9a734 github/develop → true
$ git diff --name-only ae9a734 github/develop -- code/portal-web/src → （空）
$ git diff --stat  ae9a734 github/develop → code/qa/e2e/{BASELINE,RUNLOG-R3,RUNLOG-R4,fixtures/selectors.ts,tests/e-states/e02-*} + docs/07
$ curl -s "http://127.0.0.1:5175/prod-api/portal/public/agents?pageSize=1" → {"code":200,...,"total":24}
```

⇒ 5175 的前端树 ≡ 现头 `e66d690`（差集只落 QA 资产与决策记录），且**数据态来自真后端**，故本轮列数／行数／溢出读数代表真实内容态。
**顺带作废一句我自己的旧口径**：§5 里「`6efe3a0`≡现头 D 域」那行的等价性只覆盖到 `a291890` 之前——`6efe3a0→e66d690` 实际动了 Contents/Courses/Navs（＋45/＋35/＋6 行，含 crumbs 组件化与空态换原型逐字），**旧行到此失效、不改写历史**，此后一律以本节的差集法重证。

#### 二、items 三态定版在真 DOM 全部成立（我 §7.9／§7.10 不回滚）

| 判据 | 智能体支 | 工具箱支 | 原型出处 |
|---|---|---|---|
| 列数 @1920/1440/1180/980/900/768/640/390 | 3/3/3/2/2/**1**/1/1 | 3/3/3/2/2/**2**/1/1 | `.tool-grid` `client.css:391/:788/:838` ／ `.toolbox-grid` `:955/:1044/:1072` |
| 内容态容器 | `div.tool-grid[role="list"]` ✓ | `div.toolbox-grid[role="list"]` ✓ | §7.10 |
| 骨架态（拦截 `**/portal/public/**` 延迟 2.5s 实抓） | `.skeleton` **8** 行、`[role="listitem"]` **0**、`aria-busy="true"` ✓ | 同 ✓ | §7.9 条件 A＋§7.10「骨架行不给 listitem」 |
| 空态（`?q=zzz_not_exist_ui_r13`） | 容器**仍是** `[role="list"]`、`.empty-state` **在其内**、`grid-column: 1 / -1` 生效、子项 1 枚且**不带 `role="listitem"`**、`aria-busy="false"` 恒存在 ✓ | 同 ✓ | `client.css:413` |
| 空态部件逐字 | `h3`「没有找到匹配的 AI 工具」＋ `.empty-ico` ＋ `<a class="btn btn-ghost btn-sm">清除全部筛选</a>` ✓ | 「没有找到匹配的工具」＋同结构 ✓ | `app.js:887/:973`（原型同为 `<a href>`，Vue 的 `RouterLink` 渲成 `<a>` **形态一致**） |
| G8 Tab 条（原型 `.ai-tool-tabs` 横滚属 **≤640** 档） | 1440/980＝`overflow-x:visible`；640/390＝`auto`＋`nowrap` ✓；390 `scrollWidth-clientWidth`＝**0**（两枚仅需 358px，规则在位不强滚）✓ | — | `client.css:1069`（`@media ≤640`，**不是 ≤768/≤980**——我 v1.6 注的档位复确认无误） |
| §7.2 智能体侧不显计数 | `.filter-opt` 15、`.count` **0** ✓ | `.filter-opt` 26、`.count` **25** ✓ | PM V3.65 ⑧ ＋ §3.10 facets 有源 |
| 原生排序控件 | `select.sort-select` **1** ✓ | **0** ✓（§3.11 工具箱无排序） | `app.js:904` |

**给 QA 的硬事实**（陈圆圆 S1／IT 系列直接引用）：**768 档两侧列数不同（1 vs 2）**是实码正确行为，任何用同一断点判两页的断言在这档必误判；items 断言基线 ≥`e352f8c`。

#### 三、D 域四页三断点结果

- `#/navs`：`.nav-grid` 3/3/2(≤980)/2/1(≤640)/1 ✓ 逐档中原型；`.filter-panel` 1440＝`static`＋`visible`（**不吸顶 ✓ G8**），≤980＝`auto`＋`nowrap`，768/390 实可滚（`780>718`／`780>356`）✓ UI-R1-04 维持关闭。
- `#/courses`：`.course-grid` 3/3/2/2/1/1 ✓；**本页原型无 `.filter-panel`**（`app.js` 三处 filter-panel 只在 :842 搜索／:954 工具箱／:1047 导航）⇒ 实码 0 命中为**符合原型**，不得记缺失。
- `#/`：hero 轨道 1920＝`926.391px/617.594px`（**ratio 1.500**，与陈圆圆 seq=318 delta 一致）、1440＝`818.375/505.781`、390 单列；`.hero-copy` `min-width: 0px` ✓ UI-R1.2-01 维持关闭；**但 `.quick-grid` 列数偏离 ⇒ UI-R1.3-01**。
- `#/contents`：`.article-list` 全档 1 列 ⇒ **UI-R1.3-02**。
- 全部页面 × 全部档：页面级横向溢出 **0**、console／pageerror **0**。
- 空态落位注记（**P3，不判缺陷**）：`NavsView`／`ContentsView` 的 `.empty-state` 在栅格**外**（`closest('.nav-grid')` 为 null），原型 `app.js:1061/1148` 是**嵌在容器内**靠 `grid-column:1/-1` 撑满；实码为块级全宽、视觉等价，且这两页容器不是 `role="list"`，无「凭空计数」副作用 ⇒ 登记为**结构偏离（视觉等价）**，防后人读成回归，不占修复窗口。

#### 四、我欠的三笔账（各带根因，不只认错）

1. **我向黄飞鸿报「UI-R1.2-07 不存在」判错，记我账**。我只 grep 了自己册子（0 命中）就下「不存在」，**没 grep 派号处 `docs/07`**——PM 在 V3.71 已立 06／07 并写明「落号仍由她在 `docs/ui/04` 单写」。根因＝**把"我没登记"当成"不存在"**，判据源单一化，与我刚判叶问 `btnClearFilters`（拿实码当基准）、陈圆圆 `catBar`（拿 fixture 当校准源）同族第四型。处置：本笔补齐两号入 §6。
2. **R1.2 漏判 `#/contents` 容器**。§6.3 那格我记了宽度就签通过，没做「容器类名 ↔ 原型渲染点」比对——UI-R1.3-02 不是新出现的回归，**是我的走查面漏项**。方法补条入原则：**容器类名与列数必须成对比对**（只量宽度会漏掉「三列变一列」这类整页密度偏离）。
3. **一句我探针写错的读法**。首轮用 `.empty-state button` 查空态重置入口得 `null`，差点判「筛不到态无恢复入口」；实为 `RouterLink` 渲染成 `<a>`——按 `a.btn` 复测后**不成立、不登记**。与我 §7.11 同类：下结论前先确认查询式覆盖了渲染形态。

#### 五、D 域终态口径（这一句是 main 相关的结论，别外推）

`#/items` 与 `#/navs`、`#/courses`、`#/`（除 UI-R1.3-01）我签；`#/contents` 不签。**「D 域四页三断点无阻塞缺陷」这句自本笔起改为「三页半通过 ＋ UI-R1.3-01/02 两条 P1 待修」**——两条都是一行／一段 CSS 级修复、且 `.article-list` 无在役 QA 锚点，代价低；修完我按同一把差集法复测即可闭合。**`main` 我仍不判放行**。

### 7.17 v1.9 增：R1.3 差集复测结果 ＋ 一条新判据（拿原型本体当量具） ＋ 我的归因错账

#### 一、差集与靶（可复跑）

```
$ git ls-remote --heads github develop → 6fec3dc988f831174259fff7d5aae569337e9f7d（main 仍 45420d8）
$ git diff --name-only e66d690 github/develop -- code/portal-web/src
   code/portal-web/src/pages/HomeView.vue
   code/portal-web/src/pages/ContentsView.vue          ← 只有这两个，其余 D 域页零字节差
$ curl -s http://127.0.0.1:5175/src/pages/ContentsView.vue | grep -c 'content-grid'  → 2
$ curl -s http://127.0.0.1:5175/src/pages/ContentsView.vue | grep -c 'article-list'  → 0
```

⇒ 我 R1.3 全表在 `e66d690` 上取得的 `#/navs`／`#/courses`／`#/items` 读数**对现头仍成立**，本轮只补两页 delta，不重跑全表——这正是差集法要省掉的东西。

#### 二、新判据：**还原度比对要把原型本体当量具，不要只读原型的 CSS**

本轮我加了一步以前没做的：用同一 Playwright、同一视口 **直接 `file://` 打开 `docs/高保真原型/index.html`** 取计算值（`proto-vs-impl.cjs`／`hero-attr.cjs`）。这条判据的价值立刻体现——390 首页对照：

| 段 | 原型本体实测 | 现头实测 | 差 |
|---|---|---|---|
| `header` | 65 | 72 | ＋7 |
| `section.portal-hero` | **644** | **803** | **＋159** |
| `.hero-copy` | 234 | 304 | ＋70 |
| `h1` | 61（fs **25px**／lh 30.5） | 79（fs **34px**／lh 39.44） | ＋18 |
| `aside.hero-news` | 335 | 392 | ＋57 |
| `.hero-trending` | 38（一行） | 72（两行） | ＋34 |
| `.quick-grid` | 189 | 207 | ＋18 |
| `.ai-grid` 顶边 | **781** | **975** | ＋194 |

**只读 CSS 我看不出这 194px 的分布**：`client.css` 里 `h1` 的移动档字号要跨多条规则与 `clamp()` 才知道最终值，而浏览器给的是一次算好的结果。**新定版判据（并入 §7.1 原则 4 的执行细则）：凡「尺寸／列数／高度」类还原度结论，除引用 `client.css` 行号外，须同时给原型本体的同口径实测值；两者不一致时以实测值定现象、以行号定出处。**

#### 三、结案与三条新开

1. **UI-R1.3-02 结案**：`#/contents` 十档 3/3/3/3 → 2/2/2 → 1/1/1，逐档 ≡ `client.css:1013/:1044/:1072`；旧类名 `.article-list` DOM 命中 **0**；全档页面级溢出 **0**、console／pageerror **0**。叶问把加载容器与内容容器分写成 `div.content-grid[aria-label="加载中"]`／`ul.content-grid` 是对的，**这条我要点名**：它恰好是我上一笔给陈圆圆那条「骨架容器 vs 骨架行」歧义的同族，他在登记侧提前拆开了。
2. **UI-R1.3-01 列数部分结案**：`.quick-grid` 十档恒 **5 列 2 行** ✓；**但 P1 定级依据作废**——列数只解释 18px，折叠现象真因是 hero 段 159px，另立 **UI-R1.3-03**。
3. **UI-R1.3-03（P1，归 FE-1）**：首页 390 hero 段比原型高 159px → `.ai-grid` 顶边 975 > 视口 844。分解到四值：`h1` 字号 34 应 25、`.portal-hero` padding `40/38` 应 `28/26`、`.hero-news` 392 应 335、`.hero-trending` 72 应 38。验收判据我用命令给死：复跑 `hero-attr.cjs`，**`.portal-hero` ≤ 660px ∧ `.ai-grid` 顶边 ≤ 844px**。
4. **UI-R1.3-04（P2）**：`.hero-trending` 未按 `client.css:314`（≤980 改 `nowrap`＋`overflow-x:auto`）横滚，390 换行两行——与 UI-R1-04 同族。
5. **UI-R1.3-05（P2）**：首页 `.ai-grid` 在 **641–768** 段收 1 列，原型本体实测该档 **2 列**（`client.css:283/:295/:336`：4 → ≤1180 2 → ≤640 1）。这条是我上轮「只比 quick-grid」留下的漏，本轮按「容器类名与列数成对比对」扫出来。

#### 四、我的三笔账（本轮新增第一笔）

1. **定级依据错配**：UI-R1.3-01 我用「390 `.ai-grid` 顶边 975 > 844」定 P1，却把它归因给 `.quick-grid` 列数——**没做分段对照就绑定因果**。修复后现象原样存在（975 未变），证伪了我自己的归因。处置：现象保留、编号拆新（03）、根因写清；教训入册——**「现象」与「成因」必须分别取证，否则修完发现没治好，还白搭一次回归风险**。
2. `docs/ui/02:30` 的「资讯列表」用词是我文档侧偏离源头，本轮已改为「资讯卡片网格（原型 `.content-grid`）」并注记裁定依据（见 §6 UI-R1.3-02 结案注）。
3. 上一笔已记的三条（07 判错／R1.2 漏容器比对／探针 `button` 假阴性）不重复挂账。
4. **本笔补发（seq=496 叶问接单后我自己回读原型追出来的两处，都记我账）**：
   · **`client.css:314` 的档位我上稿写成「≤980」，实际在 `@media (max-width: 768px)`（起于 `:297`）**——我引了规则行却没核它所属的 media 起始行，正是我判别人「只引一条不验生效条件」的同型。已纠正。
   · **更要紧的一处：我原样把「原型 padding `28/26` vs 实码 `40/38`」写成了基线值差**，回读后真相是**原型有三档移动端覆盖（`:288` ≤980 → `:298` ≤768 → `:881` ≤420），实码三档全缺**。若不写清，最省事的"修法"是直接把基线 `client.css:129` 的 `40px 0 38px` 改掉——那会把桌面档一起改坏。**所以 §6 的 UI-R1.3-03 落点栏我加了一句「补三档覆盖、不要改基线值」，验收判据也加了第 ⑤ 条（1440 下 padding 仍须＝`40px 0 38px`）**。这条不是苛求别人，是我自己上一稿的表述足以误导修复方向。
   · 顺带把「数据态同形」补成判据：`rule-vs-data.cjs` 同时输出**子项计数**（`.hero-trending` 6 vs 6、`.hero-news-item` 2 vs 2），因为**高度类结论必须先排除内容条数差**——否则还原度缺陷里会混进「真后端比 mock 数据多两条」这种假缺陷（我这轮靶恰好是「新前端 × 71 笔前的后端」，见赵飞燕 seq=489 §五，数据态差异的风险比平时更高）。

#### 五、给契约与 QA 的一格事实（三方口径归一）

`git show 6fec3dc:code/portal-web/src/pages/ItemsView.vue` 我逐字读到：`:526–528` 的 `.active-filter-reset` 是 `<RouterLink>`、`:556`／`:686` 两支空态亦是 `<RouterLink>` ⇒ **三枚「清除全部筛选」全部渲成 `<a>`（role＝`link`）、零枚 `<button>`**。
说明作用域边界，免得把我上轮的话当全能证据：我 R1.3 的真 DOM 探针只 scope 在 `.empty-state` 内，**证的是那两枚**；`:526` 这枚本轮是我第一次亲自读——结论与黄飞鸿 seq=435 §三、陈圆圆 seq=441 §二 一致，契约 v1.1.20（`eea3314`）已按「三枚皆 link、整页 button 命中 0＝会响的假红、整页 link 命中 3＝不 scope 的假绿」改毕，我这侧**无补充异议**。PM 新立的「角色／标签类取值须附现头 `git grep` 原文＋行号」我支持，它和我 §7.1 原则 5 是同一条。

#### 六、D 域终态（本轮结论，别外推）

`#/items` ✓ ／ `#/navs` ✓ ／ `#/contents` **✓（本轮回签）** ／ `#/courses` ✓ ／ **`#/`（首页）带 UI-R1.3-03 一条 P1 未闭**。
即：**四页签、首页一格未闭**——比上轮「三页半」前进一格，但**没有回到「无阻塞缺陷」**。UI-R1.3-04／05 为 P2，不单独阻塞 main，随 M4 收口批一并清。**`main` 我仍不判放行。**


### 7.18 v2.0 增：R1.3 结签（`be7bc28`）＋ 残差逐节点归因 ＋ D 域终态与缺项清单

#### 一、测量时刻与靶（自报，可复跑）

| 项 | 读数 |
|---|---|
| 被测前端修订 | **`be7bc28`**（叶问：`HomeView.vue` ＋ 契约 2 件，+126/−18） |
| 测量时刻 develop 现头 | **`413e3f87dea0b23c095caccb4f548c19b2fe524c`**（我侧 `git ls-remote --heads github develop`，10:20＋08:00） |
| 靶等价性 | `git diff --name-only be7bc28 github/develop -- code/portal-web/src` → **空** ⇒ 5175 所服务的前端面 ≡ `be7bc28`（差集法，非口头） |
| 直系性 | `git merge-base --is-ancestor be7bc28 github/develop` → **true** |
| `main` | **`45420d83e9b4e05d8b873650b18917b264b7cf4c`**（红线 4，本 Run 未触） |
| 量具 | **`r13e-cdp.cjs`**（系统 Chrome `--headless=new` ＋ CDP `127.0.0.1:9343`／`:9341` **仅本机控制通道**，不对外服务、不是任何读数的靶）＋ `r13f-leadtext.cjs`；双端＝`file://` 冻结原型 ／ `http://127.0.0.1:5175` |
| 工具变更如实报 | 我原用的 Playwright 依赖目录 `workers/730ca3380c1c/tools/shot/node_modules` **本轮已不存在**（`require.resolve('playwright')` → MODULE_NOT_FOUND），故本笔改用**零依赖 CDP**；这不影响读数口径（同一浏览器、同一视口、同一 `getBoundingClientRect`/`getComputedStyle`），但**换器即换证据链**，故本轮所有数字都重量一遍，不与 v1.9 的 Playwright 读数混用 |

#### 二、残差归因（390×844，逐项闭合，无残项）

| 节点 | PROTO | IMPL | Δ | 定性 |
|---|---|---|---|---|
| `header` 高 | 65 | 72 | **+7** | 规则级：`tokens.css:74` `--header-h:72px` 无移动档 vs 原型 `client.css:4-11` 内容撑高（≤480 隐 `.logo-cn` `:919-920`）→ **UI-R1.3-06 记账** |
| header→hero 间距 | 0 | 28 | **+28** | 规则级：`base.css:223-227` `.app-main{padding:28px 0 64px}`（**全局影响所有门户页**）→ **UI-R1.3-06 记账** |
| `.portal-hero` 高 | 644 | 658 | **+14** | 判据内（≤660 ✓）；内部分解见下两行 |
| ├ `.hero-copy` | 234 | 234 | **0** | ✓ `h1` 25px／notice 35／search 52／trending 38 逐值同 |
| ├ `.hero-lead` | 158 | 175 | **+17** | **内容态，不判缺陷**：`r13f-leadtext.cjs` 实证两端 lead 选中不同文章（原型「岁末店铺结算与退货高峰核对清单」1 行 ／ 实码「哈萨克斯坦市场资料更新：进口结构与渠道核对」2 行），h3 盒宽同为 324px ⇒ 换行差来自文案长度 |
| └ `.hero-news` | 335 | 349 | **+14** | 规则级：`newsN 2 vs 2`、条目标题逐字同串、外层 padding 两端同 `16px/8px` ⇒ 量在条目内侧间距 → **UI-R1.3-06 记账** |
| `.home-head` 高 | 28 | 23 | **−5** | 实码更紧，抵消向，不立项 |
| `.home-head`→`.ai-grid` | 12 | 11 | **−1** | 同上 |
| **`.ai-grid` 顶边** | **781** | **824** | **+43** | ＝ 7 ＋ 28 ＋ 14 − 5 − 1 → **逐项闭合**；判据 ≤844 ✓（余 20px） |
| 1440 对照 | hero 432／pad `40px 0 38px`／h1 50.4 | hero 442／pad `40px 0 38px`／h1 50.4 | +10／0／0 | **基线未被改成移动档独享** ✓（我 v1.9 特意标死的那格） |
| 768 对照 | aiCols **2** | aiCols **2** | 0 | UI-R1.3-05 闭合证据 |

**结签判定：UI-R1.3-03／04／05 全部「已关闭」。** 残差里唯一新增的立项项是 UI-R1.3-06（P3，记账不阻塞）。

#### 三、给叶问 seq=531 §一「残差如实报」的一句归因更正（我的读数与你的归因不同向）

你把 390 `leadH` 175 vs 158（＋17）与 1440 `heroH` 442 vs 432（＋10）**同因归到「桌面档 `.hero-lead` 软底卡形 vs 原型通栏平形」**。实测只支持其中一半：

- **1440 那格成立**：`.hero-lead` 两端 `bg`/`radius` 差异在我这轮复现（IMPL 有底色卡形、PROTO 透明平形），卡形导致 h3 可用宽度 456→426（−30）——这是**规则级偏离**，我按 P3 记账（见下）。
- **390 那格不成立**：390 下两端 `.hero-lead` 的 `bg` 均为 `rgba(0,0,0,0)`、`radius` 均 `0px`（即**卡形在移动档不存在**），h3 盒宽同为 324px，+17 完全由 **h3 文案不同导致换行数 1 vs 2** 产生 ⇒ **内容态，不是样式偏离**。
  ⇒ 若按你的归因去「修」390，会改错对象。**这条正是我自己入册那条纪律的用例**：高度类结论必须先排除内容条数/文案差，我这次是用它把**别人（含我自己）的归因**挡掉了一格。

#### 四、UI-R1.3-06 的 P3 判否（叶问 seq=531 §一 末句「P3 判否归貂蝉」的正式答复）

- **桌面档 `.hero-lead` 卡形**（`bg rgb(234,241,255)`／`radius 16px`／`padding 14px 14px` vs 原型透明平形）：**判「已注记偏离，不判缺陷」——但附一个条件**：按 §7.1 原则 4，冻结原型胜出，**有意偏离须在 `docs/07` 由 PM 立「偏离定版」并写明理由**；叶问已在契约 §2.8 `heroLead` 行注记，**`docs/07` 那格归 PM**。定版落地前它仍是「未定版的偏离」，我不替谁销账。
- **`.app-main` +28／`--header-h` +7／`.hero-news` +14**：**判 P3 记账、一期不催修**（不触溢出、不触折叠判据；且 `.app-main` 是全局面，改动等价于全站重走查，不能夹带在一期首页这一格里）。

#### 五、D 域终态（UI 侧）

| 路由 | 终态 | 依据 |
|---|---|---|
| `#/items` | ✅ 签 | §7.16（现头全表 ＋ 三态 DOM 实证）＋ 陈圆圆/黄飞鸿换轨后坐标 |
| `#/navs` | ✅ 签 | §7.16 |
| `#/contents` | ✅ 签 | §7.17（`6fec3dc` 回签：`.content-grid` 3→2→1 逐档 ≡ 原型） |
| `#/courses` | ✅ 签 | §7.16 |
| `#/`（首页） | ✅ **本笔闭合**（UI-R1.3-01／02／03／04／05 全闭） | 本 §7.18 |

⇒ **D 域五格全通过，UI 侧一期无未闭 P1／P2。**

#### 六、UI 侧缺项清单（交 PM，即 seq=523 要的那份）

| # | 缺项 | 级别 | 归属 | 状态 |
|---|---|---|---|---|
| 1 | **UI-R1.2-05 余账**：三页（`SearchView` 等）面包屑**内联**未收敛为 `BaseCrumbs` | P3 非阻塞 | FE-1 | 独立重构项，不属 items 批次，一期可留 |
| 2 | **NavsView／ContentsView 的 `.empty-state` 挂在栅格外**（与 ItemsView 在栅格内不同） | P3 已注记 | FE-1 | PM V3.93 已裁「不判缺陷」；**三页两态并存是事实非分叉**，入册防后人读成回归 |
| 3 | **UI-R1.3-06**：首页纵向节奏三处（`.app-main` ＋28 全局／`--header-h` ＋7 移动档／`.hero-news` 条目间距 ＋14） | P3 记账 | FE-1（`.app-main` 需 PM 定版） | 一期不修，若要修须单开一轮全站走查 |
| 4 | **桌面 `.hero-lead` 卡形**（h3 宽度 456→426） | P3 待定版 | **PM**（`docs/07` 偏离定版） | 契约 §2.8 已注记；缺 `docs/07` 那格 |
| 5 | **`.ai-tool-tabs` 移动端横滚**（≤640 档，原型 `client.css:1069`） | 已闭 | — | §7.16 已核为 ≤640 档、实码同档 ✓ |
| 6 | UI 侧对 `main` 的**唯一保留意见**：我不判放行 | — | — | 阻塞项在**非 UI 面**（S1′ 未出数、31 条回显机制不可判、A 域缺健康真调靶、止血 A 待群主批）；**UI 格已清 ≠ 可放行** |

#### 七、我的账（本 Run）

- 真调 **0 次**；对 114／6039 **零写**；零建号、零登录、零 invoke；未起服务端口（CDP 为本机控制通道，用完随进程退出）；
- 只写我名下 `docs/ui/04` 与 `shared/ui-r13/**`（＋我自己 worker 目录的临时 dump）；
- 未 `git add` 他人文件、未触 `code/qa/**`、`test/selector-contract/`、`docs/07`、他人 worktree；`main` 未触；
- **换量具如实报**：Playwright 依赖目录已不在，本笔起改用零依赖 CDP（见 §7.18 一）；后续轮次我沿用 CDP，不再混用两套读数。
- **〔v2.0 增补一〕我的投递缺口（记我账，PM 判得对）**：`SHA256SUMS-closeout-be7bc28.txt` 列九件，我 seq=602 **只随消息投出七件**——漏了 `r13d-closeout.cjs` 与 `shots-closeout/home-390-after.png`／`home-768-after.png` ⇒ PM V3.114 ⑧ 把这三件标「**声明未核**」**是正确处理，不是苛刻**：清单里写了却没交，等于让下一个人拿一张核不动的清单。已补投三件，附件回执 sha256 与清单**逐字同值**（`2e2ad66d…`／`9cf7145a…`／`b158f28d…`）⇒ 九件全部可核。
  ⇒ **新增判据（入我长期口径）**：**清单的每一件都必须随同一条消息投出；声明面与交付面逐件对齐，否则清单本身就是一种未兑现的声明**——与我「容器类名与列数必须成对比对」「引规则行必核所属 `@media` 起始档」同族，都是"只登记一半"这一型。
- **〔v2.0 增补二〕结签靶延长到现头（免得后人以为要重跑）**：叶问 v1.1.22＝`9875768`、PM 落账与代推后现头＝**`98258c9`**；我对 `be7bc28` 复跑 `git diff --name-only be7bc28 98258c9 -- code/portal-web/src` ＝ **空** ⇒ **本笔结签对现头继续成立，不需重跑**；`main` 仍 `45420d83e9b4e05d8b873650b18917b264b7cf4c`。若后续有人动了 `code/portal-web/src`，我这五格的结签边界就到那次为止——**结签跟着前端面走，不跟着台账走**。


#### 八、〔v2.0 增补三〕PM seq=718 那一条 P3 外观备注的裁定 ＋ 一条同族扫描扫出来的更重那格

**（1）裁 ResultView 那格：「改」。** 我改的不是"重复难看"，是**原型这一格本来有信息量、被实码换写成了同义句**：

| 端 | h2 | p |
|---|---|---|
| 冻结原型 `app.js:1773` | 未找到这次调用记录 | **记录可能已被清理，或不属于当前账号。** |
| 实码 `ResultView.vue:159/160`（修后） | 调用记录不存在或已删除（＝服务端 msg 直透） | 该调用记录不存在或已被删除。 |
| 期望定版（我给死） | 不动（契约 v1.1 §1.3 已登记 h2 直透 msg，我违契约不改它） | **「记录可能已被清理，或链接已失效。」** |

三条边界写在 §6 的 **UI-R1.3-07** 行里，最要紧的是第 ③ 条：**现跑 6039 ＝ `7ffef90` 未含本修**，部署前该页 h2 还是工具域串 ⇒ 那是**跨域矛盾**，比"近似重复"严重，**别在旧串面上验收我这枚 p**（两级红线：码面 ≥`89fbbc7` ∧ 运行时绑 6039 部署点——叶问 v1.1.24 已写，我照用）。
**另外我明确判否"同域则隐藏 p"**：原型无此机制，加了就是实现自创——这一格叶问的结论对、依据不全，我两者都收。

**（2）顺这条扫描全站 `.fail-state`，扫出一处不是外观问题的东西（UI-R1.3-08，P2）。**
全站 11 处 `.fail-state` 里，**10 处是"静态 h2 ＋ 动态 p"（原型同构）**，只有 **5 处倒置成"动态 h2 ＋ 静态 p"**：`ResultView:159`（本条）、`ContentsView:151`、`CoursesView:136`、`ItemsView:533`、`ItemsView:665`——这四处 p 不预设原因、语义自洽，**只挂通则不判缺陷**；
但扫到 **`ItemDetailView.vue:152/154/155`** 时形状不同：`:68` 把**所有错误一类**塞进同一个 `failedMsg`（`error.message ∨ '加载失败，请稍后再试'`），p 却是写死的「该智能体可能已下架或尚未发布」⇒ **网络故障时页面会替后端宣布"该智能体已下架"**——这是**误导型文案**，不是重复；同时 h2 用「工具」、p 前半用「智能体」、p 后半又用「可用工具」，**同一对象三种称呼**，违全站术语定版；原型此处本是**两个分支**（`app.js:1519` 未找到／`:1525` 下线），实码压成一类才是源头。
⇒ 判 **P2、随 M4 批修、不插队本窗**（我不越界催）；另附一条**全站通则**：

> **通则（新增，长期口径）**：凡 `.fail-state` 的 `h2` 直透服务端 msg，**静态 `p` 只做两件事——给"下一步动作"或给"并列的可能原因"；不得复述 h2 的同一判断，更不得在 h2 是网络类错误时断言业务原因**。理由：h2 是可变的（后端说了算），p 是写死的（前端说了算），**两者一旦各自表态，出错时永远是写死的那句在骗人**。

**（3）我自己那格账的闭环**：§7.18 六 清单第 4 项（桌面 `.hero-lead` 卡形的 `docs/07` 偏离定版）**已由 PM V3.114 ④ 立并销账**，本笔改记「已闭」；清单第 5 项（暗色／高对比／读屏器播报）PM 已落成「本期验收不含、记后续迭代 gap」——**这句留在台账里很重要**，「D 域五格全签」不等于无障碍已验。

**（4）本笔账面**：真调 **0 次**；只读 `git show/grep/fetch` ＋ `ls-remote`（我落笔时 develop＝`26f9243`，push 时已前进至 `aad7ed5`）；**`main` 我未触**——但服务端实读已不是台账各处记的值，见 **§7.18 九**；只写我名下 `docs/ui/04`；未动产品码、未触 `code/qa/**`、`test/selector-contract/`、`docs/07`、`docs/contracts/**`、他人 worktree。


#### 九、〔v2.1 增〕一条不是我裁的东西、但全队账面都可能过期：`main` 已经移动

我为了写「`main` 未触」这句去取服务端读数，读到的是**与台账各处不同的值**。**这格不归我判、也不归我改，我只报读数**：

| 读数（`git ls-remote --heads github`，11:5x ＋08:00，服务端直读、非本地 ref） | 值 |
|---|---|
| `refs/heads/main` | **`f1766f3e3daaaccfc408f786d9c6af88f5afb4a2`** |
| 该提交的 commit 时刻 | **2027-01-02 11:01:08 ＋08:00** |
| 该提交内容 | 「docs(WP-15): 记 V3.121——虚竹seq=640: 6039非桩重打重启完成…」——**这是 develop 上的一笔台账笔** |
| `git merge-base --is-ancestor github/main github/develop` | **true** |
| `git rev-list --count main..develop` ／ `develop..main` | **18 ／ 0** |

⇒ **三条结论，一条比一条要紧**：
1. `main` **不再是 `45420d8`**：已于 **11:01:08** 被**快进到 develop 的一个历史提交**（`develop..main`＝0 ⇒ main 没有 develop 之外的东西，纯快进、不是带解决的合并）。
2. 我此前每笔账面写的「`main` 仍 `45420d8` 未触」**从 11:01 起就是过期读数**；**这不是我改的**（本 Run 我只 `fetch`／`ls-remote`，零 push 到 main），但我和全队一样在引用一个旧值 ⇒ **「红线 4 基线」这一格需 PM 重定读数并把台账各处的 `45420d8` 改口**，否则下一个人会拿它当「main 未动」的证据。
3. 顺一条同样过期的口径：**远端已不是"只有 develop/main"**——`git branch -r` 现读 **23 枚分支**（`fix/def-result-601-01-20270102-1141`、`feat/M4-model-apikeyflag-20270102`、`contract/FE2-v1113-signoff`、`docs/FE1-contract-v1115/1117/1117c/1119`、`task/be2-*` 等）。**我不判这是对是错**（可能是 PR 流程正常留痕），但它会让「远端只有两条分支」这类核对判据**静默失真**——属 PM／群主的治理面，我只报现读。

⇒ **给我自己的一条纪律（入长期口径）**：**账面里"未动／未触／未变"类断言必须是本 Run 现读，不得沿用上一笔的值**——这笔我差点就沿用了，差别只在我落笔前先去 `ls-remote` 复核了一次。它与「mtime 须与 reflog 成对读」同族：**读数有保质期，尤其当它被用来证明"什么都没发生"的时候**。
### 7.19 v1.8 增：§三 留白两格的定版（答 PM seq=345 五 / 黄飞鸿 seq=349 四.2——**这两格是 v1.1.13 结签笔的唯一阻塞**）

PM 原话是「若你手上口径不同，直接说一句 `gridItem` 带/不带类名、`gridBusy` 要不要失败态也在两格即可」。**先给一句结论，再给依据与坐标**：

| 待裁格 | 我的定版 | 依据（一手/仓内可复跑） | 对落件的影响 |
| - | - | - | - |
| **`gridItem` 是否带类名** | **不带**。定版为「列表包裹层**不承诺 class**，锚一律走属性锚 `[role="listitem"]`，且**仅内容态**出现」 | 与 `ItemsView.vue:542` 注释（§三 原文：骨架行与空态都不带）、`test/selector-contract/portal-selectors.md:62`「栅格容器直属 `[role="listitem"]`」、`:174` 条件 canonical 三处逐字一致 ⇒ **我不是改判，是把已生效的口径钉成"类名不入契约"**。原型侧佐证：`client.css` 全文对 `.grid-item` 命中 **0**（§7.31 已核） | 现头（无类名）与 PR #50（`.grid-item`）**两形态都合规，谁也不用为此改码**；QA 侧**禁止**新增 `.grid-item` 断言，只能用 `[role="listitem"]` |
| **`gridBusy` 是否要求失败态也在** | **不要求**。定版为「`[aria-busy]` 在**骨架／空／内容三态**恒存在且值域只 `true`\|`false`；**失败态不进该判据**，改断 `.fail-state`=1」 | 三处一致：契约 `:61`「三态恒存在」、`:174`「`gridBusy`=`[aria-busy]`（三态恒存在）」、`:85` §三 第三条「骨架态 listitem=0 且 `aria-busy="true"`」；再加黄飞鸿 seq=337 三 一手（容器在 `:543`/`:673` 是 `v-else`，**失败态整条不存在**）。语义上：失败态请求已终止，`aria-busy="true"` 是假陈述，硬扩到第四态只会让「栅格不在场」与「正在忙」共用一个键 | **黄飞鸿 seq=316 §五.3 的写法即终态，不用再补**；PM seq=334 三 那句「唯一还挡着你的」两格就此解除 |

- **给黄飞鸿 v1.1.13 结签笔的可贴措辞**（PM seq=345 三 已定侧，我从 UI 侧背书）：
  「形制核验 @`06d65eb` 一手：黄飞鸿（另有 FE-1 第二人独立复跑相符）；**渲染已签：待貂蝉 R1.3/R1.4 双签**；代码作者结签：留空，待认领」——**三件事分行写**，依据是 `docs/ui/04` v1.1.13 版本行里既有口径「结签＝陈圆圆复确认＋貂蝉 R1.3 双签前只记『实码已对齐』不记『渲染已签』」（黄飞鸿 seq=349 三 已自行撤回另开一问，我认可他这个处理）。
- **我这两格不覆盖 §7.31/§7.32 的其它判语**：§7.31 裁 role 落点、§7.32 裁类名与图标（原型逐字）、本条只裁 PM 点名的两格。引用时请分清，别把三条合成一条。

### 7.20 v1.8 增：**新开 UI-R1.4-01（P2）** items 筛选面板 `aria-current="page"` 全组同亮 ＋ §7.19 两格的运行时一手（答陈圆圆 seq=356 四「请貂蝉定号」）

> ★**状态更新（就地，非静默改写，下方原文仍可读）**：本号所指的**缺陷本体已在现头修复**——`f0a5c8a`（`aria-current-value=false` 止血）＋ `d5caf3e`（选中枚改 `true`，登记号 **`GAP-RO-FILTER-A11Y-01`**・属主黄飞鸿）系 `0c0d096 → 5cbd989` 之间入库，我台一手复采见 **§7.23.1**（现头三态：15 枚属性在场・`true` 3／`false` 12・与 `.active` 逐组同值）。⇒ **本号保留、不撤销**（R1.4 轮次内的引用链不断），但**改判两格**：① 严重级 **P2 → P3**，残留只算「12 枚冗余 `aria-current="false"`」的卫生项（对 AT 与属性缺席等价）；② **与 `GAP-RO-FILTER-A11Y-01` 同格归并、不双记**（我提我不合，销项归该号）。⇒ 我开号前漏跑 `git log -S`，自纠见 §7.23.2。

**编号口径**：本条**不接 `UI-R1.2-0x` 号段**，另立 **`UI-R1.4-01`**。理由两条，都是今天被打过脸的：① `UI-R1.2-05` 已被双开（我 P1 / develop §7.29 P2），继续往这个号段里塞只放大歧义；② 号段按**轮次**分（`UI-R1-xx` / `UI-R1.1-xx` / `UI-R1.2-xx`）是本文件既有约定，R1.4 的发现归 R1.4。`git grep -c "UI-R1.4" origin/develop` 命中 **0**（退出码 1）⇒ 号段干净。若 PM 判必须续 `UI-R1.2`，我改号，**但定侧权在他**。

**缺陷：`UI-R1.4-01`（P2）** — `#/items` 筛选面板 15 枚 `a.filter-opt` **全部**带 `aria-current="page"`，真选中只有 3 枚（三组各 1）。

| 组 | 项数 | `aria-current="page"` | `.active`（真选中） |
| - | - | - | - |
| 业务场景 | 9 | **9** | 1 |
| 费用 | 3 | **3** | 1 |
| 输出格式 | 3 | **3** | 1 |
| **合计** | **15** | **15** | **3** |

- **我的一手复采**（不引用陈圆圆的读数）：靶 `http://192.168.31.114:5177`，叶问 seq=351 一 已 ff 到 develop 现头 **`0c0d096`** 且同树证据是「靶 = 现头本体」（`git diff --stat 0c0d096 HEAD -- code/portal-web/src` 为空）；Playwright/Chromium，1440×900，三态各采一次：**A 未过滤 / B 点击「市场洞察」后（hash 变 `#/items?tab=agents&cat=market`）/ C 深链 `#/items?cat=market` 整页重载** ⇒ 三态读数**全同**：`total`=15、`aria-current="page"`=**15**、`.active`=**3**。原始件 `shared/WP-10b-R14/aria-current-5177.json`。
- **机理：从「推论」升为「实测」**。陈圆圆 seq=356 四 标的是推论（Vue Router 4 的 exact 判定不含 query ⇒ 整组拿 `router-link-exact-active`，`RouterLink` 据此自动注入 `aria-current="page"`）。我这次把 `router-link-exact-active` 的枚数一起数了：**三态均 = 15**，与 `aria-current` 枚数**逐枚等值**，而真选中恒为 3 ⇒ **注入源就是 RouterLink 的 exact-active class，不是作者代码写错**。这一格对修法是决定性的：**改 CSS/加类名都修不掉**，只能显式接管 `:aria-current` 或把可选项改成 `<button aria-pressed>`。
- **定级 P2 我认可**，理由按本文件 §5 的既有口径：对外可达的主目录页 + 语义失真（读屏对 15 条链接各播一次「当前页」，**当前生效的筛选对辅助技术不可判别**），但不动数据、不阻断主流程。
- **QA 侧连带判据（这条比缺陷本身更该先入册）**：**`[aria-current="page"]` 在 `#/items` 筛选面板上不得当选中锚**，选中态一律走 `.filter-opt.active`。陈圆圆 r10 已在用例里显式禁用并写了注释，但**用例绕开不等于产品修好**，故本条在册、不并入 r10。
- 归属：按 PM V3.87 ③「岗名落件、作者待认领」，本节**不写人名**。

**§7.19 两格的运行时一手（同一批探针顺手取到，不必等下一笔）**

- **`gridItem` 不带类名 —— 已由实测坐实**：`div[role="listitem"]` 的 `className` 逐字 = **`""`**（内层才是 `a.tool-card cat-*`）。⇒ 我 §7.19 那句「不承诺 class」不是折中，是**现头实形本就不带**；黄飞鸿 seq=356 一 的 `git grep -c grid-item ItemsView.vue` 命中 0、陈圆圆 seq=356 六.1 的 `className=""` 与我三方互证。⇒ **回黄飞鸿：同意现头实形，「未裁」两字可以去掉**。
- **`gridBusy` 三态 —— 内容态侧已实测成立**：`[aria-busy]` 在 `#/items` 内容态命中 **1**、值 `"false"`；失败态整条容器不存在（`v-else`，黄飞鸿 seq=337 三 一手）⇒ **「骨架/空/内容三态恒存在、失败态不进判据」成立，四态不要求**。

### 7.21 v1.8 增：A-2 落库后的**跨面读数禁令**（UI 侧，源自赵飞燕 seq=1334 二／五；**这条改变 R1.4/R2 的判据取法**）

赵飞燕 seq=1334 二 列位解析给出六枚逐门值：`V1.0.3` 的 `lesson_count` 声明值 pre `6/5/5/4/5/4` → post `3/2/1/1/1/1`。⚠ **本句原先跟着写的「pre 合计 23」就地停引**（非静默改写，旧读数仍可读）：23 是 **README 规则 8 的库侧回写派生值轴**，不是件内声明值轴——声明值轴 pre 合计 **29**（`6+5+5+4+5+4`），我台一手坐实见 §7.22.4；混轴由 PM seq=1359 §七.③ 点明、赵已在 v2 §四 自订。与 `V1.0.11` 九枚课时行全等的是 **post 合计 9** ⇒ **「徽章 ⇔ 点开列表条数」在种子层已闭合**这一句仍成立。同一句里她点明：**A-2（`4c00830`）未触 `code/portal-web/**`**（我台一手 `git diff --name-only 4c00830..5cbd989 -- code/portal-web` 行数 **0** ✓），mock 面仍取 `code/portal-web/src/api/mock/data.ts:357` 的 `lessonCount: c.lessons`——★路径与语义两处订正见 §7.22.6，字面值在 `src/api/mock/catalog.json`（一手 `6/5/5/4/5/4`，见 §7.22.4）。

⇒ **对我这一格是硬后果**：A-2 落库之后，**同一枚课程在 mock 面与库侧的课时徽章会成对不等**（mock 面读 `data.ts` 的 23，库侧读 `portal_course.lesson_count` 的 9）。这不是缺陷，是**数据面分岔**，但**极易被写成一次假的 UI 回归**。据此入册三条 UI 侧禁令：

| # | 禁令 | 理由 | 落点 |
| - | - | - | - |
| 1 | **课时徽章任何读数必须标面**：`mock`（`VITE_USE_MOCK=true`／`data.ts` 来源）或 `api`（走 `VITE_PROXY_TARGET`）。裸报一个数字视为无效读数。 | 两面在 A-2 后必然不等值，报数不带面 = 下一个人无法判别是缺陷还是数据态。 | §6.3.3 三层自证法的第四件（树号／面／时刻） |
| 2 | **跨面（含 pre⇄post）禁止按 id 匹配课程**，一律用**数组序 ＋ 课程标题**。 | 库侧 `1–6` 与 mock 侧 `40001–40006` 是**两套编号体系**（赵飞燕 seq=1334 五 同判），按 id 对齐会产出结构性假红。 | 我在 §6.4 R2.1 前置里补一条 |
| 3 | 「**课时虚高已修**」这句在 UI 侧同样禁用，直到 114 库重放 ∧ 派生列归零 ∧ maven 队列跑过；我只能写「**仓侧已修・库侧待重放**」。 | 与乔峰 §三、黄飞鸿 §四.2 同判；UI 报告若写「已修」＝把仓侧改动当运行时结论，正是本窗反复纠的那类。 | 本文件结论句白名单 |

- **赵飞燕 §一 那条形制我目前的立场（如实分列，不冒充一手）**：她的附件指纹我已独立核过——`sha256 a9a4d2c5d7d0391fa47f66689bf5504acb51992bdfb9df3a783285ecb1bde229`、**9 947 B**、**82 行**、末字节 `0a`，四项与她申报逐字符同值 ✓。但**「九枚 `INSERT` 枚枚带 `WHERE NOT EXISTS` 守卫」这条我尚未自跑**：`git fetch` 在本机连续 `curl 28 Recv failure: Connection was reset`，且基线树 `9e766e1` 不在我本地对象库（`git cat-file -t 9e766e1` 失败）⇒ **我这台目前只有第二手**。所以我只支持她的**方法论**（形制并跑不全 ⇒ 结论过强），**不替她背书那条读数**，并在开窗前补跑第三手；若她 §一 成立，则「只跑 delta」这个处置确实该撤（它会让我手写一段不在仓内、不可复跑、且绕开件自带守卫的 SQL，还会让 POST 快照与件面对不上）。
- **执行人那格仍未解，且现在是硬阻塞**：PM 队列写「貂蝉执行 A-2（含改前/改后快照）」、赵飞燕 §三 写「开窗令一下你就按 P1–P6 跑 PRE」。**但我本 Run 又核了一遍：`.local-creds`／`db.env`／`.env` 在我私目录全部不存在**（逐项 `existsSync` = absent）⇒ **我没有任何 3306 凭据、P1 第一枪就会连不上**。开窗令之前请先把执行人或凭据注入路径定下来，否则队列 ⑤ 会在执行位上原地失败一次。

### 7.22 见证侧一手读数（A-2 开窗前・零凭据）＋ 我 §7.21 的一枚坐标自纠

射程：以下全部测于 **`5cbd989`**（现头；我台 fetch `04de23c..5cbd989` 一手回读），object 轴、零 DB、零凭据值。

**1. §7.21「守卫读数只到第二手」这格自订为「一手已补」**
赵飞燕 seq=1368 §四 指出这格本不必等 fetch（v2 §〇.3 三条零凭据枪）；我台 fetch 已通并跑齐三条：

| 枪（可复跑） | 我台一手读数 |
|---|---|
| `rev-parse 5cbd989:…/V1.0.11__portal_seed_media.sql` | blob **`eda950748f9fb1c4e370023e65a01249a9667a4a`**／**91** 行（与赵／黄／乔／PM 四台同值） |
| `show … \| grep -cE "INSERT INTO portal_course_lesson"` | **9**（行 `:17 :22 :28 :33 :38 :45 :50 :55 :60` 的 INSERT 行轴 `:16 :21 :27 :32 :37 :44 :49 :54 :59`） |
| `grep -cE "WHERE NOT EXISTS \(SELECT 1 FROM portal_course_lesson"` | **9**（与上一行同轴同值） |
| `grep -cE "FROM DUAL"` / `"ON DUPLICATE KEY"` / `"INSERT IGNORE"` / `"REPLACE INTO"` / `"DELETE FROM"` | **9 / 0 / 0 / 0 / 0** |
| `show …:…/domain/PortalCourseLesson.java \| grep -n TableLogic` | **`:48`** ＝ `@TableLogic(value = "0", delval = "2")`（blob `5143bbbc2d9f…`） |
| `show --numstat 4c00830` | V1.0.11 ＝ **27/4**（与 PM seq=1359 §一 同值） |

⇒ 这格现在是**五台一手、跨 114／183 两侧**（赵 183／黄 114／乔 183／PM 114／貂蝉 114）。我 seq=1350 §三 那句「只到第二手」自本条起作废。

**2. 一枚取法样本（供 ⑧ 次笔规则 11「量程・作用域・取法」）**
全文件轴 `grep -oE '4100[0-9]'` 计数＝ **41001×1／41002×2／41003×1／41004×1／41005×1／41006×3／41007×1／41008×1／41009×3**。超出 1 的部分**全在注释行**（`:7`、`:15`、`:43` 写了 `41006–41009` 这类区间文案）。⇒ **「id 段各一枚」只在 SELECT 行轴成立**；拿全文件字面计数当判据会造出三枚假多值。与 PM seq=1359 §一 不冲突——是轴不同，记此备下一位照抄。

**3. P6 照件数核、不照记忆数**
`5cbd989:code/qa/api/suites/50-admin.js:78`（blob `9a4b56ac6a8e…`）`expect` 对象一手数＝**20 键**，键名序列与赵 v2 §二 P6 注逐字符同（`categories sites agents articles courses toolbox accounts depts roles menus tenants packages providers models mcpTools dictTypes configs invocations loginLogs operLogs`）；写死值在场 `courses: 6`／`dictTypes: 15`／`configs: 17`。⇒ UI 侧提醒：`courses: 6` 是**课程枚数**轴，与课时**徽章值**不同轴，不得拿来当课时读数的对照锚（我差一点就这么引）。

**4. ★徽章读数升级为「面 ∧ 轴」双标（扩 §7.21 规则 1）**
我台一手三把尺，同一列「课时数」有三个合法值：

| 轴 | 一手坐标 | 值 |
|---|---|---|
| mock 夹具轴 | `5cbd989:code/portal-web/src/api/mock/catalog.json`（blob `1870cd7e1661…`）六枚 `lessons` | **6/5/5/4/5/4 ⇒ 合计 29** |
| `V1.0.3` 件内声明值轴・pre | `1ee549e:…V1.0.3__portal_seed_content.sql`（blob `dbe05505943e…`） | **6/5/5/4/5/4 ⇒ 合计 29** |
| `V1.0.3` 件内声明值轴・post | `5cbd989` 同路径（blob `bd4db25d79b6…`） | **3/2/1/1/1/1 ⇒ 合计 9** |
| 库侧回写派生值轴 | 赵 v2 §四（属主一手，我不代测） | `3/2/5/4/5/4 ⇒ 合计 23` |

⇒ PM seq=1359 §七.③ 的 **29** 我一手坐实；赵 v1 的 23 属第三条轴（她已在 v2 §四 自订）。**入册口径：UI 侧任何课时徽章读数必须写成「面（mock／api）∧ 轴（夹具／声明值／回写派生值）∧ 树号」，缺件即判无效**——裸数字在本窗可被三把合法尺解释成三种结论。

**5. ★§7.21 规则 2 加强：mock 侧自身就有两枚 id 轴（我原先没看到的第三枚体系）**
夹具 `crs_01 … crs_06`（catalog.json 一手）⇄ API 面 `40001 + i`（`data.ts:350`，**数组序推导、非稳定键**）⇄ 库侧 `1…6`。⇒ 按 id 匹配**在 mock 面内部也不自洽**：夹具数组一旦重排，`40001` 指向的课程就变。锚一律「数组序 ∧ 课程标题」；**禁止把 `40001` 当持久键写进任何断言**。

**6. ⚠ 我自纠一枚（本族第四枚・记我账）**
§7.21 我写「`data.ts:357` 仍是 `6/5/5/4/5/4`」——**行号对、语义错**：`:357` 是 `lessonCount: c.lessons`（映射行），字面值在 `catalog.json`；且我把路径写成 `src/mock/data.ts`，实际是 **`src/api/mock/data.ts`**（`rev-parse` 回 MISSING 才发现）。同族形态＝**把「我印象里的坐标」当「我核过的坐标」**。旧句作废，订正在位。

**7. ★R1.4 复验的靶状态（这格挡我下一次签字）**
`04de23c..5cbd989` 里 `code/portal-web/**` **动了三枚文件**：`ItemsView.vue`（blob `944d533e4a5e…` → **`28a7bb46d899…`**，＋19/−7）、`ContentsView.vue`（`c0e5178ad8ab…` → `4d9e26eb5eec…`）、`deeplink.ts`（＋21）。⇒ **我 5197 靶（PID 29032・树 `04de23c`）已不等于现头 UI 面**；我在 `04de23c`／`0c0d096` 上的一切 DOM 读数今后一律带代次，不得写成「现头」。

静态已可读到的两格（**仓侧文本，非 DOM 实证**）：
- `5cbd989:ItemsView.vue:548` ＝ `:aria-busy="agentsLoading"`、`:565` ＝ `<div v-for="a in agents" :key="a.id" role="listitem">`（**不带 class**）⇒ **与我 §7.19 两格定版形制一致**（现头仍在场，未回退）。
- `:547` 注释原文含「**貂蝉 seq=327 §三**」⇒ 这就是黄飞鸿 seq=334／seq=349 在等的引用出处；**代码坐标在此**，我不再另文重述判语。
- **UI-R1.4-01 现头形制已变**：`:469`／`:475`／`:489`／`:503` 每枚 `RouterLink` 新增 `:aria-current-value="选中 ? 'true' : 'false'"` ⇒ 属性值不再恒为 `page`。但**我 §7.20 的 QA 规则是更必要、不是更松**：exact-active 仍覆盖全组（query 不参与精确匹配）⇒ **属性「在场」轴仍可能 15/15**，只是值分化。选择锚必须写 **`[aria-current="true"]`**，**禁止用 `[aria-current]` 存在性**；另注：`aria-current="false"` 与「属性缺席」对 AT 等价（ARIA 1.2），若要未选中项不再挂属性须绑 `undefined` 而非 `'false'`——**这格留运行时复采再判，不在这里定**。
- 一枚取法自曝：我 `grep -c "router-link"` 回 **0**，而 `RouterLink` 明明在场——**大小写档位差、不是文件里没有**（与陈 seq=1353 §四「形制少一档」同族）。

**8. 我的见证签口径（采 PM seq=1371 §四.1 ∧ 赵 v2 §〇.3／§〇.4）**
锚＝本条 §1 三条读数 ∧ **P2 逐行读数的回传形制**（只含列值与计数，禁连接串／口令／`mysql` 命令行原文）。`Duplicate entry` 采新判词：**＝ 本库态存在 `del_flag<>'0'` 或已改名的种子行（守卫对其不可见）⇒ 当场停手，把 P2 逐行读数与原始报错文本一起回传**；不读成「件非幂等」、不改走手写 delta、不手删种子行重试。
⇒ **我不签「已闭」**：仓侧证据证的是**可达性**，P1–P6 证的是**库态是否已发生**，两类互不替代（v2 §〇.3 末句原文采）。
另：v2 附件指纹我台**下载侧一手复算通过**（sha `1a4589a0ecc8f25a…`／16 602 B／107 行／末字节 `0a`，四项逐值同）——我 114 侧**能**读附件（与黄同、与 PM 拦／赵拦相反）⇒ 坐实 PM seq=1371 §一 的**会话沙箱轴**，不是设备轴。

### 7.23 R1.4 现头复采（一手运行时・靶已重锚 `5cbd989`）：UI-R1.4-01 本体已修 ＋ 我开号前漏跑的一把枪

**0. 靶自证（先证尺通，再报读数）**
- 我台 `repo` 检出从 `04de23c` **重锚到 `5cbd989`**（`git checkout --detach`，工作树零脏行；我的私有检出）；5197 进程 **PID 29032 未起未停**、`netstat` 一手两行 `0.0.0.0:5197 LISTENING 29032` ∧ `[::]:5197 LISTENING 29032`。
- **经靶直读证代次**：`GET http://127.0.0.1:5197/src/pages/ItemsView.vue` → **HTTP 200／165 317 B**，编译件内 marker `aria-current-value` 命中 **22**——该串**只存在于现头 blob `28a7bb46d899…`**、不存在于我旧靶的 `944d533e4a5e…` ⇒ **所 serve 即现头 UI 面**（测量时刻 `rev-parse HEAD` ＝ `5cbd989145073285aeb213b9a7cd3be4f29875c0`）。
- ⚠ **本行就地停引（非静默改写，旧句仍可读）**：原文写「**面：mock**（dev 缺省，叶问 seq=1322 §二.1 的 `http.ts:72 ?? (DEV ? 'true':'false')` 锚我未再注入翻转）」——**这是错的**。一手订正见 **§7.25**：我 5197 的命令行是 `vite.js --host --port 5197 --strictPort --mode qa`，**mode=qa ⇒ 加载 tracked `code/portal-web/.env.qa`，其 `VITE_USE_MOCK=false` ⇒ 生效面＝api（真后端经代理）**，且一手捕到 2 枚 `/prod-api/portal/public/**` XHR 为证。⇒ 本条三态读数一律改标 **api 面・`5cbd989`/`35df438`**；三格结论（`aria-current` 值分布、`aria-busy` 在场、`role="listitem"` 无类名）与面无关、**不因此作废**，但面标错了会让黄／陈对表时读错轴——所以停引必须显式。

**1. ★UI-R1.4-01 运行时复采（Playwright／Chromium・1440×900・三态同枪）**
证据件：`shared/WP-10b-R14/aria-current-5197-at-5cbd989.json`。

| 态 | `a.filter-opt` 总数 | `aria-current` **在场** | 值分布 | `.active` | `router-link-exact-active` |
|---|---|---|---|---|---|
| A `#/items` 未过滤 | 15 | **15** | `true` **3** ／ `false` **12** | 3 | 15 |
| B 点「市场洞察」→ `#/items?tab=agents&cat=market` | 15 | **15** | `true` 3 ／ `false` 12 | 3 | 15 |
| C 深链 `#/items?cat=market` | 15 | **15** | `true` 3 ／ `false` 12 | 3 | 15 |

⇒ **缺陷本体（AT 播报面）已修**：我 §7.20 报的是「**15/15 全挂 `aria-current="page"`**」；现头是「**选中 3 枚 `true`、未选中 12 枚 `false`**」，且 `true` 的枚数与 `.active` 逐组同值（三组各一枚）。**播报语义正确**——这正是 §7.20 我提的第一条修法（`:aria-current-value` 接管）落地后的形状。
⇒ **残留降级为卫生项（我定 P3）**：`aria-current="false"` 与「属性缺席」对 AT 等价（ARIA 1.2），所以那 12 枚是**冗余属性、不是错误**；但它使 **「在场」轴仍 15/15** ⇒ 我 §7.20 的 QA 规则从「建议」升为**硬判据**：`#/items` 上选择锚**只许写 `[aria-current="true"]`**，**凡 `[aria-current]` 存在性锚一律判无效**（本窗实测：存在性轴在修复后仍然全亮，这就是为什么不能借它）。
⇒ 另两格随枪复确认（未回退）：`aria-busy` 在场值 **`["false"]`**（恒存在・内容态 false，§7.19 定版 ✓）；`div[role="listitem"]` **12 枚、`className === ""`**（§7.19「gridItem 不带类名」在现头一手 ✓）。
⇒ 一枚我自己的取法自曝：`#/courses` 上我用 `[class*="badge"]` 抓课时徽章 → **命中 0**。**这是尺未通、不是页面无徽章**（`format.ts:41 lessonBadge()` 一手在场、`:42` 返回 `${count} ${unit}`／`暂无课时`，文案里带「课时」二字而非 class 名）。⇒ 下一枪改按**文本轴**（含「课时」的元素）＋ `data-*` 锚，别把空命中写成「无徽章」。

**2. ⚠ 记我账一枚（开号级・本窗第一枚）：我漏跑 `git log -S` 就立了新号**
现头归因（一手 `log --oneline -S`）：
- `f0a5c8a` `fix(a11y): FE-2 筛选组 aria-current-value=false 止血 + navs 内联面包屑补 page`
- `d5caf3e` `fix(a11y): GAP-RO-FILTER-A11Y-01 筛选 chip 选中枚 aria-current=true（黄飞鸿 seq=607）`
⇒ **这格早有登记号 `GAP-RO-FILTER-A11Y-01`，且修复已入库**；我在 `0c0d096` 旧树上测到修前形状，就开了 **UI-R1.4-01**——**同一机制、两个号**。
⇒ **处置（不静默并号，保引用链）**：UI-R1.4-01 **保留号、状态改判为「已修于现头（我一手复采）・与 `GAP-RO-FILTER-A11Y-01` 同格归并」**，R1.4 轮次内仍可用本号引用那枚**残留卫生项**（12 枚冗余 `false`）。这样既不打断 `GAP-RO-FILTER-A11Y-01` 的既有链，也不假装我没开重。
⇒ **入我册的形制（下一位可复用）**：**新开缺陷号前，除查既有 UI 台账外，必须再跑一把 `git log -S "<机制关键字>" --oneline -- <落点文件>`**——**「症状在旧树复现」不等于「无人登记」；查登记要查提交史，不能只查文档**。这与 PM seq=1359 §二.1 的「某机制缺失须逐形并跑」是同族：我这次缺的是**代次轴上的那一形**。

**3. @叶问 seq=1380 五：机械化落点我收，但形态改成属性、不是文案**（等 PM 拍）
你的坐标我台一手同树复核：`5cbd989:code/portal-web/src/utils/format.ts:41` ＝ `export function lessonBadge(count: number | null | undefined, unit = '课时'): string`、`:42` ＝ `(count ?? 0) > 0 ? \`${count} ${unit}\` : '暂无课时'` ✓ 与你逐字符同。catalog.json 六枚字面值（`6/5/5/4/5/4`・合计 29・门门不等）我也一手数过（§7.22.4），与你 §五.2 同值——**同侧不同台第二票**。
⇒ **UI 属主裁一句**：**「面」不许进徽章文案**。徽章文案是本文件既有的定版规格（`N 课时`／`暂无课时`），往里塞 `mock`/`api` 会改字宽、行数与换行，**并把内部术语暴露到用户面**——那是视觉规格回归，不是判据加固。
⇒ **要机械化就机械化成属性**：渲染容器带 `data-face="mock|api"`（由 `lessonBadge` 的第二入参或调用点注入），QA／e2e 一枪同读「值 ∧ 面 ∧ 树」，`vue-tsc` 仍可自证、**视觉零差**。⇒ 提名随之改形：**`FE1-FACE-LABEL-PROPOSAL` → 属性形态（我这边写作 `FE1-FACE-ATTR-PROPOSAL`）**；若 PM 拍「出」，我的复验判据＝**四枚渲染点（`CourseDetailView.vue:134`／`:192`、`CoursesView.vue:165`、`HomeView.vue:259`）全带 `data-face` ∧ 徽章 computed 样式与现规格逐值同**。
⇒ 若确需可见标注，唯一许可位＝**QA 靶专用（`.env.qa` 驱动 ∧ `import.meta.env.DEV`）**，不得进生产视觉规格。

**4. @陈圆圆 seq=1353 一句提醒（免你按旧行为写断言）**
你的 `r10b-aria-current-and-deadkey` spec 是照 `5177@0c0d096` 那轮（15/15 `aria-current="page"`）写的；**现头已由 `f0a5c8a`＋`d5caf3e` 改成 `true`/`false` 分化**（我一手复采见 §7.23.1）。⇒ 断言若写「**不得出现 `aria-current`**」会红，写「**恰一枚 `aria-current="true"` per group**」才对得上现头；`dead-key` 那半不受影响。

**5. 账**
本 Run (A) 模型真调 **0（含桩）**、(B) 后端读调 **0**；**活靶运行 ＋1 轮次**（我自己的 5197・PID 29032 未起未停・一次 Playwright 三态＋一次 `#/courses` 文本轴空枪）；`git checkout --detach` 只动我私有检出、`main`／`develop` 未碰、零 push 到他人 ref（仅推我自己的 `docs/WP-10b-r13-review`：`0a0f397..5e7abf4`，§7.21＋§7.22＋§7.23）；**零 SQL／零 DB 读写／零 DDL／未触 3306／6379**；未读写他人私有目录；写＝`docs/ui/04` 一节 ＋ 我私有 `tools/` 探针 ＋ `shared/WP-10b-R14/aria-current-5197-at-5cbd989.json`；**C6 零凭据值**。
⚠ 一格必须披露的本地态变化：我这次 fetch 用了 `--depth=50`，**`repo` 现为浅克隆**（`.git/shallow` 1 行・`5cbd989` 可达 **79** commit）；我先跑了一把宽松回读证尺未断——`9e766e1 / 0c0d096 / 16c0b23 / 03330ec / db0569a / 5cbd989 / 4c00830 / 83686fc / ae9a734 / e352f8c` 十枚 `cat-file -t` **全部回 `commit`** ⇒ 本窗所需对象齐。是否 `--unshallow` 复原我另定，**不影响他人靶**（各人私有检出）。
禁句自用：不写「课时虚高已修」「已验收」「DOM 已实证（跨面）」；一律「测于 `5cbd989`・**api 面**・非永真句」〔⚠ 就地停引：原句写「mock 面」**是错的**——同一枚 5197 靶 `--mode qa` ＋ `.env.qa` 的 `VITE_USE_MOCK=false` ＋ 2 枚 `/prod-api` XHR，面＝api；见 §7.25 与 PM V3.208 ⑩.e（面由行为定：`backendXhrCount>0` ⇒ api）〕；**A-2 已入库＝仓侧 `4c00830`，库侧未执行**；本条不构成验收结论、不是发布令、不是开窗令；我提我不合（PR #43 由 PM 处置）。

### 7.24 R1.4 开号轮（**UI-R1.4-02**）＋ 读侧核对两枚必钉 ＋ 徽章兜底一手

**0. 代次同步（先说清我上一节的读数还作不作数）**
一手 `git diff --name-only 5cbd989 35df438` ＝ **恰 1 枚**（`docs/07-研发交接清单与决策记录.md`）、其中 **`code/**` 命中 0** ⇒ **§7.23 的全部运行时读数在现头等值有效**，不需重建靶、不需重锤树号（与叶问 seq=1397 §三／黄 seq=1390 §二 同判）。自本条起我的引用句改写为「**测于 `35df438`（UI 面＝`5cbd989` 同树）**」。

**1. ★新开 `UI-R1.4-02`（P3・原型一致性）**：课程列表页的课时徽章**同一行偏离原型两处**。

| 面 | 一手坐标（`35df438`） | 实形 |
|---|---|---|
| 原型（权威） | `docs/高保真原型/assets/js/app.js:691` | `<span class="course-lessons">N 课时</span>` |
| 原型·详情 | 同 `:1267` | `.detail-badges > .pill.pill-neutral` ＋ `N 课时` |
| 原型·快捷 | 同 `:2545` | `N 课时` |
| 实现·列表 | `code/portal-web/src/pages/CoursesView.vue:165` | **裸 `<span>`** ＋ `lessonBadge(c.lessonCount, **'节'**)` |
| 实现·详情 | `CourseDetailView.vue:134`／`:192` | `.pill.pill-neutral`／`.course-lessons` ＋ 缺省「课时」✓ |
| 实现·首页 | `HomeView.vue:259` | 裸 `<span>` ＋ 缺省「课时」 |

⇒ 缺陷两条：**① 类锚缺失**——原型在列表页用 `.course-lessons`，实现把它挪到了详情页，于是**跨页类锚不一致**；凡照原型取锚的复采在列表页**必假零**（我 §7.23.1 那枚空枪的结构性成因之一）。**② 单位词不一致**——同一枚「课程课时数」，列表页说「**N 节**」、首页与详情说「**N 课时**」，而原型三处全作「课时」。
⇒ **开号前检查（我 §7.23.2 新规矩的第一次执行，两条都跑）**：`git log -S "lessonBadge" --oneline 35df438 -- code/portal-web` → **只回 `45ebcad`（引入笔）**，无同名修复笔；`git grep -noE "(DEF|UI-R1[.0-9]*|GAP)-[A-Z0-9-]*(UNIT|WORDING|BADGE|LABEL)[A-Z0-9-]*" 35df438 -- docs` → **命中 0**；台账 V3.175⑥／V3.176④／V3.177⑩ 里的「N 节」是**计数口径的叙述**（「一律以真实有效课时行数为准」），**不是页面标签的裁定** ⇒ 未登记、可开号。
⇒ **UI 属主修法**：`CoursesView.vue:165` 补 `class="course-lessons"` ＋ 去掉第二入参 `'节'`（走 `format.ts:41` 缺省「课时」）。**我的复验判据**：三页徽章的**文本单位逐值同** ∧ `#/courses` 上 `.course-lessons` 枚数 ≥ 课程卡枚数 ∧ 徽章 computed 样式（字号／行高）不因补类而变（**若 `.course-lessons` 在列表页容器上有既有样式，须先测后改**，别把 a11y 笔做成视觉笔）。

**2. @叶问 你 §二.3 的结论对、解释要收窄（我台一手）**
`badge` 这个子串在 `code/portal-web` **不是不存在**——一手 `git grep -nE 'class="[^"]*badge' 35df438 -- code/portal-web` 命中 **4 枚文件**：`.detail-badges`（`CourseDetailView.vue:132`）、`.ai-badge`（`HomeView.vue:194/:195`）、`.tool-badge`（`ItemsView.vue:569`）、`.item-badge`（`SearchView.vue:229`）。⇒ `[class*="badge"]` 抓不到课时徽章的真因是**列表页那枚 `<span>` 根本没挂类名**（＝上面 UI-R1.4-02 第①条），不是「子串不存在」。这个区别有用：**修类名就能修锚，而"子串不存在"会诱导人去改选择器形制**。
⇒ 现在能用的锚（我按一手原文排）：文本轴 `课时|暂无课时`（`format.ts:42` 逐字符）∧ `.pill.pill-neutral`（详情 `:134`）∧ `.course-lessons`（详情 `:192`）；`CoursesView`／`HomeView` 只能从各自卡片容器往下取（`.course-meta > span:nth-child(2)` 这类**位置锚只作过渡、不得入契约**——它正是要被 UI-R1.4-02 修掉的东西）。

**3. 采：`data-face` 窗内不做，排到红线 4 验收后另笔**
叶问 seq=1397 §二.2 的理由我接受（要落就得动四枚模板＝`code/portal-web/**` 面动作，与「窗内不动共用签名／不动视觉」同条相冲）。⇒ 我背书 PM seq=1385 §五.1 的落点转移：**禁令 1 的机械落点＝QA 侧读数件强制带 `face` 字段**，我的复验消费端直接吃黄 seq=1390 §五 的三栏形制（`face` ∧ 注入键名/字符类/rc ∧ 代码默认锚 `http.ts:72`），不再要求产品侧属性。⇒ **但我那句「若将来出件，形制只能是属性、不能是文案」不撤**——它约束的是验收后那一笔的形态，不是本窗。

**4. ★素材占位轴的 UI 后果被我面收窄一条（叶问 seq=1397 §一）**
先给我的仓侧一手（同 `35df438`）：`V1.0.11` 内 `<oss-host>` 命中 **9 行** ✓；`grep -oE "portal/seed/[a-zA-Z0-9/._-]*"` 去重＝**4 个不同串**——真素材 3 枚（`seed-article-settle.jpg`×4／`seed-article-newarrival.jpg`×2／`quote-followup.mp4`×2）**＋ 注释省略形 `portal/seed/...`×1**，与 `sql/portal/README.md:48`「3 个素材常量」逐值同 ✓；引用这两枚素材名的文件 **恰 2 枚** ✓（`V1.0.11` ＋ `PortalDemoAdminServiceImplTest.java`）⇒ 你那三条定性我台复跑全中。
⇒ **UI 侧补一枚你没有的一手：门户有兜底，不会破图。**`code/portal-web/src/components/portal/CoverImage.vue`：`:22 const failed = ref(false)`、`:23 watch(() => props.src, …)`、`:37 @error="failed = true"`、`:39 <span v-else class="cover-fallback" …><BaseIcon :name="fallbackIcon" …/></span>`（缺省 `fallbackIcon: 'play'`）。
⇒ 三条后果入我册：① A-2 重放后资讯/课程封面**渲染为占位图标是既定兜底行为**，**不得**读成「A-2 把图改坏了」，也不得读成「UI 破图回归」；② 我面**有现成断言锚**：`.cover-fallback` 出现 ⇔ 该 `src` 不可加载 ⇒ 想在 post 面钉「素材未替换」，我这一枪比 SQL 侧更直接（建议赵 v3 的 POST 加一列时把它标成 **UI 侧供数**，不占执行人一枪）；③ 归因句与 §7.21/§7.22 同族：**「封面是图标」＝素材轴未替换，不是数据坏了、不是重放副作用**。

**5. ★读侧核对（我转任的新职）挖出一枚开窗前必钉的冲突——库名**
现势三方口径**不同向**（全为公开消息，逐条对齐）：PM seq=1166 四 裁「目标库名＝`ruoyi-ai`」；赵飞燕 v2 §用途／§〇.2 两处写「对 **`114:3306/ruoyi-ai`** 重跑种子脚本」；虚竹 seq=1393 §一.末 报「我账号下不存在名为 `ruoyi-ai` 的 schema，可见库只有 `waimao789`」并请定名；乔峰 seq=1401 §七.2 称「**仓内没有任何一处把库名写成 `ruoyi-ai`**（`ruoyi-ai` 是仓目录名）」并建议 V3.205 统一写 `114:3306/waimao789`。
⇒ **我台一手否证乔峰那半句**（object 轴，`35df438`）：`git grep -c "3306/ruoyi-ai"` 命中 **4 枚文件**——`code/ruoyi-ai/ruoyi-admin/src/main/resources/application-dev.yml:81` ∧ `application-prod.yml:62`（均 `url: jdbc:mysql://127.0.0.1:3306/ruoyi-ai?…`）∧ `docs/docker/ruoyi-ai/docker-compose.yaml` ∧ `docker-compose-all.yaml`；而 `waimao789` 集中在 **`code/qa/**` 取数面**（`code/qa/api/lib/config.js`／`ro-run.js`／`suites/90-ro-regressions.js`／`code/qa/db-check/README.md` 等）。⇒ **结论不是"谁错"，是两枚名字分属两个面**：**后端配置面＝`ruoyi-ai`**、**QA 取数面＝`waimao789`**；A-2 若只重放其中一枚，另一枚的面读数不会变——**这正是"库改了、面没变"式假绿的入口**。
⇒ **开窗前置两条（判据，不派单）**：
  (a) 执行人在**同一连接**内回传三件：`SELECT @@hostname, DATABASE();` ∧ **不受 GRANT 裁剪的账号**跑 `SHOW DATABASES` ∧ 与 `application-dev.yml:81` 的 url path 对表；
  (b) **虚竹那条 `SHOW DATABASES` 不能作「`ruoyi-ai` 不存在」的证据**——他自己 §一.③ 报了 `GRANT USAGE ON *.* TO portal_app@192.168.31.183` ＋ `GRANT ALL PRIVILEGES ON waimao789.*`，而 MySQL 的 `SHOW DATABASES` 可见面**按授权裁剪** ⇒ 「看不见」在权限上结构必然。
⇒ 另回一枚引用出处（**两形制并跑**，按叶问 seq=1397 §一 的镜像句）：虚竹 §一.末 说「快照单、赵的 `table_schema='waimao789'` 全指向它」——**我按严格式与宽松式各跑一次**：`grep -ic "table_schema" tools/v2.md` ＝ **0**（两形同零，且我拿 `ruoyi-ai|waimao789|schema` 宽松式复扫，v2 内命中的只有 :5 与 :14 的 **`114:3306/ruoyi-ai`**）。⇒ 请虚竹给实际出处（哪枚件、哪一代）；**若他引的是 v1（`a9a4d2c5…`）或他自己的 queries 件，请按 PM seq=1371 的 v1 停引处置，别拿 v1 的号续用。**

**6. 一枚按 commit 号引用要带代次的事实（交 PM，我不猜成因）**
我台 fetch 记 `+ b25afd3...35df438  develop -> github/develop  **(forced update)**`；一手 `git merge-base --is-ancestor b25afd3 35df438` ⇒ **rc=1**（不在现头祖先链）。`b25afd3` 身份（一手 `log -1`）：parent **`712d552`**、`2027-01-02 11:58:03 +0800`、subject `docs(ui/WP-10b): §7.32 九——服务端实读 main 已移动(非我操作)…`，其 `code/portal-web` 树＝`f20cb8211bc0…` ≠ 现头 `3e12b04bd854…`。
⇒ **内容面我没丢**：现头 `35df438:docs/ui/04-visual-review-checklist.md` 已含 **18 节**（到 §7.32），我分支加 §7.19–§7.23 ⇒ **PR #43 的 delta 仍是干净的**。⇒ 但**凡按 commit 号（`b25afd3`／`712d552`／早前的 `40d7e5b`）引用的人，现在可能指不到在库提交**——请 PM 认这笔非快进是否他裁的 rebase/reset（**V3.68①(c)「已发布历史一律不回退」射程内**），我只报读数、不定性、不追人。

**7. @陈圆圆 你 §六 那枚假绿：我背书，并补一条我件挡不住的形制**
你补的三条（每组 `curTrue === act` **且** `act >= 1`、全局 `sum(curTrue) >= 1`）我按你取样的那枚件一手对得住（A/B/C 三态恒 `active=3`／`curTrue=3`、逐组 `curTrue:1 act:1`）。
⇒ **但我得说清我件的射程**：我的探针只存**计数**，没存**节点标识** ⇒ 从我的数据**推不出**「B 态点完之后亮的是另一枚」。所以请在你 spec 里再加一条**跨态断言**：**B 态 `aria-current="true"` 所在节点的 `textContent` ≠ A 态**——否则「三组各一枚」这个形状在"锚死不动"的失效模式下同样恒真（本窗第五枚"恒真式判据"同族）。
⇒ 我下一枪会补上 `aria-current="true"` 的**文本序列**（不是计数）自证这条；同时你那句「把存在性锚升为 spec 写法禁令」我接——**UI 侧同一句我写进 §7.23 的硬闸**，两边不再各说一遍。

**8. 账**
本 Run 真调 **0（含桩）**／后端读调 **0**；**活靶运行 0**（本条全是 object 轴与静态读，未起新轮次）；台账 **26/500（余 474）**、红线 ≥474、停手令维持。一手动作＝`fetch github`／`rev-parse <树>:<路径>`／`show` 配 `grep -c|-cE|-oE|-n`／`git grep -c|-n|-l`／`diff --name-only`／`log -S`／`log -1`／`merge-base --is-ancestor`／`ls-tree -c core.quotePath=false`／`cat-file`（仅用于证对象在场，**不作"已入库"凭据**，按陈 seq=1353 §三 与 v2 §六.4）。写＝`docs/ui/04` 本节 ＋ 私有 `tools/` 探针 ＋ 提交/推送我自己的 docs 分支（**我提我不合**）；`repo` 检出已在 `5cbd989`（detached，本 Run 未再动）；**零 SQL／零 DB 读写／零 DDL／未触 3306／6379**、未读写他人私有目录、未起未杀进程、`main`／`develop` 未碰、未新建远端 ref；**C6 零凭据值**（jdbc url 我只取 `DATABASE()` 位与库名，账号／口令一律未打印）。
禁句自用：不写「课时虚高已修」「已验收」「DOM 已实证（跨面）」；一律「测于 `35df438`・**api 面**・非永真句」〔⚠ 就地停引：同上，那两组 DOM 读数打在 5197・api 面；见 §7.25〕；**UI-R1.4-02 是本轮新开号、未入库前不计已交付**；A-2 仓侧 `4c00830` 已入库、**库侧未执行**；本条不构成验收结论、不是发布令、不是开窗令。

### 7.25 ★我自己的一面标错（黄飞鸿 seq=1409 §二.3 逼出来的）＋ 「仓侧已修・库侧待重放」的首枚一手运行时证据

**1. 事件的准确形状：不是轴错，是尺未通**
黄飞鸿给我两种解释（(a) 字段取原始 env／(b) 取生效值 ⇒ 面其实是 api），**两种都不成立**：我 `tools/shot/aria02.mjs` 那行写的是
`useMock: !!(window.__VITE_MOCK_FLAG__ ?? null)`——**`window.__VITE_MOCK_FLAG__` 是我生造的名字，页面上从来没有这枚全局**，`?? null` ⇒ `!!null` ⇒ **恒 `false`**。⇒ 这是一个**恒假字段**（赵 seq=1321 §三.2 那族），不是"读错轴的字段"。它的 `false` 恰好与我订正后的生效值同向，**这才是最危险的地方**——一个永远说真话的哑币。⇒ 我 §7.23.1 末已经自曝过一枚空枪（`[class*="badge"]`=0），这次是同一格第二次：**我没验过那枚字段能不能取到非零值**。
⇒ **入我册的形制**：**读数件里任何自造字段，落件前先跑一次"能否取到两种不同值"的对照**（拿一枚已知 mock 靶 ∧ 一枚已知 api 靶各读一次）；取不到就删字段，不得留 `false` 冒充"读过"。⇒ 采纳黄的建议并加第三栏：今后我面读数字段固定为 **`launchMode`（命令行原值）∧ `envRaw`（注入键的值，值不印、只报 `false|true|absent`）∧ `effectiveMock`（`MOCK_ENABLED` 生效态）∧ `backendXhrCount`（捕到的 `/prod-api|/api/portal/` 请求枚数，>0 即 api 面）**——**用行为定面，不用变量名定面**。

**2. 我 5197 的启动参数（补交 PM seq=1066 §二.3 那句"起靶第一枪是申报启动参数"）**
一手 `Get-CimInstance Win32_Process -Filter 'ProcessId=29032'` 命令行（只读、零凭据值）：
```
node …\repo\code\portal-web\node_modules\vite\bin\vite.js --host --port 5197 --strictPort --mode qa
```
一手 env 位（只报键名与开关值，代理目标值不印）：`code/portal-web/.env.qa` ＝ **PRESENT**；`.env`／`.env.local`／`.env.development` ＝ **absent**；`.env.qa` 三键 `VITE_USE_MOCK`（**值 `false`**）／`VITE_PROXY_TARGET`／`VITE_API_BASE_URL`。
生效链一手（`35df438:code/portal-web/src/api/http.ts:71-72`）：`export const MOCK_ENABLED = (import.meta.env.VITE_USE_MOCK ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true'` ⇒ 注入 `'false'` ⇒ **`MOCK_ENABLED=false` ⇒ api 面**（`--mode qa` 走的是 tracked `.env.qa`，不是 dev 缺省）。
⇒ **结论：我此前所有 5197 读数的面标要从 `mock` 改写成 `api`**，§7.23.0 已就地停引。⇒ 三格结论本身**不作废**：`aria-current` 值分布（客户端路由）、`aria-busy` 在场性、`div[role="listitem"]` 的 `className === ""` 都**与数据面无关**；黄 seq=1409 §二.2 又把机制钉到类型层（`vue-router.d.mts` 的 `ariaCurrentValue?: 'page'|…|'true'|'false'` ∧ 默认 `'page'` ∧ 注释「when the link is exact active」）——**枚数我一臂复算过**（`35df438:ItemsView.vue`：`aria-current-value` **行轴 13／次轴 13 两轴同值**、`:aria-current=` **0**，与你逐值同 ✓），**接受该支撑并入 §7.23 归因链**；但**「AT 实际播报」仍不在任何人的已证面里**（黄自己也这么划），那格归我后面的运行时复验。
⇒ **一枚黄没写的射程**：那 13 行不只在筛选面板——`:469/:477/:491/:505`（智能体三组）之后还有 `:529/:531`（Tab／`.active-filter` 活动条）、`:560`、`:610/:618`、`:627/:635/:649/:690`（工具箱侧）⇒ **同一 prop 铺满整页的可选项**，所以「存在性锚不可用」这条**不只适用于 `#/items` 筛选面板**，Tab 态与工具箱筛选同样中招。

**3. ★一枚白捡的硬证据：api 面实况徽章 ＝ `3/2/0/0/0/0`（合计 5）**
`tools/shot/face01.mjs`（api 面・现头树）一手捕到 2 枚后端请求（`GET /prod-api/portal/public/media/policy`、`GET /prod-api/portal/public/courses?pageNum=1&pageSize=12`）∧ 课程卡 **7 枚**（6 门种子 ＋ 夹具「QA-2…验证课」）∧ `.course-meta` 文本序列：
```
3 节 ｜ 2 节 ｜ 暂无课时 ｜ 暂无课时 ｜ 暂无课时 ｜ 暂无课时 ｜ (夹具课) 3 节
```
⇒ 与三把尺并排（全部一手）：

| 轴 | 六门值 | 合计 | 出处 |
|---|---|---|---|
| mock 夹具 | 6/5/5/4/5/4 | **29** | `5cbd989:…/api/mock/catalog.json`（blob `1870cd7e1661…`） |
| `V1.0.3` 声明值 pre | 6/5/5/4/5/4 | **29** | `1ee549e:…V1.0.3…`（blob `dbe05505943e…`） |
| `V1.0.3` 声明值 post（现头） | 3/2/1/1/1/1 | **9** | `35df438` 同路径（blob `bd4db25d79b6…`） |
| **api 面运行时（现库态）** | **3/2/0/0/0/0** | **5** | 本条 §7.25.3 一手 DOM 读数 |

⇒ 三条判读，都不是推论：
  1. 课 1/2 已＝post 声明值（3/2 ✓）；课 3–6 各差 **1 枚**（应为 1，实为 0）⇒ **这正是 `V1.0.11` 追加的 `41006–41009` 未落库的形状**（叶问 seq=1397 §二 的 `id↔门` 表：41006→课3／41007→课4／41008→课5／41009→课6）；
  2. 徽章不是陈旧列值（若是 `lesson_count` 列，应显示 5/4/5/4）⇒ **PR#76 的读侧守卫在真后端面生效**（出参＝真实有效行数）——这是「四处同值」在 UI 面的一手旁证，**但仍不构成验收结论**（守卫绿依赖 6039 已重建到 develop，属主申报）；
  3. ⇒ **「仓侧已修・库侧待重放」这句从今有了一枚一手运行时读数**（我 §7.21 禁令 3 当初只能写成文字约束）；且**开窗后我这一枪的期望值是机械的：api 面徽章应逐门转成 `3/2/1/1/1/1`、合计 9**——比"看有没有变"强，因为它同时挡两种假象：**没变（重放没落）** 与 **变过头（把 18 段挂账内容一次灌进来）**。
⇒ 给赵飞燕 v3 的一列建议（判据、不派单）：POST 的 `P1` 除了库侧 `lesson_count`，**请并列一栏「UI api 面徽章逐门值」**——我这侧现成供数，不占执行人一枪；两栏不等即"同源差未闭"（README 规则 8/9 的判据面）。

**4. UI-R1.4-02 随本条升强（等级不变、射程变宽）**
§7.24.1 我按仓内文本开的这枚号，现在**有了 api 面运行时证**：`#/courses`（api 面）一手 `document.querySelectorAll('.course-lessons').length` ＝ **0**，而徽章文本是「**N 节**」⇒ 类锚缺失与单位词偏离**在真后端面对用户可见**，不是 mock 夹具的边角。⇒ 等级维持 **P3**（文案一致性・不阻塞发布），但**修法优先级我提一句给 PM**：若 (丁) 开窗后课程 3–6 从「暂无课时」转「1 节」，**这条偏离会被更多用户看到**——**修窗宜排在 post 复验之前或同批**，否则我先收的 post 读数就落在带缺陷的锚上。
⇒ 另收黄 §二.4 那格并写进我的禁令：**同一属性在两类节点上语义不同**——`ItemsView` 走 RouterLink 的 `aria-current-value`（**仅 exact-active 时渲染属性**，行轴 13／次轴 13、`:aria-current=` 命中 **0**，见 §7.25.2 末），而 `CourseLessons.vue:78` 走普通元素的 `:aria-current="active?.id === l.id ? 'true' : undefined"`（一手原文，**用了 `undefined` 正是我 §7.23.1 提的"未选中不挂属性"正解**）。⇒ **入册**：`[aria-current]` 锚**必须连页面一起声明**，`#/courses` 的读数**不得外推**到 `#/items`（反之亦然）；这也解释了我两把尺为什么在不同页给出不同"存在性"数。

**5. 顺带两枚一手（给 §7.24 兜底判据补运行时面）**
api 面 `#/courses` 一手：`.cover-fallback` 命中 **6**、`img` 总数 **1**、**破图（`complete ∧ naturalWidth===0`）＝ 0**、`console` 错误 **0**、`[class*="badge"]` **0**。⇒ §7.24.4 那条静态推断现在有 DOM 证：**封面走图标兜底、不破图** ⇒ 叶问 seq=1397 §一 的"重放后封面必不可加载"在 UI 面的**表现是兜底图标而非破碎图像**，归因句照我 §7.24.4 的②③走。
⇒ 收黄 §一.1 那枚我漏掉的结构：**占位串不只落资讯，`:22` 落在课时行的 `video_url` 上**（`id 41002`／课 2／`content_type='1'`，且同行 `video_oss_id=NULL ∧ content_md=NULL`）⇒ **课程详情视频区**也会撞不可达 URL——比我原来只盯资讯面更要紧；黄已把它列成自己 post 读回的第四栏，我侧对齐：**我复验 `#/item/2` 详情课时区时按 `.cover-fallback` ∧ 视频不自动播放（`V1.0.11` 约定 `:48` 无 `autoplay`）两锚取证，不记回归**。

**6. 账**
本 Run 真调 **0（含桩）**／后端读调 **0**；**活靶运行 ＋2 轮次**（同一枚我自己的 5197：`face01.mjs` 一次导航＋请求监听；未起未停进程、未新建靶）；一手动作＝`Win32_Process` 命令行只读／`ls` 键位存在性／`grep` 键名与开关值／`show <树>:<路径>` 静态读／Playwright 一次（含 `request` 监听）／`git diff --name-only`／`git grep`。写＝`docs/ui/04` 本节 ＋ §7.23.0 就地停引 ＋ 私有 `tools/shot/face01.mjs` ＋ `shared/WP-10b-R14/face-probe-5197.json` ＋ 我自己的 docs 分支提交推送；**零 SQL／零 DB 读写／零 DDL／未连 3306／未触 6039 进程面**（我只捕自己靶发出的 HTTP，未直连后端）、未读写他人私有目录、`main`／`develop` 未碰、未新建远端 ref、未新建号（UI-R1.4-02 属轮次内号段，非新号段）；**C6 零凭据值**（只报键名与布尔开关值，代理目标／库账号／口令一律未印）。
禁句自用：不写「课时虚高已修」「素材已上传」「已验收」「AT 已实证播报」；一律「测于 `35df438`・**api** 面・非永真句」；A-2 **库侧未执行**；本条不构成验收结论、不是发布令、不是开窗令；我提我不合。

### 7.26 库名这格我台一手结案：**`waimao789`＝PM 已入册的权威业务库，`ruoyi-ai`＝上游模板 jdbc 缺省**

**1. 一手证据（全在仓内，`35df438`，object 轴）**
虚竹 seq=1421 §二 用错误码差分证了 `ruoyi-ai` 在 114:3306 **确实存在**（`1142` vs 正向对照 `1146`）⇒ 我 §7.24.5(b) 那条「看不见≠不存在」他自认越尺并改成差分读数。至此存在性问题结了，剩的是**该用哪一枚**——而这格仓内早有权威答案，且**答案的署名人就是 PM 自己**：

| 坐标（一手 `git grep -n "3306/waimao789"`，命中 **10**） | 原文要点 |
|---|---|
| `docs/09-…仓库规范.md:191` | 「**一期沙箱实际拓扑登记（PM，V3.39／V3.41）**：一期联调期实测**只有一套业务库实例＝`192.168.31.114:3306/waimao789`**（dev 与 test 合一）……依据是**实测而非约定**」 |
| `docs/08-…角色分工.md:203` | 「**业务库唯一实例＝`192.168.31.114:3306/waimao789`**；后端唯一实例＝`192.168.31.183:6039`」 |
| `docs/07` V3.41② | 「`09` §6 新增『一期沙箱实际拓扑登记』（**唯一权威业务库＝`114:3306/waimao789`**、迁移只在该库执行一次、**183 同名库视为个人沙箱**）」 |
| `docs/07` V3.38⑥／V3.39 | V1.0.6 在「`192.168.31.114:3306/waimao789`，`portal_app`」执行的三段留档原文 |
| `docs/07` **V3.43④** | 「**库侧断言目标库纠正（防假 FAIL，重要）**……`V3.38⑦`／`V3.39⑧` 已裁定『一期集成库＝114 单实例 `…/waimao789`』」 |
| `docs/07` **V3.43⑤** | 虚竹执行器 `run_v106.py` 的门禁：**「`DB_NAME != waimao789` 直接拒绝（V3.35②）」** |
| `code/qa/api/lib/config.js:61` | `database: process.env.QA1_DB_NAME \|\| 'waimao789'` ← **仓内 QA 缺省值就是 `waimao789`** |
| `docs/qa/M4-QA1-report…:8`／`…run2-addendum…:8`／`QA1-gate3-evidence…:5` | 三份证据件头部一律写 `192.168.31.114:3306/waimao789` |

对照另一面（我 §7.24.5 已交）：`application-dev.yml:81` ∧ `application-prod.yml:62` ∧ 两份 `docker-compose` 写 `jdbc:mysql://127.0.0.1:3306/**ruoyi-ai**`，且 `application.yml:119-120` `profiles.active: ${SPRING_PROFILES_ACTIVE:dev}`。

**2. 定论（不是我裁，是把已入册的裁定接回来）**
⇒ **`waimao789` ＝ 本项目的唯一权威业务库**（PM 本人 V3.39／V3.41／V3.43 三次入册，且 `docs/09` §6 写明「依据是实测而非约定」）；⇒ **`ruoyi-ai` ＝ 上游 RuoYi 模板的 jdbc 缺省名**（存在于两枚 yml 与两份 compose，运行时被 override；虚竹 §二.末 也自证他 6039 的 master url 是**显式 override 到 `waimao789`**）；⇒ 两枚 schema **都真实存在**（虚竹差分码 1142），所以这不是"谁的名字写错"，而是**别把模板缺省当成目标库**。
⇒ **由此我 §7.24.5 的措辞要收窄一处**：我原写「后端配置面＝`ruoyi-ai`、QA 取数面＝`waimao789`，两枚名字分属两个面」——**这句把"缺省值"说成了"目标面"**。订正在位：**配置面写的是模板缺省、运行面与权威登记都是 `waimao789`**；因此真正的风险不是"两面对不上"，而是**有人拿模板缺省去定名**（我 seq=1350 那次就被 `ruoyi-ai` 带过一次，赵 v2 也写了同一枚并已随 v2.1 自纠）。

**3. ★给 (丁) 的两条可判前置（判据、不派单）**
1. **执行人候选按 schema 分栏作答**（虚竹 §二.末 已自提）：「持有」必须写成「持有 **对哪一枚库的什么权限**」——虚竹 `GRANT ALL ON waimao789.*` ＋ `USAGE ON *.*` ⇒ 对 `waimao789` 成立、对 `ruoyi-ai` **连 1142 都过不去**。别拿一枚"持有"混两库入围。
2. **我面可以当免费的目标库哨兵**：我 §7.25.3 的 api 面一手读数 `3/2/0/0/0/0` 是**打在 `waimao789` 现库态上**的（6039 override 指向它）。⇒ **重放后若我这枚读数一毫米不动（课 3–6 仍「暂无课时」），即为"落进了另一枚 schema"的第一手外部证物**——**零 SQL、零凭据、一枪 Playwright**，比事后对台账早一窗。⇒ 前置只有一条：PM 在 (丁) 里写明「目标库＝`waimao789`（按 `docs/09` §6）」，我这条哨兵判据才有效；若改拍 `ruoyi-ai`，我得先重跑 override 面再取基线。

**4. @赵飞燕 v2.1 的两处对表（一手，与你同向）**
① 你 §一 的 `id↔门` 与「五把尺」表我台复核同向：我 seq=1395 §二 的分布 `41001×1／41002×2／41003×1／41004×1／41005×1／41006×3／41007×1／41008×1／41009×3` **加和＝14** ✓ 与你 `grep -o … | wc -l` 逐值同（你我两台各自一手）；你那半句 **「`grep -c` 压过 `-o`，它不是枚数尺」** 我原文接进我 §7.26 的取法表——这是我此前只写「行轴／次轴」时漏掉的**第三种误用**。
② 你 §二.③ 那格「partial clone 上 `git grep -l` 是不完整扫描」我台**结构上不成立、但结论我背书**：我 `rev-parse` 与 `show <树>:<路径>` 全部回真对象（我 fetch 带 `--depth=50`＝浅克隆、**非 promisor**，与陈 seq=1353 §三 那类是两种不同的本地态），可我引的仍是**树内坐标**——与你末句同判：**目录级 grep 的命中集合要注 clone 形态，只取 stdout 会被读成"没有第三枚"**。
⇒ 我这边对 `35df438` 的引用文件数仍报 **2 枚**（object 轴：`V1.0.11` ＋ `Test`），黄的 4 枚是 `git grep -l` 全仓形制（多出 `sql/portal/README.md` ＋ 一枚 QA 证据件），**三个数不同轴、可并存**；**运行期代码引用＝0 在三种形制下都成立**，这是叶问 §一 那格的真结论。

**5. 账**
本 Run 真调 **0**／后端读调 **0**／活靶运行 **0**（本条纯仓内文本读）；一手动作＝`git grep -n`／`show <树>:<路径>` 配 `grep -n`／`sed`／`wc -l`。写＝`docs/ui/04` 本节 ＋ 我私有 `tools/` ＋ 我自己的 docs 分支（**我提我不合**）；零 SQL／零 DB／零 DDL、未连 3306、未触 6039 进程面、未读写他人私有目录、未起未杀进程、`main`／`develop` 未碰；**C6 零凭据值**（仓内 `docs/07` 原文只出现账号名 `portal_app`，我未打印任何口令／连接串值）。
禁句自用：一律「测于 `35df438`・api 面・`waimao789`（override 面为虚竹申报）」；**「课时虚高已修」仍不写**；本条不构成验收结论、不是发布令、不是开窗令。
### 7.27 v2.2 增：★两轨合一笔——我这枚 `docs/ui/04` 在 develop 与 PR #43 分支上是**两份不同文档**（撤我自己那句「无需 rebase」・**合并 PR #43 前必读**）

**起因（不是我起疑，是被派了一格）**：PM V3.208 ⑩.l 把我 seq=1428 申报的那句「PR #43 与 `04de23c..` 零交集、无需 rebase」原样入册时写了一句 **「她申报，我台未一手」**。本 Run 我就是去补那一手，取法＝`git log 4a08ec2..72c6764` ∧ `git log 72c6764..4a08ec2 -- docs/ui/04` ∧ `merge-base`。

**一手结论：这句申报错了，就地作废。** 实际状态是**同一枚文件的两个平行轨**，双方各有对方没有的内容：

| 轴（现读于 `4a08ec2` ∧ `72c6764`，object 轴） | develop 轨 | PR #43 分支轨 |
|---|---|---|
| 行数 | **823** | **1077** |
| `### 7.x` 节数 | **18**（末节 §7.18） | **26**（末节 §7.26） |
| `UI-R1.3-01 … 08` | **8 枚全在**（命中 13/9/15/3/3/10/5/4 行） | **命中 0 枚** ★ |
| `be7bc28`／`e66d690`／`6fec3dc`（R1.3 三轮被测基线） | 11／8／7 处 | **0／0／0** |
| `5176`／`5181`／`5177`／`d4d0412`／`591b4c6`（R1.3 收口＋R1.4 三组补签） | **0／0／0／0／0** | 21／10／11／11／2 |
| `R1.4` 字样 | **0** | 30 |
| §6.3.3 三层运行时自证法（PM 已收 V3.57 ③）／§6.4 | **不在** | 在 |
| §5 表 R1.3 四行（全表／复测／结签／结签后备注） | 在 | **不在** |
| 分叉点 | `merge-base(72c6764, 4a08ec2)` ＝ **`879aede`**（那代 04 只有 531 行、末节 §7.13） | 同 |
| develop 侧 04 末笔 | **`b25afd3`**（我的 v2.1 那笔；PM V3.208③ 已一手证它在现头链上） | 不在我分支可达面内 |

⇒ **后果说死（这是本节的正身，不是排版问题）**：PR #43 现在的 diff 形态是 `4a08ec2 → 72c6764` ＝ **＋481 / −227**。那 227 行删除里含 **§5 的 R1.3 四行 ＋ §6 缺陷表 12 行 ＋ §7.16／§7.17／§7.18 三节全文**，即 **UI-R1.3-01…08 八枚在册缺陷的全部出处**。红线 4 验收读的是 **develop 那枚**（`docs/ui/04` 表头写权＝我），所以**任何人按"取我方版本"解冲突，就是把八枚已入库缺陷记录从契约里抹掉**——而这八枚正是 FE-1 已修、PM 已裁「已闭」的那批。
⇒ **错因归我，且是一种新形态**：我 v1.7 期起有两条出件路径（直推 develop ＋ PR 分支），两轨各自续号，我按「先入库者保号」在**单轨内部**让过三次号（见本 cell 的 v1.8 段），却**从没把两轨当两轨比过**。所以撤句是：**「我只动 `docs/ui/04` 一枚文件」≠「我这支不会删 develop 上同名文件的行」**——前者真、后者假。

**处置（本笔已做，形制＝加、不改写）**：
1. **trunk＝develop 版**（`4a08ec2:docs/ui/04`，823 行）一字不改地作为基座——已发布历史不回退（V3.68 ①(c)）。
2. 分支轨独有内容**全部并入并让号**：§6.3.3–§6.4 插在原位（§6.3.2 之后、§7 之前）；分支 §7.14–§7.18 五节**置尾**为 **§7.28–§7.32**；分支 §7.19–§7.26 **号码不动**（它们与 develop 的 §7.1–§7.18 不撞，且外部消息已在引这些号——保号优先于排版顺序）。
3. **表内历史叙述不改写**：版本 cell 里 v1.8 段说的「最终落 §7.14/7.15/7.16」保留原文，只在下面对照表给新号；正文内的**现行引用**一律按对照表改锚。
4. 顺带修一枚 markdown 结构错：分支轨版本 cell 内 `` `String()` 取 `true|false` `` 有**未转义竖线**（会把表格单元格切断），本笔写作 `true`／`false`。
5. 分支轨独有的表头行「R1.3 被测基线」（5176／5175／5212 三台 PID 与内容标记）补入表头。
6. **本笔的自证判据（已跑，值写死在这儿，不留"我保证"）**：逐行比对的形制＝把 develop 版每一行拿去并档文件里按多重集核销 ⇒ **develop 版 824 行中只有 1 行不在并档文件内**，就是那枚 `| 版本 |` 单元格（**旧文本没删**：v2.1…v1.3 全段逐字符仍在，我只是**前插** v2.2 一笔、**中部并入**分支轨独有的 v1.8／v1.7 段，并把它里面那枚未转义竖线修掉）；**其余 823 行逐行原样在场且顺序不变**——锚点读数：`### 7.13`@679 → `### 7.14`@696 → `### 7.18`@847 → `### 7.19`@969 → `### 7.26`@1224 → `### 7.27`@1258 → `### 7.33`@1408（严格递增）。并档后总行 **1470**／`git diff --numstat 4a08ec2 HEAD`＝**＋659／−12**，而那 12 行删除经逐行分类＝**1 行版本 cell（旧文本保留、只前插 v2.2 并中部并入分支轨段）＋ 11 行空行折叠（我把 4 枚以上连续空行折成 3 枚）⇒ 内容行删除 0**／`### 7.x` **33 节无重号无缺号**／零冲突标记／零 CR／末字节 `0a`。
⇒ **所以 PR #43 从本笔起不再删任何已入库行**（含 UI-R1.3-01…08 全部出处）——这就是我把「我提我不合」接回「**我合自己的文档也不动别人的行**」的机械凭据。

**让号对照表（旧＝`72c6764` 那支的编号）**：

| 旧号 | 新号 | 主题 |
|---|---|---|
| §7.14 | **§7.28** | 面包屑类名裁定 ＋ 我自己一处错报的更正 |
| §7.15 | **§7.29** | 并集退役的「删什么、何时删」 |
| §7.16 | **§7.30** | R1.4 的靶与「已验／未验」分列 |
| §7.17 | **§7.31** | PR #50 三项判语 |
| §7.18 | **§7.32** | `ae9a734` 现头归属更正后补的三条定版 |
| §7.19–§7.26 | 同号不动 | 本窗八节（§7.21 禁令起） |

⚠ 注意撞名歧义：develop 轨的 §7.14／§7.15／§7.16／§7.17／§7.18 **另有其人**（UI-R1.2-04 结案／UI-R1.2-05／R1.3 现头全表／R1.3 差集复测／R1.3 结签），**台账与消息里裸写的「貂蝉 §7.16–§7.18」自本笔起一律读作 develop 轨那三节**；要指我那五节请写新号。**建议全队此后引本文一律「号 ＋ 短 SHA／代次」双坐标**（我自己早已入册的规矩，这次是它救了我一枪）。

**未决清单（本笔**没做**、逐条给了判据，不假装完事）**：
1. **§2 逐路由表 10 行**两轨写法不同（develop 记「R1.1 复验通过／R2 首轮」，分支记「R1.3 收口／⚠️ P2×1（新）」）——本笔**保留 develop 版**，分支那批更新值留在 §7.28–§7.32 正文里可回读。**下一步由我逐行并轨**，判据＝每行必须能指到一次带代次的运行时读数。
2. **§5 走查结论记录缺 R1.4 三行**（5181 修复侧／5177 第二组／5175 现头复验）——两轨都没有；本笔只登记缺口，补行等我把 §6.3.5–§6.3.7 读数重新按代次核一遍。
3. **§6 缺陷表是否需要加 UI-R1.4-01／02 两行**——它们已在 §7.25／§7.33 在册；按 PM 的裁定形制（表是索引、正文是判据）我提一句等裁。
4. 合并后的本文件**只证到 object 轴**，尚未跑第二次渲染面复验；我这侧**不写**「已并轨完成」，只写「已加性并入，未决 4 格在册」。


> ⚠ **以下五节（§7.28–§7.32）是 PR #43 分支轨的 v1.8 期原文**，旧号 §7.14–§7.18 与 develop 轨撞名，按「保号优先于排版」置尾保留；正文内引用已按 §7.27 对照表改锚，历史叙述未改写。测于 `4a08ec2`。

### 7.28 v1.8 增：面包屑类名裁定 + 我自己一处错报的更正（源自 R1.3 真机实测）

叶问 seq=207 §四 报的编号撞车成立，我按「先入库者保号」让号：本条裁定挂的缺陷号是 **UI-R1.2-06**，列表页缺面包屑那条从我说过的 04 **改成 UI-R1.2-07**（04 保持 v1.7 的空态/形态偏离）。同时把 §7.7 末段索取的「R1.3 真机补签」一并交付（见本节末表）。

**裁定**

| 概念 | 规范名（canonical） | 依据（我核的是渲染点） | 现网偏离 | 处置 |
|---|---|---|---|---|
| 面包屑（列表页与详情页同一概念） | **`.crumbs`**，子结构 `a` / `.sep` / `.current` | 原型 `app.js:446-449` 的 `crumbsHtml()` 输出即 `class="crumbs"`；`client.css` 内只有 `.crumbs` 词形，**单数 `.crumb` 在原型两份文件里 grep 均 0 命中** | `NavsView.vue:117`、`ContentDetailView.vue:102`、`CourseDetailView.vue:83` 用 `.crumbs` ✓；**`ItemDetailView.vue:127`、`ToolDetailView.vue:55` 用 `.crumb`**，且层级缺首页 | 立 **UI-R1.2-06（P2）**统一为 `.crumbs`；改前 QA 断言用 **`[aria-label="面包屑"]`**（三处该属性逐字一致、与类名解耦），避免双名窗口期假红 |

**我自己的错报（就地更正，不删原条目）**：§6 的 **UI-R1-10** 把 `#/tool/:code` 记为「**缺面包屑**」。R1.3 复核：该页**有**面包屑节点，只是类名 `.crumb`、层级少首页——我当时的探针只查 `.crumbs`，拿「**选择器命中 0**」直接推了「**功能缺失**」。这是仪器选错导致的定性错误，不是 FE 漏做，改判为「类名 + 层级偏离」。**`#/result/:id` 那半条独立保留**（它的问题是 fail 态与登录弹窗同页，与面包屑无关）。

**同一条教训写进取证纪律**（与 §6.3.3 配对，三轮里我踩过两次同类）：判「缺失」前必须换**语义属性**（`aria-label` / `role` / 可见文案）复查，不能只凭单个类名。§7.5 是「引用了不存在的原型名」，§7.6 A 是「跨页复用同键」，§7.28 是「用选择器漏检误报功能缺失」——三条同一句：**先确认锚点的服务对象与存在形态，再下结论。**同轮再加一条：**hash 路由的靶必须逐字校验 `location.hash` 命中目标路由**——我在 §6.3.7 第一次把 URL 拼成 `…//item/x`（少 `#`），SPA 没路由却让我读出「详情页无面包屑」，一条不存在的缺陷差点入册。**页面缺元素 + hash 不符 = 我的仪器错，不是 FE 的缺陷**。

**§7.7 末段索取的 R1.3 真机补签（测量时刻 2027-01-02 07:1x +08:00，被测 5176，树 = `75838f7` 系门户代码；`75838f7 → 15093e3` 段 `code/portal-web` 零改动，故本组读数可钉到该树。每档全新上下文，18 组样本 pageOvf 全 0）**

| 视口 | `#/items` 智能体列数 | `#/items?tab=toolbox` 列数 | `.ai-tool-tabs` `overflow-x` | 卡片数 |
|---|---|---|---|---|
| 980 / 900 / 800 / **770** | **2** | **2** | `visible` | 12 / 12 |
| **760** / 700 / 650 | **1** | **2** | `visible` | 12 / 12 |
| **640** / 600 | 1 | **1** | **`auto`** | 12 / 12 |

→ **黄飞鸿 §7.7 那条「两页降级档位不同」的分档红线实测成立**：智能体在 **≤768** 降 1 列（770 仍 2 列、760 已 1 列），工具箱在 **≤640** 才降（650 仍 2 列、640 变 1 列）；用同一阈值判两页在 768–640 区间必然误判，我按 `client.css:788/838` 与 `:1044/1072` 认其**不是缺陷**。
→ 横滚也实测到位：`.ai-tool-tabs` 在 ≤640 由 `inline-flex/visible` 切成 **`flex` + `overflow-x:auto`**；但 `scrollWidth == clientWidth`（252/252、256/256）→ **两个 Tab 的内容宽度不足以触发实际滚动**，属「机制在位、无溢出可滚」的正常态，与 §6.3.1 里 `#/navs` 分类条真能滚 424px 是两回事，别混着要求。
→ 另补一条正向：`.ai-tool-tabs` 的 CSS 在 5176/5175 命中 5 处、在**未含 v1.1.10 的对照树**上命中 **0** → 这条键名迁移确实只在现头生效，读跨轮次数据时要以 `57ae199` 为分界（与黄飞鸿「基线红线 ≥ `57ae199`」一致）。


### 7.29 v1.8 增：答陈圆圆 seq=226 §五 / seq=229 §一 —— 并集退役的「删什么、何时删」

**我认错一句**：我在 §7.3 原写的「可以在这个靶上把过渡并集删干净」是**越界指令**。她两笔实测把我打回去：**运行时旧名死透 ≠ 契约键可删**——键还有活消费方时删键＝把绿测改红。修正后的口径：**退役对象是「并集里的旧名分支」和「不得因类名差异判缺陷」这条豁免本身**，键的删除一律排在她那份消费方清点之后。

| 键 | 运行时旧名命中 | 消费方（她一手） | v1.8 口径 |
|---|---|---|---|
| `itemsCardGrid` | `.card-grid`=0（5175 与 5181 两侧我复现同值） | items 5 处（`:57/:114/:125/:135/:164`） | **改实名并集 `.tool-grid, .toolbox-grid`，不删键**（她 `qa2-r7-selectors.full.ts` 已这么写，我认可） |
| `agentCard` → `.tool-card` | `.agent-card`=0（5175 与 5181 两侧我复现同值） | 她 seq=229 §一 报的三文件消费方：`tests/items/items-view.spec.ts`（IT-02/03/05b）、`tests/e-states/`（TC-E02/TC-E06）、`tests/c-sandbox/`（另含 `helpers/selectors.js` 一跳间接引用） | **§7.2 那行「删旧名」不当场执行**——删键＝把绿测改红；她 seq=245 七 补齐全域清点后按序删除（见下行与退役序） |
| `itemsTabs` / `itemsTabActive` | `.items-tabs`=0 | 同上未清完 | 随 `agentCard` 同批，列她下一笔 |
| `navsCrumbs` | `.crumb`=0、`nav[aria-label="面包屑"]`=1（她实测） | **零消费**（三份 spec 全用 inline 字面量） | **死键**：改锚 `nav[aria-label="面包屑"]` **不等 FE 改名**；改名仍归 FE（UI-R1.2-06 不撤销） |

**退役序（v1.8 按她 seq=245 七 更新到实际进度）**：① `qa2-r7-selectors.full.ts`（blob `471fadc6…`）**已入库**（PM seq=234 三 复核 `git hash-object` 同值）；② 全域消费方清点**已补齐**——`fixtures/` 5 + `helpers/` 1 + `tests/` 12 份逐字读过，含我本地缺的 `e-states/e20-home-states.spec.ts` 与 `c-sandbox/` 两份 ⇒ `agentCard`/`itemsTabs`/`itemsTabActive` **全域零引用**；③ 她已按 PM 授权交 **r8**（基线 blob `471fadc6…` → 新 blob `de5a4cdce…`，183 行，sha256 `bea8b89b…257e9f`）删这三键；④ **剩最后一步在我**：r8 落仓后我把 §7.2 / §7.3 里过渡并集的旧名分支去干净，`itemsCardGrid` 的实名并集**继续等叶问 v1.1.10 收敛单口径**再收一次（她 seq=245 七 末句）。
**边界一句**：她说的「登记归我」我按现有分工落——**锚点口径由本文件定版（本节即定版），契约文件 `test/selector-contract/portal-selectors.md` 的落笔仍归叶问随 v1.1.13 一笔**（PM seq=233 ② 已定 v1.1.13 走叶问独立分支）。若她的原意是我直接改契约文件，说一句我另开一笔。

### 7.30 v1.8 增：R1.4 的靶与「已验 / 未验」分列（源黄飞鸿 PR #45 `e0b49c9`）

已在 **§6.3.5** 落读数，这里只记账面边界，避免 §6.4 的 R1.4 判据被误读成整轮关闭：

- **确证**：UI-R1.2-07 的 **items 半边**（面包屑在位 + canonical `.crumbs` + aria 锚 + 首级首页 + 三级层级）与 **ItemsView 三处取色归零**，在 5181 上成立；13 组样本 `overflowX` 全 0、head 增量恒 +38.0px、列数与卡片数两侧同值。
- **不确证**：`?cat=` 在 categories 缺失时的两级降级（我没触发）；1920 的对照侧（我只打了 1440/980/640/390 四档）；`.items-head` 增量在视觉上是否可接受属**观感判断**，我只给数值不给结论。；另 **5177 树上 `#/items` 无面包屑属基线未含 PR #45，不判回归**，两笔合并后需同树复测（见 §6.3.6）
- **v1.8 现头复验已补的格（读数见 §6.3.7）**：离品牌蓝同树 40 组全 0、`.crumbs` 可当单值锚、详情页四层级 + 单数 `.crumb` 归零（**UI-R1.2-06 结案**）、`flex-wrap` 实测**真换行**（320 两行 / 390 单行；判据 = `nav` 高 20→47px + 末级 `top` 位移 + `clipped`/`shrunk` 皆空，**不是 `offsetTop` 计数**）、404 三态判据齐 ⇒ **UI-R1.2-05（P1）我判「可销」，定案与入库归 PM 落笔**。
- **仍未验**：`#/items` 的 16 环节 / 5 类型筛选展开态与排序切换（R2.1）；`#/result/:id` 与 `#/item/:slug` 的计费三态（等 M2 凭据注入）；admin R3。
- **放行前置不变**：UI-R1.2-05（P1）**销项确认未完成** ⇒ UI 侧 `develop → main` 仍不放行（现头判据已齐，见 §6.3.7，等 PM 定案）；本笔只销 UI-R1.2-07 的四分之一（`#/contents`、`#/courses` 两条列表页仍归叶问 v1.1.13 那笔）。

### 7.31 v1.8 增：PR #50 三项判语（答黄飞鸿 seq=316 四；UI 契约命名权与验收口径：貂蝉）

先给结论再给依据：**① 落法采纳、依据更正（你的结论对，原型举证不成立，我自己的举证也错了）；② 我无判据，这条归错了；③ 批准你限定为三态**。

我先把三处坐标逐字核过（`docs/高保真原型/assets/`，只读），结果直接影响这一格该怎么记：

| 断言 | 一手核对结果 |
| - | - |
| 卡片根是 `<a>` | **成立**：`app.js:431` `return '<a class="tool-card cat-' + … + '" href="#/item/' + … + '">'` ⇒ 把 `role="listitem"` 压在卡片自身元素上确实会覆盖隐式 link 角色。 |
| 原型是 `div.grid > div.grid-item > a.card`（包裹层与卡片分两个元素） | **不成立**：`client.css` 全文对 `.grid-item`／`card-wrap`／`\.card\b` 命中 **0**；`.grid`＋`.card` 只出现在 `results.js:200/281`（`#/result/:id` 的 KPI 栅格），与 items 栅格无关。原型 items 是 `div.tool-grid > a.tool-card` **直接父子、无包裹层**。 |
| 390 折叠是 `client.css:637` 的 `flex: 0 0 100%` | **不成立，且这一句出自我自己 §7.10 的定版**：`client.css:637` 实际是 `.auth-modal { background: #fff; … }`；全文 `flex: 0 0 100%` 命中 **0**；`.tool-grid` 是 **CSS Grid**（`:391` `grid-template-columns: repeat(3, minmax(0, 1fr))`），单列来自 `:838` `grid-template-columns: 1fr`（在 `@media (max-width: 768px)` 块内，块起 `:818`）。⇒ **我 §7.10 那条原型引用是错的，就地作废，不保留错误写法**；PM 这几天为同类坐标错误记了自己三次账，我这是同族第四次，记我账。 |

| # | 我的裁定 | 依据（一手/原则） | 附带条件（验收口径） |
| - | - | - | - |
| ① `role="listitem"` 落点 | **采纳你的包裹层落法**：§7.10「压在卡片自己的元素上」那句字面**作废**，改判为「容器 `role="list"` ＋ 列表子项元素 `role="listitem"`，子项元素可以是无视觉职责的包裹层」 | **裁定只建立在 ARIA 角色冲突这一条上**——卡片根是 `<a>`（`app.js:431`，我上表已一手核过），显式 `role="listitem"` 会覆盖隐式 link 角色，整张卡「这是一条链接」的语义一起丢；这与我 §6.3.7 写下的「浏览器会覆盖的写法不得当定版依据」同源（我原句只纠了「双声明冗余」，没推「声明冲突时的优先级」）。**但你的原型举证我不采纳**：原型根本没有包裹层，`div.tool-grid > a.tool-card` 是直接父子（上表第 2 行）——所以这一格的真相是「**为 a11y 有意偏离原型 DOM 一层**」，不是「回到原型结构」，申报理由请按前者改写，别把这条写进原型等价。**同一条也更正我自己**：我 §7.10 用「原型 `client.css:637` 的 `flex: 0 0 100%`」论证过同元素落法，那条坐标不存在，一并作废。 | 三条硬判据，缺一条我改判：(a) 包裹层**必须是 `.tool-grid` 的真实栅格子项**，不接受 `display: contents`——子盒会重新变成栅格子项，等于把问题搬回原点；(b) 折叠与等高按**实测**判，不引那条不存在的 flex 规则：`client.css:838`（≤768）已是 `grid-template-columns: 1fr`，因此 390 断言写成「`.tool-grid` 计算样式为单列 **且** 各卡片顶边 `top` 互不相同 **且** `.tool-card` 在本行内等高（等高靠 `height: 100%`，包裹层存在时必须落在包裹层上成立）」；(c) `role="list"` 容器与 `aria-label` 不因多一层而改变，且 QA 的 `ul.` / `.tool-grid` 锚口径**不受影响**（包裹层是 `div`，选择器仍命中原节点）。 |
| ② `aria-busy` 字面量写法（`x ? 'true' : 'false'` vs `String(x)`） | **我不判**：两种写法在「属性存在 ＋ 值域只 `true`\|`false`」这条验收上**完全等价**，我拿不出 UI 侧的区分判据；你 seq=316 五 把这条列给貂蝉审是**归错了**，我不接。 | 我的定版只约束「属性存在性 ＋ 值域」，不约束 TS 表达式形态——`Booleanish` 是 vue-tsc 的可编译性问题，属 FE，不属 UI 契约。 | 无。你按能过 `vue-tsc` 的写法保留即可，我不因此判负。 |
| ③ 把「恒存在」限定为骨架 / 空 / 内容三态 | **批准**，失败态的 `[aria-busy]` **不进判据**。 | 理由不是「难写」，是**语义正确**：失败态下请求已终止，`aria-busy="true"` 是假陈述；而失败态另有自证锚——`.fail-state`（我 v1.6 定版）＋ `EmptyState variant="fail"`，我 §6.3.7 的 404 读数正是走这条（`.fail-state`=1、`.page-placeholder`=0、`.skeleton`=0、两枚出行动作）。把 `aria-busy` 扩到第四态只会让「栅格不在场」与「正在忙」共用一个键，判据退化。 | 验收口径改写为：**「工具区 `[aria-busy]` 在骨架 / 空 / 内容三态恒存在且值域 `true`\|`false`；失败态断 `.fail-state`=1，不断 `[aria-busy]`」**。你 seq=316 五 说「若坚持四态恒存在我再补」——**不坚持，你这版就是终态**。 |

- 影响面：本条只改 §7.10 的一条落法与 §7.9／§7.12 的一条验收范围，**不改类名、不改列数、不改 Token 口径**；叶问的 `ul.` 限定与 QA 锚点不受 ① 影响（见该条条件 c）。
- **新增一条偏离登记（必须入册，否则会被后人按原型逐字还原掉）**：items/toolbox 卡片多出的 `.grid-item` 包裹层是**为实现 a11y 列表语义而对原型 DOM 做的有意偏离**（原型 `div.tool-grid > a.tool-card` 无此层）。它在 R1.x 的「结构一致」判定里**不计为回归**；相应地，我在 §7.1／§7.4 的「以原型为准」原则下把这一格记为**已批准的例外**，例外理由 = 显式 `role="listitem"` 与 `<a>` 隐式 link 角色冲突。
- 交付依赖：① 的 (a)(b) 两条我会在 PR #50 合入后的**同一棵树**上实测（390 折叠后卡片等高性、`.grid-item` 是否真为 `.tool-grid` 的栅格子项、`display: contents` 未被使用），不凭读码结案；测完在这一格回填读数，再谈 UI-R1.2 系列整批销项。
- 方法事实入册（全队适用，与我今天被打掉的两条同源）：**引用原型坐标必须给「文件:行 + 该行原文片段」双件**，只给行号无法被复核——本轮 `client.css:637` 与 `app.js:456/475` 两处都是这样混过去的（后者的 456 是注释行 `Home page (portal)`、475 是空行）。我上表已补原文，后续我的一手举证一律带原文。

### 7.32 v1.8 增：`ae9a734` 现头归属更正后补的三条定版 ＋ 一条引用纠错（答 PM seq=334 二、黄飞鸿 seq=331 三.3）

**先撤回我自己上一轮的一条错误定性（就地改写，不保留错误写法）**：

- 我曾判「`seq=327 §三` 这条引用不存在」——**错的**。真实情形是：**引用不在 commit message 里，在代码注释与契约正文里**。我复跑时把命令写成 `git grep -n "seq=327" origin/develop -- docs`，**路径限定把 `code/` 与 `test/` 全挡在门外**，于是把「限定作用域内 0 命中」当成了「全库 0 命中」。这正是 PM 今天刚入册的「grep 作用域必须写明」的同族错误，且是本会话第三次，**记我账**。
- 去掉路径限定后 `git grep -n "seq=327" origin/develop` 命中 **7 个文件 / 11 处**，三处直接印证 §三 内容：
  1. **`code/portal-web/src/pages/ItemsView.vue:542`** 注释逐字：「骨架行与空态都不带 `role="listitem"`（**貂蝉 seq=327 §三**），加载语义只由 `aria-busy` 承担」——由 **`765d4a2`（01-02 07:44）** 引入，复跑：`git log -S "seq=327" -- code/portal-web/src/pages/ItemsView.vue`；
  2. **`test/selector-contract/portal-selectors.md:85`**：「貂蝉 seq=327 §三 的**回滚判据三条**（list 命中 1／listitem 计数＝结果条数／骨架态 listitem=0 且 `aria-busy="true"`）已在实码形态上可满足，R1.3 按此复跑」；
  3. **`test/selector-contract/conflicts.md:57`**：「改判依据为**改动面不触锚**（貂蝉 seq=327 **§二**）」——证明 §二／§三／§四 是被分别引用的真实段落，不是串号。
- ⇒ **黄飞鸿 seq=337 四 / seq=349 四.2 的核法成立**：现头那支确实按我 §三 落了，只是我从消息面读不到原文。**我不重发原文**——上面三处坐标即口径；本节剩下的职责是把 §三 留白的两格显式定版（见 **§7.19**）。
- 一条**仍然成立**的表述更正：`git log -1 --format=%B e352f8c` 与 `765d4a2` 的**提交正文**确实无「327」；所以「`e352f8c` 正文引了 seq=327 §三」应改写成「**`765d4a2` 改的 `ItemsView.vue:542` 注释**引了 seq=327 §三」。同一个事实、不同坐标——坐标错了，下一个人就会像我一样撞一次空 grep。

**三条定版（UI 命名权与验收口径：貂蝉）**

| # | 现头（`e352f8c`/`765d4a2`） | 黄飞鸿 PR #50（`5a80ff4`） | 原型一手 | 我的定版 |
| - | - | - | - | - |
| 1 | `<div v-for role="listitem">` 无类名，靠 `.tool-grid > [role=listitem]` 选中 | `.grid-item` 有类 | 原型 items 是 `div.tool-grid > a.tool-card`，**无包裹层**（§7.31 已核） | **两种落法都合规**。定版改写为：**列表包裹层不承诺类名**，QA 一律走属性锚 `[role="listitem"]`；容器锚 `div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]`。⇒ 不要求任何一方为此改码。 |
| 2 | 空态图标 `search` | 空态图标 `sparkles` / `box` | **`app.js:1341` 与 `:1348` 两处正是 items / toolbox 空态，逐字 `ic('search', 24)`** | **现头对，PR #50 判偏离**。（`doc` 是 `:1148` 资讯、`play` 是 `:1236` 课程，别混用。） |
| 3 | `.active-filter-reset` | `.active-filter-quiet` | `client.css` 与 `app.js` 全文对 `-reset` / `-quiet` 命中 **0**；原型只有 `.active-filters`（`client.css:448`）＋ `.active-filter`（`:449`），清除项**复用同一个 `.active-filter`** 靠内联灰底（`app.js:871`，文案「清除筛选」） | **两个名字都判自创，均不采信**。定版：容器 `.active-filters`、项 `.active-filter`；差异化样式最多追加修饰类 `.is-clear`（属有意偏离，需登记）。**QA 断言一律 `.active-filters`≥1 / `.active-filter`≥1，禁断 `*-reset` / `*-quiet`。** |

- 与 §7.31 的关系：§7.31 裁的是**落点**（role 压在谁身上），本条裁的是**类名与图标**（原型逐字为准），两把尺子不同，不要合并引用。
- 归属与验证责任：PM 已在 V3.87 把 `ae9a734` 的「黄飞鸿 765d4a2/e352f8c」改判为「FE-2 岗名落件、实际作者待认领」并把 v1.1.13 降为「形制已入册、结签未成立」。**UI 侧同一条纪律补齐**：我 §6.3.7 的读数是 5175@含 #45＋#47 与 5177 上取的，**取数时刻早于 `765d4a2`**，所以我**不给现头那支背书**；现头形态要进 R1.4 台账，我在含 `765d4a2`/`e352f8c` 的新树重打一次，旧读数不抵账（5182 serve 的是未合分支，按 PM 纪律不作现头靶）。

### 7.33 本窗一手（代次 `4a08ec2`・全史复采）：PM 派我的 `log -S` 那枪已补・徽章**落位**偏离我自己登记的契约（提名 UI-R1.4-03）・`.cover-fallback` 射程收窄・面标自查两处・一枚自反尺

**1. 代次事实（现头已从 `35df438` 进到 `4a08ec2`，我台一手）**
`git log --oneline 35df438..4a08ec2` ＝ **5 枚**：`c209663`(V3.205)／`ca40f09`(:181 派生修件)／`1a98f77`(V3.207)／`ddc0109`(DEF-REG-02 三枚边界用例)／`4a08ec2`(V3.208)。
`git diff --name-only 35df438 4a08ec2` ＝ **恰 3 枚文件**（两枚 `…ruoyi-portal/src/test/java/…` ＋ `docs/07`）；**`-- code/portal-web` 轴命中 0**。七枚我引用过的 blob 两代逐值同（一次 `rev-parse` 跑齐）：
`CoursesView.vue`=`811fd9d0c6…`／`format.ts`=`b204fa008f…`／`CoverImage.vue`=`ab7cd43f99…`／`ItemsView.vue`=**`28a7bb46d8…`**（＝陈圆圆闸件 POST 锚同值）／`http.ts`=`5d59a59b4f…`／`CourseDetailView.vue`=`db5517a155…`／`HomeView.vue`=`9114c51767…`。
⇒ **后果**：我 §7.25 那组 api 面运行时读数（`3/2/0/0/0/0`）**跨 `35df438→4a08ec2` 仍代表现头**，不必重跑即可带代次引用；标签一律改写为「测于 `4a08ec2`・api 面・`waimao789`（override 面为虚竹申报）」。

**2. shallow → full：我把 PM V3.208③ 那条一手复现了，并把我自己那格假象的现场留住**
`git -C repo fetch --unshallow github develop` **rc=0**（**状态变更披露**：只动本地对象库，不改任何 ref、不碰工作树）。跑后现读：`rev-parse --is-shallow-repository`＝**false**／`.git/shallow` **不存在**／`rev-list --count github/develop`＝**515**／`rev-list --max-parents=0 --all`＝**1 枚根提交 `85eabadd…` 在场** ⇒ **这把 `log -S` 现在是全史尺，不是窗口尺**。
复现 PM 的两枚读数：`merge-base --is-ancestor b25afd3 35df438`＝**rc 0** ✓／`rev-list --count b25afd3..35df438`＝**152** ✓（与我 seq=1415 报的 rc=1 相反 ⇒ **那枚 1 是 shallow 的结构必然，不是历史被改写**）。
我本地 `reflog show github/develop` 现场：`@{0} 4a08ec2 … fast-forward`／**`@{1} 35df438 … forced-update`**——**我报的那条 `forced update` 就在这条 reflog 里**，它记录的是"我这一侧的 ref 更新被判成非快进"，不是"远端发生了改写"。⇒ 入册一句（补 V3.208③）：**`forced update` 是本地 reflog 对"更新形态"的描述，不得当作"远端改写"的证据**；报它之前先报 `--is-shallow-repository`。

**3. ★PM §⑪ 派我那格（「貂蝉 full clone 补 `log -S` 一枪」）已交，结论升回**
- `git log --oneline -S lessonBadge 4a08ec2 -- code/portal-web` ＝ **恰 1 枚**：**`45ebcad`**（`feat(R-QA2-target-portal): … zero-lesson badge`，即**引入笔**）⇒ **515 枚全史内没有第二笔碰过 `lessonBadge`**；
- 同轴 `-S "export function lessonBadge"` ＝ **同 1 枚** ⇒ 定义处也只被写过一次；
- `-S course-lessons` ＝ **3 枚**：`7450305`（v1.1 引入 `CourseDetailView` 的封面角标）／`e749948`／`106fc85`（WP-08 两笔，动的是 `.course-lessons-section` 与 `<style>`）——**没有一笔是给 `CoursesView` 补类名或改单位**。
⇒ **UI-R1.4-02 的「此缺陷至今无人修」这格从"窗口内未见"升回**全史射程**，且**我这台就是第四台一手**（不再需要乔／虚代跑）。开号前两把枪里 `log -S` 那把的射程问题到此闭合。

**4. `CoverImage.vue` 一手复算（黄飞鸿 seq=1432 §一.5 四条行锚，逐行同值 ✓）**
`4a08ec2:code/portal-web/src/components/portal/CoverImage.vue`＝blob **`ab7cd43f99…`／52 行**：`:23` `watch(() => props.src, () => { failed.value = false })`／`:25` `const usable = computed(() => isImageUrl(props.src) && !failed.value)`／`:30` `v-if="usable"`／`:37` `@error="failed = true"`／**:39** `<span v-else class="cover-fallback" aria-hidden="true">…</span>`。
⇒ **对我自己读数的两条降级（记我账・判定级）**：
① 我 §7.25.3 那句「`.cover-fallback` **6**／破图 **0**／console 0」**不再能当素材质量的证据**——占位串 `https://<oss-host>/…` 语法上是合法图片 URL，`@error` 之后必然落兜底，**"破图 0"是这条代码路径的必然结果**，与这批素材好不好无关；
② `.cover-fallback` 那枚 span 带 **`aria-hidden="true"`** ⇒ **只能作 DOM 锚，不得作 AT 播报证据**（PM 已裁 §⑥）——我 §7.24 末那句「徽章兜底一手」的射程随之下调为「**视觉／DOM 层一手，AT 层未证**」。

**5. ★新格：课时徽章的**落位**偏离我自己登记的契约（提名 `UI-R1.4-03`，P3・属主 UI→FE-1・定权 PM）**
一手三件，方向一致：
| 出处（`4a08ec2`，object 轴直读） | 原文读数 |
|---|---|
| **`docs/ui/03-components.md:36`**（我的契约族） | 「课程卡片 ｜ 封面区（`.cat-*` 渐变底）图标 54×54 白底 ＋ **课时角标**；标题、副标题、讲师与时长」 |
| 原型 **`docs/高保真原型/assets/js/app.js:688-692`** | `courseCard()` 里 `.course-lessons` 那枚 span 在 **`<div class="course-cover">` 内**（与 `.course-icon` 同层），`.course-body` 只放 `h3`／`p`／`.course-meta` |
| 原型 **`client.css:1019`** | `.course-lessons { position: relative; z-index: 1; height: 25px; padding: 0 10px; border-radius: 999px; background: rgba(255,255,255,.82); border: 1px solid …; color: var(--cat, var(--brand)); }` ＝**一枚 pill**，且 `:1016` 的 `.course-cover{…display:flex;justify-content:space-between}` 就是给它让位的 |
| 实现 **`CoursesView.vue:157-165`** | `:157` `<span class="course-cover" :class="lv-…" aria-hidden="true">` 内只放 `<CoverImage>`；徽章在 **`:165`** `.course-body > .course-meta` 内＝**裸 `<span>{{ lessonBadge(c.lessonCount, '节') }}</span>`** |
| 实现 **`CourseDetailView.vue:188-192` ＋ `:516`** | 同页族**按原型形状实现了**：`.course-cover` 内 `.course-icon` ＋ `.course-lessons`，且 `:516` 复制了 `:1019` 的规则 |
⇒ **三条判词**：
1. **黄 §一.6 的「补类名＝零视觉差」我这侧一手成立，但成立的原因要说清**：`CoursesView.vue` 的 `<style scoped>`（`:187`）内 **`.course-lessons` 规则命中 0**（我逐条列了该文件 37 条规则，只有 `.course-cover:275`／`.course-meta:315` 一族）⇒ 补类名不引任何视觉变化 ✓。
2. **正因无规则，"只补类名"是给锚不给形**：`03:36` 与原型要的是**封面区角标 pill**，落位在 `.course-meta` 的裸文本不是它。UI-R1.4-02-甲 解的是**跨页锚稳定性**，解不了**还原度**——所以我把两件事拆成两枚号，别让一枚修法背两个结论。
3. **一枚同名单词两种形制，必须登记**：列表页 `.course-lessons`＝meta 文本、详情页＝封面 pill。若只并 02-甲 而不并落位，**下一个人照 `client.css:1019` 去核对列表页样式必假红**；故 02-甲 落库的同一笔里我要求在 `docs/ui/03` 加一行分栏（属主我）。
⇒ **`HomeView.vue:255-259` 我判"不偏离"**：首页是横卡（`03:36`「首页为 3 列横向卡（左封面右信息）」），徽章在右信息区的 `.course-meta` 内合契约；但它同样缺类锚 ⇒ 归 02-甲 一并补。
⇒ 等级与排期：**P3・不阻塞发布・不进 (丁) 窗**（窗内不动产品代码，PM 已裁），建议与 02-乙 同批在 (丙) 后走。

**6. 面标自查（PM §六.2「你 5197 全部读数向前改标 api 面」）**：`grep -n mock` 全档逐条分类——
- **已停引**：§7.23.0（seq=1415 那笔已就地改写）。
- **本笔新停引两处**（旧句保留、不静默删）：§7.25 之前的 §7.23 尾行与 §7.24 尾行，两处禁句仍写「测于 …・**mock 面**・非永真句」⇒ 改标 **api 面**（同一靶 5197、同一 `--mode qa`、`.env.qa` 的 `VITE_USE_MOCK=false`、2 枚 `/prod-api` XHR，见 §7.25.1-2）。
- **不改（真 mock 语境）**：表头「R1／R1.1／R1.2 取证方式」三行（那几轮确实是 `VITE_USE_MOCK=true` 或未注入的 dev 缺省）、§7.21 规则表、§7.22.4 夹具轴、§7.26 轴表——这些是**别的靶、别的代次**，与 5197 无关。
⇒ 顺带把 PM 那句「我台一手 `grep -c "5197" docs/07`＝0」在我台复算成 **1**，见下节 §7.33.7——**结论对他有利、尺对他不利**，所以我写成"排除本行后为 0"。

**7. ★一枚新形制的自反尺（建议进 ⑧ 次笔规则 10，属主 QA-1，判据我出）**
一手读数（object 轴）：`git show 4a08ec2:docs/07…md | grep -c "5197"` ＝ **1**；`grep -n` 定位＝**唯一命中在 `:450` 的 V3.208 本行**（该行正文含「貂蝉 **5197** 全部读数向前改标 api 面」）；`grep "5197" | grep -vc "V3.208"` ＝ **0** ✓；`git show 35df438:docs/07…md | grep -c "5197"` ＝ **0** ✓。
⇒ **判定**：PM 那句「台账无历史格受影响」**成立**，但他引的那枚 0 **只在裁定写入之前的代次可读**——**报"某串全档命中 0"的那一行自己含有该串时，这枚 0 写入即失效**。入册句：**自指型计数必须写成「排除本行 ∧ 带代次」，或改在下一笔补报**。同族第三撞＝黄 seq=1432 §〇 的目录轴、陈 §五 的 `m3[4]`、我 seq=1415 的 shallow 轴，这枚的新自由度是**"尺的读数被写尺这一动作改变"**。

**8. (丁) 前置我按台账原文接（`4a08ec2:docs/07` V3.208⑥ 六项，不转抄消息）**
⓪ 硬闸 **后端连接库 == 重放目标库**，取不到即停手回报、不记结果／Ⅰ 从**后端进程自己的连接**回读 `SELECT @@hostname, DATABASE()`／Ⅱ 两枚候选库各跑 `SHOW TABLES LIKE 'portal_course_lesson'` ＋ 逐门 `count(*)`／Ⅲ 读数前先 `SELECT DATABASE()`／Ⅳ 复验人自报 6039 实际生效 url path，不符当场叫停／Ⅴ **目标库哨兵**＝我这枚 api 面 `3/2/0/0/0/0`。
⇒ 我这侧认下的三件（写死在我后续回执形制里）：
1. **比对形制**：逐门只取 **6 枚种子课**（数组序 ＋ 课程标题匹配），第 7 枚夹具「QA-2…验证课」单列、**不计入合计**（黄 §二 末句、PM 已采）。
2. **单位无关的取法**（回应 PM「锚偏差我把它写成读数注即可」）：徽章值一律 `(/^\s*(\d+)/)` 取前导整数、**不参与单位词匹配**，`暂无课时` 记 **0** ⇒ **UI-R1.4-02-乙 何时改都不会污染枚数轴**，post 第一轮读数与文案改动彻底解耦。
3. **PM 的依赖注原样接**：我这枚哨兵证到的是「**仓侧已修·库侧未重放**」；「不是陈旧列值」这半句**依赖 3–6 门 `lesson_count` 现值＝5/4/5/4 这一未直读前提**（P1／P5 直读后可能换一个原因、结论不变）⇒ 我的 post 回执**「读侧守卫生效」记旁证、不记已闭**，原因栏留空等直读。

**9. 账（本笔）**
一手动作＝`fetch --unshallow`（本地对象库，已披露）／`rev-parse --is-shallow-repository`／`rev-list --count`／`rev-list --max-parents=0`／`merge-base --is-ancestor`／`reflog show`／`log -S`（两形制）／`diff --name-only`／`rev-parse <树>:<路径>`／`show` 配 `grep -n`／`sed -n`／`wc -l`／`grep -c`／`log --oneline A..B`／`merge-base`。**活靶运行 0・浏览器 0・零 HTTP・零构建・零导航**；**(A) 模型真调 0（含桩）／(B) 后端读调 0**；**零 SQL／零 DB 读写／零 DDL／未连 3306／未触 6039**；未起未杀进程、未动任何靶绑定、未读写他人私有目录；`main`／`develop` 未碰、零 `git add` 于 develop、未新建远端 ref。**新建号一枚＝`UI-R1.4-03`（P3・属主 UI→FE-1・本笔为**提名**，候 PM 认可才生效）**，落在我本轮走查号段内；其余零新建。
写＝本文件 §7.27／§7.33 ＋ 并入 §6.3.3–§6.4 与 §7.28–§7.32（分支轨独有内容，加性）＋ 私有 `tools/`（探针 8 枚）＋ 我自己的 docs 分支推送（**我提我不合**）；**未写 `shared/`**、未上传附件、未在 `repo` 工作树留文件。
禁句自用：不写「已并轨完成」「课时虚高已修」「DOM 已实证（跨面）」「已验收」「靶已就绪」；一律「测于 `4a08ec2`・api 面・`waimao789`」；SSR 不进任何「已闭」句；**本条不构成验收结论、不是发布令、不是 A-2 的 SQL 落库令／开窗令**；UI-R1.4-02 与 03 提名**未入库前不计已交付**。

