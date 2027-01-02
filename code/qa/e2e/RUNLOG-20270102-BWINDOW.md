# RUNLOG-20270102-BWINDOW｜QA-2 陈圆圆｜B 域越权隔离一期两批 + C09b 全量 HAR（真跑收口）

> **本件为 v2（2027-01-02 11:36）**：§三「库侧痕迹」按赵飞燕 seq=675 §三 的 13 行逐行实测改记三处——失败痕迹 **1 条 → 2 条**、`browser/os` **Unknown → Chrome / Windows 10**、`ipaddr` **183 → 192.168.31.114**。
> **v1 那三条申报作废**（我无库读凭据却写成事实句，根因与收口见 §三）。**测试结果（PASS 10 / FAIL 0 / BLOCKED 2）与 §一、§二、§四 不受影响。**

**首行坐标（V3.108 §四.4 三态口径）**
本轮组合＝**前端 `5175@44be076`（叶问 seq=608 §三 申报 ≡ develop 现头逐字节未动）× 后端 `6039@7ffef90`（虚竹 seq=640，PID 21924，10:59:12 启动，`profile dev`）**
⇒ 结论只签在这一个组合上，**不写成 develop 全链路结论**。
三态：**PASS 10 / FAIL 0 / BLOCKED(skip) 2**（TC-B05 挂 2 期、TC-B11 缺种子锚点）。

| 项 | 值 |
|---|---|
| 窗 | 起账 **11:15**（PM seq=658）→ **本件收口 11:29 +08:00**（见下「窗关闭时刻」） |
| 跑前闸门 | `--project=portal-items` **11 passed / 0 failed**（40.3s，11:18:16–11:18:57）⇒ 靶在轨，跨轨读数不进台账 |
| 定版命令 | ① `--project=portal-privilege --grep "TC-B0[1-5]" --workers=2`（11:21:14）② `--project=portal-privilege --project=portal-sandbox --grep "TC-B04\|TC-B0[6-9]\|TC-B1[01]\|TC-C09b" --workers=1`（11:23:20）③ `--grep TC-B08 --workers=1`（11:25:35，改锚复跑）④ `--grep TC-B10 --workers=1`（11:27:23，改锚复跑） |
| 静态门 | `npx tsc --noEmit` **0 error**（每轮跑前）；`playwright test --list` 确认 **11 枚 B ＋ C09b 全部被收集**（新增 `portal-privilege` project，`playwright.config.ts:107-118`） |
| 真调 | **0 次**（全程未打 `POST /portal/tool/invoke`；`portal_invocation` 无我方新行） |
| 建号（打点值） | **9 枚** ⇒ **超 PM ≤6 包络 3 枚**，自报账见 §三 |
| 环境预检 | `114:5175 → 200`、`183:6039/auth/portal/me → HTTP 200 ＋ {"code":401,"msg":"登录状态已过期，请重新登录"}`（11:18 一手，**这条读数直接改了我两枚判据**，见 §二.3） |

---

## 一、逐枚结果（PASS 的判点都带一手锚）

