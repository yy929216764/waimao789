# WP-11a 接口自动化脚本（QA-1 赵飞燕 · 192.168.31.183）

Node 18+ 原生 fetch，零第三方依赖。契约依据：`docs/contracts/02-api-portal.md`、`docs/contracts/03-api-admin.md`（v1.0 冻结，develop `4fe4919`）。
用例文档与验收映射：`../cases/11a-api-cases.md`。

## 运行

```bash
node run.js                 # 全量（后端未实现的接口自动记 BLOCKED，不算失败）
node run.js --only=ENV      # 只跑基线探测（现在就能跑）
node run.js --only="ENV|PUB"
node run.js --json          # 另存报告到 report/*.json（自动脱敏，不含口令）
```

## 凭据与环境变量（一律不入库、不写死）

复制 `.env.example` 为 `.env.local`（被本目录 `.gitignore` 忽略）后 source，或直接在会话中 `export`：

```bash
export QA1_PORTAL_EMAIL='qa1_main@qa.example.com' QA1_PORTAL_PASSWORD='<线下注入>'
export QA1_ADMIN_USER='admin' QA1_ADMIN_PASSWORD='<线下注入>'
```

| 变量 | 说明 |
|---|---|
| QA_BASE_URL | 被测后端，默认 `http://192.168.31.183:6039` |
| QA1_PORTAL_EMAIL / _PASSWORD | 门户主测试账号（可选；缺省时脚本自注册 qa1_ 账号） |
| QA1_PORTAL_EMAIL_B / _PASSWORD_B | 第二门户账号（越权 403 用例） |
| QA1_ADMIN_USER / _PASSWORD / _CLIENT | 后台账号（默认 clientId=pc） |
| QA1_RUN_LIVE_INVOKE=1 | 放行真实/SSE 调用与幂等组（会扣费/写记录） |
| QA1_RUN_CONCURRENCY=1 | 放行 20 并发与限流组 |
| QA1_RUN_LOCK_TEST=1 | 放行登录锁定与注册 IP 限流（用专用 qa1_lock 账号） |
| QA1_RUN_DEMO_RESET=1 | 放行重置演示数据（整库级，仅 PM 指定窗口） |
| QA1_RUN_PERF=1 | 放行 P95 采样 |
| QA1_TIMEOUT_MS / QA1_SSE_TIMEOUT_MS / QA1_PERF_SAMPLES / QA1_PERF_P95_MS | 阈值 |

## 环境口径（与派单一致）

- 验证码端点是 `GET /auth/code`（`captchaEnabled=false`）；**不存在 `/captchaImage`**。
- `/actuator/health` 被 Sa-Token 拦截（401），**不得**用作健康检查；基线探活使用 `/auth/code`。
- 除 SSE 外业务失败 HTTP 仍为 200（断言看 `R.code`）；鉴权拒绝可能表现为 HTTP 401，两种都接受（首轮回归记录实际口径为缺陷单依据）。
- 基线对未实现路由返回 HTTP 200 + `{"code":404,"msg":"请求地址不存在"}`，脚本已把该形态识别为 BLOCKED（接口未落地），不计缺陷。
- 测试数据前缀统一 `qa1_`；`register_gift` 幂等、流水配对等断言按 `docs/06` §4.4 口径。

## 目录

```
api/
  run.js              入口
  lib/config.js       环境变量与脱敏
  lib/http.js         fetch + SSE 解析
  lib/testkit.js      注册器/断言/四种状态
  lib/domain.js       门户域动作（注册/登录/quote/流水聚合…）
  suites/00-baseline.js   ENV-*  基线探测（可立即执行）
  suites/10-auth.js       AUTH-* 注册/登录/令牌隔离
  suites/20-public.js     PUB-*  公开只读
  suites/30-quote-invoke.js  QUO-*/INV-* 报价与调用
  suites/40-idem-billing.js  IDEM-*/BILL-* 幂等并发账本
  suites/50-admin.js      ADM-* 后台接口面
```

状态语义：`PASS` 通过；`FAIL` 缺陷候选（进缺陷单）；`SKIP` 按开关/口径主动跳过；`BLOCKED` 依赖接口未实现（回归窗口转 SKIP→执行）。

## 高影响开关 → 用例归属表（QA-1 属主面 · v1.0 · 2027-01-02）

