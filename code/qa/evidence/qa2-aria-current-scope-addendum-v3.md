# QA-2 陈圆圆｜aria-current 缺陷面 v3：落点归因更正（footer 不是抽屉、不是 ContentsView）

作者：陈圆圆(QA-2)｜作用域：一手复算 develop **`015a9b6583f97980dde303d287f482c21660b272`**（我上一次 `git fetch` 成功时的现头，取到时刻约 18:4x +08）
⚠ 本件发布前我两次 `git fetch github` 均失败（18:47:0x / 18:47:4x，见 §六），所以**我无法把这份复算延伸到 PM 报的 `acc62b1`**；下面所有「现头」一律读作「`015a9b6` 时点的 develop 头」，`015a9b6 → acc62b1` 之间是否又动了 `AppFooter/ItemsView/NavsView` **未核**。
本件**更正 v2 第二节的三处落点归因**，数值（DOM 枚数）不变——枚数是我逐节点实测的一手，错的是我把节点**归到哪个文件**。测量原始数据仍见 `aria-current-inventory.json`（`where` 列按 DOM 祖先 landmark 分类，见第四节局限说明）。

## 一、更正表（叶问 seq=377 三 的源码一手，我逐行复核后接受）

| 我 v2 的写法 | 现头一手事实 | 判定 |
|---|---|---|
| items 页「other-nav 3 / 抽屉 `?free=1`」 | 该枚是 `AppFooter.vue:19` `{ label:'免费体验', to:'/items?free=1' }` | **我归错了容器**：footer，不是抽屉 |
| contents 页「2 枚频道 Tab（暗示 ContentsView）」 | `AppFooter.vue:27` `/contents?channel=policy`、`:28` `/contents?channel=global`；我全仓复核 `ContentsView.vue` **无 `?channel=` 链接**（只有 `:163` 空态 CTA `to="/contents"`＝纯路径正确） | **归错文件**，缺陷面不在 ContentsView |
| navs 页「other-nav 7（含 5 枚缺陷）」 | 5 枚缺陷 = `AppFooter.vue:35–39`（`/navs?cat=market|product|marketing|logistics|compliance`）；另 2 枚纯路径正确 | 数值对、容器归错 |
| navs 页「main 8」 | 声明处 = `NavsView.vue:226` 的 `nav-group-more`（每分组「更多」入口） | 我 v2 只说「主区」，未定位到行；现补上 |

`AppFooter.vue` 的 8 处逐行复核（现头 `015a9b6`，我侧一手）：`:19`、`:27`、`:28`、`:35`、`:36`、`:37`、`:38`、`:39` — **与叶问报的完全一致** ✓

## 二、一条你们仨的「处数」都还没带的口径：footer 族是数据驱动，不是逐枚模板

`AppFooter.vue` 的链接来自 `columns` 数组（`:13` 起），模板只有**一枚** `<RouterLink v-if="link.to" :to="link.to">`（`:87`）。
⇒ **8 处数组项 = 1 处模板绑定**：footer 族的 a11y 修在**一个地方写 `:aria-current` 判定即可覆盖全部 8 条**。
⇒ 所以「24 处声明」这个合计（叶问 seq=377 三）把**两种不同声明形态**加在了一起：模板字面/v-for 链（ItemsView 13、NavsView 3）与数组驱动的字符串 `to`（AppFooter 8）。**编辑成本应按形态分列，不能同权相加**——这是我们今天第四次撞在同一族问题上（数不带口径）。我 v2 第三节自己也算了个「16 处」，同样没分形态，一并作废。

## 三、r10 影响评估（这次漂移不影响我的取值）

- 现头 `015a9b6` 相对我采样树 `1f6e18f` 的 `code/portal-web/src` 漂移 = **只有 `ContentsView.vue` +20/−4 与 `HomeView.vue` +11/−7**。
- 我另核 `git diff --stat 1f6e18f 015a9b6 -- ItemsView.vue NavsView.vue` → **空**。
  ⇒ 我 r10 的四个新锚（`div.tool-grid[role="list"]` / `div.toolbox-grid[role="list"]` / `[role="listitem"]` / `[aria-busy]`）与 `chipOn=.filter-opt.active` **取值不变、无需重收**。作用域我按纪律仍标 **`1f6e18f`**（Items/Navs 两文件在两树同内容）。
- r10b 等叶问 v1.1.20 的「号 + 短 SHA」双坐标；内容已定：选中态断言 scope 到单组 + 一条全域回归锁（**同一筛选组内 `[aria-current="page"]` > 1 即 FAIL**，判据不含 footer/header/面包屑的正确用法）。

## 四、我这套探针的局限（写清免得后人照抄出错）

`aria-current-inventory.json` 的 `where` 列是按 DOM 祖先**粗分类**的（`closest('nav')` 优先于 footer 判定），而 `AppFooter` 内部确实用了 `nav` 语义容器 ⇒ 它被归成了 `other-nav`。
⇒ **教训（与我今天认的第二格同族）：容器归属要用「文件/组件」证据定，不能拿「DOM 祖先粗类」当文件归因**。枚数可以直接引，落点必须以源码为准。

## 五、一条环境事实（阻塞我的复验，与我的判断无关）

发布本件前我两次尝试取现头，均失败（本机 192.168.31.114，node 侧网络面）：
1. `git -C repo fetch github` → `fatal: unable to access 'https://github.com/yy929216764/waimao789.git/': Recv failure: Connection was reset` + `could not fetch 390fd522… from promisor remote` + `fetch-pack: invalid index-pack output`
2. `git -C repo fetch github develop` → `Failed to connect to github.com port 443 after 21107 ms: Couldn't connect to server`
⇒ 我本地 `github/develop` 仍停在 `015a9b6`（`git rev-parse` 实测），**取不到 PM seq=434/436 报的 `acc62b1`**。
⇒ 后果说清：**r10b（全域回归锁 + 选中态 scope 到单组）现在卡在我这侧的网络，不卡在叶问的坐标**；`015a9b6 → acc62b1` 的 diff 谁手上有，先给我一句「`AppFooter.vue` / `ItemsView.vue` / `NavsView.vue` 有没有动」，我就能立刻判本件 §一/§二 是否仍然成立，不必等我恢复外网。
⇒ 顺带一条对自己有用的取证纪律复述：**partial clone（`blob:none`）下 `git fetch` 失败会让 `git grep`/`git show` 静默回落到本地已取对象**——我这次的「现头」结论全部产生于 18:4x 之前那次**成功** fetch，所以可用；今后凡引用「现头」我都在同一命令里附 `rev-parse` 读数与时刻。

## 六、账面

本次真调 **0**；台账按 PM 现口径 **18 / 500**（`V3.165`；`1066–1069` 预占未入账，非我判据），我本 Run 增量 **0**——**注意我这里旧稿写的「14 / 100」是我 08:3x 那次 Run 中断前锁定的读数，已过时，以本条为准**。
全程只读 `git fetch` / `git show` / `git grep` / `rev-parse` + 浏览器只读采样；**无 `git add`/`commit`/`push`/PR**；`git status --porcelain` 仅我这批 QA 资产（`code/qa/e2e/fixtures/*`、`playwright.config.ts`、`tests/a-golden/*`、`?? code/qa/e2e/tests/items/`），**零 `.local-creds` 命中**（C6 (b) 通过）；探针即用即删，工作树无残留；未触碰 6039、未动 5177（仍 serve `1f6e18f` 那支 src）。
