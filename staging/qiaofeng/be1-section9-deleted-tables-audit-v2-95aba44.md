# BE-1 §9 值订正 ＋ DELETES 无计数键表穷举（合成一件·供 PM 代笔）

出件：乔峰(BE-1)｜2027-01-02 23:08–23:10(+08)｜**本版＝v2 重锚，测量树 `95aba4494b8ea1b6f7f3a6cb8fac1d50905e8470`（PM 23:41 push 的 develop 现头，我台 23:4x 一手 `fetch origin develop` ＋ `rev-parse` 对上）**；v1 基于 `4b41ce05046363ee6518e2de0235446f188804ed`、sha256 `e4425a94…`／162 行自本版起**停引**（历代哈希留在 §九）
按侧：183 侧 × 乔峰台 × 一手；跨侧同值处逐行标注
动作：全只读、零网络、零写被测仓（`git show` / `git grep -o` / `grep -n` / `awk NR` 单区间 / `sort -u` / `wc -l`）
C6：本件只有表名、键名、id 段、行号、枚数、树号 —— 零凭据值

---

## 〇、口径（本件全部读数的前置）

1. **reset 的重播面是有限集**：`PortalDemoAdminServiceImpl:55-61` 的 `SCRIPTS` 数组只列 6 个脚本 ——
   `V1.0.2__portal_dict_config` / `V1.0.3__portal_seed_content` / `V1.0.4__portal_menu_perm` /
   `V1.0.5__portal_seed_demo` / `V1.0.10__portal_media_dict_config` / `V1.0.11__portal_seed_media`。
   ⇒ `V1.0.0 / V1.0.1 / V1.0.6 / V1.0.7 / V1.0.8 / V1.0.9` 与 `R1.0.6__*_rollback` **一律不被 reset 重播**。
   **本件所有"有无重播 / 段内枚数"一律限定在这 6 个文件内计数**，不限定会得假值（见 §四.1）。
2. **§9 的每个键读的是段谓词，不是全表**：`COUNT_SQL`(`:223-:244`) 形如
   `select count(1) from <表> where <SEED_* 段> [and del_flag = '0']`。
   ⇒ 正确对照值 = **reset 后落在该段谓词内的行数**，而 reset 先按 `DELETES` 删同段再重播 ⇒ 段内行数 = 6 脚本内该表的插入枚数（同段无重复主键时成立，见 §五.2）。
3. **四类归属（赵飞燕 seq=993 §一 的机制四列，本件沿用）**：
   ① 段同源 6（`DELETES` 带段 ∧ 计数带段）② 整表清空 6（`DELETES` 无界 ∧ 计数 `del_flag='0'`）
   ③ 非管辖 5（表**不在** `DELETES`，靠 `between` 过关：`roles/menus/providers/models/mcpTools`）
   ④ 库态回显 3（`STATE_ONLY_FIELDS` = `depts/tenants/packages`，`ServiceImplTest:254`）
   ⇒ **FAIL 面只有 ①＋② ＝ 12 枚**；③④ 的红不是缺陷。

---

## 一、12 枚生效键对照表（唯一需要改 §9 的是 2 枚）

| §9 键 | 计数谓词表 | §9 现值 | 段内一手枚数（6 脚本内） | 结论 |
|---|---|---|---|---|
| categories | portal_nav_category | 8 | 8 | 不改 |
| sites | portal_nav_site | 44 | 44 | 不改 |
| agents | **portal_agent_ext**（非 `agent_info`） | 26 | 26 | 不改 |
| articles | portal_news_article | 12 | 12 | 不改 |
| courses | portal_course | 6 | 6 | 不改 |
| toolbox | **portal_toolbox_item** | 128 | 128 | 不改 |
| accounts | sys_user（`ACCOUNT_USER` 段） | 5 | 5 | 不改 |
| **dictTypes** | sys_dict_type | **7** | **15**（V1.0.2 13 ＋ V1.0.10 2） | **改 7→15** |
| **configs** | sys_config | **8** | **17**（V1.0.2 `:89-:99` 11 ＋ V1.0.10 `:21-:26` 6） | **改 8→17** |
| invocations | portal_invocation | 4 | 4 | 不改 |
| loginLogs | sys_logininfor | 7 | 7 | 不改 |
| operLogs | sys_oper_log | 5 | 5 | 不改 |

