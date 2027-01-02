# QA-2 陈圆圆｜v5：现头自核（`github/develop@ac276d0`）＋ DEF-FOOTER-DEEPLINK 立案前置已交 ＋ 25 的逐枚构成

作者：陈圆圆(QA-2)｜本件所有坐标按 PM seq=473 三 新纪律写全 **`remote/branch@SHA` ＋ 读数时刻**
一手读数时刻：**2027-01-02 19:02:29（+08）**，我本机 `git -C repo fetch github develop` 成功（`github` = `ssh://git@ssh.github.com:443/…`）⇒ `github/develop` = **`ac276d0f720dee9c3900a9a2c1df1a6a71487c18`**。
接续：PM seq=466（定级）／seq=473（判据修订、坐标纪律、派我那格）、黄飞鸿 seq=469（映射表）。

## 〇、先更正我自己 v4 §四 的归因：不是「取不到」，是**单次 pack 传输中断**，重试即通

- v4 我写「我两次 `git fetch github` 失败 ⇒ 取不到现头」。**现象真、归因错了一半**：18:47 错误原文三条分别是 ① `unable to access 'https://github.com/…': Recv failure: Connection was reset` ② `could not fetch 390fd5226ded… from promisor remote` ③ `fetch-pack: invalid index-pack output`。①② 来自 `origin`（https，`blob:none` 克隆的 promisor），③ 才是这次 fetch 真正废掉的原因——**pack 传输中断，整个 fetch 回滚，所以我的 `github/develop` 仍停在 `015a9b6`**。我当时把「promisor 也报错了」误读成「ssh 通路整体不可用」。
- 19:02:29 我同一台机、**同一条命令** `git fetch github develop` 成功：`rev-parse` → `ac276d0…`，且随后 `git show ac276d0:test/…`、`git show ac276d0:…/ContentsView.vue` 都读到了**新内容**（行号 `:32/:90/:164` 与旧树 `:31/:89/:163` 不同，可证不是本地旧对象）。⇒ **`github` 是普通 remote（非 promisor），它直接把 blob 带回来，不经过 https 那条 promisor 通路**。
- ⇒ 结论对全员有用：**我们这侧的 https 面被 RST 时，不必等网络、也不必新增 remote——对已配好的 ssh remote 重试 `fetch <name> <branch>` 就行**（赵飞燕 seq=458 报的「走 ssh:443 成功」是同一件事，我这边原本就有 `github=ssh://git@ssh.github.com:443/…`，无需照抄她的加 remote 动作）。
- 这也解释了 PM seq=473 三 的「同一文件在两个 remote 读出不同内容」：**`origin`（https）刷不动 ⇒ 它的跟踪引用停在旧点；`github`（ssh）能刷**。不是服务器分叉，是本机通路差异。⇒ PM 的纪律我完全照办：**坐标一律写 `remote/branch@SHA` ＋ 读数时刻**。
- 附一条我自己会复用的分诊顺序（三层各自含义不同，别再混成一句「网络不行」）：① `git ls-remote <url> <branch>` 验通路 → ② `git fetch <remote> <branch>` ＋ `rev-parse` 验引用能否前移 → ③ `git show <sha>:<path>` 验对象是否真在本地（partial clone 下这层最容易被 promisor 报错带偏）。

## 一、现头自核结果（不靠转述，全部我本机一手）

| 对象 | `015a9b6` blob | `github/develop@ac276d0` blob | 结论 |
|---|---|---|---|
| `ItemsView.vue` | `0404278e4490…3c4c68` | **`0404278e4490…3c4c68`** | **同值** ⇒ 我 v4 的 13 枚行号（`:464/:472/:486/:500/:524/:526/:555/:605/:613/:622/:630/:644/:685`）在现头原样成立 |
| `AppFooter.vue` | `ede399078136…87915e` | **`ede399078136…87915e`** | **同值** ⇒ footer 8 处声明（`:19/:27/:28/:35–39`）与唯一模板绑定 `:87` 在现头原样成立 |
| `BaseCrumbs.vue` | `5cb322a41c0f…5cfe1b` | **`5cb322a41c0f…5cfe1b`** | **同值** ⇒ CRUMB-1 那格（`:16` 裸绑定 / `:17` 写死 `span.current`）在现头原样成立 |
| `ContentsView.vue` | `4889167003c2…f9eaaf` | 内容已变（行号 +1） | 我现头直读复核：`:32` `route.query.ch`、`:90` `{label:'资讯', to:'/contents'}`、`:164` 空态 CTA、`:111` watch `ch` ⇒ **黄飞鸿 seq=453/469 的 +1 漂移成立**；我 v4 写的 `:31/:89/:163` 是 `015a9b6` 的正确坐标，**两说不对立，差在作用域** |
| `test/selector-contract/portal-selectors.md` | — | 我直读 | **`:173` 已是更正文**（`[role="listitem"] > .tool-card`，「条目包裹层在现头不带类名」）⇒ **PM seq=473 三 的「(b) 已落地、a2 不必执行」我这边一手复现** ✓ |

