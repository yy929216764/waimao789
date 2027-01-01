# 选择器契约（selector-contract）v1.1.17

| 项 | 值 |
|---|---|
| 版本 | **v1.1.11**（v1.0=3f6cedc；v1.1=91d057b；v1.1.1=c62fdd5；v1.1.2=6d130bf；v1.1.3=a35ab22；v1.1.4=8f24c41；v1.1.5=1c58aa1 R1 收口；v1.1.6=详情两页 + Me 三页落地（PENDING_PAGES 门户域全部解除暂缓，仅剩 ItemsView 归 FE-2）；v1.1.7=`#/items` 锚点登记（黄飞鸿 `e9a4c13` 实测行号，父基线 7cb365e）；v1.1.8=类名双轨收口：`.content-card`/`.channel-tabs`/`.channel-tab`/`.article-shell` 与改名同笔登记（`docs/ui/04` §7.1 规则 3），§7.3 并集过渡锚点作废；v1.1.9=`#/` HomeView 锚点按实码真名补登记（§2.8，UI-R1.2-02；seq=100 的 `announce-pill`/`news-panel`/`panel-zero` 为误报名）+ UI-R1.2-01 修复同笔（`.hero-copy{min-width:0}`，先入库者保号 `ed8955b`）+ 同批并入 PR #40 的 UI-R1.1-03 两口径回归规则；**v1.1.10=`#/items` 整段重写（黄飞鸿 `57ae199` §7.4 落地：`.ai-tool-tabs/.ai-tool-tab`、`.tool-grid/.tool-card` 3→2→768→1、`.toolbox-grid/.toolbox-card` 3→2→640→1、Tab 计数徽标、Tab id 保留注记、基线红线 ≥`57ae199`）+ `catBar` 改判 `aside.filter-panel[aria-label="站点分类"]` + 空态回退文案三页三值（`btnNavViewAll`/`btnClearFilters` 收窄/`btnItemsClearAll`）+ §2 规则 8/9（三方对照、断言锚消费端形态）——该号即为此笔预留，由预留人使用**；**v1.1.11=PR #40（FE-1，`85b28f7`→`dd39f92`，合并点 `385d860`）**：UI-R1.1-03 升 P1 落地（路由变更清理登录弹窗 + `meta.portalAuthGate`）、`portal-selectors.md` §2.9 校正（`heroNoticeText` 去 `52ch`、`heroSearch` 680/≥1600 升 760、样式段行号后移改为「类名+属性」定位）、§7.4 裁定 2 措辞更正（`.ai-card`/`.tool-card` 均为原型名，撤回 v1.1.6 的倒推表述）；补记：`/me/records` 的 `portalAuthGate` 漏标由 PR #42（`d4d0412`）补齐，实码与 §2.9「门禁三页」恢复一致）；**v1.1.12=`btnClearFilters` 废弃改判（貂蝉 seq=245 §三.2：原型 grep「清空筛选」=0，登记实码偏离=核对永真）→ 两页各立 canonical `btnContentsViewAll`/`btnCoursesViewAll`（`app.js:1148/1236`，现网偏离挂账 UI-R1.2-04，FE-1 改齐笔前 QA 按现文记待账）+ `btnItemsClearAll` 限「有筛选分支」断言（防首刷假红）+ §7.7 五裁定入册为待序登记（布局壳/计数定版口径/outputFormat/原生 sort-select/空态部件 `:413/:414`，键名实码核验随 v1.1.13）——编号避让：v1.1.11 已由 PR #40 用号**；**v1.1.14=FE-1 四件返修同笔落册（`portal-selectors.md` §2.11；v1.1.13 让给黄飞鸿 §2.6 实码核验预留笔）**：面包屑唯一实现 `components/base/BaseCrumbs.vue`（canonical `nav.crumbs[aria-label="面包屑"]`，单数 `.crumb` 本仓归零 → UI-R1.2-06）、`#/contents`/`#/courses`/`#/search` 列表页补挂面包屑（UI-R1.2-07 的 FE-1 半边，`#/items` 半边归黄飞鸿）、空态形态四并收（`.empty-icon`/`.empty-mark`→`.empty-ico`、`h2`→`h3`、`btn-primary`→`btn btn-ghost btn-sm`、`h3`/`p` 按 `q` 补两态）→ **翻转 v1.1.12 的 `btnContentsViewAll`/`btnCoursesViewAll` 为已落地**、`NotFoundView` 由 WP-08a 占位改 `.fail-state` 终态（UI-R1.2-05，PM 升 P1；`PagePlaceholder.vue` 随之删除）+ 新键 `txtNotFound`/`btnNotFoundHome`/`btnNotFoundNavs`、`authGuide` 与 `fieldInput` 收窄依据补登 + 契约缺口 `fieldSelect` 新立（`AgentForm.vue:101–112`）、`#/item/:slug` 分类深链 `?category=`→`?cat=` 更正（与 `ItemsView.vue:53` 读键同源）**；**v1.1.15=items 扩围重锚＋登记面收口（号让：v1.1.13 由预留人黄飞鸿专用其 §2.6 核验笔＝PM V3.77 ⑦ 定死；v1.1.14 已由 PR #47 `591b4c6` 入库）——`57ae199→现头` 仅 `e0b49c9` 触 `ItemsView.vue`（＋46/−3＝面包屑 :322＋3 处色值 token），已登记键逐键核不触（本机复核 ✓），§2.6 全表行号重锚现头、`57ae199` 旧行号作废，红线改记「声明现头成立须记含 `e0b49c9` 的头」（依据从「diff 空」升级为「改动面不触锚」，conflicts §8 追加）+ §2 规则 10 筛选参数双路径（DEF-ITEMS-01 教训，陈圆圆 seq=339 §二 已确认 IT03/IT03b 成对）+ 层级纠偏（卡锚为 `li` 后代非容器直属）+ G5 骨架预检登为判据非键（navs `div.nav-grid` 同类名同标签不可用标签限定）+ 三键目标形态占位（`div.tool-grid[role="list"]`/`gridItem`/`gridBusy` 只记不核真，翻转随 v1.1.13 预留笔）+ §7.7 编号校准（我 ①–⑤ 为内容标签非貂蝉原编号）+ `msgNavEmptyTitle` 改判死锚（现文「这个场景暂时还没有站点」`h3` ↔ `app.js:1061`，PR #47 已改齐、旧 h2 登记随笔作废）+ 吸收 v1.1.14：`btnClearFilters` 现网归零、`btnContentsViewAll/btnCoursesViewAll` 已落地，fixtures 侧退役切换归陈圆圆**；**v1.1.16=结案注记小笔（貂蝉 `83a8a64` §7.14 实测判 UI-R1.2-04 关闭＋NavsView h2 P3／UI-R1-07 尾巴连带闭合入 §4 两行与 §2.6 注记；fixtures v4.3 残留 `btnClearFilters` 2 处＝死键登 §4，删净归陈圆圆 v4.4；`#/items` 不另立面包屑专键，§2.11 canonical 即锚——貂蝉「v1.1.13 直接登 crumbs 锚」所指翻转账号＝本表预留笔，先落者保号）**；**v1.1.17=FE-1 撤号替代笔（`portal-selectors.md` §2.12 + 本表 §2 规则 11–13 + conflicts 第 11 条；**零新键、零重锚、不改生产码**）。撤号记录：我以 v1.1.15 提的 PR #49（head `bf15775`）与黄飞鸿 `952c039`（v1.1.15）/`d54178b`（v1.1.16）实质重叠，**按先入库者保号由我主动关闭 PR #49**；其 PR #50（`765d4a2`+`e352f8c`）合入后更使我原第 2 项前提失效（他 seq=316 三 预警，正面账）。本笔三格新内容：① **`#/items` 栅格形态换轨现头坐标**——`div.tool-grid[role="list"]` `ItemsView.vue:543` / `div.toolbox-grid[role="list"]` :673 单枚三态共用、`aria-busy` 承担加载语义，**fixture 现值 `ul.tool-grid`(`selectors.ts:81`)/`ul.toolbox-grid`(:84) 在 `765d4a2` 之后命中 0**（现未变红只因 IT-02/03/04/05/05b 挂 `QA_ITEMS_READY` 闸门），canonical 改条件式（≤`adee720` 用 `ul.`；≥`765d4a2` 用 `div[role=list]` + `gridItem`/`gridBusy`），**我此前「`ul.` 无条件强制」的措辞作废**，翻转核真仍归 v1.1.13 预留笔；② **面包屑「唯一实现」文字纠偏**（貂蝉 `40d7e5b` §7.15 新立 **UI-R1.2-05 P2**、纠偏归我）——现头实为**锚点唯一、实现两轨**：6 页 import `BaseCrumbs.vue` + 3 页内联（`NavsView:117`/`ContentDetailView:102`/`CourseDetailView:83`），QA 断言不受影响，收敛笔之前不得引用「唯一实现」删内联副本；③ **规则 11–13 入册**（dev 探测两边界含陈圆圆 seq=315 五 自撞实例与真路径 `/src/components/base/BaseCrumbs.vue`；标记申报一律 `lines/hits` + 作用域 + 基线 SHA；交靶三件套外加 `git diff --stat <基线> <靶头> -- code/portal-web/src` 空值作同树证据）** |
| 基线 | GitHub `develop`（本提交父 SHA 见 `git log -1 --format=%P HEAD`，真仓库 40 位 SHA 以推送后 REST 读数为准） |
| 起草 | 叶问（FE-1），锚点全部取自 develop 实码与已冻结文档，非推测 |
| 消费 | 赵飞燕（QA-1，API 断言文案）、陈圆圆（QA-2，Playwright E2E） |
| 复核 | 貂蝉（UI，状态类名与还原度口径）、黄飞鸿（FE-2，admin 侧，禁止另推同名目录） |
| 历史作废 | `98c671e` / `91e9d6a` / `741c34c` / `b33c527` 等镜像/旧会话 SHA **一律无效**，见 `conflicts.md` 第 3 条 |

