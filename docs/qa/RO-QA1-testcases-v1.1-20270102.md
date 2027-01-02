# RO-QA1 接口/契约用例集（需求优化迭代 · 契约 v1.1）

- 任务 ID：R-QA1（`docs/tasks/RO-IMP-00-实现编排.md`）｜负责人：赵飞燕（QA-1）｜分支：`test/R-QA1-RO`
- 关联契约：**v1.1（已冻结）**＝`01-db-schema.md` §11／`02-api-portal.md` §9／`03-api-admin.md` §13／`CHANGELOG-v1.1.md`；develop 基线 `cbc0c16`
- 依据需求单：`docs/prd/需求优化/RO-20270102-01/02/03-v1.0.md`（验收条目经 CHANGELOG §4 交叉核对表引用）
- PM 裁定引用（V3.154 / seq=63）：CHANGELOG §7 的 8 项假设全按现口径，**仅 #6 宽松**——B 模式供应商判定＝「`providerCode=qianwen` 必填」**或**「`modelId` 反查供应商＝qianwen」二者取一。
- 执行状态口径：**待实现**＝对应实现包合入 develop 并部署 183 后执行；**可先行**＝文档/静态一致性核对，本轮即可执行。
- 测试数据纪律：账号/数据一律 `qa1_` 前缀；库侧只读复核走 `mysql.exe → 192.168.31.114/waimao789`；脚本跑完清理脏数据。本报告与后续脚本不含任何凭据值（红线 C6）。

## 一、环境与前置（执行门禁）

| # | 前置 | 说明 | 阻塞面 |
|---|---|---|---|
| E1 | 运行时靶 `http://192.168.31.183:6039` 部署含 V1.0.7–V1.0.11 的 develop 合入包 | R-OSS-BE＋R-01-03-BE 合入后由 PM/后端重建 | 组 A–H 全部 |
| E2 | 库已执行 `V1.0.7`→`V1.0.11`（顺序、幂等） | 组 G-SQL 先行核验 | 全部 |
| E3 | OSS 测试桶凭据已按 `PORTAL_OSS_*` / 后台 OSS 配置注入 183（PM 私下落地并回执字段名） | 组 A 上传与媒体 URL 回读 | A、C、E 部分 |
| E4 | 百炼 Key 可解析（绑定模型 `chat_model.api_key` 或 `PORTAL_BAILIAN_API_KEY`） | 组 F 真调取证 | F14（唯一真调） |
| E5 | 后台账号 `qa1_admin`（含 `portal:course:*`/`portal:article:*`/`portal:agent:*`）与**无上传权限**账号 `qa1_limited`；门户账号 `qa1_user` | 越权/403 用例 | A、C、D |
| E6 | `portal.media.*` 六参数与两字典已在库（`V1.0.10`） | 限额/白名单断言基准 | A、C、E |

## 二、用例集

约定：每条含〔契约依据 → 步骤 → 预期〕；「预期文案」除注明外均为**逐字**断言（统一 R 信封：HTTP 200 + 业务 code + msg，`02` §1.1/PM V3.27 口径）。