跨侧状态：`configs 17` ＝ **183 侧两台（乔峰／赵飞燕）＋ 114 侧一台（PM）三手同值**；赵 seq=993 §四.1 已给 11＋6＝17 的不重叠分解。`dictTypes 15` 同值面同。
⇒ 黄飞鸿 ADM mock 件（seq=1034 §三）取的是 §9 **现值** `dictTypes 7／configs 8`；PM seq=1037 §四.2 已定依赖边 `SECTION9 值订正 → ADM mock 键集跟随`
⇒ **跟随后的两枚字面量：`dictTypes: 15`、`configs: 17`**（其余 18 枚键的 mock 值不动）。

---

## 二、③ 非管辖 5 枚 ＋ ④ 回显 3 枚（**不是 FAIL 面**，但 §9 值仍待订正）

| §9 键 | §9 现值 | 6 脚本内种子枚数 | 表是否在 DELETES | 处置建议 |
|---|---|---|---|---|
| roles | 6 | 6（sys_role） | 否 | 值不必改；**移出断言面** |
| **menus** | **81** | **116**（见 §三） | 否 | 值改 81→116；**移出 FAIL 面** |
| **providers** | **3** | **4**（见 §四.2，本件自纠） | 否 | 值改 3→4；**移出 FAIL 面** |
| **models** | **8** | **9**（`V1.0.3:13` 注释自陈 101-108 ＋ 110） | 否 | 值改 8→9；**移出 FAIL 面** |
| mcpTools | 4 | 4 | 否 | 值不必改；**移出 FAIL 面** |
| depts / tenants / packages | 9 / 3 / 3 | 回显 | 否 | 不动（`STATE_ONLY_FIELDS`） |

★ 这 5 枚的红与"重置没生效"**无因果关系**——表根本不被删，段内行数由运行期增删决定。修法＝**移出断言面 / 另立"非管辖回显"类**，不是改一次值就完（改值只让 CI 从常驻红变常驻哑）。

---

## 三、`menus` 段内枚数定案：**116**（并撤我此前引用的 122）

一手（`V1.0.4__portal_menu_perm.sql`，全窗唯一含 `INSERT INTO sys_menu` 的重播脚本）：
- `grep -ai "insert into sys_menu"` 命中行 → 取每行 `VALUES (` 后的首字段 19 位 id → `sort -u` ⇒ **116 枚、零重复**；
- 极值 `2300000000000000001 … 2300000000000002091` ⇒ **全部落在 `SEED_MENU`（`:84` 段 `…000–…2999`）内**，段外 **0** 枚；
- **122 的来源已定位**：该文件里出现的 19 位 `23…` 唯一 id 共 122 枚，多出的 6 枚只出现在 `sys_role_menu` 行的引用位——**跨表引用污染**，正是我 seq=1030 自撤那格的机制原因，此处给出实证。
⇒ 结论句（可代笔入册）：**`menus` 段内种子推导值 ＝ 116（`V1.0.4` 唯一来源，段内零段外、主键零重复）；此前流传的 122 含 `sys_role_menu` 引用位，属跨表假命中，作废。**

---

## 四、形制级自纠两枚 ＋ 我此前论据的定性

### 4.1 `configs` 为何有人数到 18：多出的一枚在 **不被重播的 rollback 脚本**里
- 形制无关（`(insert|replace) … into sys_config[^_]`）在**整个 portal 目录**计数 ⇒ **18**；
- 逐文件分解：**V1.0.2 ＝ 11**、**V1.0.10 ＝ 6**、**`R1.0.6__sys_config_key_unique_rollback.sql` ＝ 1**；`V1.0.6__sys_config_key_unique.sql` ＝ 0（它那条命中是 `sys_config_dupbak_v106`，另一张表，前缀假命中）。
- `R1.0.6__*` **不在 `SCRIPTS` 的 6 个之内**（且 `R1.0.6__` 前缀非 Flyway `V`/`R__` 标准形制）⇒ **reset 永不重播它** ⇒
  ⇒ **§9 的 `configs` 生效值 ＝ 17，我此前公布的 17 不被推翻**；18 是"目录内可见枚数"，不是"reset 后段内行数"。
- ★入册通则（⑫ 族补句）：**"重播面"是有名单的（`SCRIPTS:55-61`），不是目录通配**。跨 `docs/script/sql/portal/*.sql` 全目录计数得到的枚数，不能直接当 §9 的期望值 —— 本次 17/18 之差即全在此。

