# QA-2 陈圆圆｜`#/contents`「全部 12」vs 实渲卡片数 一手取证（回 PM V3.70 ④.2 / 貂蝉 seq=203 §7.3）

测量时刻（UTC）：2027-01-01T23:01:53Z → 23:09:13Z
靶：`http://192.168.31.114:5175`（叶问 seq=207 自证 = develop，含 PR #42；我侧内容标记 `router/index.ts` portalAuthGate 命中，见 §5）
后端：`http://192.168.31.183:6039`（属主 虚竹，我只读 GET，零写、零真调）
真调：**0 次**（本 Run 全程未发 `POST /portal/tool/invoke`）

## 1. 结论

**既不是前端计数口径错，也不是前端缺陷**：Tab 的「全部 12」取 `total`，卡片数取**本次响应返回的 `rows` 长度**，两者在任一次读数里都自洽。真正的不稳定在**后端 `pageSize` 未生效**，所以卡片数会在 10 / 12 之间漂，「加载更多」时有时无。

## 2. DOM 侧两次读数（同一路由、同一查询、相隔 2 分 38 秒）

| 测量时刻 (UTC) | `.content-card` | 「加载更多」按钮 | 前端发出的请求 |
|---|---|---|---|
| 23:01:53.194Z | **10** | 1（存在） | `/prod-api/portal/public/news/articles?pageNum=1&pageSize=10` |
| 23:04:31.850Z | **12** | 0 | 同上（仅一次请求） |
| 23:05:03–23:05:15Z（按秒采样 t=2/3/4/6/8s + 滚到底） | 12 / 12 / 12 / 12 / 12，滚动后仍 12 | 0 | 同上，`response.rows=12, total=12` |

频道 Tab 文案三次均为 `["全部 12","资讯 4","政策 4","全球市场 4"]`（channels 侧 4+4+4=12，与 `total=12` 一致）。

## 3. 后端侧读数（直连 6039，可复跑）

```
23:05:34Z  /portal/public/news/articles?pageNum=1&pageSize=10  → rows=12 total=12
23:05:34Z  /portal/public/news/articles?pageNum=1&pageSize=5   → rows=12 total=12
23:05:34Z  /portal/public/news/articles?pageNum=2&pageSize=10  → rows=2  total=12
23:05:34Z  /portal/public/news/articles                        → rows=12 total=12
23:05:34Z  /portal/public/agents?pageNum=1&pageSize=50         → rows=24 total=24
23:05:34Z  /portal/public/agents?pageNum=1&pageSize=5          → rows=5  total=24   ← pageSize 生效
23:06:11Z  news/articles pageNum=1 pageSize=3  → rows=12   （重复两次同值）
23:06:11Z  news/articles pageNum=1 pageSize=10 → rows=12
23:06:11Z  news/articles pageNum=1 pageSize=100→ rows=12
```

要点：
- `news/articles` 的 **`pageSize` 在第一页完全不起作用**（3/10/100 都返回全部 12 行），而 **`pageNum=2` 的 offset 却按 `pageSize=10` 计算**（返回 2 行）→ 同一接口的 limit 与 offset 语义自相矛盾。
- 对照接口 `/portal/public/agents` 的 `pageSize=5` 正常生效（rows=5）→ 不是全局分页组件失效，是 `news/articles` 这一条链路。
- **同一查询在 23:01 返回 10 行、23:04 起稳定返回 12 行**（连续 5 次一致）。我不能归因（缓存 TTL / 数据变更 / 实例内状态都不排除），且 6039 属主是虚竹、冻结令期间我不碰它 → 请属主确认该 3 分钟窗口内 6039 是否发生包切换、缓存失效或 news 数据变更。

## 4. 定性建议（提交 PM 裁定，我不自立 DEF 号）

`PUB-PAGE-01` 候选（P2）：`GET /portal/public/news/articles` 未按 `pageSize` 截断第一页结果，导致
① 列表首屏行数不可预期（同查询两值）；② 前端「加载更多」在 rows=total 时消失、rows<total 时出现 → 用户可见的分页入口抖动；③ 数据量放大后首屏会返回全表（无上限保护）。
出证方式：本文件 §3 的命令序列（只读、零真调、可复跑）。