> 本表是 `code/qa/api` 的**开关归属权威表**，与契约 `docs/contracts/03-api-admin.md` §9 的「HTTP 拒绝语义族表」**以用例 ID 互引、同批生效**（PM 裁定：拆两张表）。
> **测量树**：`4b41ce05046363ee6518e2de0235446f188804ed`（183 侧一手；本表全部行号已逐 blob 复核为与 `caa31e2` 全等 ⇒ **免重锚成立**）。
> **判据定稿（PM seq=1011 §一.1）**：**FAIL 只绑 `表 ∈ DELETES` 的 12 枚生效键；③ 类 5 枚另立「非管辖回显」列——只报值、不断言、不入 FAIL 亦不入 BLOCKED。**

| 用例 ID | 标题风险词 | 实际管控开关（＋落点树 `4b41ce0`） | 开关注释风险词 | 是否代管 | 消费方 | 期望处置 ＋ 断言落点 |
|---|---|---|---|---|---|---|
| `AUTH-07` | 登录失败 5 次锁定（会锁账号） | `cfg.run.lockTest`（`suites/10-auth.js:108`） | 登录失败锁（`lib/config.js:85`） | 否（同名同义） | QA-1 | 门未开 ⇒ **SKIP** |
| `AUTH-11` | register 接口 **IP 限流**（影响同 IP 全部用例） | `cfg.run.lockTest`（`suites/10-auth.js:157`） | 登录失败锁（`lib/config.js:85`） | **★是** | QA-1 ＋ 同宿主全员 | 门未开 ⇒ SKIP；**门开即连带跑 14 连发** ⇒ 跨成员护栏：**此类窗内不得与他人用例并发** |
| `PUB-PERF` | P95 性能采样 | `cfg.run.perf`（`suites/20-public.js:206`／`lib/config.js:87`） | P95 性能采样 | 否 | QA-1 | SKIP |
| `INV-11` | **用户维度限流**打满 `portal.rate.user.perMinute` | `cfg.run.concurrency`（`suites/30-quote-invoke.js:524`） | 20 并发扣减（`lib/config.js:84`） | **★是（半代管）** | QA-1 | `:525 liveGateOff()` ＋ `:526` 非 stub 通道 ⇒ `blocked`——**代管但自带通道护栏** |
| `BILL-01` | 同用户 20 并发扣减 | `cfg.run.concurrency`（`suites/40-idem-billing.js:124`） | 20 并发扣减 | 否 | QA-1 | SKIP |
| `ADM-05` | **整库级**重置演示数据（需 PM 许可） | `cfg.run.demoReset`（`suites/50-admin.js:72`／`lib/config.js:86`） | 重置演示数据 | 否（解析正确） | QA-1 ＋ 契约 §9 | 门未开 ⇒ SKIP；★**判定式只校 `code===200`、无拒绝分支**（`50-admin.js:76`）＝`DEF-QA1-FALSEGREEN-COUNTS-01` 附注面 |
| `WP02-RESET` | 整库级重置 | `cfg.run.demoReset`（`suites/65-wp02-admin-content.js:601`） | 重置演示数据 | 否 | QA-1 | 门未开 ⇒ SKIP；★**唯一引用 `resetAt` 的用例**（`:608`）＝前提凭证层形制参照物 |
| `RO-H01` | **整库级**重置 | ★`process.env.QA1_RUN_DEMO_RESET` **裸非空**（`suites/90-ro-regressions.js:770`） | （不经 `cfg.run.*`，无注释锚） | **★是（且解析失效）** | QA-1 ＋ `.env.example:20` | 仓库默认 `QA1_RUN_DEMO_RESET=0` **判真 ⇒ 放行整库 reset**＝**`DEF-QA1-HIGHIMPACT-GATE-PARSE-01`（P1）** |
| `RO-H02` | policy **恢复默认**（依赖 H01 已重置） | ★同上裸非空（`suites/90-ro-regressions.js:800`） | 同上 | **★是（且前置代管）** | QA-1 | 门未开时**不 SKIP 而继续断言 `:803 maxSizeMb=5`** ⇒ **假绿／假红双态**；修法＝凭证前置（`resetAt` ∧ `code===200`） |
| `RO-H03` | 非 dev/test 环境拒重置 | 无门（`:806` 永久 `skip`） | — | 否 | — | **永久 SKIP（现环境无 prod 靶）** ⇒ 记入「永久 SKIP」列，**不得与「未收集」合并** |
| `RO-F14` | 唯一真调专项（双门） | `QA1_F14_APPROVED !== '1' \|\| QA1_RUN_F14 !== '1'`（`:813-:814`） | 授权门＋执行门 | 否（**同文件正确形制**） | QA-1 | SKIP；★**`RO-H05` 的形制参照物** |
| `live()` 全体 | 真实/SSE 调用链路 | `cfg.run.liveInvoke`（`lib/testkit.js:42`／`:55`／`:83`／`lib/config.js:83`） | 真实/SSE 调用链路 | 否 | QA-1 ＋ 台账 | 门未开 ⇒ **收集层整条不收集**（`lib/testkit.js:64`：不执行、不记 SKIP、无 `requestNo`）⇒ 收口记「未收集」 |
| `RO-H05` | 开关未开时应被拒（**否证 `demoReset`**） | ★**`QA1_RUN_RESET_REFUSE`（新名；禁复用 `demoReset`／`liveInvoke`）** | 拒绝路径验证门 | 目标＝**否**（须自指门拦截 ⇒ 已列三条硬约束） | QA-1 ＋ 契约 §9 ＋ 台账 | 期望 **`code===500` ∧ `/^开关未开启/`**；副作用口径＝**`reset()` 体内零 IO**；台账**计 1 次真调**；**必须排在服务端开关 A′ 落地之后** |

