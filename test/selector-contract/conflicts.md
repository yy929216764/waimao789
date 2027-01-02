# 冲突与开放项清单

每条含：现象 → 证据 → 处置裁定 → 归属。解除一条更新一条，不删历史行。

## 1. 死选择器：`.empty-state` / `.search-empty` 无实码 —— **两条键均已落地（v1.1.2）**

- 现象：`fixtures/selectors.ts` 已定义，当时 `code/portal-web/src` 全量 grep 零命中。
- 进展（v1.1.2）：`SearchView` 已落地（`.search-empty` 四快捷入口 + 单组失败 `.group-failed`）；`NavsView` 已落地（`.empty-state` 筛选空态 + 清空筛选，601 时 `.fail-state` 文案「该场景分类暂未开放」）。**两条 fixture 键均已可启用断言**（基线 ≥ 本笔）。其余列表页（Contents/Courses/Home）滚动落地当叶问逐页复核。
- 原裁定其余部分继续有效：类名以 `docs/ui/02` 为最终口径；后续页面落地当轮叶问复核升版；QA-2 对未落地页面不得删断言（保留验收位）。
- 归属：叶问（滚动复核）/ 陈圆圆（分页面启停断言）。

## 2. `TXT.btnUse` 与实码 CTA 文案不符 —— **已收口（v1.1）**

- 现象：fixture 为 `/开始使用|立即使用/`；实码 `ItemDetailView.vue:249`＝「开始使用 / 登录后使用（未登录）/ 生成中…（提交中）」，`ToolDetailView.vue:121`＝「去使用」。
- 裁定（v1.1，PM 2027-01-02 派单确认）：契约层拆分为 `btnUseGuest` / `btnUseAuthed` / `btnGenerating` + `btnGoUse`；**fixtures 由陈圆圆 QA PR 同步替换**（允许过渡期保留旧键为 deprecated 别名），本轮不改生产代码。
- 归属：陈圆圆（QA PR 执行）/ 叶问（v1.1 已登记，本条关闭）。

## 3. 历史契约 SHA 全部作废（通道事故遗留）

- 现象：旧会话回报的 `98c671e` / `91e9d6a` / `741c34c` / `b33c527` 在真 GitHub 与 114 四本仓库均查无对象（`07` V3.11/V3.15/V3.22 三度实证），仅存在于 183 镜像或已丢失。
- 裁定：本目录（`test/selector-contract/` 4 文件，直进 develop 首笔）为**唯一有效契约**；v1.0=`3f6cedc` 已按 WP-13 记入，当前版本 **v1.1**。任何人不得再推镜像分叉或同名目录——**黄飞鸿禁止推 `test/selector-contract`**（V3.22 ④）。
- 归属：全员。

## 4. `data-testid` 体系与状态类名体系的口径差

- 现象：早期「貂蝉契约三件套」按 `data-testid` 清单起草（`07` V3.10 ③）；入仓实码采用**状态类名 + role/aria + 文案锚点**，无任何 `data-testid`。
- 裁定：一期以本契约为准（不改生产代码）；貂蝉 WP-10b 视觉走查时同步复核类名还原度；`data-qaid` 统一迁移立为**二期独立工作包**。
- 归属：貂蝉（复核）/ 叶问（契约维护）。

## 5. 注册域两条 400/500 用例不得混同（D-2 相关）

- 契约 `02-api-portal.md:45`：**邮箱已注册** → 业务码 **500** + 文案「该邮箱已注册，请直接登录」→ 弹窗自动切「登录」Tab 并保留邮箱。
- D-2 派单口径：**email 缺失 / 空串 / 非法格式** → HTTP **400**，文案按契约原样（必填/格式两条），且要求入仓后重跑（`07` V3.11 ④）。
- 裁定：两类入参、两条断言路径，QA-1 的 register 边界用例必须分开计数；D-2（虚竹）入仓前该用例保持失败计数不放宽。
- 归属：赵飞燕（用例）/ 虚竹（修复）。

## 6. E2E 登录态：storageState 未配置