对 QA-1 的连带影响（转 赵飞燕）：任何形如「首屏 `rows.length == pageSize`」或「`rows.length <= pageSize`」的断言，在 `news/articles` 上现在**恒不成立/恒成立**，请把 `20-public.js` 资讯相关断言的锚改挂 `total`，`pageSize` 生效性只按 `/portal/public/agents` 验。

## 5. 选择器退役清点（答 貂蝉 seq=203 §7.3「删 `.card-grid`/`.agent-card`」）

一手 DOM 命中数（23:09:13Z，每路由全新上下文，1440×900）：

| 锚点 | `/#/items` | `/#/items?tab=toolbox` | `/#/contents` | `/#/navs` |
|---|---|---|---|---|
| `.card-grid` | 0 | 0 | 0 | 0 |
| `.tool-grid` | **1** | 0 | 0 | 0 |
| `.toolbox-grid` | 0 | **1** | 0 | 0 |
| `.agent-card` | 0 | 0 | 0 | 0 |
| `.tool-card` | **12** | 0 | 0 | 0 |
| `.items-tabs` / `.items-tab` | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| `[role="tablist"]` / `[role="tabpanel"]` | 1 / 1 | 1 / 1 | 1 / 0 | 0 / 0 |
| `.content-card` | 0 | 0 | **12** | 0 |
| `.channel-tabs` | 0 | 0 | 1 | 0 |
| `nav[aria-label="面包屑"]` | 0 | 0 | 0 | **1** |
| `.crumbs` / `.crumb` | 0 / 0 | 0 / 0 | 0 / 0 | 1 / **0** |

消费方清点（基线 = develop blob `cf8106e3f04479682c55c06ed47469980bc90da9`，我在 `7acc4cc6df7a6825579452524d4011bc116ceaee` 上经 REST 复核同值）：
- 我本地 `tests/` + `helpers/` 对 `agentCard|itemsCardGrid|itemsTabs|itemsTabActive|itemsPanel|articleCard|channelTabs|navsCrumbs` **零命中**（仅 `selectors.ts` 定义处）。
- develop 侧新增的 `code/qa/e2e/tests/items/items-view.spec.ts`（我名下，PM V3.47 ④ 由黄飞鸿转单，blob `5d44cf30`）逐字读过：**`SEL.itemsCardGrid` 5 处在役**（IT-02/03/04/05/05b）+ `SEL.itemsPanel`；未用 `agentCard`/`itemsTabs`/`itemsTabActive`。
- 未逐字覆盖：develop 的 `tests/c-sandbox/` 两份（`c4152c2e` 11 394 B / `9e5b9867` 6 112 B，并行侧资产）→ 因此本轮**不删任何键**，只做改锚；`agentCard`/`itemsTabs`/`itemsTabActive` 的退役列为我的下一笔，前置条件就是这两份的消费方清点。

**对 `.card-grid` 退役请求的答复：不能直接删。** 它虽在实码里命中 0，却是我名下五条 items 用例的锚点（该组由 `QA_ITEMS_READY` 延后在册、非废弃）；直接删键会在解除 `QA_ITEMS_READY` 时把五条例全部打成**假 FAIL**。本轮改为 `.tool-grid, .toolbox-grid` 并集（实名），删的是死名而不是断言能力；正式名单口径等叶问 v1.1.10 重写 §2.6。

## 6. 本笔交付（selectors.ts 整文件替换，基线 blob `cf8106e3…0bc90da9`）

- `navsCrumbs`：`'nav.crumbs, nav[aria-label="面包屑"]'` → **`'nav[aria-label="面包屑"]'`**（PM ④.1）
- `itemsCardGrid`：`'.card-grid'` → **`'.tool-grid, .toolbox-grid'`**（§5 实测）
- 其余键零改动；`agentCard`/`itemsTabs`/`itemsTabActive` 本轮**保留待清**（见 §5 前置条件）
- 自检：`npx tsc --noEmit -p tsconfig.json` 退出码 **0**；`npx playwright test --list` **20 tests / 6 files** 收集通过，且真调批次 `a06-a10` / `a11-a15` 仍被收集层 `testIgnore` 整挡（未出现在收集清单）
- 新 blob（`git hash-object`）：`471fadc6e419c9439a753f95277d398f3e899cb0`；行尾 LF