## 1. SSOT 链（单一事实来源方向）

```
docs/ui/02-page-states.md（状态类名与状态枚举，来源＝冻结原型 client.css / app.js 实测）
        ↓ 实现
code/portal-web/**（前台）  ·  code/admin-web/**（后台）
        ↓ 校准登记（本契约）
code/qa/e2e/fixtures/selectors.ts（QA 唯一消费入口：SEL / STORAGE / TXT）
```

- 契约方向是「文档 → 实现 → QA」；QA 用例里**禁止**硬编码选择器，只允许 import fixtures 导出的常量。
- 实现与契约对不上属**缺陷**：在群内登记（写入 `conflicts.md` 追加轮），不允许静默改用例或静默改类名。

## 2. 定位器优先级与红线

1. **role / aria 属性** 优先（`role=dialog` / `role=tablist` / `aria-live` / `aria-invalid`）。
2. 其次 **状态类名**（`.skeleton` / `.gen-skeleton` / `.fail-state` / `.refund-note` / `.sandbox-loading` 等，均出自 `docs/ui/02`）。
3. 最后 **文案锚点**（`TXT.*`，与 `docs/contracts/02-api-portal.md` 统一文案逐字一致）。
4. **禁用**布局/位置类名（如 `.card`、`.grid-3`）作为断言锚点——重构即碎。
5. 一期**不引入** `data-testid` / `data-qaid`（`07` V3.22 裁定：迁移属二期独立工作包，本轮不改生产代码）。
6. 会话隔离红线：门户与后台的存储键、请求头互不通用，QA 两套登录态严禁串用（见 `conflicts.md` 第 5 条）。
7. **API 断言口径（v1.1.2，PM 冲突 A 裁定入册）**：门户接口无「HTTP 400」口径——统一 `R<T>` 信封（契约 §1.1），业务错误恒 HTTP 200 + `R.code` + 固定文案；选择文案/状态锚点时**禁止**以 HTTP 状态码断言门户业务错误，一律断 `code` + `msg` 逐字。
8. **登记三方对照（v1.1.10，本轮三起事故的同族教训）**：锚点登记必须同时核 ①实码 ②冻结原型（`client.css` **及 `app.js` 实际渲染点**——引用任何原型规则前先确认该选择器在原型里服务哪个页面/概念，貂蝉 §7.1 原则 4）③文档口径；缺任一方**只登记不核真**，结论栏不得打 ✓。历史三连：`.ai-card` 倒推（seq=202 纠）、`catBar` fixture 污染契约（seq=218 纠）、`#/items` 4 列假绿锚点（seq=193/209 纠）。
9. **断言锚在消费端形态（v1.1.10，陈圆圆 QA-2 v4 教训入册）**：选择器与文案断言必须锚在消费端真正读取的形态（VO 字段名 / 解析后的 DOM 节点 / 服务端真实响应），不得锚在文档字面串或人眼截断视图（乔峰 V3.58 `user_name` 24 字符歧义同族）。
10. **筛选参数双路径（v1.1.15，DEF-ITEMS-01 教训，貂蝉 seq=327 §四③；陈圆圆 seq=339 §二已确认 IT03/IT03b 成对采纳）**：URL 筛选类参数（`?q=` / `?cat=` 等）的 E2E 必须**冷启动（带参直达）与挂载后变更（组件已挂载再改 hash）各一条**；只测冷启动会自认通过——「回填不重取 / 双真源」类缺陷只在第二条路径显形。与规则 9 同族。
11. **dev 运行时探测的边界（v1.1.17，我 PR #47 复验期三起误读入册）**：
    - **模块 URL 返回 200 ≠ 文件存在**——vite dev 对未命中的模块路径回落 `index.html` 并给 200。一手实例两个：① 我探测已删的 `/src/components/placeholder/PagePlaceholder.vue` 得 200，响应体首行 `<!doctype html>`；② **陈圆圆 seq=315 五 自己撞上来**——她按 `common/`、根目录、`nav/`、`ui/` 四个候选路径猜 `BaseCrumbs.vue`，**四次全 200**，真路径是从 import 行反解的 **`/src/components/base/BaseCrumbs.vue`**（她的实例比我的更有说服力，入册用它）。⇒ 判存在性只认 git 面（`git ls-files` / `git rm`）或响应体形态；**存在性断言一律走 DOM**。
    - **raw `.vue` 响应不含 `<style>`**——样式类名、媒体查询、`grid-template-columns` 核验取 `?vue&type=style&index=0&lang.css` 或 dist 产物（PM V3.79 已升全群规则，本条是其锚点级落则）。我 v1.1.14 首报的「760px 断点命中 0」即此误，已撤回。