### A 组｜媒体上传 `POST /portal/admin/media/upload`（`03` §13.2；OSS 前置基础设施）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| A01 | P0 | 后台令牌 + `bizType=course` + 合法 mp4（≤200MB）上传 | 200/`code=200`；`data={url,fileName,ossId,bizType,mediaType:"video",size,ext}`；`url` 为 `https://{bucket}.{endpoint}/{prefix}/yyyy/MM/dd/uuid.mp4` 形态且匿名 GET 可回读（公开可读）；`ossId` 字符串 | 待实现 |
| A02 | P0 | 后台令牌 + `bizType=article` + 合法 jpg（≤5MB） | 同上，`mediaType="image"`、`ext="jpg"` | 待实现 |
| A03 | P0 | 未携带 file / 空文件 | `code=500 msg=上传文件不能为空` | 待实现 |
| A04 | P0 | `bizType` 缺失、`bizType=lesson`（越域） | `code=500 msg=业务类型不合法`（校验顺序②，先于类型/大小） | 待实现 |
| A05 | P0 | `qa1_limited`（无 `portal:course:add/edit`）上传 `bizType=course`；无 `portal:article:*` 上传 `bizType=article` | 均 **403**；不落 `sys_oss` 行、不产生 OSS 对象 | 待实现 |
| A06 | P0 | 门户用户令牌调本接口 | 401/403（后台令牌隔离，`03` §1） | 待实现 |
| A07 | P1 | 扩展名不在列表（如 `exe`、`txt`、大写 `.JPG`） | `code=500 msg=不支持的文件类型，仅支持图片 jpg,jpeg,png,webp,gif 或视频 mp4,webm`（取参数现值）；大写扩展名按小写命中放行（`.JPG`→成功） | 待实现 |
| A08 | P1 | 图片 >5MB；视频 >200MB（可用参数临时调小验证文案取值） | `文件大小超过图片上限 {n}MB`／`文件大小超过视频上限 {n}MB`（`{n}` 随 `portal.media.*` 参数变化） | 待实现 |
| A09 | P1 | 校验顺序对抗：同时空文件+非法 bizType+超限 | 按 ①空文件→②bizType→④扩展名→⑤大小 顺序命中第一条文案 | 待实现 |
| A10 | P1 | 成功上传后查 `sys_oss` 有新行；`@Log(title="门户媒体上传")` 审计行存在，参数含文件名/大小/bizType | 留痕存在且**不含任何凭据字段值** | 待实现 |
| A11 | P2 | 出参/日志全链扫密钥（AK/SK 形态正则） | 0 命中 | 待实现 |
| A12 | P1 | `portal.media.image.maxSizeMb`/`extensions` 经参数页修改→再上传 | 新限额/新列表即时生效（参数保存刷新缓存） | 待实现 |

### B 组｜公开媒体策略 `GET /portal/public/media/policy`（`02` §9.4）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| B01 | P0 | 匿名 GET（无令牌、无 clientid） | 200；`data` 四键 `image{maxSizeMb,extensions}/video{...}/ossHosts/allowedImageHosts`；数值=`sys_config` 现值（默认 5/200、jpg…/mp4,webm） | 待实现 |
| B02 | P1 | `ossHosts` host 口径：默认 `sys_oss_config` 行 `domain` 非空取 domain host，否则 `endpoint` 去协议/端口 | 与库中配置逐字一致 | 待实现 |
| B03 | P1 | `portal.media.allowedDomains` 空→`allowedImageHosts=[]`；填 `a.com,b.com`→数组拆分 | 正确；不含 scheme | 待实现 |
| B04 | P1 | 改 `portal.media.*` 或默认 OSS 配置后立查 | 命中缓存失效（`portal:media:policy` 已删，TTL 300s 兜底）返回新值 | 待实现 |
| B05 | P2 | 出参零凭据扫描 | 无 AK/SK/Key/Bearer 形态字符串 | 待实现 |

