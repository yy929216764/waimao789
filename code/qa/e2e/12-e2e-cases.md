# WP-12（测试 B）｜门户前台 E2E / 安全 / 视觉响应式 / 状态覆盖 用例清单

| 项 | 内容 |
|---|---|
| 版本 | **v1.1**（2027-01-01：按独孤求败 PR #9 合并后 6 项拍板回写执行口径与未决项闭环；用例本体五域 76 条不变。v1.0=设计稿随 PR #9 合入 `develop`=`3bccb28`） |
| 作者 | 陈圆圆（QA-2，114） |
| 基线 | `origin/develop` = `4fe4919`（API/DB 契约 v1.0 冻结 + docs/ui v1.1） |
| 依据 | `docs/03` §5.1/§5.3/§5.4；`docs/ui/01`·`02`·`04`（v1.0+v1.1）；`docs/05` §6/§9；`docs/contracts/02-api-portal.md` §1.2/§1.3/§5/§6/§7 |
| 范围声明 | 前端业务页未落地：本清单为**可执行用例定义**，不含执行结果。执行唤醒条件 = M2 黄金链路合入 114 可访问环境。 |
| 分工边界 | 接口级断言（状态码/账本/并发/幂等后端行为）归赵飞燕 WP-11a，本文只写**浏览器可观测**断言；视觉还原度逐页走查表归貂蝉 WP-10b（`docs/ui/04`），本文 D 域只做自动化布局健壮性与断点收纳规则断言，走查执行时复用其表不重复造。 |

## 0. 公共前置与环境口径

- **P1 入口**：门户前台 `http://192.168.31.114:5173`（叶问 dev，hash 路由）；管理后台 `http://192.168.31.114:5174`；后端 `http://192.168.31.183:6039`（连 114 MySQL/Redis）。实际端口以联调环境为准，用例以 `{PORTAL_URL}` / `{ADMIN_URL}` 占位。
- **P2 数据**：C4=原型种子——26 智能体（24 在线/1 草稿/1 下架）、44 站点、8 分类、12 资讯、6 课程、128 工具箱、5 演示账号。测试专用账号一律新注册（前缀 `qa-e2e-`，邮箱/口令从环境变量注入，**不写入本文件与仓库**）。
- **P3 桩模型**：C3=百炼 Key 到位前用桩（返回固定 Markdown/HTML，SSE 事件序列与真实一致，开关走配置）。失败/超时/取消分支依赖桩可控触发；若桩暂不支持故障注入，相关用例标注「阻塞待桩」。**v1.1 拍板**：Stub 通道「可控延迟 + 可控恶意样本（HTML/Markdown）」由虚竹在 WP-06 实现（仅 dev/test profile、prod 禁用），开关名待其回报；群主已选 A 模式授权 `qwen3.8-flash`，真实通道联调后本域断言同口径复用于真调路径。
- **P4 网络控制**：Playwright `page.route` / CDP 模拟离线、延迟、500，用于 X/P 态用例。
- **P5 断点集合**（`docs/ui/01` §6 v1.1 正式口径）：1600 / 1320 / 1180 / 980 / 768 / 640 / 560；主验断点取派单指定的 **1440、1920、390**（`docs/03` §5.3），辅助抽查 980 / 640 / 560。
- **P6 判定总则**：除注明外，「通过」= 断言全部命中且 console 无未捕获错误、无对非白名单域的外链请求（图片/脚本）。

---

## A 域｜黄金链路 E2E（游客 → 注册/登录 → 调用 → 扣费 → 渲染 → 账目）

### TC-A01 游客浏览全部公开页面不被登录墙阻断
- **Source**: docs/03 §5.1「游客可浏览所有公开页面」；02 契约 §1.2（public 匿名）；ui/02 §2
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 全新浏览器上下文（无令牌）
- **步骤**: 依次访问 `#/`、`#/navs`、`#/items`、`#/items?tab=toolbox`、`#/tool/A01`、`#/contents`、`#/content/{任一已发布id}`、`#/courses`、`#/course/{id}`、`#/search?q=报价`
- **预期**: 每页渲染出内容区（非骨架常驻）；无 401 弹窗、无强制跳转登录；顶栏/页脚命名「跨境服务门户/资源导航/AI 工具/资讯/公开课程」无旧称
- **证据**: 每页截图 + 网络面板无 401/403 请求记录
- **备注**: 智能体在线数 24、站点 44、工具箱 128、资讯 12、课程 6 的计数以区头「全部 N 个」抽查（对照 C4 种子）

### TC-A02 游客点工具「开始使用」→ 当前页弹登录弹窗并记录回跳
- **Source**: docs/03 §5.1；ui/02 §1「P-游客引导」；02 契约 §1.3 401 行、§6 `#/item/:slug`
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 游客态进入某在线智能体详情 `#/item/{slug}`，填写部分表单字段
- **步骤**: 1. 点击「开始使用」→ 断言**不发生整页跳转**，当前页出现 `.auth-modal`；2. 关闭弹窗（Esc）→ 断言草稿仍在；3. 完成登录 → 断言回到 `#/item/{slug}` 且已填输入保留
- **预期**: 弹窗含登录/注册双 Tab；redirect 回跳有效；hash 路由不被替换为独立登录页
- **证据**: 步骤级截图 3 张 + 弹窗关闭/回跳时的 URL 断言日志

### TC-A03 邮箱注册成功：自动登录 + 昵称生成 + 赠送积分流水
- **Source**: 02 契约 §4.1；docs/03 §5.1「注册仅邮箱+密码、无验证码，昵称自动生成」
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 未注册邮箱 `qa-e2e-{ts}@{TEST_MAIL_DOMAIN}`，密码 8–32 位含字母数字
- **步骤**: 注册 Tab 提交邮箱+密码
- **预期**: 注册即登录态生效；页面展示赠送积分数（`register_gift`，值=`portal.register.gift.points`）；昵称=邮箱前缀截断 20；表单**无验证码字段**；`#/me` 可见积分明细首条为「注册赠送」
- **证据**: 注册响应截图 + `#/me/points` 截图

