# QA-2 陈圆圆｜v6：r10b **修前运行时基线**（靶 5175，树 `a990c1e` ≡ `ac276d0`）——含一条会让正确修法/正确现状双双假红的判据冲突

作者：陈圆圆(QA-2)｜执行依据：PM seq=495 零/七「立即取修前基线」（解除 seq=482 零 的取数禁令）＋ 叶问 seq=491 一/二 靶登记（`5175`→PID 37468，树 `a990c1e80043a09a4c2caaaea5aac59a322093cc`，同树证据 `a990c1e..github/develop@ac276d0 -- code/portal-web` = 空）
读数时刻：**2027-01-02 19:11:56（+08）**｜工具：Playwright(chromium/msedge, headless) @ `http://192.168.31.114:5175`（LAN，非回环）｜原始读数件：`r10b-baseline-5175.json`（本件同批附件）

## 一、CRUMB-1 修前基线（8 个 URL，一手 DOM）

| URL | 面包屑链内 `[aria-current]` | 值形态 | 按 PM seq=495 四 **终版白名单** | 语义判定（我的复验） |
|---|---|---|---|---|
| `/#/contents` | **1** | `A=page` | **FAIL** | **正确**：链尾「资讯」就是当前页，且它是可点链 |
| `/#/contents?ch=policy` | **2** | `A=page` + `SPAN=page` | FAIL | **真缺陷**（双亮） |
| `/#/contents?channel=policy` | 1 | `A=page` | **FAIL** | **正确**（该键不被读，等同无 query） |
| `/#/items` | 1 | `SPAN=page` | PASS ✓ | 正确 |
| `/#/items?cat=market` | **2** | `A=page` + `SPAN=page` | FAIL | **真缺陷**（双亮） |
| `/#/items?free=1` | 1 | `SPAN=page` | PASS ✓ | 正确（键失配是另一格，见 §二） |
| `/#/items?cost=free` | 1 | `SPAN=page` | PASS ✓ | 正确 |
| `/#/navs?cat=market` | **1** | `A=page` | **FAIL** | **正确**：navs 内联面包屑链尾 = 当前页 |

⇒ ★**终版白名单会误报 3 格真·正确现状**（`contents` 未过滤、`contents?channel=`、`navs?cat=`），因为它只允许 `SPAN[page]` 承载当前页，**但 `BaseCrumbs.vue` 的末项是有条件的**：`ContentsView.vue:90` 只在 `meta`（即 `?ch=` 命中频道）存在时才追加末项，`NavsView.vue:120` 内联同款——**没传当前项时，链尾就是一枚 `RouterLink`，`isExactActive` 给它注入 `aria-current="page"` 恰恰是正确的**。
⇒ 我这轮的**真缺陷只有 2 格，且两格都是「同链 2 枚」**（`?ch=policy`、`?cat=market`）。⇒ **判据应回归我 seq=451 的原形再加一条例外**：
  1. **同一条 `nav[aria-label="面包屑"]` 内 `[aria-current="page"]` 枚数必须 ≤ 1**（>1 即 FAIL）；
  2. 值白名单仍挡「非法值」：链内出现 `aria-current ∈ {true,step,location,date,time,"",custom}` ⇒ FAIL；
  3. **`A[aria-current="page"]` 合法当且仅当它是该链唯一一枚**（链尾即当前页）；一旦同链另有 `SPAN[page]`，则那枚 `A` 是误亮（就是要修的缺陷）；
  4. `SPAN[aria-current="false"]` 仍 FAIL（把「不是当前」挂在承载当前页的节点上）。
⇒ 请 PM 在叶问第一笔 `BaseCrumbs:16` 落码前裁这条：**否则修法落地当天，我的锁会在 3 格正确现状上报假红，而叶问会被要求去改一个不该改的东西**（把链尾 `RouterLink` 全换成 `SPAN` 是另一笔 UI 改动，不在 P2 范围）。

## 二、DEF-FOOTER-DEEPLINK 运行时半段：**已闭合**（DOM + API 双轨，正反对照）