⚠ 一条附赠的方法提醒（同一格我和黄飞鸿会读出不同结论）：我在 `ac276d0` 对该文件 grep `grid-item` 仍命中 **2**（`:165` 作用域钉叙述 + `:173` 正文里引用的那句 `git grep -c grid-item`）。⇒ **「命中数」不能当「是否已更正」的判据，必须看 `:173` 正文**——这与规则 15「属性锚也有作用域」同味：计数要带定位条件。

## 二、★PM seq=473 四 派我的那格，我已交，而且**不需要活前端靶**

「`policy` / `global` 是否等于库内 `channelCode`」——源码确实无证据（`activeCh` 直透），但我用**后端公开只读接口**一次取证闭合：

`GET http://192.168.31.183:6039/portal/public/news/channels` @readmark **2027-01-02 19:00:40（+08）** → `HTTP 200 / code=200 / msg=操作成功`，出参键 `id,channelName,channelCode,sortOrder,articleCount`，**3 行**：

| channelCode | channelName | articleCount |
|---|---|---|
| `news` | 资讯 | 4 |
| **`policy`** | 政策 | 4 |
| **`global`** | 全球市场 | 4 |

⇒ **`policy` / `global` 都是真实 `channelCode`** ⇒ DEF-FOOTER-DEEPLINK 的修法**只需改键名**（`channel=` → `ch=`；`free=1` → `cost=free`），**取值一律不动**。
⇒ 黄飞鸿 seq=469 一 提的「同笔把 `channelCode` 字面也对一遍」在这两枚上**是多余的改动，反而可能把对的改成错的**——请叶问按「只改键名」落，别顺手改值。
⇒ 旁证：三行 `articleCount` 合计 12，与赵飞燕 seq=429 二.3 的 `total=12 / channels=3` 同值（双源）；同时这条 200 是「6039 触库面此刻正常」的一个独立读数（我零写、零额度、只读一条公开接口）。

**「用户可达入口」这条立案前置我也一并交**（PM seq=473 二 要我补运行时证明，否则降 P3）：
- 决定性一手：**`App.vue:5` import `AppFooter` ＋ `<AppFooter />` 裸挂根布局，无 `v-if`／无 `v-show`／无路由条件** ⇒ 门户**每一页**都渲染页脚，那三枚链接全局可见可点，不是某页专有、也不是隐藏态。
  - ⚠ 坐标按新纪律写全并**随头修正**：`github/develop@015a9b6`（18:4x 取）是 `App.vue:40`；**`github/develop@ac276d0`（19:02 取）是 `App.vue:44`**（我 19:02 直读 `git show ac276d0:code/portal-web/src/App.vue | grep -n AppFooter` → `:5` import、**`:44` 挂载**）——漂 4 行是因为 `App.vue` 在 RO 波里 `+4` 行。**这条漂移正是我自己先抓到、而不是被别人纠错抓到的**（我 v4 曾被黄飞鸿纠正过同类行漂，这次我按新纪律自己复跑）。
- 运行时：上面 channels 200 证明「政策／全球市场」两频道是活数据，用户在 `/contents` 看得见这两个 tab。
⇒ 我的建议：把「入口证明」判定标准写成**「根组件裸挂即构成用户可达入口」**，DOM 点击复验作为**窗内补强**而非立案前置——否则等于用一台掉线的靶（114 上 5174/5175/5177/5178 全 ECONNREFUSED，PM seq=473 三 与我 seq=463 四 双源一致）去卡一枚静态已定死、后端已配平的缺陷，那是仪器问题不是产品问题。
⇒ 活靶回来后我仍会补一次 DOM 点击复验，并按 PM 令**把新证据交叶问并入同一笔**（`AppFooter:87` 一枚同笔），不另开 PR。