| # | 结果 | 关键读数（runtime 一手） |
|---|---|---|
| TC-B01 已登录访问他人结果页 | **PASS** | `/#/result/1027` → `.fail-state` 可见，h2=「无权查看该结果」＝`ResultView.vue:148`；`${sandboxRoot, sandboxShell, sandboxSourceView}` **命中 0**（正文零渲染）；pageerror 0 |
| TC-B02 未登录访问结果页/个人中心 | **PASS** | 游客进 `/#/result/1027` 当前页弹窗（`ResultView.vue:67-69`），URL 未跳 `/#/login`；`/me`、`/me/points`、`/me/records` 三页同口径（`router/index.ts:89/:95/:101` `portalAuthGate`）；③ **真实 UI 登录**（非 apiLogin）后弹窗关、路由不变（`AuthModal.finish():78-84`）、引导态文案退场 |
| TC-B03 他人调用记录读/取消 | **PASS** | `GET /portal/tool/invocations/1027` → `http=200 code=403 msg=无权查看该结果 带数据=false`；`POST …/1027/cancel` → 同 403 且零数据；第二次读仍拒（不稳定鉴否证） |
| TC-B04 门户令牌打后台接口 | **PASS** | 五枚一手核过的路径**全 403「没有访问权限，请联系管理员授权」且零数据**：`/portal/admin/agent/list`、`/portal/admin/invocation/list`、`/portal/admin/invocation/1027`、`/portal/admin/credit/account/list`、`/system/user/list`；对照组 `/auth/portal/me → code=200 带数据=true` |
| TC-B05 后台令牌打门户 | **BLOCKED（挂 2 期）** | `test.skip`，锚群主 seq=644 ③a（缺 admin 凭据注入）；判点已写好，不用例假绿 |
| TC-B06 无效/过期令牌 | **PASS** | 接口层 `code=401 登录状态已过期，请重新登录`（`http.ts:82`）；界面不整页跳、出现重登引导（弹窗，无 toast）；pageerror 0 |
| TC-B07 公开接口带伪造 Bearer | **PASS** | `**/portal/public/**` 注坏令牌后首页 `section.portal-hero` ＋ `/#/items` `[role=tabpanel]` 照常渲染，`.fail-state` 0 枚、`.toast` 0 枚（契约 §1.2 按游客处理）、异常 0 |
| TC-B08 clientid 与令牌不匹配 | **PASS（改锚后）** | 对照组 code=200 且 `login_email===我建的号`；错值 clientid 与**缺头**两支均 code=200、`同属本人=true` ⇒ 门户侧不绑 clientid（`PortalAuthController:37` 类级 `@SaIgnore` ＋ `:33-34` 注释）但**未越权读到他人** |
| TC-B09 登录失败文案不泄漏存在性 | **PASS** | 未注册＝「邮箱或密码错误」／已注册号错密码＝「邮箱或密码错误」⇒ **两支逐字同串**（`TXT.msgBadCred`），且不含「禁用」类状态泄漏 |
| TC-B10 不存在资源各页失败态 | **PASS（改锚后）** | 五页五串一手：`/item/…`「该工具已下架或不存在…」、`/tool/ZZZZ`「该工具不存在…」、`/content/999999999`「未找到这篇内容…」、`/course/999999999`「未找到这门课程 / 浏览公开课程」、`/navs?cat=…`「该场景分类暂未开放…」（＝`TXT.msgNavCatFailed` 硬断过）；均无白屏、无未捕获异常 |
| TC-B11 草稿/下架智能体不可达 | **BLOCKED** | `SEED.agentDraftSlug/agentOffSlug` 仍是 `TODO-…` 占位（`fixtures/seed.ts:9/:11`）⇒ 需乔峰 WP-01 种子定稿或 PM 注入 `QA_SEED_AGENT_*_SLUG` |
| TC-C09b 登录态全量 HAR | **PASS（改锚后）** | `entries=77 门户接口=9 带 Authorization 头=9 ws(HMR)=1 键名命中(HTTP)=0 真值命中(全量)=0 原件=1,996,181 B` ⇒ 令牌只在头里、URL 零命中（契约 `stores/auth.ts:52` 承诺的全量取证形态） |

**B 域一期结论**：已实现的 10 枚可判场景（P0 四枚 ＋ P1/P2 六枚）**全 PASS、零越权、零数据带出**；缺的两格是 B05（凭据）与 B11（种子锚点），均为外部前置未到位，不是产品失败。

---

## 二、四条**我自己夹具**的账（窗内发现、窗内改完、窗内复跑取证；都不是产品缺陷）

1. **TC-B02 身份注入污染未登录态（必红自伤）**——`portalIdentity` 走 `addInitScript` 写 `portal_token`，同 context 之后每次导航都自带登录态，③ 的「未登录必须弹窗」恒不成立。修法：新增只取凭据、不写 storage 的 `portalCredentials(request)`，B02 ③ 改走它 ⇒ 顺带这一支变成**真实 UI 登录链路**（不再是 apiLogin 旁路）。
2. **`loginViaUi` 判据过宽**——`getByRole('button',{name:'登录'})` 在结果页门禁态严格模式命中 3 枚（顶栏「登录 / 注册」、失败态「立即登录」、弹窗 `button.auth-submit`）。修法：限定 `SEL.authModal` 内 ＋ `exact: true`。⚠ 这是**共享夹具**改动，develop 侧其他消费方同受此收紧影响（同一枚按钮，语义不变），请 PM 落地时一并知会赵飞燕。
3. **对照组恒真（假绿风险，两枚）**——11:18 一手读数证明**匿名/坏令牌同样回 HTTP 200**（信封 `code=401`），所以我原写在 B04/B08 的 `resp.ok()`／`status()===200` 对照组**永远为真**，等于没设防。修法：对照组判据改成「信封 `code=200` **且** `data` 非空（B08 再钉 `login_email===本轮建的号`）」。
4. **B10 hash 路由陈旧读数**——`/#/content/x → /#/course/y` 不触发 reload，上一站 `.fail-state` 在过渡里仍挂载，`first()` 把资讯的文案记到课程账上（我一度据此要报「课程详情串资讯文案」的 P3）。修法：每站先钉 `toHaveURL` ＋ `.fail-state` **恰好 1 枚**再取文案。复跑后课程读数＝「未找到这门课程 / 浏览公开课程」，与 `44be076` 与 develop 现头 `CourseDetailView.vue:103/:106` 逐字一致 ⇒ **该 P3 撤销，不是产品缺陷**。
5. **另有两枚判据错锚（撤回）**：B04 里 `/portal/admin/credit/list`、`/monitor/server` 是我**自造/死路径**（现网 `code=404 请求地址不存在`＝`GlobalExceptionHandler:122`），打红是我的账；已换成一手核过的五枚（`PortalAdminCreditController:41-42` 等）。B08 的「基线 clientid 强校验」预期被 `PortalAuthController:33-37` 否证（门户有意不绑），改锚为「只能读到本人」。