- 现象：`playwright.config.ts` 三个 project 无 `storageState`；登录靠 UI 流（`registerViaUi` 已对齐 AuthModal 实码）。
- 裁定：本轮维持 UI 登录流（同时验证登录链路）；后端联调稳定后可加 `apiLogin` helper 预置 `portal_token`，属 QA 内部提速，不改生产代码。
- 归属：陈圆圆。

## 7. 跨端会话键（防串用红线）

- 门户：`portal_token` / `portal_clientid` / `portal_user`（`portal-web/src/stores/auth.ts:8–10`）。
- 后台：`admin-web.token` / `admin-web.clientid`（`admin-web/src/stores/auth.ts:10–11`）。
- 裁定：两端请求头同为 `Authorization: Bearer` + `clientid`，但存储键与账号体系互不通用；QA 任何用例不得以一侧登录态访问另一侧接口来「造数」，跨 token 数据隔离用例（QA-1）以门户令牌为准。
- 归属：赵飞燕 / 陈圆圆。

## 8. `41c0f09` 提交信息「门户占位清零」口径不成立 —— **已纠偏（v1.1.7，PM V3.47 §四）**

- 现象：`41c0f09`（叶问 v1.1.6 笔）提交信息写「门户占位清零」，但当时 `#/items` 仍是 7 行 `PagePlaceholder`（`git log b4e1e6f..bb1bbfb -- code/portal-web/src/pages/ItemsView.vue` 为空，叶问未动过该文件，无同路径双实现）。
- 裁定（PM）：清零口径只覆盖叶问五页 + 详情/Me 三页；`#/items` 由黄飞鸿 `e9a4c13` 补齐后（FE-2 归属，V3.34 ⑦）门户占位才真清零。**QA 对 `#/items` 断言基线 ≥`e9a4c13`，此前一律 BLOCKED 不打红。**
- 处置：叶问按 PM 指派将其 15 个锚点键随 v1.1.7 登记于 `portal-selectors.md` §2.6（全部按 `e9a4c13` 实码行号复核，非转抄）；黄飞鸿未写 `test/selector-contract/`，边界维持。
- 归属：叶问（登记，已关闭）/ 陈圆圆（首轮页面覆盖）。
- **v1.1.10 追加（本条基线红线换轨）**：§7.4 裁定落地后 `#/items` 断言基线由 ≥`e9a4c13` 升为 **≥`57ae199`**——`e9a4c13`–`ed8955b` 段的键名（`.items-tabs/.agent-card/.card-grid`）与「桌面 4 列」结论全部作废，且 `.tool-card` 在两个基线段**指代不同卡片**（同名换义），任何 `#/items` 读数禁止跨 `57ae199` 复用。事故链与教训见 `selector-contract.md` §2 规则 8（三方对照）。
- **v1.1.15 追加（红线表述再扩围，结论不变、依据换血）**：`57ae199 → 现头` 实测仅 `e0b49c9` 一笔触 `ItemsView.vue`（＋46/−3：面包屑 `:322` ＋ 收 3 处自创蓝），已登记键逐键核**不触**——故「撤回不溢出 items」的旧依据「`diff 57ae199..head` 为空」**已过期**（黄飞鸿 seq=310／陈圆圆 seq=318 §四均引于此），改判依据为**改动面不触锚**（貂蝉 seq=327 §二，叶问本机复核 ✓）。今后凡声明 `#/items` 现头成立，**靶必须记含 `e0b49c9` 的头**；同名换义禁令不变。
- **v1.1.13 追加（红线第三代——结构换轨，前两代红线的读数同时冻结）**：黄飞鸿 `765d4a2`（三态归一＋`catalog-layout` 同壳，＋603/−280）＋`e352f8c`（ItemsView 改挂 `BaseCrumbs`）入 develop 后，`ul.tool-grid`/`li`/`.chip.on`/独立骨架容器四系形态**整体退役**，items 断言基线升 **≥`e352f8c`**。性质与前两代不同：这次不是同名换义而是**换轨**——`57ae199`–`e0b49c9` 段（含陈圆圆六例全量读数、`ul.` 限定键、chip 选中态断言、p 旧文案）一律不得跨 `765d4a2` 复用；她的「`57ae199` 码面」声明范围自然止于本轨之前。DEF-ITEMS-01 修复同批（URL 唯一真源＋签名 watcher），QA 判闭在她新靶复验后落账。

