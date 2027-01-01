# WP-11a 功能与接口用例集（A：接口/契约/后端行为）

> 任务单：WP-11a（派单人 独孤求败，2027-01-01）｜执行人：赵飞燕（QA-1，192.168.31.183）｜分支：`feature/WP-11a-api-tests`，基线 `origin/develop` = `4fe4919`（契约冻结点）
> **基线口径更新（PM，`docs/07` V3.26/V3.32）**：上文 `4fe4919` / 下文 `3bccb28` 均为**当时推送的历史锚点，保留不改**；此后**被测基线一律按滚动口径**——QA 开工时 `git fetch github develop` 取当时 HEAD 并写进报告首部，跑的过程中不追新号。入库主判据是 `git ls-remote --heads github develop`（匿名 REST 403 属限流、非未入库）。用例断言以 develop 上的契约文件为准；契约已升版：`01-db-schema.md` **v1.1**（增 E6 `sys_config` 复合唯一键）、`03-api-admin.md` **v1.1**（模型出参 `apiKeyConfigured`、`apiKey` 一律不回显含掩码）。门户接口**无 HTTP 400 口径**（统一 `R<T>`，按业务 `code` + `msg` 逐字断言，见 V3.27 冲突 A）。
> 依据（SSOT）：`docs/contracts/02-api-portal.md` v1.0、`docs/contracts/03-api-admin.md` v1.0（§6/§7/§9/§10/§12）、`docs/03` §5.1/§5.2/§5.4、`docs/05` §7、`docs/06` §4.3–§4.6、`docs/ui/02` 状态枚举
> 自动化：`code/qa/api/`（Node 18+ 原生 fetch）。「自动化」列给出套件归属；FAIL=缺陷候选，BLOCKED=接口未实现待回归。
> 格式：按 test-case-template 模板字段压缩为表格式，字段完备（来源/优先级/前置/步骤/期望/证据/风险）；证据统一为「响应 JSON 摘录 + HTTP 码 + 断言输出」，报告脱敏，任何用例不得把口令/Key 写入消息、仓库或报告。

## 0. 公共前置

- 后端：`http://192.168.31.183:6039`（连 114 MySQL `waimao789` / Redis，凭据走 183 仓库外 `.env.local`）。
- 探活口径：`GET /auth/code`（200 且 `captchaEnabled=false`）；**无 `/captchaImage`**；`/actuator/health` 被拦截不可用。
- 数据：WP-01 种子已导入（8 分类/44 站点/26 智能体【24 在线】/12 资讯/6 课程/128 工具箱/3 供应商/8 模型/4 MCP/5 演示账号）。
- 账号：`qa1_` 前缀自建；预置门户主账号与后台账号仅经环境变量注入。
- 除 SSE 外断言以 `R.code` 为准（HTTP 多为 200）；鉴权拒绝接受 HTTP 401 或 `R.code=401` 两种形态并在首轮记录实际口径；未实现路由（HTTP 200 + `code:404 请求地址不存在`）记 BLOCKED 不算缺陷。

## 1. ENV — 环境基线（可立即执行）

| ID | P | 来源 | 步骤 | 期望（可观测） | 自动化 | 状态 |
|---|---|---|---|---|---|---|
| ENV-01 | P0 | 派单口径/WP-00c | GET /auth/code | 200 且 data.captchaEnabled=false | 00-baseline | ✅已执行通过 |
| ENV-02 | P0 | contracts/02 §1.2 | GET /auth/tenant/list | code=200，voList[0].tenantId=000000（Redis 限流链路通） | 00-baseline | ✅已执行通过 |
| ENV-03 | P1 | WP-00c 清单⑥ | GET /captchaImage | 不得返回验证码结构（404/401 均符合「不存在」） | 00-baseline | ✅已执行通过 |
| ENV-04 | P1 | WP-00c 清单④ | GET /actuator/health | HTTP 401 拦截（固化「不可用作健康检查」） | 00-baseline | ✅已执行通过 |
| ENV-05 | P2 | contracts/02 §1.1 | 抽查公开接口 | R 形状含 code/msg/data | 00-baseline | ✅已执行通过 |

## 2. AUTH — 注册 / 登录 / 令牌隔离（contracts/02 §1.2/§1.3/§4）