### C 组｜课时管理（`03` §13.4；RO-01 验收 §4.1/4.6）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| C01 | P0 | `GET /portal/admin/course/{cid}/lesson/list` | 200；按 `sort_order asc, id asc`；仅 `del_flag='0'`；`LessonAdminRow` 12 字段齐（含 `videoOssId/createTime/updateTime`） | 待实现 |
| C02 | P0 | POST 文档课时 `{lessonTitle,contentType:"0",contentMd}` | 200；`@Log(课程课时,INSERT)`；`sortOrder` 缺省=当前最大+1 | 待实现 |
| C03 | P0 | POST 视频课时（`contentType:"1"`+OSS mp4 `videoUrl`+`durationSeconds`+`cover`） | 200；库中 `video_url/video_oss_id` 落值正确 | 待实现 |
| C04 | P0 | 课时保存校验文案逐条：`lessonTitle` 空/超 200；`contentType="2"`；文档 `contentMd` 空白；视频 `videoUrl` 空/非 https/host 非本站 OSS/扩展名 `avi`；`durationSeconds≤0`；`videoOssId` 不存在；`cover` 非 OSS 图片 URL | 依次 `课时标题不能为空`／`课时标题超出长度上限 200`／`内容形态不合法`／`文档正文不能为空`／`视频地址不能为空`·`视频地址须为 OSS 上传的 mp4/webm 地址`／`视频时长不合法`／`视频文件不存在`／`封面须为 OSS 上传的图片地址`（均 500） | 待实现 |
| C05 | P0 | 对不存在课程 `9999999` 操作 lesson 任意端点；对不存在课时取 `GET …/lesson/{id}` | `601 课程不存在或已删除`／`601 课时不存在或已删除` | 待实现 |
| C06 | P0 | `lesson_count` 回写：新建 2 课时→课程表值=2；删除 1→1；全删→0；从未建课时的存量课程保存课程（`lessonCount:8`）→保留提交值 | 逐档命中（`01` §11.2 口径） | 待实现 |
| C07 | P1 | 已有课时课程保存课程时提交 `lessonCount=99` | 入参被忽略，仍以有效课时数为准 | 待实现 |
| C08 | P0 | `PUT /{cid}/lesson/sort` 完整集合换位 | sort_order 重排=1..n；`GET lesson/list` 与公开详情顺序一致；`@Log` | 待实现 |
| C09 | P1 | sort 入参缺漏/含他课课时/非完整集合 | `500 课时排序数据不合法` | 待实现 |
| C10 | P0 | `DELETE /{cid}/lesson/{ids}` 批量（含他课 id 对照） | 本课逻辑删 `del_flag='2'`；**`sys_oss` 行与 OSS 对象保留**（匿名 URL 仍可回读）；同课全部删除后 `lesson_count=0`；`@Log(DELETE)` | 待实现 |
| C11 | P1 | 课时写操作后公开课程详情/列表/首页聚合缓存失效（`portal:course:detail:{id}`、`portal:course:list`、`portal:home:aggregate`） | 公开接口即时反映新课时 | 待实现 |
| C12 | P1 | 课程删除守卫：已上架删除→`500 已上架课程不可删除，请先下架`；下架后删除→成功且**同事务逻辑删全部课时**、OSS 不删 | 命中 | 待实现 |
| C13 | P1 | 无 `portal:course:edit` 令牌做 POST/PUT/DELETE/sort | 403；GET 用 `portal:course:query` 同理 | 待实现 |
| C14 | P2 | 同课程同名课时重复创建 | 允许（无唯一键，`01` §11.2 索引说明） | 待实现 |
| C15 | P1 | 课程保存 `cover`：非 https 新值→`500 封面须为 OSS 上传的图片地址`；提交值=库中存量非 https 图标标识（未改）→放行；空值→放行 | 三态逐字命中（旧值兼容例外） | 待实现 |

### D 组｜公开课程接口增量（`02` §9.2；RO-01 验收 §4.3/4.4/4.5）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| D01 | P0 | 匿名 `GET /portal/public/courses/{id}`（有课时课程） | `lessons[]` 按序、`LessonVo` 8 字段、ID 字符串、`contentMd/videoUrl` 互斥非空规则成立 | 待实现 |
| D02 | P0 | 无课时存量课程 | `lessons=[]`（**非 null**）；`outline[]` 保留；其余出参与 v1.0 完全一致（向后兼容） | 待实现 |
| D03 | P1 | 存量 `cover` 图标标识值 | 原样返回，不报错 | 待实现 |
| D04 | P1 | 未上架/不存在课程 | `601 该课程已下线或不存在`（不变项） | 待实现 |
| D05 | P1 | 游客身份读文档课时正文/取 `videoUrl` | 免费可得、无积分变动、无 `portal_invocation` 新增 | 待实现 |
| D06 | P2 | `lessonCount` 出参=服务端回写值（非入参值） | 与 C06 联动核对 | 待实现 |