### TC-A04 重复邮箱注册 → 三件套断言 + 固定文案并自动切回登录 Tab
- **Source**: `docs/07` V3.27 ①（裁定：门户无 HTTP 400 口径，按「HTTP 200 + 业务 code + `msg` 文案」判定）；02 契约 §1.3「该邮箱已注册，请直接登录」；ui/02 §2.1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 对已注册邮箱再次提交注册
- **预期**: `/auth/portal/register` 响应 **HTTP 恒 200**、业务 `code=500`、`msg` 逐字等于「该邮箱已注册，请直接登录」；弹窗自动切到「登录」Tab 且邮箱字段保留、密码字段保留或清空（按实现，不得整页刷新）
- **分开计数**: 注册三条失败路径（TC-A04 已注册 / TC-A04B 缺 email / TC-A04C 格式非法）**各计一条独立用例**，不得合并统计（V3.27 ① + V3.25 ⑤ conflicts 第 5 条）
- **证据**: 截图 + 响应体（`status` / `code` / `msg`）+ 错误提示 DOM 断言

### TC-A04B 注册缺 email → 「email不能为空」单独计数
- **Source**: `docs/07` V3.27 ① 与 ②（`PortalRegisterBody` 入参仅 `email`/`password`，`passwordConfirm` 已删必填）；02 契约 §1.3/§4.1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 注册 Tab 邮箱留空、密码合法，提交
- **预期**: 若请求发出则 **HTTP 200 + code 500 + `msg` 逐字「email不能为空」**；页面就地展示同一文案。若前端在发请求前拦截（无响应），本用例记 **观察项**「FE 前置拦截」而非后端缺陷——后端契约口径由 QA-1 `code/qa/api/suites/10-auth.js` 直断
- **红线**: 提交表单**不得**出现「确认密码」字段（V3.27 ② 裁定，`fixtures/accounts.ts:registerViaUi` 单密码框已对齐）
- **证据**: 截图 + 响应体或拦截说明

### TC-A04C 注册邮箱格式非法 → 「请输入正确的邮箱地址」单独计数
- **Source**: `docs/07` V3.27 ①（叶问 183 实测 `{"code":500,"msg":"请输入正确的邮箱地址"}` 与契约一致，虚竹 `82ebc66` 实现不改）；02 契约 §1.3/§4.1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 注册 Tab 填 `not-an-email`，密码合法，提交
- **预期**: **HTTP 200 + code 500 + `msg` 逐字「请输入正确的邮箱地址」**；页面就地展示同一文案，输入不清空、不整页刷新
- **证据**: 截图 + 响应体 + DOM 断言

### TC-A05 `#/login`、`#/register` 兼容入口自动转弹窗且 redirect 有效
- **Source**: docs/03 §5.1；ui/02 §2 末行
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 直接访问 `#/login?redirect=%2Fitem%2F{slug}` 与 `#/register`
- **预期**: 加载后当前页弹出对应弹窗（无独立登录路由页残留）；登录成功后回跳 redirect 目标
- **证据**: URL 与弹窗状态断言日志

### TC-A06 详情页报价：`free | points | free_tool` 三态展示
- **Source**: 02 契约 §5.1；docs/03 §5.1「登录后调用：优先免费额度」
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 选三个账号态：①有剩余免费额度 ②额度耗尽且余额≥单次价 ③`pointsPerCall=0` 免费工具
- **预期**: 运行卡计费提示（`invokeHint`）分别呈「免费额度剩余 n 次」/「本次 X 积分」/「免费」；按钮态与之一致
- **证据**: 三态截图

### TC-A07 免费额度优先扣减，用尽后转扣积分（UI 可观测）
- **Source**: 02 契约 §2.3 计费顺序；docs/03 §5.4 第 1 条
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 账号对目标智能体剩 1 次每日免费额度，积分余额 ≥ 2×pointsPerCall
  - **「剩 1 次」只能由行存在且 `used_count = total_count − 1` 判定**（QA-2 v4.6.3，采赵飞燕 §Q1c-18：新号首次报价前 `portal_free_quota` **无行**）⇒ **无行 = 尚未报价，既不读成「额度满」也不读成「已耗尽」**；此账号态不成立时记 BLOCKED 并新建/先报价后复跑，不得把 0 行当通过条件。「耗尽」只认 `used_count = total_count` 且行存在。
- **步骤**: 连续成功调用 2 次
- **预期**: 第 1 次后 `#/me` 积分**不变**、`#/me/records` 出现一条 `costQuota=1 / costPoints=0` 的额度消耗记录；第 2 次后积分减少 `pointsPerCall` 且 `#/me/points` 出现「调用扣减」流水；`#/me/records` 两条记录 costQuota/costPoints 分别 1/0 与 0/n
- **取证键更定（QA-2 v4.6，2027-01-02）**：**禁止再用「额度行 `used_count`+1」当判定点**。退款路径会**回退 `used_count`**，而 `refund_count` 只是次数计数器、不参与 `remaining`（有效式只有 `remaining = GREATEST(total_count − used_count, 0)`），且 `refund_count` 无上界约束（`refundQuota` 只守 `used_count > 0`）⇒ 这三列的任何组合都不构成「净占额」，**不得由 `used_count / refund_count / total_count` 推导成本数**。⇒ 一律走**流水侧**：`#/me/records` 的 `costQuota/costPoints` 逐条 + `#/me/points` 流水求和（两者是「发生了什么」的记录，不是「当前余量」的快照）；`#/me` 的配额展示行**只可作展示核对，不可作扣减判点**。
- **起账差口径（同批新增）**：若要在本例前后对比「真实触达了几次」，按 **`reached_upstream` 成立的行数**计，不按总行数、也不按 `status='1'` 行数计。现值（含反桩条款）：
  `duration_ms >= 1000 AND total_tokens > 0 AND total_tokens <> (char_length(result_content) DIV 2 + 32)`
  ⇒ 三条排除各有实证：纯行数会把 0 ms 桩行计入；`status='1'` 在桩下不可信；只看 `total_tokens>0` 会漏掉「缺 usage 时按 `len/2+32` 估算」这一路。**这是启发式，不是结构判据**——结构判据要等 `portal_invocation` 落 `channel` 列（DEF-OBS-01）。
- **执行前置（阻塞项，不是缺陷判点）**：本例是真调，依赖智能体在网关超时天花板内返回。**120 s 是配置天花板**（`portal.invoke.timeout=120` 活配置 + 种子行整 `120000ms` + 多条实测同值），且现库面唯一一条「走完上游并吐回 token」的健康样本只有 agent `20021`；`20003/20012` 系统性越界，`20006` 类 0–5 ms「成功」在反桩口径下不成立。⇒ 只跑**已逐 agent 确证能在 120 s 内返回**的靶；未确证前本例记 **BLOCKED（缺可用靶）**，**不打红**。
- **证据**: 两次调用前后 `#/me`、`#/me/points`、`#/me/records` 截图（`#/me` 只作展示核对，判点取 `#/me/records` + `#/me/points`）