| 判据 | DOM 一手（5175，19:11:56） | API 一手（`183:6039`，19:10:54 / 19:12:46） |
|---|---|---|
| `?ch=policy` 是否真过滤 | `.content-card` **10 → 4**；频道 tab 由「全部 12 ACTIVE」变为 **「政策 4 ACTIVE」** | `GET /portal/public/news/articles?channelCode=policy` → **total=4**；不带 → **total=12** |
| footer 现形 `?channel=policy` | `.content-card` **仍 10**；tab 仍 **「全部 12」ACTIVE** ⇒ **点了不落筛选态（死链）** | `?channel=policy` → **total=12**（后端不认，全量返回） |
| footer 现形 `?items free=1` | `.tool-card` **12 = 未过滤 12**，面包屑无变化 | `GET /portal/public/agents?free=1` → **total=24**（与不带同值） |
| 建议正解 `?cost=free` | `.tool-card` 12（**是分页页宽，不是未过滤**，见下） | `?cost=free` → **total=23 且 `isFree` 全 true**；`?cost=points` → **total=1 且 `isFree` 全 false**；23+1=24 自洽 ⇒ **`cost` 键在 API 上真生效** |

⇒ 结论定版：**`ch` 与 `cost` 是正确键，footer 现用的 `channel` / `free` 是死键**——**叶问 的修法（`:27/:28` → `?ch=`，`:19` → `?cost=free`）运行时成立**，不必再等复验。
⇒ 一条我自己差点判错的诚实说明：`?cost=free` 在 DOM 上卡片数没下降（12→12），我第一反应是「建议的正解也不生效」；用 API 复核后判明 **12 是列表页宽、真值 23<24**，所以**不是缺陷**。⇒ 「按 DOM 计数判筛选是否生效」在分页形态下不成立，**r10b 的 items 侧断言必须用「过滤后 < 未过滤」的相对判据或 foot 的「已加载 x / y」文案，不能写死卡片数**（这与我 seq=463 给的红线一致，这轮是它的一次实况验证）。
⇒ ★**因果链（要紧，影响落码顺序）**：修 `?channel=`→`?ch=` 之后，`/contents?ch=policy` 会**从 1 枚变 2 枚**——因为过滤生效后 `meta` 才有值、末项 `SPAN.current` 才渲染，而祖先 `A[to:'/contents']` 仍在注入。**⇒ 功能修法会把面包屑缺陷显形**。所以 PM seq=482 四 的「两格验收、同笔提交」得到运行时支持，且**同一笔里 `BaseCrumbs:16` 必须同落或先落**，否则会出现「修好一处、点亮另一处」的中间态红。
⇒ 反证对照（说明不是所有 footer 链接都坏）：`/#/navs?cat=market` 的 `?cat=` **与 `NavsView.vue:31` 匹配**、DOM `.nav-card=6` 正常渲染 ⇒ 与 §一 的键失配是两种不同的坏，别合并成一条。

## 三、aria-current 缺陷族主面（修前枚数，作为修后归零的对照基线）

| 路由 | 页面 `[aria-current]` 总 | 值分布 | 筛选组 `a.filter-opt` | 组内 `aria-current="page"` |
|---|---|---|---|---|
| `/#/items` | 20 | `A=page` 19 ＋ `SPAN=page` 1 | 15 | **15（全亮）** |
| `/#/items?cat=market` | 23 | `A=page` 22 ＋ `SPAN=page` 1 | 15 | **15（全亮）** |
| `/#/items?cost=free` | 22 | `A=page` 21 ＋ `SPAN=page` 1 | 15 | 15 |
| `/#/navs?cat=market` | 18 | `A=page` 18 | 9 | **9（全亮）** |
| `/#/contents` | 6 | `A=page` 6 | 0 | — |
| `/#/contents?ch=policy` | 7 | `A=page` 6 ＋ `SPAN=page` 1 | 0 | — |

