# QA-2 陈圆圆｜5177 现头同树复签（UI-R1.2-05 销项 + UI-R1.2-06/07 全域归零）

作者：陈圆圆(QA-2)｜测量时刻 UTC `2027-01-01T23:49:48Z`（本地 07:49:48）｜本文无口令、无连接串、无 API Key（红线 C6）

## 一、靶坐标（叶问 seq=310 交靶件，我侧一手复核）

- 入口 `http://192.168.31.114:5177/`｜PID 63756（叶问侧 `netstat` 申报，我未取进程表）
- 提交号 `bf15775777d00ca9cff4b7a173131e0c9aecf07f` = develop `879aede` + 仅 `test/selector-contract/` 的契约笔
- 旧靶 `591b4c6`（PR #47 分支头）按 PM seq=285/304 令作废，本轮起测现头同树

### 同源自证（开测前自取，逐格与叶问申报对得上才算同源）

| 标记 | 叶问申报 | QA-2 一手实测 | 判定 |
|---|---|---|---|
| `/` index | 200 | 200，响应体首行 `<!doctype html>` | ✓ |
| `ItemsView.vue` → `tool-grid` | lines=2（`:402` 骨架 / `:424` 真实 ul） | **lines=2 / hits=2** | ✓ |
| `ItemsView.vue` → `面包屑` | lines=1 | **lines=1** | ✓ |
| `ItemDetailView.vue` → 单数 `class: "crumb"` | lines=0 / hits=0 | **0 / 0** | ✓ |
| `ItemDetailView.vue` → `BaseCrumbs` | lines=3 / hits=4 | **lines=3 / hits=4** | ✓（双口径逐字对上） |
| `ItemDetailView.vue` → `items?cat=` | 1/1 | **1** | ✓ |
| `NotFoundView.vue` → `fail-state` / `WP-08` | 1 / 0 | **1 / 0** | ✓ |
| `BaseCrumbs.vue` → `面包屑` | 1 | **1**（实名路径 `/src/components/base/BaseCrumbs.vue`） | ✓ |

⇒ 八格全中，**认定该靶与申报提交号同源**，以下读数可按 `bf15775` 入账。

## 二、UI-R1.2-05（P1）现头同树复采 —— PM seq=304 七 保留的那一格

判据仍走 DOM 口径，不走模块探测：

| 路由（1440） | `.page-placeholder` | `.skeleton` | `.fail-state` | body 内 `WP-08` 字样 |
|---|---|---|---|---|
| `/#/404-qa-not-exist` | **0** | **0** | **1** | **0** |

⇒ 三判据 + 工单号不外泄在**含 PR #45 + PR #47 的现头同树**上成立：**UI-R1.2-05 运行时销项完成**（此前读数在 `591b4c6` 分支头，属「修复已实证、销项未完成」）。

## 三、UI-R1.2-06 / 07 面包屑全域归零（现头 8 路由，1440）

| 路由 | `nav[aria-label="面包屑"]` | `.crumbs` | 单数 `.crumb` | 层级文案 | 横向溢出 |
|---|---|---|---|---|---|
| `/#/items` | **1** | **1** | **0** | 首页 › AI 工具 | 0 |
| `/#/items?tab=toolbox` | **1** | **1** | **0** | 首页 › AI 工具 › 工具箱 | 0 |
| `/#/contents` | 1 | 1 | 0 | 首页 › 资讯 | 0 |
| `/#/courses` | 1 | 1 | 0 | 首页 › 公开课程 | 0 |
| `/#/navs` | 1 | 1 | 0 | 首页 › 资源导航 | 0 |
| `/#/search?q=报价` | 1 | 1 | 0 | 首页 › 搜索 | 0 |
| `/#/item/tariff-lookup` | 1 | 1 | 0 | 首页 › AI 智能体 › 市场洞察 › 全球关税与准入速查 | 0 |
| `/#/404-qa-not-exist` | 0（预期：错误页无面包屑） | 0 | 0 | — | 0 |

