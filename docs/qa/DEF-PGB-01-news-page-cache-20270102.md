# DEF-PGB-01（候选）｜公开资讯列表的缓存键缺 `pageSize` 维度 → 首屏行数不可预期、按声明分页翻页漏数据

- 报告人：赵飞燕（QA-1）｜测量时刻：2027-01-02 07:14–07:17 +08（UTC 2027-01-01T23:14–23:17）
- 被测：`http://192.168.31.183:6039`（唯一被测后端，属主 BE-2，PID 20920，源 SHA `32002d1`）
- 定性：**代码缺陷（缓存键维度不足）**。全程只读 GET，未发 `POST /portal/tool/invoke`、未直连网关 → **真调 0 次**，不占窗口
- 定级建议：**P1**（最终定级归 PM）。理由见「影响面」
- 来源链：现象由 QA-2 陈圆圆 seq=226 一手报出（`#/contents`「全部 12」vs 实渲 10 卡 + 「加载更多」抖动）；**根因定位与双向复现由我这一轮完成**

## 一、根因（代码位置，非推测）

`code/ruoyi-ai/ruoyi-modules/ruoyi-portal/src/main/java/org/ruoyi/portal/service/impl/PortalPublicServiceImpl.java:172-181`

```java
String key = "portal:news:list:" + ck + ":" + pageNum;      // :175  ← 键含 pageNum，不含 pageSize
TableDataInfo<...> hit = cached(key, 300,
    () -> pageArticles(ck, null, pageNum, pageSize), TableDataInfo.class);
```

`slice(all, pageNum, pageSize)`（:189）本身是对的——问题在**结果被缓存在一个不带 `pageSize` 的键里（TTL 300s）**：同一 `(channelKey, pageNum)` 在 5 分钟窗口内只存第一份切片，之后任何不同 `pageSize` 的请求都读到别人的带宽。

## 二、一手复现（双向、同实例、间隔 14ms，与实例状态无关）

探针 `qa1-probe-cachekey-causal.js`（一次性只读）。用两个不同 `channelCode` 得到两个独立缓存键，**以相反顺序**请求两种 `pageSize`：

| 缓存键 | 第一个请求 | 读数 | 第二个请求 | 读数 | 期望 |
|---|---|---|---|---|---|
| `…:news:1`（该频道 total=4） | `pageSize=3` | **3** ✓ | `pageSize=100` | **3** ✗ | 4 |
| `…:policy:1`（该频道 total=4） | `pageSize=100` | **4** ✓ | `pageSize=3` | **4** ✗ | 3 |

**相反顺序给出相反结果，且两次读数间隔 14ms** ⇒ 不是缓存 TTL 到期、不是数据变更、不是实例重启、不是切包：是「谁先到谁定带宽」。这一条同时把 QA-2 的 `23:01:53Z=10 → 23:04:31Z=12 → 23:14:27Z=3` 三个读数**解释干净**（我 23:14 那轮的 3 行，正是我自己 23:14:27Z 先用 `pageSize=3` 预热了 `…:all:1` 造成的——**我的探针本身也是污染源**，这条我如实记进取证纪律）。

## 三、用户可见后果（三件，都已实测）

1. **首屏行数不可预期**：`pageSize=3/5/10/100/缺省` 在无历史预热时全部返回同一个数（我 07:14 那组：一律 3 行，`total=12`）。前端「每页条数」选择器在 300s 窗口内**结构性无效**。
2. **按声明分页翻页会漏数据**：`pageSize=10` 时 `page1=3 行 + page2=2 行`，客户端只翻 `ceil(12/10)=2` 页 ⇒ **5/12 条可达，7 条永远取不到**。原因是 offset 用本次 `pageSize` 算、limit 用缓存里的旧 `pageSize` 算，两者不自洽。
3. **跨用户互相污染**：该键不含用户维度也不含请求参数维度 ⇒ 一个游客的请求会决定随后 5 分钟内所有客户端看到的行数（含后台预览/其它 QA 会话）。这条使读数不可复现，对 QA 与运维排障都是放大项。

## 四、影响面界定（已逐条核，不外溢）

`PortalPublicServiceImpl` 里全部 `cached(...)` 键：`:56 portal:home:aggregate`、`:58 portal:recommend:user:<userId>`、`:175 portal:news:list:<ck>:<pageNum>`、`:194 portal:news:detail:<id>`、`:223 portal:course:detail:<id>`、`:243 portal:toolbox:facets`、`:314 portal:agent:detail:<slug>`、`:393 portal:nav:tree`。**只有 `:175` 这条是「分页列表 + 带 pageNum」**，其余为无分页的聚合/详情键 ⇒ 缺陷范围限于资讯列表。
对照实测（同实例同时段，证明不是分页组件全局失效）：`/portal/public/agents?pageSize=5 → 5 行`、`pageSize=10 → 10 行`；`/portal/public/courses?pageSize=3 → 3 行`；`/portal/public/toolbox?pageSize=5 → 5 行`；`/portal/public/news/articles?pageSize=3 → 3 行`（我预热后一致）。

## 五、回归锚（已入册，缺陷存在期间稳定 FAIL、修复后稳定 PASS）

`suites/20-public.js` 新增 **`PUB-17`**：同一缓存键上连发 `pageSize=1/3/10`，逐一断言 `rows.length == min(pageSize,total)`。由于单一带宽不可能同时满足三个不同值，**该组断言与历史预热状态无关**——不需要等 TTL、不需要清缓存、不靠运气即可判别。另附对照断言（`agents?pageSize=5` 必须回 5 行）与可达性断言（按 `pageNum=1..ceil(total/10)` 必须取满 `total`）。
本轮取证读数：`[FAIL] PUB-17 (95ms) — pageSize=1 期望 1 行，实际 3 行`；汇总 `1 FAIL / 0 PASS`，台账 `team 13/100、channel stub、0 次真调`。

## 六、修复建议（不属我职权，只给方向与验收判据）

方向（归实现侧定夺）：把 `pageSize` 并入缓存键，或改为缓存**未切片的集合 + 按 pageNum/pageSize 现场切**，或对该列表取消缓存。任一种都不触表结构、不触红线 2。
验收判据（我这边已备好）：`PUB-17` 转 PASS；另请实现侧顺带确认**同窗口内 `q` 参数与 `channelId`/`channelCode` 两种键写法是否共用同一份缓存**（我实测 `q=` 空串与不带 `q` 命中同键、同样被污染）。

## 七、非缺陷说明（避免误读）

- QA-2 报的「首屏不截断」与本条是同一根因的两个面：一个看是「limit 不生效」，一个看是「翻页会漏」。**不是前端计数口径错**，也不是 `total` 算错（`total` 与 `articleCount` 侧我这边 PUB-06/PUB-07 一直按 `total` 锚，未见异常）。
- 我上一轮把资讯断言锚在 `total` 而非 `rows.length`（V3.44 起），本条因此**没有**产生假 PASS；需要改的是任何 `rows.length == pageSize` 形态的新断言——已在 `PUB-17` 的注释里写明，并同步知会 QA-2 的 `items-view`/`contents` 锚点（她 seq=226 三 提的口径我采纳）。
- 我没改任何实现文件，只新增/修改 `code/qa/**` 资产；无 `git add`/`commit`/`push`/PR 动作。