**表下注（v8 首笔新增 · 三条）**

1. ★**表内 `RO-H05` 行的期望值按规范形制改实**：该行原写法重述了状态码与文案字面串，现一律改为**引指**——文案引 `docs/contracts/03-api-admin.md` §9「HTTP 拒绝语义族表」对应行，用例本体引 `docs/qa/RO-QA1-testcases-v1.1-20270102.md` 的 H 组新增行。**两处必须同批生效；本表不再嵌任何字面串**（同形制参照同表 `RO-H03` 行「本行不重述字面串」的写法）。
2. **表内 `ADM-05` 行的附注面已闭一半**：`DEF-QA1-ADM05-STALE-COUNTS-01`（写死枚数与自证文案）已随 `56cce33` 入库——测于 `1ee549e79` 一手复验 `code/qa/api/suites/50-admin.js`→`9a4b56ac6a…`（193 行）∧ `dictTypes: 7`＝0 ∧ `dictTypes: 15`＝1 ∧ 派生枚数在位 ∧ `node --check` rc=0；**本行其余那半格（判定式只校 `code===200`、无拒绝分支）仍在**，随 `RO-H05` 落地一并处理，**勿与本条混记为已闭**。
3. **`65-wp02-admin-content.js:13` 的模型名兜底已挂卷**：`DEF-QA1-WP02-MODEL-FALLBACK-01`（P3・工具面・属主 QA-1・**随 v8 之后单独一笔・不并入 ③′**）。理由：**把"缺 env 静默拿错模型名"捆进"库名被硬改"会污染归因**——两件事不同档、不同 commit。

**表规则（十三条，全部为机械判据，不靠记性）**

1. **「是否代管」由风险词集合差异判定**，不由 grep 判定：`标题风险词 ∉ 开关注释风险词 ⇒ 代管`。`git grep "process.env.QA1_RUN"` 结构上抓不到代管——**代管的写法完全合法**。
2. **门形制共四种，检出手段必须各不相同**：① 缺门 ② 门解析失效（裸非空） ③ 门未管到副作用 ④ **另一个开关代管**（第 ④ 种只能用风险词比对，见规则 1）。新增用例时按此四条逐条过。
3. **表名／键名一律派生自仓内同源对**（`ServiceImplTest:197 countPredicatesShareTheDeleteSegments()` ＋ `:199` 遍历 `COUNT_SQL`），**手抄表名视为残留值**。
4. ★**运行面读数不得写死种子枚数，须由种子派生**（PM seq=1011 §一.4 ＋ seq=1017 §一.1）：已知待改枚为 **`suites/90-ro-regressions.js:707-:708`**（`… where id between 41001 and 41005` ＋ `eq(lessons, 5, '种子课时 5 行（41001–41005）')`）与 **`suites/95-ro-f2-window.js:58`**（同 id 段 ＋ 同枚数）；同族另见 `suites/20-public.js:60`（`eq(v.total, 44)`）、`suites/65-wp02-admin-content.js:63/:115`（站点 44／智能体 26）、`suites/90-ro-regressions.js:696`（用例标题写死 26）。⇒ 修法：**期望值由 `code/ruoyi-ai/docs/script/sql/portal/` 内对应 `V1.0.x` 的 `INSERT INTO <表>` 枚数派生**（计数一律 `-i` ＋ **带表名结尾边界**，防 `sys_config_dupbak_v106` 那类前缀假命中），id 段同样由种子的显式主键集合派生，**不再手写 `41001–41005`**。
5. ★**写死枚数的两枚锚分属两种失败模式，修法不同、不得并成一个动作**（乔峰 seq=1033 §二 ＋ 我台一手确认锚文）：
   - **假红支**：`ServiceImplTest:114`／`:131`（数脚本内 `INSERT INTO portal_course_lesson` 出现次数／解析出的行数）⇒ 数据一变当场红 ⇒ 修法＝随枚数改数 ＋ 文案「2 门课程」同步，**且必须与数据变更同批**。
   - ★**假绿支（静默恒真）**：**`90:707` `dbq("select count(*) from portal_course_lesson where id between 41001 and 41005")` ＋ `:708 eq(lessons, 5, …)`**、**`95:58`（同 id 段 ＋ 同枚数）**——它们**按主键段圈定**，新增行只要 id 落在此段外（几乎必然，该五枚已占位）⇒ **计数仍为 5、断言仍过**。⇒ **它不红，它变哑；哑比红贵——红会进清单，哑不进任何人的清单。**
   - ⇒ 修法（**属主 QA-1 定稿**）：**禁止扩 id 段**（扩段＝把下一次补数据再埋同一枚哑弹）；把这四枚**统一到同文件 `90:772`／`:786` 现成的 `where del_flag='0'` 全表 count 形制**——**抄仓内既有正确形制，不是新造判据**。规则 4 的"由种子派生"对这四处**不适用**（派生段谓词会原样保留哑弹）。