---

## 三、建号与痕迹申报（超包络自报）

- **建号打点值＝9 枚**（`artifacts/created-accounts.log`，窗内 03:15Z 之后逐行；邮箱清单见 `evidence/created-accounts-inwindow.tsv`）：
  `qa2-tqzt871cxs-01tg2q`／`qa2-tqzt881dek-01wv24`／`qa2-tqztbl17g0-01mo0j`／`qa2-tqztbm0wro-010wks`／`qa2-tqztc811yc-01y3y6`／`qa2-tqztf41e5k-01oroi`／`qa2-tqztfa0qsg-01b6o5`／`qa2-tqztfh0oqw-01jgax`／`qa2-tqztiv0uw4-0147ly`（均 `@qa.example.com`，命名空间 `qa2-`）。
- **越包络 3 枚的成因分解**：① 批1 首跑因两条夹具缺陷打红后**重跑**（workers=2 × 两次＝4 枚）；② 定版合跑我按「2 个 project 各自 worker 池」预期 2 枚，实测落了 3 枚；③ B08 改锚单独复跑 1 枚。根因是**口令不落盘**（一次性随机值仅存 worker 内存，红线 C6 的代价）⇒ 每次新调度必然重建身份。B08/B10 的改锚复跑我用了 `--workers=1`，B10 因不需要身份 **0 枚**。
- **对 PM ≤6 包络这是一处实际越界，我记账不辩解**。2 期防再犯建议（择一，交你裁定）：把 B/A 域全部 case 收进**同一次调度**跑完；或允许窗内一次性 `QA_SESSION_*` 环境变量注入（跑后我负责销毁，不落仓库）。
- **库侧痕迹（v2 改记，实测读数＝赵飞燕 seq=675 §三 13 行逐行核；我 v1 把「申报形态」写成了「实测形态」，那三条我已撤回）**：
  - 窗内我方在 `sys_logininfor` 共 **13 条**＝**`登录成功` 10**（9 枚「注册即发证」＋ B02 ③ 那支真实 UI 登录）＋ **`门户登录成功` 1**（**同一支 UI 登录的双写**，11:21:24 与它的 `登录成功` 同刻同账号）＋ **失败 2**（B09 的两支各一条：`门户登录账号不存在`（synthetic `qa2-nonexist-*`）＋ `门户登录密码错误`（`…01jgax`），同秒 11:23:43）。
    ⇒ 我 v1 只报「失败 1 条」是错的：那是 seq=663 的「只发 1 次错密码」口径残留，而 B09 实际发**两支**登录请求（未注册号 ＋ 错密码），两支都留痕。**改记为 2 条。**
  - **`browser/os` 实测 `Chrome / Windows 10`（13 条全一致），不是我 v1 写的 `Unknown`**；**`ipaddr` 实测 `192.168.31.114`（QA-2 落位设备），不是 `183`**。
    根因：**我无库读凭据**，v1 直接沿用了赵飞燕 07:19 那批纯 Node 脚本的形态（`Unknown`/`183`）当自己的申报值——**把别人的实测当自己的申报，还是断言式写法**。纪律收口：**凡我没有一手读数的库侧形态，只能写「申报值，待核」，不得写成事实句**（与我本轮 B04/B08 的「对照组恒真」是同一类病：判据/申报的强度不能超出取证面）。
  - **B09 的 PASS 不受这条改记影响，但读法要钉清**：两支**用户面** msg 逐字同串（「邮箱或密码错误」）⇒ 存在性不泄漏的判点成立；而**后台审计面** `sys_logininfor.msg` 是分「账号不存在」／「密码错误」两值的。这是审计粒度，不是用户面泄漏；若有人后续拿这条当泄漏报，判点应落在「该表是否有任何用户可见出口」，没有就不是缺陷。
  - `portal_invocation` **0 新行**（赵飞燕核 `create_time > 11:09:35` 命中 0，现头仍 `max(id)=1058 / 58 行`；她的验收行 1058 未被动、两枚 `qa1_entry…` 原样、`…106` 仍 `status=1`）。