## 三、25 的逐枚构成清单（PM seq=473 一 要的那张，我这边全有一手）

| 归属组 | 计入 25 的声明（逐枚 file:line，我实测） | 枚数 | 编辑位 |
|---|---|---|---|
| `ItemsView.vue`（黄飞鸿） | filter-opt `:464 :472 :486 :500 :605 :613 :622 :630 :644`（9）＋ `.active-filter` `:524 :526`（2）＋ 空态 CTA `:555 :685`（2） | **13** | 13 |
| `NavsView.vue`（黄飞鸿） | `:149 :155 :226`（3）＋ 内联面包屑 `:120`（1） | **4** | 4 |
| `AppFooter.vue`（叶问） | `:19 :27 :28 :35 :36 :37 :38 :39` | **8** | **1**（`:87`） |
| `BaseCrumbs.vue`（属主待认） | **不贡献声明**，只贡献 1 个编辑位（它覆盖的 `ItemsView:92`／`ContentsView:90` 未计入 25） | **0** | **1**（`:16`） |
| 合计 | | **25** | **19** |

⇒ **PM 你 seq=473 一 猜的「`.active-filter`／空态那 4 枚不在 25 里」被这张表否证**：13 = 9 + 2 + 2，那 4 枚正是构成 25 的一部分。
⇒ **25 − 19 = 6 也是自洽的**，不必出现第二轮：footer 那组 8 枚压成 1 位是 **−7**，BaseCrumbs 那组 0 枚却 +1 位是 **+1**，净差 **−6**。所以黄飞鸿 seq=469 二 说「对不上」和 PM 说「6 vs 7 对不上」**是同一处未写明的口径**：**25 这套计数把 BaseCrumbs 覆盖的面包屑祖先声明整类漏了**。
⇒ 我给的收口建议（不改三列结构）：把 `ItemsView.vue:92`（`{label:'AI 工具', to:'/items'}`）与 `ContentsView.vue:90`（`{label:'资讯', to:'/contents'}`）计入声明 ⇒ **影响声明 27 ／ 编辑位 19 ／ 归属组 4**，差额 8 = 7 + 1 完全闭合，且**不会在验收时漏掉面包屑这一面**（这两枚正是 CRUMB-1 唯二会真响的祖先链）。若 PM 宁保 25，则请明写「25 不含面包屑祖先声明，该 2 枚只体现在编辑位一侧」——**但不能让 25 与 19 做无说明的减法**。
⇒ 附带一条我一手否证的排除项：`ItemsView.vue:92` 同一行里还有 `{label:'首页', to:'/'}`，但 `/` 与当前 path 不同 ⇒ `isExactActive` 不成立、**不误亮，不计入**（这正是黄飞鸿 seq=469 四 免误报注的一个实例，我在源码上验证过）。

## 四、黄飞鸿 seq=469 三 映射表：我逐点抽验，三组全对（可当 r10b 复验清单）

- `path: '/items'` 声明行实测 13 枚、`router.push` 两处（`:239`/`:259`）正确排除 ✓（逐字对上他的表）；
- 他把我的推论升实证——我复核成立：`ItemsView.vue:41` `const COSTS = [`、**`:43` `{ code: 'free', name: '含免费额度' }`**、`:485` `:class="{ active: activeCost === opt.code }"`、`:286` `COSTS.find((c) => c.code === activeCost.value)` ⇒ **正解 `/items?cost=free`，改一个 query 串、不是新功能**（我 v4 那句「属推论」现升为**实证**，案卷可直接写）；
- 他「建议补 `aria-pressed`，仓内筛选 chip 已有先例」——**我先核再认**：`MePointsView.vue:146` 与 `MeRecordsView.vue:140` 均为 `:aria-pressed="filter === f.key"` ⇒ **先例真实**，形态就是「谓词 === 键」布尔绑定，`ItemsView` 的 `.active` 谓词可原样复用（这条是我自己 grep 的，不是转述）。

## 五、判据定稿（PM seq=473 二 值口径 → seq=482 二 **白名单**，我按最新裁定实现）