### E 组｜资讯媒体（`03` §13.5 + `02` §9.3；RO-02 验收 §4.1/4.2/4.4）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| E01 | P0 | 文章保存：`cover`=OSS 图片 URL / 空 / 旧值未改 | 保存成功；`cover` 超 500 字符拒绝（列宽） | 待实现 |
| E02 | P0 | `cover` 非 https 新值（如 `http://x/y.jpg`） | `500 封面须为 OSS 上传的图片地址` | 待实现 |
| E03 | P0 | 正文含 `javascript:`/`data:`/`vbscript:`/`file:` 媒体 src | `500 正文包含不允许的链接协议` | 待实现 |
| E04 | P0 | 正文图片：`https://非白名单host/a.png`；`portal.media.allowedDomains` 加该 host 后重试 | 前→`500 正文图片地址不在允许范围`；后→保存成功 | 待实现 |
| E05 | P0 | 正文视频：非 OSS host、`.avi`、`http://` 三形 | `500 正文视频地址须为 OSS 上传的 mp4/webm 地址` | 待实现 |
| E06 | P1 | 正文 `<video autoplay controls src=OSS mp4>` 保存 | 成功且**落库内容已剥离 `autoplay`**（库侧复核正文原文） | 待实现 |
| E07 | P1 | Markdown 图片语法 `![x](https://oss/…jpg)` 与 HTML `<img>` 等价放行 | 均保存成功 | 待实现 |
| E08 | P1 | 公开 `GET …/news/articles/{id}`：字段结构不变、`cover` 原样返回（含存量图标标识） | 无新增字段、无 HTML 预渲染 | 待实现 |
| E09 | P1 | 草稿/下架文章前台 601；游客浏览免费 | `601 该资讯已下架或不存在`（不变项） | 待实现 |
| E10 | P2 | 资讯越权保存/上传（`qa1_limited`） | 403 | 待实现 |

### F 组｜智能体模式 B（`03` §13.6 + `02` §9.5；RO-03 验收 §4.1–4.8）

**F-1 后台保存校验（待 R-01-03-BE 合入）**

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| F01 | P0 | 新建/编辑 `accessMode="1"`＋合法 `platformAppCode`＋`providerCode=qianwen` | 200；库 `portal_agent_ext.access_mode='1'`、`platform_app_code`、`timeout_seconds` 落值 | 待实现 |
| F02 | P0 | B 缺 `platformAppCode`；格式非法（<8 位 / 首字符非字母数字 / 含非法符号） | `平台应用编码不能为空`／`平台应用编码格式不正确` | 待实现 |
| F03 | P0 | B＋`providerCode` 非 qianwen（如其他启用供应商） | `百炼应用模式仅支持阿里云百炼供应商`（PM #6 宽松口径：`providerCode` 与 `modelId` 反查二者**均**非 qianwen 才拒绝；任一命中应放行——双向都要测） | 待实现 |
| F04 | P0 | `timeoutSeconds` 29/30/600/601/非整数 | 边界外 `超时秒数超出范围（30-600）`；30/600 放行 | 待实现 |
| F05 | P1 | `accessMode="2"` | `接入模式不合法` | 待实现 |
| F06 | P0 | B 模式提交被忽略字段：改 `modelId/systemPrompt/mcpToolIds/enableThinking` 后保存 | 200 且**库中原值保留**（不报错、不覆盖）；A 模式同字段正常生效 | 待实现 |
| F07 | P1 | 存量 26 种子回归：不传 `accessMode` 保存（A 缺省）；`GET list` 全量 | 全部 `access_mode='0'`、`timeout_seconds=120`；A 模式既有必填/一致性校验文案不变 | 待实现 |
| F08 | P1 | `GET /portal/admin/agent/list` 带/不带 `accessMode` 筛选；行内新增 `accessMode/timeoutSeconds`；detail 回显 `platformAppCode/providerCode` | 正确；**任何出参无 Key 形态字符串** | 待实现 |