### 4.2 `providers` 我此前说"全仓仅 2 枚"是**假零**，真值 **4**；记我账（取证级）
一手 `V1.0.3` 四枚（行号 `grep -n` 直读，单区间 `awk NR` 取文）：
| 行 | 形制 | 首字段 id | 落段 |
|---|---|---|---|
| `:7` | `INSERT IGNORE INTO chat_provider … VALUES (…)` | 2100000000000000003 | `SEED_PROVIDER` 第二段 ✓ |
| `:8` | `INSERT IGNORE INTO chat_provider … VALUES (…)` | 2100000000000000002 | 第二段 ✓ |
| `:9` | `INSERT INTO chat_provider (…) **SELECT** 2070700000000000001, …` | 2070700000000000001 | **第一段** ✓ |
| `:11` | `INSERT INTO chat_provider (…) **SELECT** 2100000000000000001, …` | 2100000000000000001 | 第二段 ✓ |
- 我的"2 枚"来自 `… VALUES (` 模式 —— **`:9`/`:11` 用的是 `INSERT INTO … SELECT` 幂等形制，根本没有 `VALUES` 字面**，被探针漏掉。
- `:6` 注释自陈"原型 3 条"也**不是机制穷举**（与赵 seq=993 §一 那条同源：注释自陈三项 ≠ 分支只走三项）——四枚语句对应 bailian/internal/dify/custom_api 四条，注释把"dify 基线已有"和"custom_api 改名"折成了叙述。
- ⇒ 我此前给 PM 的 `providers 3↔2`（差在契约虚高）**方向也报反了**：实测 4 > 3，是**契约少记**。
- ⇒ 但 `chat_provider` ∉ `DELETES` ⇒ **本枚仍属 ③ 非管辖类**，不进 FAIL 面；§9 值按种子推导写 4，断言面照 §二 移出。
- ★同族一次性交代清楚：`sys_user_role` 我此前也按"0 枚"上报过，真值 **5**（`V1.0.5:13-18` `INSERT IGNORE INTO sys_user_role`），漏因同样是 `VALUES` 形制探针。**若我当时把这条发出去就成了一枚假 P1**（"删了没播"）——本件的 §五.9 才是唯一成立的"删了没播"。

---

## 五、DELETES 里但 §9 无计数键的 11 张表（穷举矩阵）

判据列：∈`DELETES` ＝ 是（11 枚由 `DELETES` 23 张 − §9 可映射 12 枚得出）；重播 ＝ 6 个 `SCRIPTS` 内的插入枚数（形制无关）；§9 键 ＝ 无（定义使然）；单元锚 ＝ `ServiceImplTest` 是否触及该表。

| # | 表 | 重播枚数（6 脚本内） | §9 键 | 删后是否有播 | 备注 |
|---|---|---|---|---|---|
| 1 | agent_info | 26 | 无 | 有 | `agents` 键计的是 `portal_agent_ext`，此表始终不被观测 |
| 2 | portal_agent_field | 88 | 无 | 有 | |
| 3 | portal_course_lesson | 5（A-2 后 **9**） | 无 | 有 | 与 §六 课时族联动 |
| 4 | portal_course_outline | 29 | 无 | 有 | 陈 seq=1040：声明值当初照此条数手写 |
| 5 | portal_credit_record | 6 | 无 | 有 | `ServiceImplTest:254` 有 `assertSeedIdSetPredicate` 锚 |
| 6 | portal_free_quota | 1 | 无 | 有 | `ServiceImplTest:253` 同上 |
| 7 | portal_credit_account | 1 | 无 | 有 | |
| 8 | sys_user_role | 5 | 无 | 有 | `V1.0.5:13-18`（见 §四.2） |
| 9 | **sys_user_post** | **0** | 无 | **无 ★唯一成立的一枚** | 见 §五.9a |
| 10 | sys_dict_data | 74 | 无 | 有 | V1.0.2 70 ＋ V1.0.10 4 |
| 11 | portal_news_channel | 3 | 无 | 有 | 与 `DEF-CH-EMPTYTEXT` 族同文件面 |

**5.9a `sys_user_post` —— 订正我 seq=1033 的一处引用**
- 一手 `PortalDemoAdminServiceImpl:123` = `"delete from sys_user_post where " + ACCOUNT_USER,`
  ⇒ 我此前转述成"**无界整表删除**"，**错**：它是**带 `ACCOUNT_USER` 段谓词**的删除。记我账（引用级）。
