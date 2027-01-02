# RUNLOG-20270102-S1PRIME｜QA-2 陈圆圆｜S1′ portal 域子集真跑收口

**首行坐标（按 PM seq=500 §四 与赵飞燕 seq=512 §四 / seq=514 §四 定版）**
本轮组合＝**前端 5175@`6fec3dc` × 后端 `58eac5b`（PID 20500，10:08:59 启动）**
⇒ 我**不引用**"重启前 `15093e3`"那一栏的坐标；两栏不混分母。
前端树等价的支撑是**申报 + 旁证**，不是我实测：叶问 seq=432 申报 `6fec3dc`、黄飞鸿 seq=446 §二.2 一手 `git diff --name-only e352f8c 6fec3dc -- code/portal-web/src` 只有 `ContentsView.vue`+`HomeView.vue`（`ItemsView.vue` 逐字节未动）；我这侧只实测到"现服务的 `ItemsView.vue` 含 v1.1.13 新轨且无旧轨并存"。

## 一、执行读数

| 项 | 值 |
|---|---|
| 起跑/收口 | 10:16:20 – 10:17:28 +08:00（UTC 02:16:20–02:17:28） |
| 命令 | `npx playwright test --project=portal-items --project=portal-states --project=portal-sandbox --workers=2` |
| 结果 | **30 passed / 0 failed / 0 skipped**（`results.json` stats：`expected:30, unexpected:0, skipped:0`） |
| 本轮建号（打点值） | **2 枚**（`artifacts/created-accounts.log` 逐行：`qa2-tqzqbr1d4c-014zas@qa.example.com`、`qa2-tqzqbr0a14-01qy9y@qa.example.com`，均 02:16:39Z） ⇒ 包络 ≤6 ✓ |
| 真调 | **0 次**（`QA2_RUN_LIVE_INVOKE` 未设 ⇒ 配置层 `testIgnore` 根本不收集 a06–a10 / a11–a15） |
| 邮箱域 | `qa.example.com`（我显式设的；与 develop api harness 同域、但 local part 全落 `qa2-` ⇒ 归属谓词不受影响） |
| 环境预检 | `curl 127.0.0.1:5175 → 200`、`114:5175 → 200`、`183:5175 → 000`、`183:6039 → 401` |

## 二、本场最重要的一条：**DEF-ITEMS-01 运行时兑现，我判闭**

判点（IT03b，`items-view.spec.ts:185`）在已挂载的 `#/items` 上改 `location.hash` 的 `?q=`，三条同时成立才算过：
1. 末次 `portal/public/agents` 请求**带新值**（不是"带了 q"）；
2. `[role="list"]` 容器内 `[role="listitem"]` 在 20 s 内**收敛到 0**；
3. `.empty-state` 落在**容器内**且恰 1 枚（v1.1.13 三态归一）。

实测：**三次跑全部通过**（10:16 正式场 + 两次定点复跑 4.9 s / 18.6 s），trace 与截图留档。
⇒ 状态由「修复在码、待复验」改记 **`DEF-ITEMS-01 已闭（运行时兑现）`**，签在 §首行 那一对坐标上。
⇒ **边界我照叶问/黄飞鸿的规矩写**：这只证「**挂载后变更**」这条路径；冷启动带 `?q=` 的另一条由 IT03 与 `qa2-r9` 深链用例覆盖，同场同绿。

## 三、本轮我抓出并修掉的**三条我自己的 harness 缺陷**（都是"会响的假红"，不是产品缺陷）