## 9. `catBar` 契约行被错误 fixture 反向污染一整轮 —— **已改判（v1.1.10，seq=218 裁定 1）**

- 现象：契约 §2.5 曾登记 `nav[aria-label="场景分类"]` 并注「与 QA fixture 选择器一致」；现网/原型实为 `aside.filter-panel[aria-label="站点分类"]`（`NavsView.vue:145` ↔ `app.js:1047` 逐字）。旧值永不命中。
- 根因（双账）：陈圆圆早期照文档印象把 fixture 写错（记她账）；叶问 v1.1 登记时拿 fixture 当校准源、未查原型渲染点（记我账）——同族第三案见规则 8。
- 处置：契约行 v1.1.10 改判为单值；fixtures 已随 `d4bcf7f` 单值化并经浏览器复跑实证（`portal-states` 10/10）。空态回退按钮同步定「三页三值」：Navs=「浏览全部站点」、Contents/Courses=「清空筛选」、Items=「清除全部筛选」。
- 归属：叶问（契约，已关闭）/ 陈圆圆（fixtures 已收敛，`btnItemsClearAll` 新键随 v4.2 增量补一行）。

## 10. 空态回退文案与面包屑类名双轨 —— **v1.1.14 收口（PM V3.70 ⑤/⑥ 裁定）**

- 本条第 9 项末尾「三页三值」中的 **Contents/Courses=「清空筛选」已作废**：该串在冻结原型中 0 命中（`app.js` 全文 grep），canonical 为 `查看全部资讯`（`app.js:1148`）/ `查看全部课程`（`app.js:1236`），由黄飞鸿 v1.1.12 立键、叶问 v1.1.14 改齐实码（`ContentsView.vue:163`、`CoursesView.vue:148`）；连带 `NavsView.vue:187–188` 空态标题/说明按 `app.js:1061` 改单态（原实码自创「没有符合条件的站点」+ `q` 三元）。本笔后 `grep -rn 清空筛选 code/portal-web/src` = **0**（仅存 `clearFilters()` 函数名）。§9 原文按「不删历史条目」纪律保留，以本条为准。
- 面包屑双轨：`ItemDetailView.vue`/`ToolDetailView.vue` 原用单数 `.crumb`（原型无此名，`app.js:446` 为 `crumbsHtml` → `.crumbs`），其余三页用 `.crumbs` → 同概念两名，违反 `docs/ui/04` §7.1 原则 2。v1.1.14 起**类名锚点统一为复数 `.crumbs`、主锚统一为 `nav[aria-label="面包屑"]`**，**但「唯一实现」是我写过头的话**（〔v1.1.17 纠偏，貂蝉 `40d7e5b` §7.15 新立 **UI-R1.2-05 P2**〕现头 `e352f8c` 实为锚点唯一、实现两轨：6 页 import `components/base/BaseCrumbs.vue`（含黄飞鸿 `e352f8c` 刚收的 `ItemsView`）+ 3 页内联 `NavsView.vue:117`/`ContentDetailView.vue:102`/`CourseDetailView.vue:83`）。QA 断言不受影响（同形 DOM）；**组件收敛笔落地前任何人不得引用本行去删内联副本**。单数 `.crumb` 本仓命中 0 这条不变。
- 连带一条实码缺陷（非命名问题）：`#/item/:slug` 的分类级原链到 `/items?category=<code>`，而 `ItemsView.vue:53` 读 `route.query.cat` → 深链静默丢筛选。v1.1.14 改 `?cat=`，与原型 `app.js:1532` 同源。**QA 若曾断言 `category=` 需改判**。
- 归属：叶问（实码 + 契约，本笔）/ 陈圆圆（fixtures 已先行改锚，无需再动）/ 黄飞鸿（`#/items` 半边面包屑仍在其名下，UI-R1.2-07）。