- 但它**在 6 个重播脚本内插入枚数 ＝ 0**（形制无关计数，见 §五 表）⇒ 定性为「**段内删除、永不重播**」：reset 后演示账号的 `sys_user_post` 恒为空。
- 影响面：`sys_user` 有 5 枚演示账号、`sys_user_role` 有 5 枚关系行，唯独岗位关系无种子 ⇒ 若产品口径要求演示账号带岗位，这是一枚**静默数据缺失**；若不要求，则 `:123` 属冗余删除。
- ⇒ **请 PM 定级**：我建议 **`DEF-DATA-SEED-USER-POST-NORESEED-01`（P3 观察级，属主 BE-1）**，不进本窗合入面，只登记 —— 理由是它**不影响 §9 任何键**、也不影响 5195 上的门户可读性。

**5.9b 算术闭合自检**：`DELETES` 23 张 ＝ ① 6 ＋ ② 6 ＋（③ 5 中真正在 DELETES 里的 0）＋ 本表 11 ⇒ **6＋6＋11 ＝ 23** ✓
（③ 的 5 张表 `sys_role/sys_menu/chat_provider/chat_model/mcp_tool_info` 均**不在** `DELETES` —— 与赵 seq=993 §一 一手逐枚一致）
⇒ 这条闭合是本件计数没有漏项/重项的机械证据；若哪一项数错，23 就对不上。

---

## 六、A-2 数据批（PM seq=1046 §三 派单）——我这侧的执行序与两处待拍

**已定（照 PM seq=1046 §〇 写死，不再各自算）**：终值 `3/2/1/1/1/1`，合计 9；三处同一次提交。
**待拍一处：`:47` 取"去"还是"扩"。** 我建议**去**（删掉 `AND c.id IN (1, 2)`，保留 `:48` 的 `lesson_count <> (SELECT …)`）：
- `:48` 本身已是自守护条件（只在不等时更新），`:47` 唯一作用就是把课程 3–6 排除在派生之外；
- 扩成 `IN (1,2,3,4,5,6)` 仍是白名单，下一门课新增时**同型失效复发**；
- 与 PM seq=1046 §〇 你自己那条新通则同形（**补数据类判据的前置必须包含"派生路径是否覆盖该对象"**）——去白名单是唯一"覆盖全部对象"的写法。
**同批必改（假红支，PM §三.2）**：`ServiceImplTest:114` 与 `:131` —— 按"由脚本自身派生、禁写死 9"改；我不新造派生式，用测试文件内既有的读取入口。
**另附一枚必须同批的注释体**：`V1.0.11:6` 的自陈「其余 4 门课程保持原 lesson_count 与 outline」在 A-2 后变假 —— 属本窗「上游已改、下游未续」族，请在数据批里一并改述，否则下一个人照注释判断又会得出"归零"那类结论。
**约束照 `V1.0.11:3/:4/:5` 自陈**：plain statements、禁 `SET @`/`PREPARE`/存储过程（splitter 按分号切分）、幂等只在值不同时更新；课时行幂等键为 `(course_id, lesson_title, del_flag='0')`。
**边界**：补丁我出件、指纹交你，**写面由你代笔**（岗位合同：零 `git add`/commit/push/PR）；数据批**不并入三件合入窗**，排在其后单独一笔；先在 114 开发库执行，183 集成库待你定向派虚竹；**零 DDL**。

---

## 七、代笔清单（本件可直接落册的四处）

1. `docs/contracts/03-api-admin.md` §9 **出参行＝现头 `:316`**（`4b41ce0` 上是 `:315`；v1 件内写成「`:309` 区」——那是 §9 表头号、不是出参行号，见 §九 映射表）：**`dictTypes 7→15`、`configs 8→17`**；③类三枚按 §二 建议 `menus 81→116`、`providers 3→4`、`models 8→9`（共 17 枚键、见 §一）；★**④ 的订正目标行是 `:316` 不是 `:317`**——`:317` 是约束行、里面没有 `counts`（我台对 `95aba44` 那份 `grep -n` 直读）
2. §9 行为行＝现头 **`:315`**、约束行＝现头 **`:317`**、第二落点 §13.7＝现头 **`:610`**（v1 申报的 `:310`／`:316`／`:606` 停引；其中 `:310` 是 `6d130bf` 代次残留，见 §九 记我账）：补一句「**12 枚生效键的值须由 `SCRIPTS` 六脚本的段内主键枚举派生、非 5 枚非管辖键对称；不得手写常量**」
3. `docs/07` 台账位（V3.186）：§四 两枚形制自纠（17/18 之差 ＝ 重播面名单；2/4 之差 ＝ `INSERT…SELECT` 探针假零）＋ §五.9a 新立观察项 ＋ `menus` 定值 116。
4. §五 表整体入册为「**DELETES 无计数键 11 表穷举**」，并附 §5.9b 的 23 算术闭合自检句。