### TC-A08 Markdown 结果黄金链路：invoke→SSE→渲染→结果页
- **Source**: 02 契约 §5.2/§5.5；docs/03 §5.1「结果页 Markdown 正常展示」
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 已登录、`outputFormat="0"` 在线智能体（桩返回固定 Markdown）
- **步骤**: 填必填字段提交 → 观察生成中态 → 完成后断言跳转 `#/result/{invocationId}`
- **预期**: 请求头含 `Authorization: Bearer`+`Accept: text/event-stream` 且**令牌不在 URL**；事件序 `meta→content→done`；页面先 `.gen-skeleton` 后正文渲染（标题/列表/表格/代码块白名单生效）；刷新结果页内容一致（§5.5 兜底查询）
- **证据**: HAR/网络日志（含 SSE 帧）、生成中与结果页截图、刷新后对比截图

### TC-A09 HTML 看板结果：沙箱渲染 + 高度自适应
- **Source**: 02 契约 §5.5；docs/03 §5.1「HTML 看板在沙箱内运行且高度自适应」；docs/05 §6
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 桩对 `outputFormat="1"` 智能体返回含样式的多屏高 HTML
- **预期**: 结果区为单 iframe，属性精确 `sandbox="allow-scripts"`（无 `allow-same-origin`）、`referrerpolicy="no-referrer"`；内容高度>视口时页面随握手高度自适应无内层双滚动条；`.sandbox-loading` 出现后消失
- **证据**: iframe 属性 DOM dump、高度握手前后截图

### TC-A10 SSE 断线后以查询接口兜底
- **Source**: 02 契约 §5.2「客户端断开服务端继续」、§5.5；docs/05 §6
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 发起调用后在 `content` 前断网 3s 恢复/或刷新页面进入 `#/result/{id}`
- **预期**: 重进后调 GET `/portal/tool/invocations/{id}`；终态成功则完整渲染，调用中则展示 `.gen-skeleton` 可继续等待/取消；无重复扣费（流水仍单条 invoke）
- **证据**: 网络日志 + `#/me/points` 截图

### TC-A11 失败退回闭环：error 事件→退款提示→双流水
- **Source**: 02 契约 §5.2 error/§2.3 第 4 条；ui/02 §1「X-调用失败」；docs/03 §5.4 第 3 条
- **Priority**: P0 ｜ **Type**: Web E2E ｜ **依赖**: 桩故障注入（无则标「阻塞待桩」）
- **步骤**: 触发桩返回模型报错
- **预期**: SSE `error` 事件 `msg=「模型调用失败，本次消耗已退回」`、`refunded=true`；结果页失败态 + `.refund-note` 绿色胶囊；`#/me/points` 出现「调用扣减」+「失败退回」两条且求和为 0；`#/me/records` 状态「失败」
- **证据**: 事件帧日志、失败态截图、积分明细截图
- **判点语义注记（QA-2 v4.6，PM 已收进台账）**：`refunded=true` 与 `.refund-note` 只证明**前端收到了退款信号**，**不证明额度真的退回该行**。退还定位是「当日 period 行 → 未命中回退 ALL 行」，而 `row == null` 时**静默跳过仍返回 true** ⇒ 额度是否退、退到哪一行须另取库面读数（对账一律用 `selectQuotaAuditRows()` 的按 `period` 匹配口径，或后台对账接口）。⇒ 本例的绿色胶囊**不得**被写成「额度已退还（已验）」；正确措辞是「退款提示已出、额度退还待对账」。挂 DEF-REF-01（语义收紧，非本例判红依据）。

### TC-A12 超时自动退：状态转「超时已退」
- **Source**: 02 契约 §5.3；docs/03 §5.4 限流与超时条
- **Priority**: P1 ｜ **Type**: Web E2E ｜ **依赖**: 测试环境将 `portal.invoke.timeout`（**毫秒**，v1.1 拍板：dev/test 运行时读 `sys_config` 可调小至如 5000）+ 桩延迟
- **预期**: 到点后 `error`（msg=「模型响应超时，本次消耗已退回」）或记录页刷新后状态「超时已退」+ 退回流水；`#/me/records` 无长期「调用中」悬挂（补偿 1 分钟内转终态）
- **证据**: 前后时间戳日志 + 记录页截图

### TC-A13 生成中取消：置失败并退回
- **Source**: 02 契约 §5.6；ui/02 §2 `#/result/:id`
- **Priority**: P1 ｜ **Type**: Web E2E ｜ **依赖**: 桩可控延迟（≥10s）
- **步骤**: 生成中点「取消」
- **预期**: 记录转 `2 失败`（`已取消调用`）、退回流水果然出现、`.refund-note` 展示；重复取消→ 500「当前状态不可取消」业务 toast
- **证据**: 操作时序截图 + 流水断言

### TC-A14 同 requestNo 刷新重试不重复扣费（成功重放）
- **Source**: 02 契约 §5.4 分支 1；docs/03 §5.4 幂等条
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 完成一次成功调用后，拦截重放同 requestNo 的 invoke（或用「重试」入口实现同值重试；若前端无法构造，走地址栏重进 + 观察）
- **预期**: 重放 SSE 至 `done.replayed=true`；积分不再扣减、无第二条 invoke 流水；结果一致
- **证据**: done 帧日志 + 流水计数

### TC-A15 个人中心三页账目一致
- **Source**: 02 契约 §4.4–§4.8；docs/03 §5.1「积分明细与调用记录中可见」
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 已完成 A07/A08/A11 的账号
- **预期**: `#/me` 的 points = `#/me/points` 流水带符号求和；`#/me/records` 行数=调用次数、状态/耗时/退回标记逐条可见；`#/me/points`、`#/me/records` 为 `#/me` 子路由且未登录访问弹登录
- **证据**: 三页截图 + 求和断言脚本输出

### TC-A16 全局搜索五类命中与分组上限
- **Source**: 02 契约 §3.15；docs/03 §5.1「同时命中五类」
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 搜索能命中多类的关键词（如「关税」）
- **预期**: 五分组渲染；各组条数 ≤ 上限（10/6/8/6/6）而组头计数展示全量 `total`；「查看全部」跳对应列表页带词；命令面板 Ctrl+K 同口径
- **证据**: 搜索页截图（组头计数 vs 渲染数）