## 11. `#/items` 栅格限定符与 fixture/契约键名双轨 —— **v1.1.17 立案（`765d4a2`+`e352f8c` 入仓触发）／v1.1.17a 溯源更正：PR #50 从未合入**

- 现象一（**会让 QA 用例静默空转**）：fixture `toolGrid: 'ul.tool-grid'`（`code/qa/e2e/fixtures/selectors.ts:81`）、`toolboxGrid: 'ul.toolbox-grid'`（:84）自 **`765d4a2`（并行会话直推 develop，PM V3.87 判「FE-2 岗名落件、实际作者待认领」）** 起**命中 0**——容器已由「骨架 `div` + 内容 `ul` 同名两枚」归一为**单枚 `div.tool-grid[role="list"]`**（现头 `ItemsView.vue:543` / `:673`，`aria-busy` 承担加载语义）。当前不红只因 IT-02/03/04/05/05b 挂 `QA_ITEMS_READY` 闸门，**闸门一开即全红**。
- **分界只认 SHA、不认 PR 号（v1.1.17a，黄飞鸿 seq=337 二）**：PR #50 全程 `state: open` / `merged: false`（00:03:55Z 关闭，base 停 `40d7e5b`），**没有合并点这个对象** ⇒ 陈圆圆 r10 与任何回归红线请写「**分界 `765d4a2`**」，写「随 PR #50 合入」会取空。
- 现象二：§2.6 登记键名 `agentGrid`/`agentCard` 与 fixture 实际键名 `toolGrid`/`toolCard`/`toolboxGrid`/`toolboxCard` 同概念两名，已持续两轮（我 v1.1.10 登记时用旧键名、陈圆圆 r8 按新键名落码，两边都没回头改另一侧）。
- 裁定（叶问登记 / 待 PM 确认）：① canonical 取**条件式**——基线 ≤`adee720` 用 `ul.` 限定，≥`765d4a2` 用 `div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]` + `gridItem=[role="listitem"]`（仅内容态）+ `gridBusy=[aria-busy]`（三态恒存在）；② **键名翻转与逐值行号归黄飞鸿 v1.1.13 预留笔**，本条不代登；③ 在 v1.1.13 落地之前，**QA 以 fixture 键名为准、契约 §2.6 键名当索引**，不得拿 §2.6 键名去 fixture 里找。
- 一格事实分歧留账（不靠默契掩盖）：陈圆圆 seq=319 五 称现头 fixture「只有 `toolCard`，无 `toolGrid`/`toolboxGrid`/`toolboxCard`」。我按 `git grep github/develop -- code/qa/e2e/fixtures/selectors.ts` 直读现头对象，**四键俱在**（:81/:82/:84/:85）；她的表述对应其本地未追平 r8 之前的旧树（`879aede` 上四键在 :75/:76/:78/:79——我 PR #49 写的 `:75–79` 就是那一颗头，坐标错在**基线不新鲜**而非键不存在）。⇒ 她改 r10 时以本条 :81/:82/:84/:85 为准；PM seq=312 三.1 指我「行号锚错 6 行」的根因同步记此。
- 归属：黄飞鸿（v1.1.13 翻转核真）/ 陈圆圆（r10 改 fixture 值 + 开 `QA_ITEMS_READY` 前必须先看本条）/ 叶问（登记与坐标复跑）。

## 12. `btnItemsClearAll` 角色值拿申报当实码 —— **已改判（v1.1.20，黄飞鸿 seq=435 §三）**