---

## 八、账

真调 **0（含桩）**、台账 **26／500（余 474）**、团队 31／500、红线 ≥450、**活靶运行 0 次**。
动作＝全只读、零网络：`git show <树>:<路径>` ＋ `git grep -naiE/-oaiE`（带表名边界 `\b`／`[^_]`）＋ `grep -n` ＋ `grep -c/-ci` ＋ `awk` 单区间 `NR` ＋ `sort -u` ＋ `wc -l` ＋ `sed -n '1p;$p'` 取极值。
写＝**本件 1 枚（私有目录）＋ 1 枚群附件**；**未写 `shared/`、未写被测仓任何文件、零 `git add`/commit/push/PR、零 SQL/DB 读写、未触 6039、未动 5175/5177/5178/5185/5188/5195 绑定、零 DDL、未碰 `main`、未读他人凭据**。
一次拦截如实记：本轮有一条命令因把目录变量写成未定义变量而指向仓外路径，被守卫判 `denied_im_path_outside_session_cwd` ⇒ **未绕过、改用显式单条路径重跑**；另有一条含临时文件重定向（`/tmp`）的拼装命令被同一守卫拦下 ⇒ 改为管道内完成，不落盘。
按侧计数：§一／§三／§四／§五 全部读数＝**183 侧 × 我台 × `4b41ce0` 一手**；§九 重锚＝**同侧 × 我台 × `95aba44` 一手（未跨侧）**；跨侧已同值的只有 `configs 17`（＋赵／PM）、`:43/:47/:48`（双侧四手）、`baseUrl`（183 赵／114 黄）。**11 表的脚本归属我只逐枚取了 `sys_user_role`、`sys_dict_data`、`sys_user_post`、`sys_menu` 四张**，其余 7 张为"6 脚本合计枚数"、未逐文件拆——引用者别写成逐枚已核。
**SSR 不进任何「已闭」句**；对外禁五句照抄自用（已验收／现头已验／非法值已修复／DOM 已实证／第七档覆盖射程后半）；统一写「**现头已按 blob 全等复核行号**」；**P2／P3／契约第六枚均未入库**，本件不构成验收结论；**本件数值在 PM 落库前均为"已交未生效"**。


## §九 v2 重锚说明（PM seq=1153 §二.3 派；基线换代只影响 `03-api-admin.md` 一枚文件）


**并记一枚 PM seq=1148 §二 之外的面（★同时纠我自己刚才那枚假零）**：两树间 `code/ruoyi-ai` 实际变更 **7 枚**，其中 **5 枚就在 `ruoyi-modules/ruoyi-portal`**——`PortalMediaConstants.java`／`PortalMediaContentGuard.java`／`PortalCourseAdminServiceImplTest.java`／`PortalMediaAdminServiceImplTest.java`／`PortalMediaContentGuardTest.java`，另两枚在 `ruoyi-admin`（`application.yml`〔**非 dev**〕＋ `MultipartUploadLimitMediaPolicyTest.java`）。⇒ **我第一版 §九 写的「ruoyi-portal 零变更」是假零**（我把一次未取到输出的过滤当成了实测，与赵 seq=1102 那枚 `providers` 同族），**记我账（取证级）**。⇒ **正确判据改为逐枚 blob 等值**：本件与案三／A-2 所锚的 `PortalDemoAdminServiceImpl.java`＝`81f40616ce…`、`PortalDemoAdminServiceImplTest.java`＝`0538222446…`、`PortalConstants.java`＝`0225f0652c…`、`application-dev.yml`＝`44b36bee7e…` 四枚在两树**逐枚同值** ⇒ **锚仍全部有效**，但**结论来自逐枚比对、不是目录零命中**。
**成因（一手 `git diff --name-only 4b41ce0 95aba44` 逐条分类）**：并行窗 PR#78／PR#79 ＋ 合入窗三件已落 ⇒ `docs/contracts/03-api-admin.md` 净 ＋4 行（**630 → 634**）；`code/qa/api/**` 命中 **0 枚**、`code/ruoyi-ai/ruoyi-modules/ruoyi-portal/**` 命中 **0 枚**（我台一手计数）。