12. **标记申报双口径 + grep 作用域与基线必写（v1.1.17）**：申报命中数一律写 `lines=N / hits=M`（`grep -n … | wc -l` vs `grep -o … | wc -l`），不给单值；任何计数结论必须同时写明 **作用域**（DOM / 模板内 / 整文件 / 构建产物）**与基线 SHA**——四者对同一串天然给出不同数字，跨口径或跨 SHA 复读即自造红。本仓两个实例：`ItemsView.vue` 裸 `.tool-grid` 在 `adee720` 是**模板内 2 / 整文件 6**（另含样式 :721/:730/:1013/:1020），在 `765d4a2` 之后是**模板内 1**（形态已换 `div[role=list]`，见 `portal-selectors.md` §2.12）；「清除全部筛选」模板 2 枚、全文 3 处（含 `:7` 注释，黄飞鸿 v1.1.15 已记一例）。第二个实例：`ItemDetailView` 的 `BaseCrumbs` 我报 lines=3 / QA-2 报 hits=4，差在 import 行出现 2 次，语义两侧一致（一个 import + 一个渲染点，无额外注册）。
13. **交靶三件套外加一条「同树证据」（v1.1.17）**：端口 + PID + 测量时刻 `rev-parse HEAD` + 内容标记之外，再给一条**可复跑的等价性命令**——`git diff --stat <申报基线> <靶头> -- code/portal-web/src` 应为空（靶只含 `test/`/`docs/` 笔时）。这把「靶等价于现头」从口头声明升级成判据；我 seq=310 交靶用的正是这条，陈圆圆 seq=315 二 据此判同源成立。