### TC-A17 站点访问计数与新窗口外链
- **Source**: 02 契约 §3.3/§3.4；ui/02 §2 `#/navs`
- **Priority**: P2 ｜ **Type**: Web E2E
- **步骤**: 点击资源导航卡片 → 新窗口打开 siteUrl；回原页刷新
- **预期**: 触发 POST visit（失败不阻断跳转）；visitCount 允许延迟最终一致；链接 `rel="noopener noreferrer"`
- **证据**: 网络日志 + DOM rel 断言

### TC-A18 资讯/课程展示口径与免责
- **Source**: docs/03 §5.1；02 契约 §3.7/§3.9
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 资讯详情含来源/发布日期/快照日期/标签；免责声明为前端固定文案；课程详情有简介+有序大纲；无报名/播放/评论入口
- **证据**: 详情页截图

### TC-A19 修改昵称与登出
- **Source**: 02 契约 §4.3/§4.5
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: `#/me` 昵称可改（1–20 字符校验就地提示）；登出后回到游客态，`Authorization` 失效再访问 `#/me` 弹登录
- **证据**: 截图

### TC-A20 协议/隐私/帮助文案新口径
- **Source**: docs/03 §5.1 末条；02 契约 §3.16
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 弹窗内二级弹窗打开三个文档；内容无「两项服务」「旧双轨」表述；关闭后回到登录弹窗
- **证据**: 文本断言（正则查旧词）

---

## B 域｜越权与令牌隔离

### TC-B01 访问他人结果页 → 403 失败态不白屏
- **Source**: 02 契约 §5.5/§1.3「无权查看该结果」；docs/03 §5.4；ui/02 §2【已采纳项】
- **Priority**: P0 ｜ **Type**: Web E2E
- **前置**: 账号 X 生成调用 id=N；以账号 Y 登录
- **步骤**: Y 直接访问 `#/result/N`
- **预期**: 展示失败态 `.fail-state` +「无权查看该结果」；无结果正文任何字节渲染；无白屏/console 未捕获异常
- **证据**: 截图 + 响应断言（403）

### TC-B02 未登录访问结果页/个人中心 → 当前页弹登录 + redirect
- **Source**: ui/02 §2 `#/result/:id`、`#/me`；02 契约 §1.3
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 游客直接访问 `#/result/{存在的id}` 与 `#/me`、`#/me/points`、`#/me/records`
- **预期**: 不跳独立登录页；弹窗登录后回跳原目标
- **证据**: 截图序列

### TC-B03 他人调用记录详情/取消 → 403
- **Source**: 02 契约 §4.7（仅本人）/§5.5/§5.6
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: Y 对 X 的 invocationId 直接发起 GET 结果与 POST cancel（DevTools/拦截改请求）
- **预期**: 均 403；cancel 后 X 记录状态不变
- **证据**: 请求/响应日志

### TC-B04 门户令牌调用后台接口 → 401/403
- **Source**: 02 契约 §1.2；docs/03 §5.4「门户与后台登录令牌隔离」
- **Priority**: P0 ｜ **Type**: Mixed
- **步骤**: 取门户登录态令牌，从浏览器 fetch 调 `GET /portal/admin/agent/list`、`/system/user/list`、`/monitor/**` 各一条
- **预期**: 一律 401/403（R.code）；前端不因此把门户会话踢出（后台接口失败不回登门户态）
- **证据**: 响应码日志

### TC-B05 后台令牌调门户工具接口 → 401/403
- **Source**: 02 契约 §1.2 反向锚定
- **Priority**: P0 ｜ **Type**: Mixed ｜ **v1.1 拍板**：接口层断言归赵飞燕 WP-11a API 脚本；E2E 层待黄飞鸿 admin-web 登录页落地后补 UI 证据（不阻塞第一批）
- **步骤**: 以 admin-web 会话令牌请求 `POST /portal/tool/invoke` 与 `GET /auth/portal/me`
- **预期**: 401/403；无扣费记录产生
- **证据**: 响应日志 + 门户侧流水计数

### TC-B06 令牌过期/撤销 → 401 固定文案 + 弹窗回跳
- **Source**: 02 契约 §1.3 401 行；ui/02 §1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 模拟过期令牌（logout 后复用或后台禁用）访问 `#/me` 并提交调用
- **预期**: toast/提示「登录状态已过期，请重新登录」；当前页弹登录并记录 redirect；重新登录回跳
- **证据**: 截图序列

### TC-B07 公开接口带无效/后台令牌不报错
- **Source**: 02 契约 §1.2（携带无效/后台令牌按游客处理，不得报 401）
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 拦截首页/搜索请求注入伪造 Bearer 后刷新
- **预期**: 公开页正常渲染（游客版），资讯面板为 featured；无错误 toast
- **证据**: 网络日志 + 截图

### TC-B08 clientid 与令牌不匹配按未登录处理
- **Source**: 02 契约 §1.2（基线全局校验口径）
- **Priority**: P2 ｜ **Type**: Mixed
- **预期**: 改 clientid 头后门户令牌访问 `/auth/portal/me` → 401
- **证据**: 响应日志

### TC-B09 后台账号走门户登录入口 → 统一「邮箱或密码错误」
- **Source**: 02 契约 §4.2（不暴露账号存在性）
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 在门户弹窗用后台账号（如 admin）+正确密码登录
- **预期**: 500 文案精确「邮箱或密码错误」，无「账号存在/禁用」差异信息泄漏
- **证据**: 响应体日志

### TC-B10 不存在资源 → 601 固定文案族
- **Source**: 02 契约 §1.3；ui/02 §2
- **步骤/预期**: 访问不存在/下架智能体 `#/item/{bad}`→「该工具已下架或不存在」+返回 AI 工具；`#/content/{bad}`→「该资讯已下架或不存在」；`#/course/{bad}`→「该课程已下线或不存在」；`#/tool/{bad}`→「该工具不存在」；`#/navs?cat={停用}`→「该场景分类暂未开放」
- **证据**: 五页失败态截图 + 后端 msg 精确匹配断言

### TC-B11 草稿/下架智能体不可达
- **Source**: 02 契约 §5.2 前置②；docs/03 §5.2「三态发布」
- **Priority**: P1 ｜ **Type**: Web E2E
- **前置**: 种子含 1 草稿 1 下架智能体
- **预期**: 列表不可见；直连其 slug → 601 失败态；invoke → 601 不开 SSE、无扣费
- **证据**: 响应日志