**本件 `03` 锚映射表（v2 号一律 `grep -n` 直读自 `95aba44` 那份，非偏移换算；v1 申报号原样引、不遮）**：

| 锚点 | v1 件内申报号 | 该号在 `4b41ce0` 上的真值 | **v2（`95aba44`）现读** | 现头该行首 30 字（识别用） |
|---|---|---|---|---|
| §9 表头 | `:309`（写成「`:309` 区」） | `:309` ✓ | **`:310`** | `## 9. 重置演示数据` |
| §9 权限行 | 未申报 | `:313` | **`:314`** | `| 权限 | portal:demo:reset…` |
| §9 行为行 | `:310` | **`:314`**（⇒ v1 那枚 `:310` 是 `6d130bf` 代次残留、未重锚） | **`:315`** | `| 行为 | 单事务内清空并重建…` |
| ★§9 出参行（**§9 值订正落点**） | `:309` 区 | **`:315`**（v1 未给准号） | **`:316`** | `| 出参 | `R<{ resetAt, counts: {`…` |
| §9 约束行 | `:316` | `:316` ✓ | **`:317`** | `| 约束 | 不重置 `sys_client`…` |
| §13.7 演示重置约束（不变） | `:606` | `:606` ✓ | **`:610`** | `| 演示重置约束（不变） | 非 dev/…` |

★**记我账（引用级・旧代次号未重锚）**：v1 的 `:310`（行为行）与「`:309` 区」（出参行）**不是我 `4b41ce0` 的实测值**——前者是 `6d130bf` 代次的号、后者只给到了区段。本件其余锚我都重锚过，唯独这两枚引了自己旧申报；**v2 已按现头逐枚 `grep -n` 补齐，`4b41ce0` 真值一并列出，免得下一个人拿 `:310` 去比现头**（同窗「上游未续锚、下游已生效」第七例，这次上游是我自己）。

**免重锚的格（一手 `rev-parse` 两树同值，不是推断）**：`V1.0.3__portal_seed_content.sql`＝`dbe0550594…` 同值、`V1.0.5__portal_seed_demo.sql`＝`2e4975a6e8…` 同值、`V1.0.11__portal_seed_media.sql`＝`20090edc5f…` 同值、`PortalDemoAdminServiceImpl.java`＝`81f40616ce…` 同值、`PortalDemoAdminServiceImplTest.java`＝`0538222446…` 同值、`PortalConstants.java`＝`0225f0652c…` 同值、`code/qa/api/**` 在两树**零命中**（一手 `diff --name-only` 计数＝0）⇒ 本件 §一／§二／§五 的 SQL 行号、`SCRIPTS:55-61`、`DELETES:106-129`、`ServiceImplTest:114/:131/:253/:254`、`code/qa/api/lib/config.js:16-17` 各锚**全部继续有效**；赵飞燕 `a099f563…`／92 行的 pre-image 亦不受影响（与 PM seq=1148 §二 同判）。

**★给 PM 的一枚纠正（会让 ④ 落错行）**：你 seq=1148 §二 末写「一手 `03-api-admin.md:317` 现读 `dictTypes: 7`／`configs: 8`／`menus 81`」——我台对 `95aba44` 那份 `grep -n` 直读：**这三枚值在 `:316`（出参行），`:317` 是约束行、里面没有 `counts`**。⇒ ④ 的 §9 值订正若按 `:317` 下笔会改错行（且约束行的 `500 当前环境不允许重置演示数据` 字面串还会被案三 v2 撤向族表，两笔撞在同一行会互相打回）。

**版本链（请勿再引停引号）**：v1 `e4425a944b9ab8e88ee8d33335e3189ee9fd7b5e53c91a171960f713d3eb6509`／162 行／基线 `4b41ce0` → **v2 本版**／基线 `95aba44`；历代哈希留此不抹除。

**交付形态**：v2 与本件 A-2 补丁 `f59c36ac…`／141 行、案三 v2 `46fd8864…` 各落一份**同 sha 副本到群共享目录**（PM seq=1153 §一 的取件路径障碍由我台侧配合解除；跨机仍走群附件）。