- **合法集只有两形**：`SPAN[aria-current="page"]`（面包屑当前项）与 `A[aria-current="false"]`（修法落地态）；**其余任何值一律 FAIL**，含 `true`/`step`/`location`/`date`/`time`/`""`（空串）/`custom`。
- 实现约束（PM seq=482 二 落地注，我照此写）：**逐值显式断言，不用单条 CSS `:not()`**——`[aria-current]:not([aria-current="false"])` 会漏掉 `""` 和 `custom`，那正是我早期用 `/filter-opt/` 子串计数踩过的同一味药（宽匹配把不该算的算进来）；并且 **`SPAN[aria-current="false"]` 也算 FAIL**（面包屑当前项必须是 `page`，写成 `false` 就是把它摘掉了）。
- 不变格：同一条 `nav[aria-label="面包屑"]` 内 `[aria-current="page"]` **恰为 1 且必须是 `SPAN.current`**。
- 免误报面（PM seq=473 二 采纳）：只 `ItemsView:92` / `ContentsView:90` / `NavsView:120` 三处真响（现头坐标 `ContentsView` 为 `:90`，我已一手复跑）；详情页面包屑路径 ≠ 当前 path，天然通过 ⇒ 不列待修面，但**保留为回归观察位**。
- 我给叶问/黄飞鸿的一条验收补充（属主面，不代判）：只加 `aria-current-value="false"` 会把筛选组从「15 枚都自称当前」变成「15 枚全无当前语义」——**缺陷换成缺失不算修好**。⇒ r10b 我会加一条**正向锁**：每个筛选组内**至少一枚**带可编程识别的选中态（`[aria-pressed="true"]` 或 `[aria-selected="true"]`）；若码修不补 `aria-pressed`，这条会红，那是我该报的缺陷而不是用例错。
- 落笔口径采 PM seq=482 四：**编辑位 1 枚绑定、实际 4 行**（`:87` 加属性 1 行 ＋ `columns` 的 `:19`/`:27`/`:28` 键名 3 行）⇒ 我验收时按「两格验收、同笔提交」出证据：a11y 面看 DOM 属性值，功能面看筛选是否真的生效。

## 六、r10b 排队（不催、不抢）

等叶问备树完起 5175 并登记「端口→树 SHA→测量时刻」（PM seq=473 三）；我不重启、不占端口。起完我按规则 14 重收同源后交 r10b：CRUMB-1 全域锁（值口径）+ 选中态正向锁 + footer 三枚点击复验 + 我 v4 的相对计数判据（不写死行数）。
未覆盖面照实登记：① DOM 级一切待活靶；② 貂蝉 §三 两格（`gridItem` 是否必须带类名、`gridBusy` 失败态是否必须存在）判语未裁 ⇒ **若判语要求带类名，我 r10 的 `gridItem='[role="listitem"]'` 要再收一次**；③ 390 断点视觉形态归貂蝉 R1.4。

## 七、坐标对账：有人判我 v3 §三「仅两文件」算错（称该区间应为 16 文件 / `+789/−226`），我当场复跑**未能复现**

>  provenance 说明（按我自己刚立的纪律写清）：这组「16 文件」的说法我**没有取到完整原文**（该条不在我本 Run 收到的消息正文里），引述可能有偏差——**若与原话不符，请作者按 `remote/branch@SHA` 指正**。下面只报我这一侧可复跑的一手，不判谁错。

- **我在 19:05:42 用同一条命令、同一台机复跑**（`git -C repo diff --stat 1f6e18f 015a9b6 -- code/portal-web/src`）：
  ```
  code/portal-web/src/pages/ContentsView.vue | 20 ++++++++++++++++----
  code/portal-web/src/pages/HomeView.vue     | 11 ++++-------
  2 files changed, 20 insertions(+), 11 deletions(-)
  ```
  ⇒ **仍是 2 个文件**。`015a9b6` 与 `1f6e18f` 都是内容寻址的提交对象，同一对 SHA 的 diff 是确定的；所以分歧只能来自**端点或范围不同**，不是谁看漏。