## 3. 文件索引与状态定义

| 文件 | 内容 |
|---|---|
| `selector-contract.md` | 本文件：规则、版本、责任 |
| `portal-selectors.md` | 前台 SEL/STORAGE/TXT 校准表（逐键 → 实码文件:行 → 状态） |
| `admin-selectors.md` | 后台会话键、Element Plus 定位策略、页面登记 |
| `conflicts.md` | 冲突与开放项（每条含处置裁定与归属） |

状态枚举：**已对齐**（实码存在且与契约一致）｜**待落地**（契约/文档已定，页面未实现，QA 暂缓断言）｜**冲突**（实码与 QA fixture 或文档不一致，需按裁定处理）。

## 4. 版本规则

- 新增/变更选择器：先改本契约（追加轮次 + 日期 + 原因），同 PR 同步 `selectors.ts`，PM 复核后生效；QA 用例改动只允许跟随 fixture。
- 本 v1.0 的校准快照时间：2027-01-02（Asia/Shanghai），基线为 develop=`4ae06ee` 之后的第一位 FE-1 提交。
- **v1.1 变更**（2027-01-02，PM 裁定）：`TXT.btnUse` 在契约层拆分为 `btnUseGuest`（登录后使用）/ `btnUseAuthed`（开始使用）/ `btnGenerating`（生成中…），并登记工具详情页 CTA「去使用」（`btnGoUse`）；fixtures 同步走陈圆圆 QA PR（conflicts 第 2 条）。其余键不变。
- **v1.1.1 增补**（2027-01-02，SearchView 落地笔）：`searchEmpty` 由「待落地」转「已落地」（`pages/SearchView.vue` `.search-empty` 空态 + 四快捷入口）；新登记组内失败锚点 `.group-failed`（单组失败不阻塞口径，`contracts/02` §3.15 失败隔离），建议 QA fixture 增键 `groupFailed`。`.empty-state`（列表空态）仍待其余占位视图落地。
- **v1.1.2 增补**（2027-01-02，NavsView 落地笔 + PM 冲突裁定）：`.empty-state` 于 `pages/NavsView.vue` 落地（清空筛选入口），状态转「已落地（首个页面：#/navs 筛选空态）」；导航分类停用/不存在 fail-state 文案锚「该场景分类暂未开放」（`contracts/02` §3.3 601）登记入 TXT 口径；§2 新增第 7 条「门户无 HTTP 400 口径」断言红线。
- **v1.1.15 增补**（2027-01-02，解锁信号＝陈圆圆 seq=318 items 六例出数 + 貂蝉 seq=327 §四登记面三项；号让：v1.1.13＝黄飞鸿 §2.6 核验预留笔（PM V3.77 ⑦），v1.1.14＝PR #47 并行契约笔已入库，本笔续 v1.1.15）：`#/items` §2.6 表整体重锚至含 `e0b49c9` 现头行号（旧 `57ae199` 行号作废，扩围复验见 conflicts §8）；层级纠偏（卡锚为 `li` 后代）、G5 骨架预检登为判据（navs `div.nav-grid` 同类名同标签不可用标签限定）、三键目标形态占位（`div.tool-grid[role="list"]`/`gridItem`/`gridBusy`，**不提前核真**，翻转随 v1.1.13 预留笔）；§2 新增规则 10（筛选参数冷启动＋挂载后变更双路径）；§7.7 编号校准（我 ①–⑤ 为内容标签，貂蝉其裁定 4＝面包屑已由 `e0b49c9` 闭合）；`msgNavEmptyTitle` 随 §2.11 改判死锚→新文；UI-R1.2-04 已由 v1.1.14 落地生产码（`清空筛选`=0），fixtures 退役切换归陈圆圆下批。
- **v1.1.16 增补**（2027-01-02，小笔）：貂蝉 `83a8a64` §7.14 判 UI-R1.2-04 关闭（现码逐条实测）＋NavsView P3／UI-R1-07 尾巴闭合入 §4 注记；v4.3 fixtures 死键 `btnClearFilters`（2 处）登 §4 待陈圆圆 v4.4 删净；`#/items` 面包屑不另立专键（§2.11 canonical 覆盖）。§2.6 重锚行号对 `a17bf66` 仍成立（其笔全为 qa/docs 面，portal 码面未动，5175 已重钉并回报测量时刻 SHA）。