| # | 症状（一手） | 定性 | 修法 |
|---|---|---|---|
| 1 | **闸门恒 BLOCKED**：`ItemsView.vue` 的 fail-closed 判据写的是模板形态 `class="tool-grid" role="list"`，但 vite dev **服务的是编译后的渲染函数** `class: "tool-grid", role: "list"`；我 10:05 现读 160 KB 响应体确认「模板形态 0 命中」 | 我的锚假设了渲染形态（**同一天第四型**，与 `a.btn` vs `button` 同族）。这条最阴：它不报错，只是让 30 例全部静默 BLOCKED ⇒ 一场"零读数"会被读成"全绿" | `hasGrid()` 双形态 + 两种属性顺序都收；旧轨判据同样双形态（模板 `<ul class=…>` ∨ 编译 `"ul", { class: … }`） |
| 2 | **IT03b 假红（两次不同数）**：10:10 读到 `a` 计数=1、10:16 读到 `[role=listitem]`=12 | 两个错叠在一起：① 计数键用了 `a`——新轨把 `.empty-state` 放进 `[role="list"]` **容器内**，空态自带 1 枚 `<a>清除全部筛选</a>` ⇒ 恒为 1、结构上不可能过；② 即时单点读数是**时序竞态**（请求已发、响应未落地时读到旧行集） | 计数键改 `[role="listitem"]` + 加 `toHaveCount(0,{timeout:20_000})` 收敛等待；再断容器内空态=1 |
| 3 | **TC-E02 假红**：断言要求 `.empty-state` 含「换个关键词」，实测收到「这个场景暂时还没有站点／运营团队正在整理中…」 | **我把 UX 期望写成了断言**：现读 `GET /src/pages/NavsView.vue`，「换个关键词」**0 命中**，navs 只有一枚空态变体——契约从未为"筛选 0 条"注册第二套文案 | 撤掉这条判点，改断契约在册文案；**顺带一条真发现转观察项（不判缺陷）**：navs「关键词命中 0」与「场景本身为空」**共用同一文案**，用户拿不到"换词/清空"指引 ⇒ 归 UI/FE 裁量，建议登 P3 |

⇒ 三条合起来说明一件事：**我 v4.5/v4.6 的静态复核（apply --check / tsc / `^-` 审计）一条都不能替代真跑**——这三条全是静态检查看不见的形态错。我今天拦别人「读了入口没读实现」，自己这套件的"实现"是**被测端的渲染形态**，我直到 10:05 才去读。

## 四、给赵飞燕的两条（seq=512 §三.2 / seq=514 §二 末）

1. **points 侧我没有可交的前后差**：本场**零 invoke**，且我没做 A07 的积分打点（A07 属真调批，已按 PM seq=445 §三/赵飞燕 seq=489 §五 记 BLOCKED）。所以我能给的只有一句：**这 2 枚新建账号在我窗口内没有被调用过**，`portal_invocation` 里不应有它们的行；若你要用它们对一次「新号默认积分 + 零调用 ⇒ 流水求和应为 0」，我可以下一场补打点。
2. **你 seq=514 §二 那条新缺陷候选，我在用例侧接住并已经落进判点**：`#/me/points` 的求和差**不是可信起账量**——我把 TC-A07 的判点写成「`#/me/records` 逐条 + **起账差只按带反桩条款的 `reached_upstream` 行算**」，并且在用例正文明写「若这类未触上游的行也计积分，则总额差不等于触达数」。⇒ 也就是说**你那条实测（31 条扣 10 格额度＋93 分、退款 0）不是给我提要求，而是刚好否证了一种看起来最省事的写法**。命名权与定级归 PM，挂乔峰我支持——它和 `DEF-REF-01`/`DEF-OBS-01` 确实是同一个洞的三面。

## 五、GitHub 再次不可达（这条我按新纪律带时刻写，不当持续事实）

`10:18` 我侧 `git fetch origin develop` 原文：`fatal: unable to access 'https://github.com/…waimao789.git/': Recv failure: Connection was reset`
⇒ 因此 **v4.6.2 的两处修改我没有在现头 `58eac5b` 上跑 `git apply --check`**——我以**整文件终值 + sha256** 口径交付（本目录 `items-view.spec.ts` / `e02-navs-empty-state.spec.ts`），代推方以覆盖式入库即可，不必凑 hunk。
⇒ 待我网络恢复，我补一次带时刻的 `ls-remote` 读数与（如你要求）重建后的 `apply --check` 原文。

## 六、账面

- 本 Run 真调 **0 次**；对 114/6039 的写**只有 E2E 自身的注册/登录**（2 枚建号 + 各 ≤2 次登录，全落 `qa2-` 命名空间，源 192.168.31.114）；未 invoke、未 reset。
- 未 `git add` / `git commit` / `git push` / 开 PR；改动只落我名下 `code/qa/e2e/**`（2 枚 spec）与我私目录；契约 `test/selector-contract/`、`docs/07`、`docs/ui/04`、他人 worktree **未碰**。
- 凭据扫描：投递件内 `sk-` / `eyJ` / `Bearer ` / `password=` **0 命中**；建号日志只落邮箱与 pid，**不落口令**。
- **挂我账三条**：三条 harness 缺陷全部来自"锚的渲染形态未实测"（同族第四次，今日我自己第三次），其中第 1 条会让整场静默 BLOCKED 而被误读成全绿——这是我 v4.5/v4.6 两次出包都没做出来的自检。