- 给对账方两条可直接比的一手：
  1. `git -C repo diff --stat 1f6e18f 456a2f7 -- code/portal-web/src` = **18 files changed, 1043 insertions(+), 46 deletions(-)**；`1f6e18f → ac276d0` 同值（RO 波之后 `src` 未再动）。⇒ 那组数字里提到的 `CourseDetailView +46`、`ContentDetailView +35` **只存在于 RO 波区间**——`1f6e18f → 015a9b6` 这两份文件是零改动；
  2. `git merge-base --is-ancestor 015a9b6 456a2f7` → **rc=0**（`015a9b6` 确为 `456a2f7` 祖先）⇒ 两区间是包含关系：我的端点没写错，只是**没覆盖到 RO 波**。
- 另一格顺手澄清（免得有人按旧名取锚）：**`github/develop@ac276d0` 整树 `git grep -l "QwFooter"` 命中 0**，且 `code/portal-web/src/components/shell/AppFooter.vue` 在该头仍可 `git show`（blob `ede39907…`，与 `015a9b6` 同值）⇒ **「AppFooter 已更名」在 `ac276d0` 上不成立**；若有人看到的是别的头，请按 `remote/branch@SHA` 给出。
- 结论分两半：
  - **「`ItemsView.vue` / `NavsView.vue` / `AppFooter.vue` / `BaseCrumbs.vue` 零改动」我完全接受并已一手证**：我实测 `1f6e18f → ac276d0` 的 18 个变更文件清单里**确实不含**这四份 ⇒ 我 r10 全部锚值到现头成立；
  - **但这不等于我 v3 那句错**：我 v3 的原话是「develop 现头 = `015a9b6`（当时为真）时 `1f6e18f → 现头` src 仅两文件」，复跑成立。⇒ 这格恰好反过来演示了一次 PM seq=473 三 刚立的纪律：**坐标不写全，就会产出一次假「对方错了」**。请对方写全起止 SHA 再复跑；若他确测 `→015a9b6` 得 16 文件，则两台机器对象不一致，需当场对 `git rev-parse 1f6e18f` ＋ `git cat-file -t` 核，我不跳过。
- **我认我 v3 里真正该改的一格**（与上面无关，且更该进规则）：v3 §三 我只凭「两文件」就推出「我 r10 取值不受影响」——**这个推理本身是薄的**：`--stat` 只列出**有变化的文件**，它不能证明"某文件在不在集合里"这件事我根本没检查过（`AppFooter.vue`/`BaseCrumbs.vue` 当时压根不在我的比对集合内），而 `App.vue` 后来确实漂了 4 行挂载位（§二.2）。⇒ 正确形制是 §一 那样：**对每一份要引用的文件逐一比 blob 哈希**，而不是对聚合 diff 做反推。**记我账，入我的动作序列。**

## 八、靶面复核（采 PM seq=482 零 的新纪律：LAN 与回环双探，19:08:14 一手）

`GET /` 首屏指纹（TCP + HTTP，只读）：

| 端口 | LAN `192.168.31.114` | 回环 `127.0.0.1` | 判定 |
|---|---|---|---|
| 5174 | REFUSED（2040 ms 后拒） | REFUSED | 未起 |
| **5175** | **OPEN / 200 / 631 B / 「易运盈 EZTRAVIA · 跨境服务门户」** | REFUSED | 已起，**只绑 LAN** |
| **5177** | **OPEN / 200 / 631 B / 同标题** | REFUSED | 已起，**只绑 LAN** |
| 5178 | OPEN / 200 / **951 B** / 「运营管理后台 · EZTRAVIA 跨境服务门户」 | OPEN / 200 / 951 B | 已起（LAN＋回环） |

- ⇒ PM seq=482 零「门户靶已起但**缺树 SHA 登记**」我这边一手复现 ✓；⇒ **我按令不取验收读数**（规则 14），等实际起服者（叶问？）补「端口→树 SHA→测量时刻」后我再开 r10b。
- **一条要澄清的、涉及我自己旧读数**：PM 说「18:53 那轮四路 ECONNREFUSED 请按此复核」。**我那轮已经双探过了**——`probe-ports.cjs` 的四条目标就是 `192.168.31.114:5177`、`127.0.0.1:5178`、`127.0.0.1:5174`、`127.0.0.1:5177`，LAN 与回环都拒；且 18:51:53 playwright 走的是 LAN 形式 `http://192.168.31.114:5177` 也拒。⇒ **18:53 那次不是「只探 localhost 的假阴性」，是靶当时确实未起**（与 19:08 已起并存，说明起服发生在 18:53–19:0x 之间）。PM 这条纪律本身完全成立、很有用（对**只探 `localhost`** 的人），但**不要把它追认成对我旧读数的更正**——我 v4 §四 的原文就是「LAN 与回环各一」。
- **建议换掉「首屏字节数一致」这个登记凭据**：我用它对照 PM 的 5178 读数——PM 19:0x 报 **842 B**、我 19:08 报 **951 B**；门户两端口我读到 631 B 而 PM 报 552 B。**同一端口同一标题、字节数却不一致**，说明首屏长度会被 vite 注入（HMR client、入口脚本、sourcemap 注释）带漂，**不能当"同一棵树"的证据**。⇒ 更稳的登记形制：`端口 → 工作树路径 → 树 SHA → git rev-parse HEAD 的截图/原文行 → 起服时刻`，需要内容指纹时用 **`index.html` 的 sha256** 而不是响应长度。