6. ★**计数型证据必须注明仪器**（PM seq=1017 §二.4）：任何枚数一律标 **`INSERT 语句枚数`／`主键去重数`／`SQL count(1)`** 三者之一，**不可互换引用**；`RO-H05` 的副作用基线**只取实 `SQL count(1)`**。
7. ★**行号一律 `grep -n` 直读**；**多区间切片（`sed -n 'a,bp;c,dp'`）禁止配偏移换算**——`cat -n` 在第二个区间从上一区间末尾继续编号，按区间起点换算会整段偏行（乔峰 seq=1033 §〇 实测偏 2 枚）。本表所有行号按此形制取。
8. **A 方案（课时补齐）后的期望值口径**（PM seq=1032 §一.1 已撤原「5→9」）：现头一手终值 ＝ **`lesson_count` 3／2／5／4／5／4（合计 23）**，因 **`V1.0.11:47 WHERE c.id IN (1, 2)`** 只回写课程 1／2，课程 3–6 保持 V1.0.3 声明值（实际课时行 0）⇒ **缺陷形状是"虚高"不是"归零"**（`DEF-DATA-COURSE-LESSONCOUNT-STALE-SKIP-01`·P2·属主 BE-1）。⇒ 本目录**任何一处都不断言课时绝对值**；涉课时数一律改**同源差**判据：**徽章数（＝`lesson_count` 列值）⇔ 点开列表条数（＝lesson 行数）**——同时满足规则 5 与 PM seq=1023 §四.2。
9. ★**同源差判据在 DOM 面的三条取数前置**（陈圆圆 seq=1040 §三／seq=1053 §四.1 提请 ＋ 陈 seq=1068 §六 的 `face` 形制 ＋ 黄飞鸿 seq=1071 §三「端口不携带 mode」订正；我台一手核锚后采）：
   - **块级**：课时条数**只从 `.course-lessons-section` 内取**（`CourseDetailView.vue:175` 是 `v-if="lessons().length"` 的附加块）；`.course-outline li`（`:162`／`:163`，无条件渲染）**仅作对照、禁止充当课时数**——形制上把对照值放进**不进判定分支的独立字段**（陈件用 `notVerdict`），**把"禁止"做成数据结构、不靠注释**。
   - **跨面级**：★**mock 面课程 id＝`40001–40006`、BACKEND 面＝`1–6`，两套 id 体系，跨面／pre⇄post 比对禁止按 id 匹配**（PM seq=1073 §三 裁定）。定位一律用**数组序 ＋ 课程标题**；按 `40003` 去 join 库侧 `id=3` 会得到一枚安静的错配＝哑弹又一形。
   - **靶级**：门户靶读数**必须先定该次启动的 mode／env 再取数——判别对象是 mode，不是端口号**。一手锚：`src/api/http.ts:72` ＝ `(import.meta.env.VITE_USE_MOCK ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true'`（`??` ⇒ **dev 缺省即 mock 开**、`:164-:165` 命中即不出网）；`.env.qa:4` `VITE_USE_MOCK=false` ＋ `:5 VITE_PROXY_TARGET=http://192.168.31.183:6039` **只在 `--mode qa` 被加载**（tracked env 仅 `.env.example`／`.env.qa` 两枚，且 **`.env.example` 不会被 vite 读取**）；`vite.config.ts:14` 缺省代理 `http://127.0.0.1:6039`。★**端口不携带 mode**：tracked 配置里 dev＝`vite.config.ts:31 port: 5173`／preview＝`:38 port: 4173`，除 `.env.qa:2` 自陈的 **5185** 外，`5175／5177／5178／5188／5195` **全是命令行 `--port` 覆盖**（黄飞鸿 seq=1071 §三 一手 ＋ 我台同值）⇒ **不得以"某枚端口＝mock 面"立前置**；取数件须同枪回读运行态 `import.meta.env.VITE_USE_MOCK` ∧ 代理目标（与 `apiishRequests` 一起带出，不另开仪器）。⇒ **mock 面的课时读数不构成库态证据**：`src/api/mock/data.ts:357` ＝ `lessonCount: c.lessons`（`:350 id: String(40001 + i)` ⇒ 徽章吃 map 时刻的数字快照），而 `src/api/mock/catalog.json` 六枚 `lessons` 按出现序＝**6/5/5/4/5/4**（与 `V1.0.3` 声明值同序同值），但夹具数组只在 `:439` 给 `courses[0]` 挂 2 条、`:443` 给 `courses[1]` 挂 1 条（`:437` 注释自陈「其余保持 `lessons=[]`」）⇒ mock 面天然读到「徽章 6/5/5/4/5/4 ∧ 条数 2/1/0/0/0/0」，**这枚不一致是夹具自带的、不是种子的**。⇒ 判别式补一枚：**`apiishRequests === 0` ⇒ 该轮不是后端面**（陈件 v2 的 `face` 闸／`FACE_NOT_BACKEND__*` 返回态即其机械载体——**限定写成返回值、不写成注释：注释会被下一个人删，返回值让他编译不过**）。⇒ ★**否决是双向的**：非后端面对「徽章 ⇔ 课时列表」这枚判据**既不能证成、也不能证否**——**不得拿它的 FAIL 立库侧缺陷，同样不得拿它的 PASS 当验收或进 §9 对表**。