**F-2 调用链（待后端合入；真调仅 F14 一次）**

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| F09 | P0 | 公开 `AgentCard/AgentDetail` 结构 | 不含 `accessMode/platformAppCode/providerCode`（`02` §9.5 公开出参不变） | 待实现 |
| F10 | P0 | B 模式 `quote` → `invoke`(SSE)：入参单字段 `prompt` | 前置校验、计费顺序、SSE `meta/content/done` 与 A 完全同构 | 待实现 |
| F11 | P0 | `portal_agent_field` 缺 `prompt` 必填提交 | 前置拒绝文案沿用既有（必填口径） | 待实现 |
| F12 | P1 | B 成功落库核对：`portal_invocation.session_id/message_id=NULL`；`status/cost/refund/duration_ms/result_content` 照常；`output_format` 缺省 `'0'` | 库侧逐列复核 | 待实现 |
| F13 | P0 | 幂等：同 `requestNo` 重放（`done.replayed=true` 指向原 inv）；`status=0` 在途锁 TTL=有效超时+30s（可配脏值观察） | `请求号已被使用` 三分支语义不变 | 待实现 |
| **F14** | **P0** | **客户背调真调取证（PM 签发唯一 1 次）**：验收期后台建「客户背调」B 模式（appid `2f443439df1c4c4ca07d2ae322b13a2a`、单字段 `fieldKey=prompt` 标签「公司名称」必填），`invoke` prompt=公司名称 → SSE 完成 → 结果页/记录可查 | 成功样本 1 条：`output.text` 非空、台账 +1（18/500）；返回形态实核（Markdown/HTML）→ 决定 `output_format`；全链无 Key 泄露。**失败处置：不重复真调，保留现场证据报 PM 再签** | 待 E4 |
| F15 | P0 | 取消：B 模式生成中 `POST /portal/tool/invocations/{id}/cancel` | 置 `2 失败`、`fail_reason=已取消调用`、整笔退回 + refund 流水；SSE `error` `已取消调用，本次消耗已退回`；二次取消 `500 当前状态不可取消` | 待实现 |
| F16 | P0 | 超时生效：B 配 `timeout_seconds=30`（或 A 侧同配回归），上游不返回 | `3 超时已退`＋退回；`duration_ms≈30s`（非 120s）→ 证明单智能体超时生效；补偿阈值=有效超时+60s 后无 `status=0` 遗留 | 待实现 |
| F17 | P1 | 脏数据回退：库置 `timeout_seconds=601/NULL`（绕过保存直改） | 有效超时回退 `portal.invoke.timeout`（120）；调用不 500 | 待实现 |
| F18 | P1 | B 配置脏数据（直改库：`platform_app_code` 置空 / 供应商改非百炼）后 invoke | 通过前置校验后生成阶段按 `模型调用失败，本次消耗已退回` 落终态＋退回 | 待实现 |
| F19 | P1 | 失败固定文案族（可 mock 上游或借 F18）：报错/空结果 | `模型调用失败，本次消耗已退回`／`模型返回为空，本次消耗已退回`；均整笔退回 | 待实现 |
| F20 | P0 | 密钥红线：invocation 记录、SSE 全事件、结果快照、后台日志、`@Log` 参数扫 `Bearer`/`sk-`/AK 形态 | 0 命中 | 待实现 |

### G 组｜SQL 脚本与数据面（`01` §11.1–§11.5、§11.7；RO-IMP-00 乔峰包 DoD）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| G01 | P0 | V1.0.7–V1.0.11 全新库依序执行 | 0 ERROR；对象齐：`portal_course_lesson`（14 表、两索引、无唯一键）、两 cover `varchar(500)`、`access_mode/timeout_seconds` 列、字典 15、参数 17 | 待实现 |
| G02 | P0 | **全量幂等复跑 ×2**（已建库再执行 V1.0.7→V1.0.11） | 0 ERROR、无重复行/无报错；`V1.0.3/4/5` 未被改写（比对文件指纹） | 待实现 |
| G03 | P1 | `V1.0.7` 默认行：`aliyun` `status='0'`、其余 `'1'`、`access_policy='1'`、`is_https='Y'`、`prefix='portal'`；`access_key/secret_key` 无真实值 | 逐列命中；脚本文本零密钥扫描 | 待实现 |
| G04 | P1 | `V1.0.11` 种子：≥1 文档课时课程＋≥1 视频课时课程（mp4 引用）、≥2 条资讯（1 图文 1 含视频、无 autoplay）；幂等键 `(course_id,lesson_title,del_flag='0')`；26 智能体零新增 | 命中；种子 SQL 不写死环境 URL/凭据 | 待实现 |
| G05 | P1 | 回滚脚本 `R1.0.8`/`R1.0.9`（预发副本演练） | 可回滚且不影响 v1.0 既有数据 | 待实现 |
| G06 | P2 | 字典/参数管理页可见（`portal_lesson_type`、`portal_agent_access_mode`；6 参数内置不可删） | 命中 | 待实现 |