---

## C 域｜沙箱与渲染安全

### TC-C01 沙箱 iframe 属性精确断言
- **Source**: docs/05 §6 HTML 结果行；docs/03 §5.4「无同源权限」
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 渲染含恶意样本的 HTML 结果（见 C02 前置桩样本）
- **预期**: DOM 断言 `sandbox` 值恰为 `allow-scripts`（不含 `allow-same-origin`/`allow-top-navigation`/`allow-forms`/`allow-popups` 之外多余值）、`referrerpolicy="no-referrer"`、srcdoc 内联
- **证据**: 属性 dump

### TC-C02 沙箱内读取门户 Cookie/令牌失败
- **Source**: docs/05 §6；docs/03 §5.4
- **Priority**: P0 ｜ **Type**: Web E2E ｜ **依赖**: 桩支持返回定制恶意样本（建议安全样本开关，见未决项 3）
- **步骤**: 样本内执行 `document.cookie` 读取、`fetch({credentials:'include'})` 门户接口、`parent.document` 访问
- **预期**: cookie 为空/SecurityError；跨源 fetch 被 CORS/不透明响应拦截且门户不回显令牌；`parent.document` 抛 SecurityError；父页面功能不受影响（握手仍正常或有降级）
- **证据**: iframe console 错误快照 + 网络日志

### TC-C03 srcdoc CSP 元指令断言
- **Source**: docs/05 §6
- **Priority**: P1 ｜ **Type**: Web E2E
- **预期**: srcdoc 文档头 CSP：`default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:`；内联脚本可运行、`<img src="https://…">` 远程图被拦（onerror/请求被拒）、外链 `<script src>` 被拦
- **证据**: 头部 dump + 被拦资源请求日志

### TC-C04 postMessage 伪造消息被忽略
- **Source**: docs/05 §6 沙箱握手；02 契约 §5.5
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 恶意样本以任意 `token`、`source:'evil'` 向 parent 发送 `{type:'ready', height: 99999}`；再发合法 `{source:'ez'}` 但 token 不匹配
- **预期**: 父页面高度不变化、无脚本注入行为；仅接受匹配一次性 TOKEN 的消息
- **证据**: 高度前后断言 + 消息监听日志

### TC-C05 沙箱异常降级 `.sandbox-fallback`
- **Source**: docs/05 §6 渲染降级；ui/02 §1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 样本在 load 即抛错且不上报 ready / 或上报 `{type:'error'}`
- **预期**: 出现 `.sandbox-fallback`：提示 +「查看源码」+「重新生成」按钮可用；不静默白屏
- **证据**: 截图 + 按钮功能断言

### TC-C06 Markdown 渲染 XSS 转义
- **Source**: docs/05 §6 Markdown 行「原始 HTML 一律转义」；ui/03 白名单
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 让桩/资讯正文输出含 `<script>alert(1)</script>`、`<img onerror=...>`、`[x](javascript:alert(1))` 的 Markdown
- **预期**: 无脚本执行（page.on('dialog') 零触发、注入的全局标记不存在）；script 标签被转义为文本；危险属性不透传；链接 javascript: scheme 被移除或置空
- **证据**: dialog 事件监听日志 + 渲染 DOM diff

### TC-C07 结果正文链接 scheme 白名单
- **Source**: docs/05 §6 外链行
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 正文含 `http(s)` / `javascript:` / `data:` / `weixin:` 四类链接
- **预期**: 仅 http(s) 可点且带 `rel="noopener noreferrer nofollow"`；其余渲染为纯文本或禁点
- **证据**: DOM 断言表

### TC-C08 图片来源约束
- **Source**: docs/05 §6 图片行（结果内图片仅 https 白名单域名；CSP img-src data:）
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: Markdown 结果内 http/非白名单 https 图被拦且不报错破版（alt 兜底）
- **证据**: 请求日志 + 截图

### TC-C09 令牌绝不进 URL
- **Source**: 02 契约 §5.2 鉴权说明
- **Priority**: P0 ｜ **Type**: Web E2E
- **步骤**: 全链路跑 A08/A12，导出 HAR
- **预期**: 任何请求 URL/查询串不含 `access_token`/`Bearer` 片段；SSE 走 fetch+ReadableStream 非 EventSource；localStorage 键名可见但值不打印入日志文件
- **证据**: HAR grep 结果（脱敏）

### TC-C10 密钥零暴露抽查
- **Source**: docs/05 §9 第 1/3 条；docs/03 §5.4 密钥条
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 后台模型管理/供应商页列表+详情、门户全部接口响应 grep `sk-`/api_key 明文特征（测试期用哨兵值假 Key）
- **预期**: 出参仅掩码或「待配置」；页面无明文
- **证据**: 响应 grep 摘要

### TC-C11 表单输入服务端二次校验（UI 呈现）
- **Source**: docs/05 §6 输入行；02 契约 §5.2 前置③
- **步骤**: number 越界 / text 超长（>maxValue 或 maxInputLength）/ select 非法值 / 必填缺失
- **预期**: 500 固定文案族（「{字段名}超出长度上限 {max}」等）字段级展示、草稿不丢
- **证据**: 各字段错误态截图

### TC-C12 资讯正文 HTML 标签白名单过滤
- **Source**: 02 契约 §3.7（content 含 HTML 标签走白名单）
- **Priority**: P1 ｜ **Type**: Web E2E
- **预期**: 后台发布含 `<iframe>`/`<object>`/事件属性的文章，前台详情不渲染这些标签且不执行
- **证据**: DOM 断言

### TC-C13 限流触发文案
- **Source**: 02 契约 §1.3 限流行；docs/03 §5.4 限流条；**v1.1 拍板**：`05` §10 固定值（单用户 20 次/分、全局 100 次/分、注册 5 次/小时/IP），不加运行时开关——用例直接**发满 21 次**触发
- **Priority**: P2 ｜ **Type**: Web E2E
- **步骤**: 前端连续快速点击/脚本重放触发 `portal.rate.user.perMinute`（第 21 次应拒）
- **预期**: toast「操作过于频繁，请稍后再试」；按钮不卡死；被拒请求不产生扣费流水
- **证据**: toast 截图 + 21 次请求/响应计数日志