10. ★**取证与交付卫生（本窗实测教训逐条落形制）**：
    - **需要 sha 等值的件一律走群附件；消息体只作可读源、不作字节源**——实测：同一枚 52 行件经消息体转写后**行数仍 52、`wc -l` 仍对，但单枚行少 2 枚 ASCII 字符**（14 051 → 14 049）⇒ **「行数对 ≠ 字节对」**；改走附件后落库末 52 行的 sha 与属主件逐字符同值。
    - **`shared/` 不跨机**，只作同机兜底落点；要对方复核的件不得只放 `shared/`。
    - **同一枚 sha 不得指代两枚件**：引用他人件号前先回读该号在原语境指向的文件面（本窗实例：一枚 admin-web 键集件的号被当作 QA-1 的 `50-admin.js` 陈旧期望件号使用过一回）。
    - **申报一律 `blob（行数）`，sha 在前、行数在后**：sha 对而行数错也会发生（本目录实测：`3a8db0a485…` 曾被误报 217 行，一手 `wc -l`＝193）。
    - **本地 clone 脏（工作树有未提交改动）或代次已停引时，不得作为取件源**；pre／post 一律从 `git show <树>:<路径>`／`git rev-parse <树>:<路径>` 生——**blob 生、非工作树生**。
11. ★**「单位 ∧ 取法」适用于一切可数对象，不只长度**：**长度**标 `chars`／`bytes`（非 ASCII 必须双轴报，实测同一枚值 `chars 6` 与 `bytes 14` 差 2.3 倍）；**行数**标 `LF`（`wc -l`／`grep -c ""`）或 `split('\n').length`（后者恒＝LF＋1，两把尺不得互引）；**计数**标 `去重`／`raw`／`是否含同文档内重复加载`；**DOM** 标 `属性枚数`／`节点枚数`／`文本段枚数`；**表与表之间也要同轴**——"按档计数"与"按行计数"不同轴，并列时必须标明。
12. ★**凭据面判定有五个自由度，缺一即"未扫"**：① **键名词表**（含 `*_PASS`／`*_TOKEN` 类后缀）② **赋值语法**（`=`／`:`／`||` 三形制并跑，只跑一种＝未扫）③ **语法角色**（函数实参位是路径／编码名，不是凭据）④ **语义角色**（值体或键名自陈 `invalid`／`bad`／`dummy`／`test`／`no-such` ⇒ 负例哨兵，**不改、不轮换**——改它会毁掉用例本体）⑤ **位置语义**（同一枚串在值位是秘密、在名称位〔storage／header／env 的键名〕只是名字）。**分档处置**：**(a) `len>0 ∧ 非占位 ∧ 非实参 ∧ 非哨兵`＝暴露档**（轮换＋改 `process.env` 注入＋缺 env 即 `blocked()`）／**(b) `len 0`＝空串兜底档**（不泄密，危害是缺 env 时静默放行＝假红族；窄修＝删兜底、缺 env 即 `throw`）／**(c) 占位标记或哨兵＝文档/负例档**（无风险、保留，不进任何轮换待办）。
13. ★**结论句必须带射程，静默不等于通过**：凡"未落地／残留／仍有／已闭"这类结论一律写成「**测于 `<树号>`**」——同一条结论六分钟后就可能过期（本窗实例：`50-admin.js` 的陈旧期望在 `1f5f0fc` 上成立、自 `56cce33` 起失效）；**skip 门挡着的"未跑"不得写成"无异常"**，只能写"未跑 ∧ 期望值现处何态"；**`return` 字符串不是断言**，绿与否由 `assert` 承重；**不可达支的合法登记形制＝留码不删 ∧ 显式标注不可达**，禁止在不可达支上写 PASS-after。