| ID | P | 来源 | 前置 | 步骤 | 期望（可观测） | 自动化 | 状态 |
|---|---|---|---|---|---|---|---|
| AUTH-01 | P0 | §4.1·docs/03 §5.1 | — | 1) POST /auth/portal/register 2) GET me 3) GET me/ledger | 200；access_token/email/nickname=邮箱前缀/points/giftPoints；register_gift 流水恰 1 条且 invocationId=null | 10-auth | 待 WP-04 |
| AUTH-02 | P0 | §1.3/§4.1 | AUTH-01 邮箱 | 大写变体重注册 | 500 `该邮箱已注册，请直接登录`（大小写不敏感） | 10-auth | 待 WP-04 |
| AUTH-03 | P1 | §1.3/§4.1 | — | register email=not-an-email | 500 `请输入正确的邮箱地址` | 10-auth | 待 WP-04 |
| AUTH-04 | P0 | §4.1 校验 | — | 密码过短/纯字母/纯数字三样本 | 全部 500 `密码长度需 8-32 位，且同时包含字母和数字` | 10-auth | 待 WP-04 |
| AUTH-05 | P0 | §4.2 | 已注册 | 正确登录 + 错误密码登录 | 登录 200 含 userId/points；错密 500 `邮箱或密码错误` | 10-auth | 待 WP-04 |
| AUTH-06 | P1 | §4.2 | 后台账号存在 | 后台邮箱走门户登录 | 500 `邮箱或密码错误`（不暴露账号存在性） | 10-auth | 待 WP-04 |
| AUTH-07 | P1 | §4.2/§1.3 | 专用 qa1_lock 账号+开关 | 连续 6 次错密 | 500 `登录失败次数过多，请 {n} 分钟后重试` | 10-auth | 待 WP-04·专项 |
| AUTH-08 | P0 | §1.2 正向 | 门户令牌 | 调 /system/user/list、/portal/admin/invocation/list、/monitor/operlog/list | 全部 401/403 | 10-auth | 待 WP-02/04 |
| AUTH-09 | P0 | §1.2 反向 | 后台令牌 | 调 /portal/tool/** | 401/403 | 10-auth | 待 WP-04 |
| AUTH-10 | P0 | §4.3 | 已登录 | logout → 原 token GET me | logout 200；me 401 | 10-auth | 待 WP-04 |
| AUTH-11 | P2 | §4.1 限流 | 开关放行 | 同 IP 连发 14 次 register | 出现 500 `操作过于频繁，请稍后再试` | 10-auth | 待 WP-04·专项 |
| AUTH-12 | P1 | §4.5 | 已登录 | PUT me 空白昵称/合法昵称 | 空白被拒；合法 200 且 me 回读一致 | 10-auth | 待 WP-04 |

## 3. PUB — 公开只读（contracts/02 §3；docs/03 §5.1/§5.4）

| ID | P | 来源 | 步骤 | 期望（可观测） | 自动化 | 状态 |
|---|---|---|---|---|---|---|
| PUB-01 | P0 | §3.1 | GET home（游客） | agents=4/sites=10/courses=3；hotKeywords 恰 6 词含「报价」不含「报价单」；newsPanel.mode=featured；agentTotal=24/siteTotal=44/courseTotal=6 | 20-public | 待 WP-03 |
| PUB-02 | P1 | §3.1 推荐 | 有调用记录用户 GET home | mode=recommend（无偏好回退 featured） | 20-public | 待 WP-03 |
| PUB-03 | P0 | §3.2 | GET nav/categories | 仅启用、sortOrder 升序、siteCount 数值 | 20-public | 待 WP-03 |
| PUB-04 | P0 | §3.3/§3.4 | GET nav/sites + q + POST visit | total=44；siteUrl 仅 http(s)；official/hot boolean；visit 匿名可调 | 20-public | 待 WP-03 |
| PUB-05 | P0 | §3.3/§1.3 | categoryId=停用/不存在 | 601 `该场景分类暂未开放` | 20-public | 待 WP-03 |
| PUB-06 | P0 | §3.5/§3.6 | channels + 逐频道列表 | 3 频道；articleCount=列表 total；总数 12 | 20-public | 待 WP-03 |
| PUB-07 | P0 | §3.6/§3.7 | 列表→详情→不存在 | 仅已发布；详情 content/related≤3；无 disclaimer 字段；601 `该资讯已下架或不存在` | 20-public | 待 WP-03 |
| PUB-08 | P0 | §3.8/§3.9 | courses 列表/详情/不存在 | total=6；outline 有序；601 `该课程已下线或不存在` | 20-public | 待 WP-03 |
| PUB-09 | P0 | §3.10–§3.12 | facets→stage 列表→详情→不存在 | 128/16/5/P0=15；facet.count=列表 total；usage 四字段；agentSuggestion 在线才非 null；601 `该工具不存在` | 20-public | 待 WP-03 |
| PUB-10 | P0 | §3.13 | agents 列表+cost/sort | total=24；isFree⇔pointsPerCall=0∨quotaCount>0；priceAsc 升序 | 20-public | 待 WP-03 |
| PUB-11 | P0 | §3.14 | agent 详情+不存在 slug | fieldType∈4 类；options 仅 select；invokeHint 非空；601 `该工具已下架或不存在` | 20-public | 待 WP-03 |
| PUB-12 | P0 | §3.15 | search 多形态 | 五组齐；上限 10/6/8/6/6；group.total 全量；failed 布尔；空 q=200 空；type 单组 | 20-public | 待 WP-03 |
| PUB-13 | P1 | §3.16 | legal ×3 + 非法 type | 三类型 200 无旧口径表述；非法 601 | 20-public | 待 WP-03 |
| PUB-14 | P1 | §1.2 public 行 | 无效 token 访 home | 按游客 200，不 401 阻断 | 20-public | 待 WP-03 |
| PUB-15 | P1 | §7/ docs/03 §5.4 | 采样 60 次只读 | P95≤300ms | 20-public | 待 WP-03·M4 |
| PUB-16 | P0 | §3 引言/§1.2 | 后台停用/下架→立即查 public | 对象即时不可见，home 计数同步 | 20-public | 待 WP-02+03 |

## 4. QUO / INV — 报价与调用（contracts/02 §5；docs/03 §5.4；C3=B 桩）

| ID | P | 来源 | 步骤 | 期望（可观测） | 自动化 | 状态 |
|---|---|---|---|---|---|---|
| QUO-01 | P0 | §5.1/§2.3-1 | 有额度工具 quote | costPreview=free、canInvoke=true、remaining>0 | 30-quote-invoke | 待 WP-04/05 |
| QUO-02 | P0 | §5.1 | 无额度余额足 quote | costPreview=points | 30-quote-invoke | 待 WP-04/05 |
| QUO-03 | P1 | §5.1 | pointsPerCall=0 工具 quote | costPreview=free_tool | 30-quote-invoke | 待 WP-04/05 |
| QUO-04 | P0 | §5.1/§2.3-3 | 低余额账号 quote | canInvoke=false 且 shortagePoints=pointsPerCall−balance | 30-quote-invoke | 待 WP-04/05·造数 |
| QUO-05 | P0 | §5.1/§1.3 | 不存在 agentId quote | 601 `该工具已下架或不存在` | 30-quote-invoke | 待 WP-04/05 |
| QUO-06 | P0 | §1.2 | 未登录 quote | 401 | 30-quote-invoke | 待 WP-04/05 |
| INV-01 | P0 | §5.2 | POST invoke（合法 inputs、新 requestNo、SSE） | text/event-stream;charset=UTF-8 + no-cache + X-Accel-Buffering:no；事件严格 meta(0)→content→done(1,costPoints/costQuota/durationMs,replayed=false)；keepalive 行可忽略 | 30-quote-invoke | 待 WP-05/06·联调 |
| INV-02 | P0 | §2.3-1 | INV-01 后查 quotas/ledger | costQuota=1、costPoints=0、used_count+1、无积分流水 | 30-quote-invoke | 待 WP-05/06 |
| INV-03 | P0 | §2.3-3/§5.2-④ | 低余额直调 | 不开流，JSON 500 `积分不足，还差 {n} 积分`；无记录无流水 | 30-quote-invoke | 待 WP-05/06 |
| INV-04 | P1 | §5.2-③ | 缺必填/select 非法（及 number越界/超长变体） | JSON 500 文案组 `{字段名}不能为空`/`取值不在可选范围`；多余 key 忽略 | 30-quote-invoke | 待 WP-05/06 |
| INV-05 | P0 | §5.2 error/§2.3-4 | 失败桩 | error msg=`模型调用失败，本次消耗已退回` refunded=true；status=2；invoke+refund 流水各 1 对冲；额度回退 | 30-quote-invoke | 待 WP-05/06·联调 |
| INV-06 | P0 | §5.3 | 延迟桩超 timeout | status=3 `模型响应超时，本次消耗已退回`；补偿：status0 超 timeout+60s →置 2 `调用超时补偿` 退回 | 30-quote-invoke | 待 WP-05/06·联调 |
| INV-07 | P0 | §5.6 | 生成中 cancel → 再 cancel | 首次退回 status2 `已取消调用`；再次 500 `当前状态不可取消`；非本人 403 | 30-quote-invoke | 待 WP-05/06 |
| INV-08 | P0 | §5.5/§1.3 | 本人/他人/不存在/未登录查结果 | 本人 200 全字段；他人 403 `无权查看该结果`；不存在 601；未登录 401 | 30-quote-invoke | 待 WP-05/06 |
| INV-09 | P1 | §5.2 尾注 | 流中 abort → 轮询 §5.5 | 服务端继续落终态可查 | 30-quote-invoke | 待 WP-06 |
| INV-10 | P2 | §5.2 done 注 | 超长输出桩 | 截断入库、done 仍成功 | 30-quote-invoke | 待 WP-06 |
| INV-11 | P1 | §5.2-⑤ | 同用户 25 连发 | 触发 500 `操作过于频繁，请稍后再试` | 30-quote-invoke | 待 WP-05/06·专项 |

## 5. IDEM / BILL — 幂等与账本（contracts/02 §5.4/§7；docs/03 §5.4）

| ID | P | 来源 | 步骤 | 期望 | 自动化 | 状态 |
|---|---|---|---|---|---|---|
| IDEM-01 | P0 | §5.4.2 成功 | 成功后原 requestNo 重发 | SSE 重放且 done.replayed=true、invocationId 不变；余额/流水不变 | 40-idem-billing | 待 WP-05/06 |
| IDEM-02 | P0 | §5.4.2 处理中 | 首发未结束同号二发 | JSON 500 `该请求正在处理中，请稍候`+data.invocationId | 40-idem-billing | 待 WP-05/06 |
| IDEM-03 | P0 | §5.4.2 终态 | 失败/超时后同号重发 | JSON 500 带 failReason 文案与 status∈{2,3}；新号才可再调 | 40-idem-billing | 待 WP-05/06 |
| IDEM-04 | P0 | §5.4.2 尾条 | 同号不同 agentId/inputs | 500 `请求号已被使用` | 40-idem-billing | 待 WP-05/06 |
| IDEM-05 | P0 | §5.4.3/06 §4.4 | 扫描 qa1 流水配对 | 同 invocationId 的 invoke/refund 各≤1 且 refund 必配 invoke | 40-idem-billing | 待 WP-05/06 |
| BILL-01 | P0 | §7/ docs/03 §5.4 | 近边界余额 20 路并发 | 无负余额；Σ流水=余额；扣费流水≤请求数；无非终态挂起流 | 40-idem-billing | 待 WP-05/06·专项 |
| BILL-02 | P0 | §4.4/§7 | me+全量 ledger 对账 | points=Σ流水；totalEarned/totalUsed 分向一致 | 40-idem-billing | 待 WP-04/05 |
| BILL-03 | P1 | §4.8/05 §7.4 | 跨周期额度 | 旧 period 过期、新行按配置、quota_reset 流水不影响余额 | 40-idem-billing | 待 WP-05·M4 |
| BILL-04 | P0 | 03 §6.3 | reconcile 正常/脏数据 | ok=true anomalies=[]；脏账户可检出；无异常导出提示 | 40-idem-billing/50-admin | 待 WP-05/07 |

## 6. ADM — 后台接口面（03-api-admin；docs/03 §5.2/§5.4）

| ID | P | 来源 | 步骤 | 期望 | 自动化 | 状态 |
|---|---|---|---|---|---|---|
| ADM-01 | P0 | 03 §1/§12.4 | /auth/login+clientid:pc→getInfo；后台令牌访 /auth/portal/me | 登录 200 LoginVo；门户账户接口 401/403 | 50-admin | 基线已可用·需凭据 |
| ADM-02 | P0 | 03 §6.3 | 调账：空 reason/越界/合法 | `调整原因不能为空`；越界 500；成功 recordId+余额≥0+admin_adjust 流水 | 50-admin | 待 WP-05 |
| ADM-03 | P1 | 03 §6.3 | record/list 过滤 | changeType 精确；operatorName 仅 admin_adjust | 50-admin | 待 WP-05 |
| ADM-04 | P0 | 03 §6.4 | list?status&outputFormat；keyword=qa1；detail | 行含 outputFormat/requestNo；keyword 跨字段命中；records 配对；>20000 contentOmitted | 50-admin | 待 WP-05 |
| ADM-05 | P0 | 03 §9·docs/03 §5.2 | demo/reset（PM 窗口） | 21 项 counts 全对；不重置 sys_client/字典/管理员口令；非 dev/test 500 | 50-admin | 待 WP-05·PM 窗口 |
| ADM-06 | P0 | 03 §7/§12.1 | 11 类守卫 DELETE 逐项 | 文案含 `{n}` 具体原因；部门=601 余=500；未物理删除 | 50-admin | 待 WP-02 门面 |
| ADM-07 | P0 | 03 §10 增量② | provider/list | modelCount/agentCount 实时出参；无密钥字段 | 50-admin | 待 WP-02 |
| ADM-08 | P0 | 03 §10 增量③/12.2 | modelList?providerCode | 过滤生效；agentCount；无 apiKey 回显；modelShow=可见范围 | 50-admin | 待 WP-02 |
| ADM-09 | P0 | 03 §6.1/§10 增量⑧ | /system/user/list?userType=sys_user；portal 用户 list | 无 app_user 混入；行含 lastLoginIp/freeQuotaSummary | 50-admin | 待 WP-02 |
| ADM-10 | P1 | 03 §8 | getInfo 权限集；低权角色越权 | portal:* 全集可返；credit 挂用户/规则菜单下可回；越权 403 | 50-admin | 待 WP-01 菜单种子 |
| ADM-11 | P1 | 03 §6 @Log | operlog 检索 | 关键操作留痕可检；无凭据明文 | 50-admin | 待 WP-02 |
| ADM-12 | P0 | 03 §5 | AI 工具组合保存非法项 | 拦截含具体原因（供应商停用/跨供应商/MCP 停用） | 50-admin | 待 WP-02 |
| ADM-13 | P2 | 03 §4.4 增量⑥ | course 行字段 | 无 homeFlag 写入口（只读） | 50-admin | 待 WP-02 |
| ADM-14 | P0 | docs/03 §5.4(密钥) | 扫描 report+logs 正则 | 0 明文密钥/口令 | 50-admin(M4) | 待联调 |
| ADM-15 | P1 | 03 §6.2 注 | 改限流/超时参数→复跑 INV-11/06 | 短 TTL 后新阈值生效 | 50-admin | 待 WP-02+05/06 |
| ADM-16 | P0 | docs/03 §5.4(脚本) | 二次执行 V1.0.0–V1.0.5 + 表计数 | 幂等无报错；表数 85→98；种子计数=§9 | tools/db-check | 待 WP-01 |

## 7. 验收映射矩阵（docs/03 逐条 → 用例）

### §5.1 前台验收（12 条）

| 验收项 | 用例 | 备注 |
|---|---|---|
| 顶栏/命名/栏高比例/无横向溢出 | — | 无接口面，归 WP-12 E2E + WP-10b 走查 |
| 首页版式/首屏资讯/游客精选 vs 登录推荐 | PUB-01、PUB-02 | 版式呈现归 WP-12 |
| 44 站点在线免登录、停用同步隐藏 | PUB-04、PUB-05、PUB-16 | 外链新窗口归 WP-12 |
| AI 工具 24 在线/128 项 16×5 筛选/详情完整 | PUB-09、PUB-10、PUB-11 | 双视图交互归 WP-12 |
| 资讯三频道/12 条/详情字段+免责 | PUB-06、PUB-07 | 免责文案渲染归 WP-12 |
| 课程 6 门/简介+有序大纲 | PUB-08 | — |
| 全局搜索五类命中/空结果快捷入口 | PUB-12 | 快捷入口渲染归 WP-12 |
| 游客可浏览、点用弹登录回跳保留输入 | PUB-14、QUO-06、INV-08(401 口径) | 弹窗与回跳归 WP-12 |
| 弹窗登录注册/无验证码/无演示一键登录 | AUTH-01…06、ENV-01 | 「无一键登录」=无对应接口（已按 ui/02 §2.1 登记）+UI 检查 WP-12 |
| 额度优先/超出扣积分/余额不足禁用/失败退回可见 | QUO-01…04、INV-01/02/03/05/06、BILL-02 | 按钮禁用=前端映射 shortagePoints |
| 结果页 Markdown/HTML 展示 | INV-01/INV-08（outputFormat/resultContent） | 沙箱渲染归 WP-12 |
| 协议/隐私/帮助新口径 | PUB-13 | — |

### §5.2 后台验收（13 条）

| 验收项 | 用例 | 备注 |
|---|---|---|
| 侧栏 5 分组 20 页 | ADM-10（菜单种子/权限集） | 呈现归 WP-12/WP-10b |
| 复用优先落地（基线接口） | ADM-06、07、08、09 | 页面级归 WP-07 |
| 供应商页 7 列无密钥 | ADM-07、ADM-14 | — |
| 模型 10 列/单开关/待配置 | ADM-08 | 「待配置」展示归 WP-07 |
| AI 工具增改上下架/价格额度/实时同步 | PUB-16、ADM-12、QUO-05 | — |
| AI 接入配置校验 | ADM-12 | — |
| 三页引用删除拦截 | ADM-06 | — |
| 用户管理两 Tab/初始密码只读 | ADM-09、ADM-01 | 参数口径 WP-07 页面核 |
| 系统管理 8 页 | ADM-06、ADM-10、ADM-11 | 页面流归 WP-12 |
| 资讯/课程发布下架同步前台 | PUB-16 | — |
| 积分规则/调整/调用记录/审计检索 | ADM-02、03、04、11、15 | — |
| 关键操作全写审计可检索 | ADM-11、ADM-14 | — |
| 重置演示数据全量口径 | ADM-05 | prod 禁用以评审+环境断言佐证 |

### §5.4 技术与数据验收（10 条）

| 验收项 | 用例 | 备注 |
|---|---|---|
| 端到端真实调用（额度→积分→渲染） | INV-01/02、QUO-01/02（桩先行，C3 Key 后跑真） | 渲染归 WP-12 |
| 同一 requestNo 只扣一次 + 并发 20 无超扣 | IDEM-01…05、BILL-01 | — |
| 失败/超时/空结果退回+两条流水 | INV-05/06/07、IDEM-05 | 空结果并入 error 桩变体 |
| 账本一致 + 对账可检出导出 | BILL-02、BILL-04、ADM-04 | — |
| HTML 沙箱安全 | —（浏览器面） | 归 WP-12（陈圆圆），INV-08 提供数据面支撑 |
| 密钥安全 | ADM-07/08/14 | — |
| 限流超时可调即时生效/无长期挂起 | INV-06/11、ADM-15 | — |
| 门户/后台令牌隔离 | AUTH-08/09、ADM-01 | — |
| 初始化脚本可重复执行 | ADM-16 | 主体验收在 WP-01 PR |
| 只读 P95≤300ms/缓存 | PUB-15 | 命中率需 Redis 只读配合（M4） |
| 备份恢复演练 | — | 运维项非 WP-11a，归 PM |

## 8. 未决与依赖（登记后随回归转执行）

1. 401 响应形态（HTTP vs R.code）首轮联调实测后固化断言，当前双形态兼容。
2. INV-05/06 依赖 WP-06 桩的 error/delay 注入开关；无开关则提「桩可控性」缺陷单。
3. QUO-04 低余额、BILL-03 跨周期、INV-10 超长输出需后台造数配合（调账/改 period/长文本桩）。
4. 测试账号凭据（门户/后台）待 PM 线下注入环境变量；无预置账号时脚本支持自动注册 qa1_ 邮箱作为后备。
5. ADM-05 prod 禁用、ADM-16 脚本幂等需环境/DB 配合，PM 窗口执行。
6. 远端分支经 GitHub MCP 创建（git 443 从 183 间歇不可达），基线为推送时 develop 头 `3bccb28`（含契约冻结 4fe4919 后续合入），纯新增目录 `code/qa/` 与 develop 无冲突；本地等价提交 `95f6a3c`（基 4fe4919）。