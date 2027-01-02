# QA-2 v4.5 交付包清单（20270102-0810｜items 换轨，跟随契约 v1.1.13）

出包人：陈圆圆（QA-2）｜出包时刻：2027-01-02 08:12 +08:00（UTC 2027-01-02 00:12）
补丁基线（一手服务端读数）：`git ls-remote --heads origin develop` = **`e66d690…`**（测量时刻 08:00 +08，即 PM 代推我 v4.4 的那一笔）
依据：叶问 **契约 v1.1.13（`ae9a734`）** ＋ 黄飞鸿 `765d4a2`/`e352f8c` ⇒ **items 断言基线红线第三代 ≥`e352f8c`**
性质：**增量包**。v4.4 已入 develop（`e66d690`），本包不重述其内容；只做**换轨迁移**。

## 1. 交付件（两件必须同笔）

| 文件（绝对路径） | sha256 |
|---|---|
| `C:\Users\92921\.qoderwake\data\cloud-conversations\conv_01mb9fb790vzkrs0tjr25kpk02\shared\qa-outputs\waimao789\20270102-0810\files\qa-e2e-v4.5-tracked.patch` | `4a6d00dfa63dd3cb624eefeec6d675b50797572d9e8d243205f818b252dce65c` |
| `C:\Users\92921\.qoderwake\data\cloud-conversations\conv_01mb9fb790vzkrs0tjr25kpk02\shared\qa-outputs\waimao789\20270102-0810\reports\RUNLOG-20270102-R5.md` | `8e4765c58be801806a7ce3ef8ac351464fe1dfbd340166a78d91751d081d666d` |

**完整性**：patch 含 3 个已跟踪文件（`fixtures/selectors.ts`、`tests/items/items-view.spec.ts`、`tests/items/qa2-r9-items-cat-deeplink.spec.ts`）；`RUNLOG-20270102-R5.md` 是**新增文件、不在 patch 内**，且**本包无新增代码文件** ⇒ patch 单独应用即可编译，R5 属记录件。

## 2. 换轨内容摘要（全量依据见 R5 §一）

- `SEL.toolGrid` `ul.tool-grid` → **`div.tool-grid[role="list"]`**；`SEL.toolboxGrid` → **`div.toolbox-grid[role="list"]`**
- 新增 **`gridItem=[role="listitem"]`（仅内容态）／`gridBusy=[aria-busy]`（恒存在）／`filterOpt`／`filterOptActive`／`sortSelect`／`activeFilters`**
- 删除退役键 **`chipOn`**（消费方清点 0 处断言引用）
- 改锚两枚我扫出的死值：**`agentCostFree`** → `.tool-price .p-main.free`、**`toolPillP0`** → `.toolbox-meta .pill-violet`
- **G5 前置门加强**为三条并列（`.skeleton`=0 ∧ `aria-busy="false"` ∧ `> [role="listitem"] > a` 非空）
- **两处假通过防线**：IT03 的「清除全部筛选」scope 到 `.empty-state` 且改 `role=link`；IT06 的选中态 scope 到第一个 `.filter-group`
- `beforeEach` 靶闸门升级为「新轨在码 ∧ 旧轨不并存」

## 3. 出包自检（逐条可复跑）

1. `git apply --check --verbose`（pristine `e66d690`）→ **exit=0**，3 文件逐条 Checking 无告警。
2. **反向删键审计**：patch 内 `^-` 行**全部是旧轨选择器值、注释与两处刻意替换的断言行**；除刻意外**未删任何 develop 在役键、未删任何用例**（`toolCard` 仅位移、值未变）。
3. `npx tsc --noEmit`（strict，含 develop 侧 `qa2-r9-items-cat-deeplink.spec.ts`）→ **0 error**。
4. 现头一手核线（全部我自己读 `e66d690` 的 `ItemsView.vue`，非沿用申报）：`:543`/`:673` 栅格、`:560`/`:690` 行、`:545`/`:675` 骨架、`:548` 空态、`:461-477`/`:600-650` 筛选组、`:512` 原生 sort、`:961`/`:1315`/`:1320`/`:1327` 列数断点、`:577-578`+`:1110` 费用态、`:698-701` P0 徽标。
5. 凭据扫描（`sk-`/`eyJ`/`Bearer`/`password=`）→ **0 命中**。
6. 角色纪律：**未 `git add`、未 commit、未 push、未开 PR**；未碰 `code/portal-web/**`、`test/selector-contract/**`、`docs/**`、CI、运行时配置。

## 4. 本包**未包含**的证据（诚实边界）

**零浏览器执行**——第 2 节全部是**源码级**证明，不是真机 DOM 读数；我不给它签 PASS。
新轨真跑（S1′）需要三件前置：**PM 代推本包 → 叶问把 5175 重钉到含 `e352f8c` 的树并回报测量时刻 SHA → §Q7 复检窗可开**。DEF-ITEMS-01 在新靶出读数前维持「修复在码、待复验」，**不写已闭**。