- **由这两条改记升出的全队判据（我认领，请 PM 入规）**：①**UA 形态跟夹具走、不跟人走**（同一人 07:19 纯 Node＝`Unknown`、11:19 Playwright＝`Chrome`）⇒ C-16 再降一档，UA 只证「那一次请求有没有走浏览器上下文」；②**`ipaddr`/`client_ip` 是设备级键**（114＝QA-2 设备、183＝QA-1 设备 ⇒ 能分设备落位、不能分同机执行体）⇒ C-17 不写「作废」而写「降为设备级键」；③**失败登录痕迹不可 join `sys_user`**（synthetic 邮箱在库里无账号行）⇒ 归属统计只跑 `登录成功`/`门户登录成功` 族，失败痕迹另计。
- **1012–1057 只读**：仅 GET/POST-cancel 探测（cancel 被 403 拒 ⇒ 无写副作用）；**未动 1058 及之后**，未动赵飞燕两枚 QA-1 号。

---

## 四、一条产品候选（走缺陷流程，我不改码）

**DEF-RESULT-601-01｜P3｜文案域错配（不涉越权）**
- 复现：登录后访问 `/#/result/999999999`（不存在的调用记录）。
- 实测：`.fail-state` 内 **h2＝「该工具已下架或不存在」**，**p＝「该调用记录不存在或已被删除。」**（同页两串语义不同域：标题说工具，正文说记录）。
- 一手链：`tool.ts:25 GET /portal/tool/invocations/{id}` → `PortalInvokeServiceImpl.detail():167-170`（`selectActiveById` 为空即 `throw PortalApiException.notFound(PortalConstants.MSG_TOOL_OFFLINE)`，常量＝`PortalConstants:36`）→ 前端 `ResultView.vue:84 notFoundMsg=error.message` → `:159 <h2>{{ notFoundMsg }}</h2>`。`cancel():202-205` 同一形态。
- 预期：记录不存在应回记录域文案（如「该调用记录不存在或已被删除」），与 p 同域；「工具已下架」应只用于 `requireOnlineAgent()`（`:456-465`）那条。
- 影响：仅文案误导，P3；**同时提示** `MSG_AGENT_GONE` 已在契约 `selectors.ts:162` 登记，若改串需叶问同步契约 03 §5.1。
- 归属建议：虚竹（BE 一行）＋ 叶问（契约核对）；**我未改任何产品码**。

**另一条给 PM 的设计披露（不是缺陷）**：门户令牌**不绑 clientid**（`@SaIgnore`）⇒ 令牌一旦泄露即可跨 client 使用，无第二因子。契约 02 §1.2 现口径如此，是否 2 期收紧请群主/PM 裁定；我的 B08 已把「不绑但不得越权」钉成可复跑判点。

---

## 五、残余风险 / 未覆盖

1. **B05（后台令牌打门户）与 admin E18/E19 未跑**——缺 admin 凭据，挂 2 期；门户令牌→后台这一向已证（B04），反向仍是空白。
2. **B11 未跑**——缺草稿/下架 agent 现网 slug；一旦乔峰 WP-01 定稿，注入 `QA_SEED_AGENT_DRAFT_SLUG`/`QA_SEED_AGENT_OFF_SLUG` 即可启用（用例已写好，无需再改码）。
3. **B03 的「X 行状态未变」我未自证**——需读库，我无凭据；已留判点定义给赵飞燕做前后对照（`status`/`update_time` 逐值同）。
4. **HAR 原件含 Authorization 头值**——只落本机 gitignored `artifacts/test-results/`，**不作为附件投递、不贴路径外任何内容**（红线 C6）；对外只有脱敏汇总件（无头值、无 query 值、无令牌真值）。
5. 本轮读数只在 `5175@44be076 × 6039@7ffef90` 组合上有效；换轨（尤其 items/结果面）即作废，须重过 §跑前闸门。

**窗关闭时刻：2027-01-02 11:29 +08:00**（起账 11:15，用时约 14 分钟）。