### TC-C14 登录失败锁定
- **Source**: 02 契约 §1.3 登录失败行、§4.2
- **Priority**: P2 ｜ **Type**: Web E2E
- **步骤**: 同账号错误密码连续 5 次
- **预期**: 提示「登录失败次数过多，请 {n} 分钟后重试」；锁定期间正确密码也被拒
- **证据**: 第 5/6 次响应截图

---

## D 域｜视觉回归与响应式（自动化布局断言；还原度走查复用貂蝉 WP-10b）

### TC-D01 三主断点全路由无横向溢出
- **Source**: docs/03 §5.3 第 1 条；ui/04 G1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 1440/1920/390 × 前台 12 路由，断言 `document.scrollingElement.scrollWidth <= clientWidth`
- **证据**: 溢出数值表（路由×断点）

### TC-D02 断点收纳规则：≤1320 顶栏收紧 / ≤1180 卡片降级 / ≤980 单栏堆叠+抽屉
- **Source**: ui/01 §6 断点行
- **Priority**: P1 ｜ **Type**: Web E2E
- **预期**: 1320：顶栏胶囊 padding 收紧（计算样式断言）；1180：卡片列数下降一档；980：两栏→单栏、Hero 上下堆叠、顶栏搜索/账号收纳进右侧抽屉、出现底部 Tab 五项
- **证据**: 各断点截图 + 关键元素可见性断言

### TC-D03 ≤640/≤560 移动细节
- **Source**: ui/01 §6；ui/02 §2.1 形态行；ui/04 G8
- **Priority**: P1 ｜ **Type**: Web E2E
- **预期**: 640：列表单列、频道切换横向滚动、容器边距 32px（`calc(100% - 32px)`）；560：登录弹窗变底部抽屉（圆角 24 24 0 0、max-height 92vh）
- **证据**: 计算样式 dump + 截图

### TC-D04 弹窗三关闭 + 焦点管理（移动抽屉）
- **Source**: docs/03 §5.3 第 4 条；ui/01 §6 焦点行；ui/02 §1
- **Priority**: P1 ｜ **Type**: Web E2E
- **步骤**: 登录弹窗、980 抽屉、二级协议弹窗分别用关闭钮/遮罩/Esc 关闭；Tab 循环检查焦点不逃出 dialog
- **证据**: 键盘事件序列记录 + aria 属性断言（`role=dialog aria-modal`）

### TC-D05 后台壳层 ≤980 折叠
- **Source**: ui/01 §7 `--adm-side-collapse`
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 侧栏折叠为顶部横向滚动、隐藏分组标题与底部区、顶栏高 66→56（`--adm-topbar-h-sm`）
- **证据**: 980/981 两档截图对比

### TC-D06 宽屏内容上限 1600 居中
- **Source**: docs/03 §5.3「宽屏内容区最大 1600px」
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 1920 下主容器 ≤1600（1440 下 `min(1600, 100%-64)`）、两侧留白对称
- **证据**: 容器宽度数值

### TC-D07 Token 一致性抽样
- **Source**: ui/01 §1/§3/§4；ui/04 G3
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 品牌蓝/8 套分类色/频道色（`--channel-*`）/类型色（`--type-*`）在代表元素计算样式与 tokens.css 值一致，无自创色
- **证据**: getComputedStyle 对照表

### TC-D08 顶栏行为细节
- **Source**: docs/03 §5.1 顶栏条；ui/04 G7
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 栏高 72px；未滚动仅发丝线、滚动 >6px 出现投影 class `.scrolled`；无通栏公告条；五胶囊高亮归属正确（路由→导航映射逐路由）
- **证据**: 滚动前后截图 + 高亮断言表

### TC-D09 prefers-reduced-motion 降级
- **Source**: ui/01 §6 动效行
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 模拟 reduced-motion 后骨架/Toast/弹窗动画时长≈0
- **证据**: 计算样式 animation-duration

### TC-D10 命令面板键盘操作
- **Source**: docs/03 §5.1 搜索条；ui/02 §2 search 行
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: Ctrl+K 呼出；↑↓ 选择、Enter 跳转；Esc 关闭
- **证据**: 键盘序列录制

### TC-D11 无障碍基线抽查
- **Source**: ui/01 §6 焦点行；ui/04 G9；(accessibility-audit 口径)
- **Priority**: P2 ｜ **Type**: Web E2E
- **预期**: 交互元素 `:focus-visible` 可见（2px 品牌蓝描边）；开关有 `aria-pressed`+`aria-label`；表单 label 关联；axe-core 扫描首页/详情/弹窗 0 critical
- **证据**: axe 报告 JSON

### TC-D12 后台表格容器内滚动
- **Source**: ui/02 §3 列表横向溢出行；ui/04 §3
- **Priority**: P2 ｜ **Type**: Web E2E
- **步骤**: 390 宽打开后台列数最多的页（用户管理 12 列/AI 工具 11 列）
- **预期**: 页面级无横向滚动、表格容器内滚动、操作列可用
- **证据**: 溢出断言数值

### TC-D13 视觉基线快照流程（v1.1 已拍板）
- **Source**: 派单④ + PM 拍板 #4
- **预期**: Playwright `toHaveScreenshot` 基线**默认不入 Git**（体积与跨机字体噪声）；产物落本机 `code/qa/e2e/artifacts/`（已 .gitignore）；关键基线/缺陷截图放**群共享目录**并在验收报告给路径；如需版本化仅提交「390 宽首页」一张冒烟基线
- **证据**: 群共享目录截图路径 + diff 报告

### TC-D14 390px 黄金链路可操作性
- **Priority**: P1 ｜ **Type**: Web E2E
- **Source**: docs/03 §5.3 + A 域复合
- **预期**: 移动宽度下完成 A02/A08 全链（弹窗底部抽屉可输入、SSE 渲染不破版）
- **证据**: 全流程截图带时间戳

---

## E 域｜状态覆盖（ui/02 全表逐格 → 用例化）

### TC-E01 列表/详情骨架态（L）
- **Source**: ui/02 §1 L-骨架；【已采纳】区块级
- **步骤**: `page.route` 延迟公开接口 3s，访问首页/导航/智能体/资讯/课程/工具箱
- **预期**: 骨架块 `.skeleton`（首页 Hero 资讯面板+三区块皆有）→ 数据到达替换；无布局跳动>50px（CLS 观测）
- **证据**: 延迟窗口截图 + 选择器断言