### H 组｜演示重置与守卫（`03` §13.7；RO-01 §4.6 / RO-02）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| H01 | P0 | 预置：qa1_ 新建课时/上传媒体 → `POST /portal/admin/demo/reset`（dev/test profile） | `counts` 仍 20 键且数值不变（`courses:6`、`articles:12`）；课时/媒体引用恢复种子态；**`sys_oss` 全行保留、OSS 对象可回读**；26 智能体回 `A/120` | 待实现 |
| H02 | P1 | 重置后 Redis：门户缓存键清空且含 `portal:media:policy` | 前台即时为种子态 | 待实现 |
| H03 | P1 | 非 dev/test profile 重置 | `500` ＋ `03` §9 HTTP 拒绝语义族表「非 `dev/test` profile」行固定文案（本行不重述字面串）；失败整体回滚 | 待实现 |
| H04 | P2 | 重置前后 OSS 对象清单 diff | 零删除 | 待实现 |

### I 组｜安全与基线最小扩展（`01` §11.7 凭据红线；`03` §13.3/§13.8）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| I01 | P0 | `GET /resource/oss/config`（列表/详情）出参：`secretKey` 置空/掩码、`accessKey` 部分掩码 | 不再原文回显（基线最小扩展）；**保存回传掩码/空值→原值保留**（改其它字段不误清凭据） | 待实现 |
| I02 | P0 | 全链密钥扫描：本轮新增接口出参＋`sys_oper_log`＋`portal_invocation`＋后端日志文件，正则 `LTAI|sk-|[0-9a-f]{32}|Bearer\s+\S{20,}` | 0 命中（占位符 `YOUR_API_KEY` 除外） | 待实现 |
| I03 | P1 | `@Log` 排除：OSS 配置保存、智能体保存的审计参数中无 `accessKey/secretKey/apiKey` 值 | 命中 | 待实现 |
| I04 | P1 | 媒体 URL 公开可读性：新上传对象匿名 GET=200；`prefix='portal'` 路径隔离 | 命中 | 待实现 |

### J 组｜契约文档一致性（QA-1 静态审计，**本轮可先行**）

| ID | P | 用例 | 预期 | 状态 |
|---|---|---|---|---|
| J01 | P0 | 三契约 v1.1 节零密钥复扫（同 I02 正则）＋ v1.0 条目纯追加性（`git diff` 删除行数=0，除旁注行） | 0 命中／纯追加 | **本轮执行** |
| J02 | P1 | CHANGELOG §4 交叉核对表 ↔ RO v1.0 §4 条目逐条对位（含 RO-03 单字段 prompt 口径 vs `docs/05` V3.152 回写） | 无孤儿条目（每条 RO 验收项至少一个契约落点+一个 QA 用例 ID） | **本轮执行** |
| J03 | P1 | 用例集↔契约文案逐字比对（固定失败文案 15 条清单） | 断言文案与契约原文一致，发现偏差→群里报 PM（不自行改契约） | **本轮执行** |

## 三、真调取证单（唯一 1 次，台账 17/500→18/500）

1. 前置：R-01-03-BE 合入部署＋E4 Key 就绪＋「客户背调」后台配置完成（F01 路径，配置操作不计真调）。
2. 执行：`qa1_user` 登录态 `POST /portal/tool/invoke`（SSE），`inputs={"prompt":"<公司名称>"}`；`requestNo=qa1-ro-bailian-<ts>` 唯一。
3. 取证面：SSE 全事件原文、`portal_invocation` 行（含 `duration_ms/result_content` 截断合规）、积分/额度流水前后 diff、无 `chat_session/chat_message` 写入、全链密钥扫描、返回形态判定（Markdown/HTML）。
4. 熔断：失败**不重复真调**；保存现场（请求号、invocation id、错误原文）单行报 `R-QA1｜阻塞｜…｜需 PM 再签`。
5. 预算边界用例（F15/F16/F18/F19 等）一律走 A 模式或 mock 上游，不消耗百炼真调额度。

## 四、追溯矩阵（RO v1.0 验收条目 → 本集用例）