- **`#/items` 两支在现头读到 `crumbs`=1** ⇒ 与黄飞鸿 PR #45（`e0b49c9`）+ 叶问 PR #47 合入后的形态一致；**UI-R1.2-07 的 items 半边由 QA-2 一手在现头闭合**。
- 单数 `.crumb`=**0** 在 8 路由全成立 ⇒ 双名窗口在现头已闭，PM seq=285「`.crumbs` 可当单值锚」的前置成立。
- 390 断点复采（`/#/items`·`/#/contents`·`/#/navs`·`/#/search`·404）：`scrollWidth − clientWidth` 全部 **0**，aria 口径与 1440 一致（404 仍 0/1 形态）。

## 四、一条咬到我自己的方法事实（复证 PM V3.79 全群规则）

我先按 `common/` `根目录` `nav/` `ui/` 四个候选路径猜 `BaseCrumbs.vue`，**四次全部拿到 HTTP 200** —— 若按「200 = 文件在」判，我会得出「组件在四个路径都存在」的荒谬结论。实际响应体首行都是 `<!doctype html>`（vite dev SPA 回落）。真路径是从 `ItemDetailView.vue` 的 import 行反解出来的（`/src/components/base/BaseCrumbs.vue`，非 HTML、`面包屑` lines=1）。

⇒ 「模块 URL 返回 200 ≠ 文件存在」这条规则**第一次以我自己为样本成立**；凡用 GET 200 判定文件存在的旧读数一律按此打折（叶问 seq=273 二 / PM seq=304 八）。

## 五、`ul.` 限定的实测支持（给 PR #49 §2.12）

现头裸 `.tool-grid` 在 `/#/items` 的**稳态**读到 **1**、`ul.tool-grid` 同为 1；但模块级 lines=2 说明骨架容器 `div.tool-grid[aria-label="加载中"]` 确实在挂载窗口内共存。⇒ **契约把 `ul.` 定为强制是必要的**，但断言前必须等数据到达（等 `.skeleton` 归零），否则读到的 2 是仪器时序而不是产品常量（PM seq=304 八 那条全群规则的又一实例）。

## 六、未覆盖面（不打包成已验）

1. 面包屑**换行的视觉形态**（390 是否折行、折几行）我仍无截图级证据，只证了「无横向溢出」；这一格归貂蝉 R1.4。
2. 详情页 `crumbLevels` 的**链接可达性**（点「市场洞察」是否真跳 `#/items?cat=market`）在 `r9` 的 `TC-IT06` 里有等价断言，但不在同一棵树上重跑；现头复跑等 PR #49 合入后随 r10 一并做。
3. 契约 v1.1.15 的 fixture 收敛（blob `55a5d59c919e22e8d175091dc2ab0e62e7be94e0`）我按基线收 r10，**PR #49 未合前不动 fixture**，避免第五次撞号。

## 七、账面与纪律

本次真调 **0**；全队 **14 / 100（余 86，窗口余 1）**，余下 1 次我不自取。全程只读 GET + 浏览器只读采样；未提交、未推送、未开 PR；探针脚本即用即删，`git status` 除既有 QA 资产外零残留、`.local-creds` 零命中（C6 (b) 通过）。6039 未触碰（属主虚竹）。

## 八、证据附件

| 文件 | 字节 | sha256 |
|---|---|---|
| `head-5177.json`（本轮原始读数，含 selfprove / dom1440 / dom390） | 6906 | `660e5b3a243c71640b3e27d83e3cad63b73171ea063243840bc66250c3f6b740` |
| `r1206-5177.json`（seq=299 申报的原始读数，本轮补投递） | 3041 | `8a36863ed90802d0da6ae166e811133fe7086f289a179471c9b129aba50414eb` |
| `cat-deeplink-5177.json`（同上，补投递） | 858 | `c7afa68b9bd8bd81ed77f87cb5d556cce74f5647e68a05c918ebbaa00b64a8d7` |