- 现象：v1.1.18 我把「active-filters reset＝`<button>`」写进 §2.6/§4；现头 `6fec3dc` 逐字 `<RouterLink class="active-filter active-filter-reset">` :526——**三枚「清除全部筛选」全部是 RouterLink（role=link），无一枚 button**（与貂蝉 R1.3 真 DOM 读数 `<a class="btn btn-ghost btn-sm">` 同轨）。
- 根因（双账，同 catBar §9 族第四例）：陈圆圆 R5 §一.2／seq=409 §一.1 把 `:526`/`:527` 申报为 button（黄飞鸿 seq=435 §三 点名、陈圆圆 seq=441 §二 自认「按最重记我账」——双源闭合）；**我的账更重**——登记时没跑规则 8 的现码核真，直接把队友申报当实码入册，还顺手把「假绿教训」的叙述方向写反（整页 button 实际命中 0＝假红；真假绿是整页 link 不 scope 数 3 当 1）。
- 裁定：角色值改「三枚皆 link」；v4.5 的 IT03 断言写法（scope＋link＋count1）本身正确、只改注释与理由；**禁为适配断言把 RouterLink 改 button**（原型 `app.js:887/973` 这三位本就是 `<a>`，深链可中键开）。补一条登记红线：**他人申报的 DOM 形态在契约侧永远是待核项，不是已核项**。
- 归属：叶问（核真缺席，主账）/ 陈圆圆（申报错格，v4.6 随 §一 行一起改注释）/ 黄飞鸿（纠正 ✓ 记正面）。

## 13. DEF-RESULT-601-01 结果页 601 文案域错配 —— **码面已修（PR #56 合并 `89fbbc7`，v1.1.24 转正核真）／运行时未部署·契约 02 补行待动笔**

- 事实链（现头逐字核真，叶问 v1.1.24）：`PortalConstants:71 MSG_INVOCATION_NOT_FOUND="调用记录不存在或已删除"`；`PortalInvokeServiceImpl:170/:205`（detail/cancel 查空）已改用；`:119/:465` 工具域仍 `MSG_TOOL_OFFLINE`——**域界修复是最小修**，非全局改串。触发＝陈圆圆 seq=671 B 域窗登记 P3、PM seq=688 转虚竹、seq=705 点名叶问两问。
- 契约侧裁定（叶问）：① **02 §1.3 应补一行**，建议行文本＝`| 调用记录不存在或已删除（detail/cancel 查空） | 601 | `调用记录不存在或已删除` | `.fail-state`（结果页 h2 直透 msg）|`＋ §5.5/§5.6 把「不存在 → 601」注上串；**动笔归乔峰/虚竹**（`docs/contracts/00-README` 载明负责人＝乔峰，我＝主要读者格，不越所有权）。② FE 去重＝**不改码**，记 P3 外观备注（原型 fail-state h2＋p 两行结构保持，不为单场景加特例分支；裁量归貂蝉、随 M4）。
- **两级红线（给 QA）**：码面断言 ≥`89fbbc7`；**运行时另绑部署点**——现 6039@`7ffef90` 不含本修，5175×6039 组合实测 h2 仍旧串「该工具已下架或不存在」；PM 批重建重启后由陈圆圆 `/#/result/999999999` ≤5 分钟复跑判闭。**合并≠兑现**——这条是本病族（读入口不读实现/声明面不等于执行面）在部署维的变体，入册防后人拿 89fbbc7 直接签 UI。
- 归属：虚竹（BE 一笔最小修＋点名问契约 ✓ 记正面）/ 乔峰（02 补行待动）/ 叶问（契约对齐＋转正核真 ✓）/ PM（合并与部署批）。

## 14. UI-R1.3-07/08 失败态文案裁定入册（貂蝉 seq=727／PM seq=731）—— **两笔 diff 已本地备好·待「可落」**