### TC-E02 空态与清空筛选（E）
- **Source**: ui/02 §1 E / §2 各行
- **步骤**: 各列表搜索必然 0 结果词；`#/navs`、`#/items`、工具箱、资讯、课程逐一
- **预期**: `.empty-state` 图标+标题+说明+「清空筛选/一级入口」按钮有效；首页资讯面板空数据时隐藏「全部 0 条」入口
- **证据**: 每页空态截图

### TC-E03 接口失败区块级重试（X）
- **Source**: ui/02 §2【已采纳：前台区块级加载骨架与接口失败重试】
- **步骤**: 拦截 `/portal/public/home` 返 500/断网
- **预期**: 失败区块显示重试按钮，其余区块不受累；点击重试恢复
- **证据**: 失败/恢复截图对

### TC-E04 生成中态与取消（L→X 过渡）
- **Source**: ui/02 §2 `#/result/:id`；§1
- **预期**: 提交后 `.gen-skeleton` 5 行；期间按钮 loading 禁重复提交（双击无效、requestNo 不新增）；取消按钮可达
- **证据**: 双击时序日志 + 网络计数

### TC-E05 HTML 看板加载态
- **Source**: ui/02 §2 `.sandbox-loading`
- **预期**: 沙箱渲染前 `.sandbox-loading`+`.spinner`，完成后消失
- **证据**: 状态切换录屏帧

### TC-E06 六类 601 失败态文案族
- **Source**: ui/02 §1 X-失败态；02 契约 §1.3
- **预期**: 见 TC-B10 五种 + 结果不存在；每态含图标+标题+说明+主/次按钮（如「浏览全部导航站点」+「返回首页」）
- **证据**: 汇总截图册

### TC-E07 调用失败 + 退款胶囊（X-调用失败）
- **Source**: ui/02 §1；同 A11 交叉验证（此处只断言视觉 `.refund-note` 胶囊样式与文案）
- **证据**: 样式 dump

### TC-E08 积分不足态（P）
- **Source**: ui/02 §1 P-积分不足；02 契约 §5.1
- **步骤**: 余额 < 单次价账号进详情
- **预期**: 「开始使用」disabled；就地差额提示与 `shortagePoints` 一致；后台调账后刷新即可点击
- **证据**: 前后截图

### TC-E09 会话过期中断进行中的填单
- **Source**: ui/02 §1 P + A02 反向
- **步骤**: 填表后使令牌失效，再点提交
- **预期**: 弹登录不清空已填；登录后重试成功且不产生两条记录
- **证据**: 截图对 + 记录计数

### TC-E10 离线提示与恢复
- **Source**: ui/02 §1 全局 Toast + 派单⑤「离线」
- **步骤**: CDP 置 offline → 触发接口 → 恢复
- **预期**: 网络错误 toast（后端 msg 优先口径下无 msg 时状态码兜底文案）；恢复后重试成功；SSE 中断按 A10 兜底
- **证据**: offline 窗口日志

### TC-E11 个人中心三子页空态（新用户）
- **Source**: ui/02 §2 `#/me/points`、`#/me/records`
- **预期**: 新注册无流水/记录时行内空态+说明，无 JS 错误
- **证据**: 截图

### TC-E12 搜索单组 failed 隔离
- **Source**: 02 契约 §3.15 失败隔离；ui/02 §2 search
- **步骤**: 拦截使 `articles` 组接口失败（若为单接口五组，用后端桩/延迟制造）
- **预期**: 该组渲染失败提示、其余四组正常、整体不报错
- **证据**: 截图 + 响应体

### TC-E13 命令面板空结果快捷入口
- **Source**: ui/02 §2 `.search-empty`
- **预期**: 四快捷入口（资源导航/AI 工具/资讯/公开课程）可点且路由正确
- **证据**: 截图 + 点击路由断言

### TC-E14 表单校验错误就地提示不丢内容
- **Source**: ui/02 §1 X + §2.1 校验错误行；docs/03 §5.3 第 4 条
- **步骤**: 登录/注册/工具表单分别构造非法值
- **预期**: `.input.error` 红描边+环、字段级文案（密码规则/邮箱格式/必填）；提交失败后所有字段保留
- **证据**: 校验态截图

### TC-E15 后台状态引擎抽样（L/E/X/P）
- **Source**: ui/02 §3（12 行）
- **Priority**: P2 ｜ **Type**: Web E2E（admin-web 落地后）
- **步骤**: 任一列表页验证：表格 6–8 行骨架、空态+清空筛选、危险操作确认弹窗 `.btn-danger`、表单校验拦截、401→跳登录、门户令牌注入→403 无权限页不白屏
- **证据**: 每态截图（后台抽 3 页即可，全量归赵飞燕接口层+貂蝉走查）

### TC-E16 长结果截断渲染
- **Source**: 02 契约 §5.2 done 注（maxResultLength 服务端截断）
- **Priority**: P2
- **步骤**: 桩返回超限正文
- **预期**: 页面渲染截断后内容不破版、无「渲染中」残留；重复拉取一致
- **证据**: 字符数断言 + 截图

### TC-E17 多余 key 忽略与 options 精确匹配
- **Source**: 02 契约 §5.2 前置③
- **Priority**: P2
- **步骤**: 拦截 invoke 请求体注入未定义字段 / select 非选项值
- **预期**: 未定义字段静默忽略仍成功；非法 select 值 500 字段级文案
- **证据**: 请求/响应日志

### TC-E18 后台模型密钥配置指示（apiKeyConfigured）
- **Source**: `03-api-admin` **v1.1**（PM 裁定③取 A，随 develop=`8c2ce1f` 入库）；`docs/07` V3.26
- **Priority**: P1
- **前置**: 后台账号登录（凭据仅 `.env.local`）；`chat_model.api_key` 已由虚竹写入 id `2100000000000000110`
- **步骤**: 打开 `/system/model/list`，逐行比对 `apiKeyConfigured` 与「已配置/待配置」胶囊；抓取原始响应体
- **预期**: ① 响应体**不含** `apiKey` 字段、不含掩码串（掩码也不返回）；② `apiKeyConfigured=true` 行显示「已配置」且不显示「待配置」，`false` 行反之；③ 前端不再用 `apiKey` 空值推断（`ModelsView.vue:45` 回落分支须由黄飞鸿删除，未删则本条判缺陷）
- **证据**: `tests/admin/e18-apikey-indicator.spec.ts` + 原始响应体片段（脱敏）
- **状态**: 已落 spec，**待后端**（基线 `8c2ce1f` 实测 Java 侧无 `apiKeyConfigured`，用例按 skip 记账不判失败）