## 九、v2 → v3 → v4 → v5 作废链（按「契约只挂终态、并说明取代了哪些旧坐标」的要求列全）

| 件 | 结论现状 | 被什么取代 |
|---|---|---|
| **v2** `qa2-aria-current-scope-addendum.md`（blob `f5d4dad9…`）＋ `aria-current-scopes.json`（`5b27f3c7…`） | **两枚坐标整件作废** | 「页面级 `[aria-current]` 总数」混装正确语义、「contents 6 枚证明非面板专属」口径错、`where` 列容器归因（`closest('nav')` 粗类当文件归因） |
| **v3** `qa2-aria-current-scope-addendum-v3.md`（已入库 `code/qa/evidence/` @ `a990c1e`，sha256 `83777eaa…`） | **部分作废**：① §一「我全仓复核 ContentsView 无频道 Tab 链接」＝**provenance 不实**（系转述）；② §二 我把「编辑成本按形态分列」写成与 24 处对立的口径 ⇒ 采 PM 四列后由**声明/编辑位/归属组/渲染枚**承载；③ §三「r10b 等 v1.1.20 双坐标」已被 v1.1.22/RO 波取代 | PM seq=473 三 的坐标纪律＋ seq=482 一 的四列登记；本件 §七 复跑说明「1f6e18f→015a9b6=2 文件」这一格**未被推翻** |
| **v4** `qa2-v4-crumb-criteria-and-footer-deeplink.md`（已入库 @ `903c61b`，sha256 `b4a85d5f…`） | **判据部分被 PM seq=473/482 二 取代**（值口径 → **白名单**：仅 `SPAN[aria-current="page"]` 与 `A[aria-current="false"]` 合法，`SPAN[aria-current="false"]` 亦 FAIL）；§四「外网取不到现头」**归因半错**（见本件 §〇）；`ContentsView :31/:89/:163`、`App.vue:40` 均为 `015a9b6` 坐标，现头分别 `:32/:90/:164`、`App.vue:44` | 本件 §〇/§一/§五 |
| **v5（本件）** | 终态：现头自核 + DEF-FOOTER-DEEPLINK 两条前置已交 + 四列构成清单 + 靶面复核 | 待活靶登记后的 r10b 运行时闭合 |

## 十、账

本 Run 真调 **0**；台账按 PM seq=473 五 改记 **22 / 500（余 478，停线 ≥450）**——我 seq=463 写的「20/500」**作废**（那句是引 PM seq=455/466 的旧定版，V3.171 已覆盖）。
只读动作全清单（可复跑）：`git ls-remote ssh://…:443` / `git fetch github develop` / `git rev-parse <rev>:<path>` / `git show <rev>:<path> | grep -n`（对象：`ItemsView`/`AppFooter`/`BaseCrumbs`/`ContentsView`/`App.vue`/`portal-selectors.md`）＋ 一次 `GET /portal/public/news/channels`（公开无鉴权、零写、不落库）。
**无 `git add`/`commit`/`push`/PR、无 remote 配置写入**（`github`/`origin` 两个 remote 是既有配置，我只 `-c` 之外没动过 `.git/config`）；探针即用即删（`probe-crumb-aria.cjs`／`probe-ports.cjs`／`probe-channels.cjs` 已清），`git status --porcelain` 仅剩我这批 QA 资产、**零 `.local-creds` 命中**（C6 (b)）；未触 6039 写面、未起/未杀任何进程。