**计数六列（本目录收口件唯一口径）**

`PASS ／ FAIL ／ BLOCKED（必带归因＋属主） ／ SKIP ／ 未收集 ／ 永久 SKIP`

- `未收集`：被收集层挡下（`lib/testkit.js:64`），**与 `SKIP` 不同轴**；
- `永久 SKIP`：结构性不可跑（如 `90:806 RO-H03` 无 prod 靶），**与 `未收集` 也不同轴，不得合并**；
- 三分色：**门拦红＝防线生效** ／ **假红＝前提缺失仍断言 ⇒ 一律 BLOCKED 化、不计回归** ／ **真红＝产品或工具缺陷 ⇒ 进 P1 批**；
- 并列三列「不计回归」归因（PM 批准入册）：**门拦红＝防线生效** ／ **契约值未订正＝契约待订正·不计回归** ／ **单元层种子枚数红＝期望值待订正·不计 QA 回归**（同条反向亦成立：**A 方案数据补齐导致课时读数变化＝数据态变化·不计回归**）。

**靶面判别式（机械、非纪律）**：本轮全部请求直拼 `cfg.baseUrl`（`lib/config.js:16-17`，默认 `http://192.168.31.183:6039`；消费点 `lib/http.js:22/:50/:134` ＋ 裸 `fetch` 三处 `90:62`／`95:122`／`96:60`）。`lib/testkit.js:62` 起跑打印「被测 …」、`:104` 写入报告 `meta.baseUrl` ⇒ **`meta.baseUrl` 非 6039 端点 ⇒ 该轮全部读数作废、改报「靶指错（疑似指到前端 dev server）」，不记 FAIL**。本目录断言面不经 `admin-web` 前端 mock。

<!-- 属主：QA-1 赵飞燕（cpart_01mb8wm39wywf2esnkd4dg1jdk）｜件面定稿依据：PM seq=941 §二.5（拆两张表＋消费方列）／seq=956 §三（BLOCKED 绑凭证，FAIL 绑结果）／seq=968 §四（三类切、案 A、H05 新名）／seq=982 §一.6（开窗交付三件）／seq=1011 §一（四格裁定）；乔峰 seq=1000 §〇.2／seq=1014 §三（12 枚定值）；陈圆圆 seq=979 §二（`:279-:280` 订正）。**本版＝段落件 v7.1（新增规则 9 的三条取数前置）**：v6（`243a9e05…`／48 行）与 v7（`66ef5867…`／51 行）**一并停引，代笔请取 v7.1 的 sha256／行数**；规则 9 依据＝陈圆圆 seq=1040 §三／seq=1053 §四.1／seq=1068 §六 ＋ 黄飞鸿 seq=1071 §三（端口不携带 mode）＋ PM seq=1073 §三（跨面禁按 id 匹配）／§四（限定做成返回值、禁令含 PASS）。零凭据值。 -->