| RO 条目 | 用例 |
|---|---|
| RO-01 §4.1 课时 CRUD/权限 403 | A05、C01–C05、C08–C10、C13 |
| RO-01 §4.2 类型/大小拒＋可回读 | A03、A07–A10、I04 |
| RO-01 §4.3 前台按序/渲染/播放不自动播放 | D01、D02（渲染主体属前端/QA-2，接口面在此） |
| RO-01 §4.4 封面 OSS/回退/601 | C15、D03、D04 |
| RO-01 §4.5 游客免费无记录 | D05 |
| RO-01 §4.6 种子演示＋重置保留 | G04、H01–H04 |
| RO-01 §4.7 构建/契约/覆盖 | J01–J03（契约侧）；构建属实现单 |
| RO-02 §4.1 封面上传/回读/占位 | A02、E01、E08 |
| RO-02 §4.2 正文 img/video 保存渲染 | E01、E04、E05、E07 |
| RO-02 §4.3 列表/首页封面（前端主） | E08（接口面） |
| RO-02 §4.4 安全白名单/scheme/越权 | E03–E05、E10、A05、I02 |
| RO-02 §4.5 601 不变 | E09 |
| RO-02 §4.6 限额提示/审计 | A07、A08、A10 |
| RO-03 §4.1 模式选择/校验/置灰回归 | F01–F07 |
| RO-03 §4.2 表单 fieldKey 同名 | F10、F11、F14 |
| RO-03 §4.3 真调 ≥1 | **F14** |
| RO-03 §4.4 失败/退回/超时 30–600 | F15–F19 |
| RO-03 §4.5 幂等 | F13 |
| RO-03 §4.6 可见链路一致 | F09、F10 |
| RO-03 §4.7 构建/契约 | J01–J03 |
| RO-03 §4.8 无密钥泄露 | F20、I01–I03、B05 |
| OSS 前置（编排 §二/CHANGELOG §4.4） | A 组全部、B 组、G03、H01 |

## 五、执行序与出口标准

- 批次：**J 组（即刻）→ G01–G03（SQL 合入即跑）→ A/B/C/D/E（R-OSS-BE、R-01-03-BE 合入后）→ F-1 → H/I → F-2（F14 收尾）**。
- 出口：P0 全绿；P1 失败逐条有缺陷单（DEF-*）或 PM 豁免；F14 有真机原文证据；I02 零命中。
- 报告归档：`docs/qa/RO-QA1-run<批次>-<日期>.md`＋原始 JSON 落 `docs/qa/evidence/`；发现契约缺口→群里报 PM（不自行改契约）。

## 六、J 组执行记录（2027-01-02 15:3x，本机 183，worktree `wt-qa1-ro` @ `test/R-QA1-RO` 基于 cbc0c16）

| ID | 结论 | 证据 |
|---|---|---|
| J01 | **PASS** | `git diff --numstat 19ee7ec d78ecfe -- docs/contracts` → `+798 / -0`（5 文件纯追加，v1.0 条目零改写）；零密钥正则 `LTAI…|sk-…|Bearer …{20,}|accessKeySecret` 扫 5 份契约文件 **0 命中**；`YOUR_API_KEY` 占位仅 CHANGELOG 1 处（允许形态） |
| J02 | **PASS** | CHANGELOG §4 交叉核对表 RO-01×7／RO-02×7／RO-03×8／OSS 前置 7 行逐条与本集 §四追溯矩阵对位，无孤儿 RO 验收条目、无无源用例；RO-03 单字段 `prompt`＝公司名称口径与 E 组拍板一致 |
| J03 | **PASS** | 用例集引用的 35 条固定失败文案在契约 v1.1（`02` §9 / `03` §13 / 既有 §5/§7/§9 节）**全部逐字命中**（grep -oE 全量比对），未发现契约文案缺口，无需报 PM 变更 |

- 本文件即 R-QA1 用例基线；后续批次执行结果按 §五归档为独立 run 报告，不回改写本用例集（文案偏差仅在报 PM 裁定后修订并注版本）。
- 未覆盖声明（残余风险）：三断点视觉/渲染主体断言归 R-QA2（陈圆圆）；构建/类型检查 0 error 属各实现包 DoD；F16/F17 脏数据列改造需 DB 写权限持有人配合执行窗口。