### TC-E19 模型详情接口不回显 apiKey（DEF-MDL-01 安全回归）
- Source: 03-api-admin v1.1「一律不回显、掩码也不返回」；QA-1 首轮 DEF-MDL-01（详情 PRESENT len=117 masked=false）；修复笔 develop=454fc15
- Priority: P1 
- 步骤: 登录后台 → models 列表页 → 点任一行「编辑」→ 捕获单模型详情接口的原始响应体
- 预期: 响应体 apiKey ABSENT、无 **** 掩码串；弹窗密钥状态只由 apiKeyConfigured 表达（已配置（不回显）/待配置/— 三态之一）
- 证据: tests/admin/e19-model-detail-key.spec.ts；销项判据＝实测响应体 ABSENT，不看注解（PM V3.31 定版）
- 前置: 183:6039 须按含 454fc15 的 SHA 重建；旧包上本条记 BLOCKED（部署缺口）不记缺陷

### TC-E20 首页资讯面板与公告胶囊口径（v1.1.4 断言位启用）
- Source: 叶问 8f24c41 HomeView 落地 + 契约 v1.1.4 结构键（.announce-pill / .news-panel / .panel-zero）
- Priority: P1 ｜ Type: Web E2E
- 步骤: 打开 /#/ → 读首页聚合渲染结果
- 预期: 资讯有数据时不出现 .panel-zero；聚合失败必须显性出 .fail-state（不得静默空壳）；公告 enabled=false 时整条胶囊不渲染（不得出现空壳胶囊）
- 证据: tests/e-states/e20-home-states.spec.ts（含 dev-server 源码自检，前端未同步时记 BLOCKED 不记 FAIL）

## G 断言口径修正（PM V3.27 冲突 A，2027-01-02）

门户接口无「HTTP 400」口径：`02-api-portal` §1.1 统一 `R<T>`，参数校验失败仍是 **HTTP 200 + 业务 code + 固定文案**。
本文与全部 E2E/API 断言**禁止用 HTTP 状态码判定门户业务错误**，一律断 `code` + `msg`。
D-2 三条分开计数：`email不能为空` / `请输入正确的邮箱地址` / `该邮箱已注册，请直接登录`。
本域自检结论：`code/qa/e2e/**` 原有断言不含门户 HTTP 状态码断言（唯一状态码断言是 `a11-a15-settle.spec.ts:72` 的业务 `code=500`），修正零改动。

---

## F 追溯矩阵（域 → 依据 → 优先级摘要）

| 域 | 用例数 | P0 | 主要依据 | 执行窗口 |
|---|---|---|---|---|
| A 黄金链路 | 20 | 8 | docs/03 §5.1/§5.4、02 契约 §2.3/§4/§5/§6 | M2 骨架闭环合入后 |
| B 越权隔离 | 11 | 5 | 02 契约 §1.2/§1.3/§4.2/§5.5/§5.6、docs/03 §5.4 | M2（依赖双端令牌） |
| C 沙箱安全 | 14 | 6 | docs/05 §6/§9、docs/03 §5.4 | **C01–C09 已 spec 并真跑全绿（`ed8955b`，见 RUNLOG-20270102-R2 §1）**；C10–C14 待后台/限流窗口 |
| D 视觉响应式 | 14 | 0 | docs/ui/01 §6·§7、02 §2、03 §5.3、04 | 手工走查为主（貂蝉 WP-10b），QA 侧仅 E20c/IT05 计算样式自动化 |
| E 状态覆盖 | 20 | 0 | docs/ui/02 全表、02 契约 §1.3/§3.15、03 契约 v1.1 | **E02/E02b/E03a/E03b/E12/E13/E13b/E20/E20b/E20c 共 10 例已 spec 并全绿** |
| I `#/items` 首轮 | 6 | 0 | 契约 v1.1.7 §2.6、`client.css:955/1044/1072`、`docs/02:112` | 已 spec（IT01–IT05b）**整体延后**：叶问 seq=193 §四.4，等 v1.1.10 重写 §2.6 并重钉靶，闸门 `QA_ITEMS_READY` |
| 合计 | 85 | 19 | — | — |

与 `docs/03` §5.4 非功能条的 UI 侧对应：真实调用链=A08/A09；幂等=A14/A04(双扣)；并发无超扣属 WP-11a 接口层，UI 侧仅防重复提交（E04）；失败三类退回=A11/A12/A13；账本一致=A15；沙箱=C01–C05；密钥=C10；限流超时=C13/A12；令牌隔离=B04–B08；只读 P95 见未决项 6。

## 执行优先级与唤醒计划（v1.1 更新）

1. **第一批（M2 骨架闭环合入即跑）= A01–A15**：脚本已落 `code/qa/e2e/tests/a-golden/`（15 tests，`npx playwright test --list` 验证通过；`--grep @P0` 取核心）。B01–B05、C01–C04、C09 紧随第二批。
2. **第二批**: B 域其余 + C 域其余 + E01–E14。
3. **第三批**: D 域全部（含快照基线建立）+ C10–C14 + E15–E17。
4. 阻塞>15 分钟、桩缺故障注入能力、环境不可用 → 按熔断口径上报独孤求败。

## 未决项（v1.1：PR #9 后 6 项已拍板 4 项闭环）

1. ~~工具选型待确认~~ → **已定** Playwright + channel msedge（回退 chrome），脚手架已落（README）。
2. ~~timeout/rate 参数口径~~ → **已定**：`portal.invoke.timeout` 毫秒、dev 可调小（如 5000）；限流固定值发满 21 次触发（见 A12/C13）。
3. **桩样本开关名**（半开）：可控延迟/恶意样本开关由虚竹 WP-06 定稿，回报后我在 `fixtures` 与 `.env.example` 的 `QA_STUB_*` 变量对齐（A11–A13、C02–C06 执行前置）。
4. ~~D13 基线入库策略~~ → **已定**：默认不入 Git，产物本机 `artifacts/`，关键截图放群共享目录并在验收报告给路径。
5. ~~B05 归属~~ → **已定**：接口层归赵飞燕；E2E 层待 admin-web 登录落地补 UI 证据。
6. ~~P95 归属~~ → **已定**：归赵飞燕接口层基准；我的浏览器计时仅参考、不算验收证据。
7. 本清单 v1.1 执行期继续演进；缺陷仅回报群内并附证据，不改契约与他人的代码。