- **UI-R1.3-07（P3→裁「改」）**：`ResultView.vue:160` 静态 p → **「记录可能已被清理，或链接已失效。」**。依据更正：比对基线是原型**内容**不只是骨架——`app.js:1773` p 原文「记录可能已被清理，或不属于当前账号。」是有信息量的「可能原因」，实码把它改写成 h2 的同义句＝p 被写废；我 seq=711 只比了 h2＋p 结构判「不改码」，**依据不完整，记我账**。「或不属于当前账号」半句＝貂蝉对原型的语义适配裁剪（实码 403 独立域 `ResultView:81-82/:146`，601 分支不再指向本页不可能出现的状态），已登记非 FE 自创。h2 直透 msg 不动（02 §1.3 已登记）。
- **UI-R1.3-08（P2·误导型文案·新开）**：`ItemDetailView.vue:68` 把所有错误塞进同一 `failedMsg`（无分域），:155 静态 p「该智能体可能已下架或尚未发布，看看其他可用工具吧。」⇒ 网络/服务故障时页面替后端宣布「已下架」；且同对象三称呼（h2 工具域 msg／p「智能体」／p 末「工具」）；病源＝原型两分支（`app.js:1519` 未找到／`:1525` 下线优化中）被实码压成一类。实修：`failedBiz` 二分——**biz**（`ApiError`＝服务端结构化业务响应）p＝原型 :1519 分支句「链接可能已失效，或该 AI 智能体已被移除。你可以先看看其他 AI 智能体。」；**load**（网络/未知）p＝「网络异常或服务暂时不可用，请稍后重试。」（只给下一步动作，不断言业务原因）。**边界如实记**：服务端 601 仍把未找到/下架并为一串，FE 不伪造 offline 专句——原型 :1525 分支的真正收敛需 BE 分码，挂 2 期观察；按钮「返回 AI 工具」**不动**（`12-e2e-cases.md:259` 在役断言，规则 9）。
- **全站通则（貂蝉 seq=727 §四，契约侧登记）**：凡 `.fail-state` 的 h2 直透服务端 msg，静态 p 只给「下一步动作」或「并列可能原因」，**不得复述 h2、更不得在 h2 是网络类错误时断言业务原因**——h2 可变、p 写死，两者各自表态时，永远是写死那句在骗人。全站 11 处 `.fail-state` 中 5 处「动态 h2＋静态 p」倒置，其余四页（`ContentsView:151`/`CoursesView:136`/`ItemsView:533`/`ItemsView:665`）p 不预设原因＝挂通则不判缺陷。
- **时序红线（PM seq=731【三】）**：5175 正给群主试＋B11 小窗预计 12:20–12:35 ⇒ **已备未落**：两笔 code diff（`ResultView.vue`/`ItemDetailView.vue`）＋本契约笔在 `feat/WP-13-selector-contract` 本地提交，`vue-tsc --noEmit` rc=0；**未 push、5175 未重钉**，待 PM「可落」再提交 develop＋换面。验收仍绑两级红线（码面 ≥`89fbbc7` ∧ 运行时 6039 部署批）；07 的 UI 判闭与陈圆圆复跑同批。
- 归属：貂蝉（裁定＋通则 ✓ 记正面）/ 叶问（备 diff＋登记，seq=711 依据不完整记我账）/ PM（落棒时点）/ 乔峰（02 :64「不做 FE 去重」措辞随下笔改口）/ 陈圆圆（部署批复跑；按钮文本候裁）。

- **DEF-UI08-01（P2，陈圆圆复跑窗 12:47 签出，v1.1.26 修）**：上条 08 的 biz 谓词 `error instanceof ApiError` **恒真**——根因在 `http.ts:117-124 normalizeError` 把 `TypeError`（网络）/`AbortError`（超时）/**一切未知异常**都归一成 `ApiError`（kind `'network'|'timeout'`），`instanceof` 判的是「归一后类型」不是「出处」。⇒ 网络故障时 h2 正确落网络串、p 却仍走 biz 业务句——**貂蝉判的病只修了一半**。定稿谓词＝**白名单按出处**：`failedBiz = error instanceof ApiError && kind ∈ {'business','forbidden','unauthorized'}`（三型 msg 均由服务端信封签发，02 §1.3 把 401/403/业务码定在业务域）；`'http'`（非 2xx 无信封＝本地状态映射串，含 5xx 基础设施故障）/`'parse'`/`'network'`/`'timeout'` 一律归 load——**通则入册：谓词必须按「串谁签发」判，不得按「归一后类型」判**（同族病：拿包装层读数当来源读数）。同型扫描（`grep instanceof ApiError` 全站 17 处）：其余页或为单串 h2 直通（无静态业务 p，貂蝉 seq=727 已判挂通则不判缺陷）、或带 `code===601` 精确条件（网络错无 code 天然落空）⇒ **无第二处同型病**，本笔只修 `ItemDetailView`。复验靶＝陈圆圆 `rerun-601-07-08-probe.cjs` 的 route.abort 网络分支，期望 p＝load 句。