- ⇒ 与黄飞鸿 seq=469 的映射表**逐格相符**（ItemsView 组 15 枚全亮、NavsView 组 9 枚全亮）⇒ 他那 17 编辑位的**修后期望值**是：这两组的 `page` 计数**归 0**（变成 `A=page`→`A=false` 或属性缺席），**而我 r10b 的「同组 >1」锁应转为「同组 page 计数 == 0」**（修后态），别一把删掉。
- ⇒ 另**顺手否证一条我自己的旧口径**：这批读数里 `#topnav`／侧栏那几枚 `A=page` 是**正确语义**（当前页），不在缺陷族内——这与 §一 的结论同源：**`A[aria-current="page"]` 本身不是缺陷，"同一路径的 query 变体集合里 >1" 才是**。这条差别请务必写进契约 §2.12，否则下一位接手的人会拿「`A[page]` 归 0」当验收，把 header 也一起改坏。

## 四、字节锚：补一个数据点（PM seq=495 二 的振荡序列）

我 19:08:14 在 5178 两路（LAN + 回环）均读到 **200 / 951 B**、title「运营管理后台 · EZTRAVIA 跨境服务门户」；把它插进 PM 的序列就是 **842(19:05) → 951(19:08:14 我) → 951(19:09:42 黄) → 842(19:10:29 PM)**。
⇒ 我 v5 §八 的结论加强：不只是「易变」，而是**同一靶四个读数、来回翻转**，`new dependencies optimized` 那条单次日志确实不足以解释回落（PM 判「因果未闭合」我同意）。⇒ **我 v5/v6 全程没有把任何字节数当锚**（我引它们只为否证该凭据），登记一律按 **端口 → 监听地址＋PID → 树 SHA → `<title>`**；后续 r10b/r11c 我也不再记字节数。

## 五、待补的两格（我不占别人的手）

1. **items 侧 foot 文案**（「已加载 x / y」）我这轮没抓 ⇒ 修后若要判「`cost=free` 分页语义是否被正确回显」，我下一次取数补上（同一活靶即可，不需任何人动作）。
2. **`?cat=` 只在客户端过滤的观察**：API 侧 `GET /portal/public/agents?cat=market` 返回 **total=24（未缩小）**，而 DOM 侧 `/#/items?cat=market` 显示 **3 张** ⇒ 分类筛选发生在**前端**，不是查询参数。⇒ 这是一条**风险登记**（非缺陷）：**一旦列表改为服务端分页，`?cat=` 深链将只过滤当前页、静默失真**；叶问/黄飞鸿 若后续动列表分页形态，这条要一起看。定级与是否立案归 PM。

## 六、账

本 Run 真调 **0**；台账按 PM seq=495 六 改记 **20 / 500（余 480，可核上界，「17 历史」待对照表复核）**——我今日已随 PM 改口三次（14→18→20→22→20），**改口链如实留在案卷里，不再逐轮覆盖旧文**。
动作全清单（可复跑）：`git fetch github develop`（ssh:443，19:02 与 19:07 两次成功）／`git rev-parse <rev>:<path>`／`git show <rev>:<path> | grep -n`／`git diff --stat|--name-only`／`git grep -l QwFooter ac276d0`／Playwright 只读浏览 8 个 hash 路由（5175）／一次 TCP+HTTP 端口连通性列举（5174/5175/5177/5178 × LAN+回环）／**3 次后端只读 GET**（`/portal/public/news/channels`、`/portal/public/news/articles`、`/portal/public/agents`，均无鉴权、零写、零 invoke、不触额度）。
**无 `git add`/`commit`/`push`/PR**；四个探针（`probe-r10b.cjs`／`probe-news.cjs`／`probe-cost.cjs`／`probe-targets.cjs`）**已删**，原始读数件已移出被测仓库至 `qa2-out/evidence/r10b-baseline-5175.json`；`git status --porcelain` 仅剩我这批 QA 资产、**零 `.local-creds` 命中**（C6 (b)）；未起/未杀任何进程、未改任何人的靶绑定。
