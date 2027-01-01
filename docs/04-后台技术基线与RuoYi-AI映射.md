# 易运盈跨境服务门户 · 04 后台技术基线与 RuoYi-AI 映射

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.2（文档集 V3.3） |
| 编制日期 | 2027-01-01 |
| 文档状态 | 技术选型已确认（RuoYi-AI + MySQL + Redis + 一期仅阿里云百炼）；本文转为实施映射基线，接口 / 部署 / 表设计定稿见 `05`、`06` |
| 基线代码 | `D:/work/workspace/yiyunying_work/跨境导航/ruoyi-ai`（本地克隆，分支 main，HEAD `c61adb7`，revision 3.1.0）；引入仓库后位于 `waimao789/ruoyi-ai/` |
| 关联文档 | `01-项目需求说明书（PRD）.md`、`02-原型设计说明.md` 第 5 章、`03-一期实施规划.md`、`05-技术方案与集成设计.md`、`06-数据库设计与缓存约定.md` |
| 安全约定 | 本文不记录任何账号、口令、密钥、令牌与真实 API Key；模型密钥只存在于 `chat_model.api_key`；环境凭据（含已授权记录的本机开发口令）见 `09` §2 |

## 本文结构

| 章节 | 讲什么 | 主要读者 |
|---|---|---|
| §1 本文作用与边界 | 只回答「原型页 / 列 → 基线表 / 接口」，其余见 `05`、`06` | 全员 |
| §2 基线项目概况 | 模块结构、版本、端口、既有能力清单（已核实） | 后端 |
| §3 本机环境现状 | JDK / Maven / MySQL / Redis / Docker 探测结果（无凭据） | 后端 |
| §4 原型后台 20 页与基线对应关系 | 逐页：复用 / 扩展 / 新建，表与接口前缀 | 前端 B、后端 |
| §5 AI 能力字段级映射 | 供应商 / 模型 / 智能体 / MCP 字段对照，5.5 为百炼四条实测差异 | 后端 B |
| §6 需要二次开发的差异清单 | 无积分表、无邮箱注册、无唯一索引、无 Key 轮转等 | 后端 |
| §7 二次开发约束 | 不改基线内部逻辑、新增走门面层等 5 条 | 后端 |
| §8 待决策项（收口状态） | T1–T7 已收口 / 待签字状态，与 `05` §14 对齐 | PM、后端 |

## 1. 本文作用与边界

1. 记录已选定的后台技术基线 (RuoYi-AI) 与高保真原型后台 20 个页面之间的对应关系, 供后续技术方案与二次开发直接引用。
2. 只回答「原型这一页 / 这一列, 在基线里对应哪张表、哪个接口前缀、需要新建还是扩展」；接口设计、表结构、缓存与部署方案见 `05`、`06`, 不在本文重复。
3. 原型仍是唯一评审载体: 表结构与字段口径若与 `02-原型设计说明.md` 第 5 章冲突, 以原型与 02 文档为准并回改本文。
4. 老板侧 V6.0 / V6.1 生成的代码一律不采用; 基线代码只作为框架与既有能力复用来源。
5. 本文不记录账号、口令、密钥、令牌等敏感信息。本机开发环境的数据库与 Redis 凭据按项目负责人 2027-01-01 授权，唯一记录处为 `09` §2；测试与生产凭据、百炼 API Key 一律不入文档与仓库。

## 2. 基线项目概况 (已核实)

| 项 | 内容 |
|---|---|
| 项目形态 | Maven 多模块单体应用, 前后端分离 |
| 核心版本 | Spring Boot 3.5.8, Java 17, MyBatis-Plus 3.5.14, Sa-Token, Langchain4j |
| 存储 | MySQL 8.0 + Redis; 向量库可选 Milvus / Weaviate / Qdrant |
| 后端模块 | `ruoyi-admin` (启动与配置), `ruoyi-common` (25 个公共子模块, 含 chat / satoken / tenant / oss / log / mybatis / redis 等), `ruoyi-modules` (`ruoyi-chat` `ruoyi-system` `ruoyi-workflow` `ruoyi-aiflow` `ruoyi-generator`), `ruoyi-extend` (monitor-admin, snailjob-server) |
| 管理端前端 | Vue 3 + Vben Admin + element-plus-x, 不在本仓库内, 需另行获取对应前端仓库 |
| 服务端口 | `ruoyi-admin/src/main/resources/application.yml` 中 `server.port: 6039` |
| 初始化 SQL | `ruoyi-ai/docs/script/sql/ruoyi-ai.sql`, 定时任务另见同目录 `snail_job_mysql.sql` |
| 多租户 | `ruoyi-common-tenant` + `sys_tenant` / `sys_tenant_package`, 表普遍带 `tenant_id` |

## 3. 本机环境现状 (2027-01-01 探测)

| 依赖 | 现状 | 说明 |
|---|---|---|
| JDK | 存在 jdk8 / jdk17 / jdk22, `JAVA_HOME` 当前指向 jdk8 | 编译基线需切到 jdk17, 属环境变量切换, 不改代码 |
| Maven | 3.9.6 | 可直接构建 |
| MySQL | 本机 3306 已在运行 | 需新建独立库并导入 `ruoyi-ai.sql` |
| Redis | 6379 未探测到服务 | 基线强依赖 Redis; 本机有 Docker 28.5.1, 可用容器方式补起 |
| 向量库 | 未部署 | 一期不做知识库, 可先不启用 (`application.yml` 向量存储类型可选) |
| 前端仓库 | 未克隆 | 基线仓库为纯后端（无 `package.json`）, 配套管理端前端在其文档中称 `ruoyi-web`, 需另行获取; 获取前后台界面以本项目原型为准 |

## 4. 原型后台 20 页与基线对应关系

复用度取值: 直接复用 = 基线已有表与接口, 界面按原型调整; 扩展 = 基线有表但缺字段或缺校验; 新建 = 基线无对应领域表, 需新增。

| 原型路由 | 后台页面 | 基线主要表 | 基线接口前缀 | 复用度 |
|---|---|---|---|---|
| `#/dashboard` | 运营概览 | 无业务概览表, 数据来自下列各表聚合 | 需新增统计接口 | 新建 |
| `#/categories` | 分类管理 | 无 | 无 | 新建 |
| `#/navs` | 资源导航 | 无 | 无 | 新建 |
| `#/contents` | 资讯内容 | 无 (`sys_notice` 仅为站内公告, 不承担资讯) | 无 | 新建 |
| `#/courses` | 公开课程 | 无 | 无 | 新建 |
| `#/items` | AI 工具管理 | `agent_info` | `/agent/agent` | 扩展 |
| `#/providers` | 模型供应商 | `chat_provider` | `/system/provider` | 直接复用 |
| `#/models` | 模型管理 | `chat_model` | `/system/model` | 扩展 |
| `#/mcp` | MCP 工具 | `mcp_tool_info` | `/mcp/tool` | 直接复用 |
| `#/users` | 用户管理 | `sys_user` `sys_user_role` `sys_dept` `sys_role` | `/system/user` | 扩展 |
| `#/rules` | 积分规则 | 无 (`sys_config` 可承载部分开关) | `/system/config` | 新建 |
| `#/invocations` | 调用记录 | 部分可关联 `chat_message` / `trace_*` | `/chat` | 新建 |
| `#/depts` | 组织架构 | `sys_dept` | `/system/dept` | 直接复用 |
| `#/roles` | 角色权限 | `sys_role` `sys_role_menu` `sys_role_dept` | `/system/role` | 直接复用 |
| `#/menus` | 菜单权限 | `sys_menu` | `/system/menu` | 直接复用 |
| `#/tenants` | 企业管理 | `sys_tenant` `sys_tenant_package` | `/system/tenant`, `/system/tenant/package` | 直接复用 |
| `#/dict` | 字典管理 | `sys_dict_type` `sys_dict_data` | `/system/dict/type`, `/system/dict/data` | 直接复用 |
| `#/configs` | 参数设置 | `sys_config` | `/system/config` | 直接复用 |
| `#/loginlogs` | 登录日志 | `sys_logininfor` | `/monitor/logininfor` | 直接复用 |
| `#/logs` | 审计日志 | `sys_oper_log` | `/monitor/operlog` | 直接复用 |

### 4.1 复用优先策略 (项目负责人 2027-01-01 确认)

后台以 RuoYi-AI 现成模块与页面为主, 能复用的尽量复用, 目的是压缩后台开发量。执行口径:

| 策略 | 页面 | 要求 |
|---|---|---|
| 直接沿用基线页面 | 组织架构、角色权限、菜单权限、企业管理、字典管理、参数设置、登录日志、审计日志、模型供应商、MCP 工具 | 表、接口、权限标识、列表列与操作项一律按基线, 只做文案与视觉对齐; 不新增基线没有的字段与交互 |
| 沿用基线 + 最小扩展 | 模型管理 (加 `status` 与最大输出两列) 、用户管理 (`sys_user` 加门户用户类型与积分/额度展示) 、AI 工具管理 (`agent_info` 加计费与输入字段配置) | 扩展列逐条列入 6.3 与 5.x, 每加一列都要说明为什么基线字段不够用; 能用字典 / 参数承载的不新建列 |
| 必须新建 | 运营概览、分类管理、资源导航、资讯内容、公开课程、积分规则、调用记录 | 基线无对应领域表; 沿用基线的 CRUD 分层 (Controller / Service / Mapper / BO / VO) 、分页与导出方式、`@Log` 留痕与 `@SaCheckPermission` 命名, 不自造框架 |

配套约束:

1. 原型中与基线重复或可由基线字段承载的交互已删除, 例如供应商级默认密钥、模型页重复的启用列。
2. 列表页统一采用基线的开关切状态方式, 不再同时放开关与状态文本列。
3. 新页面优先复用基线已有的通用组件与弹窗形态 (树形选择、字典下拉、导出、批量删除确认) , 不另起一套 UI 规范。
4. 一期不进后台的基线能力 (见 6.5) 不在原型中留占位入口, 避免产生无效开发量。

## 5. AI 能力字段级映射 (已按 SQL 与实体核实)

### 5.1 chat_provider (模型供应商)

| 基线字段 | 原型字段 | 说明 |
|---|---|---|
| `provider_name` | 供应商名称 | 一致 |
| `provider_code` | 供应商编码 | 原型用它过滤模型, 与 `chat_model.provider_code` 对应 |
| `provider_icon` | 图标 | 一致 |
| `provider_desc` | 描述 | 一致 |
| `api_host` | 网关地址 | 一致 |
| `status` | 状态 | 基线为 `0 正常 / 1 停用`, 原型展示为启用 / 停用 |
| `sort_order` | 排序 | 一致 |
| 无 | 已取消 | 原型曾设供应商级默认密钥占位, 按复用优先原则删除; 密钥只在模型上配置, 见 6.2 |

### 5.2 chat_model (模型管理)

| 基线字段 | 原型字段 | 说明 |
|---|---|---|
| `category` | 模型类别 | 对话 / 向量 / 重排序 / 图像 / 视频 / 语音, 决定是否显示向量维度与识图开关 |
| `model_name` / `provider_code` | 模型名称 / 供应商 | 一致 |
| `model_describe` | 说明 | 一致 |
| `model_dimension` | 向量维度 | 仅向量类别需要, 原型保存时校验必填 |
| `model_show` | 前台可选 | 基线 `Y / N`, 原型为开关 |
| `api_host` | 请求地址 | 留空表示沿用供应商网关, 为原型的默认逻辑; 百炼对话路径实际不读取该列, 见 5.5 |
| `api_key` | 密钥掩码 | 基线按模型存密钥; 原型仅存掩码占位, 真实密钥不落原型; 日志已有 `excludeParamNames = {"apiKey"}` 的先例, 二次开发沿用 |
| `supports_vision` | 支持识图 | 仅对话类别展示 |
| `sort_order` | 显示顺序 | 一致 |
| 无 | 状态 (单个开关) | 基线 `chat_model` 无 `status` 列; 原型已把原先重复的「启用开关 + 状态文本列」收敛为一个状态开关, 是本页唯一的状态扩展列, 见 6.1 |
| 无 | 最大输出 | 基线无对应列, 保留为扩展列 (调用上下文上限口径) |

### 5.3 agent_info (AI 工具管理)

| 基线字段 | 原型字段 | 说明 |
|---|---|---|
| `agent_name` / `agent_describe` / `agent_show` | 名称 / 描述 / 图标 | 一致 |
| `model_id` | 绑定对话模型 | 指向 `chat_model.id` 且 `category = chat`; 原型按供应商过滤并拦截跨供应商 |
| `enable_thinking` | 深度思考 | `0 / 1`, 字段一致; qianwen provider 当前未消费该开关, 见 5.5 |
| `system_prompt` | 系统提示词 | 一致 |
| `mcp_tool_ids` | 可调用 MCP 工具 | JSON 数组存 `mcp_tool_info.id`, 与原型多选一致; 停用的 MCP 工具不可新选 |
| `skill_names` / `knowledge_ids` | 未进入一期界面 | 一期不纳入磁盘技能与知识库 |
| `status` | 状态 | 一致 |
| 无 | 分类 / 输出格式 / 单次积分 / 免费额度 / 输入字段 / 首页固定位 / 热度与评分 | 门户侧扩展项, 见 6.3 |

### 5.4 mcp_tool_info (MCP 工具)

| 基线字段 | 原型字段 | 说明 |
|---|---|---|
| `name` / `description` | 工具名称 / 描述 | 一致 |
| `type` | 类型 | `LOCAL` / `REMOTE` / `BUILTIN` |
| `status` | 状态 | `ENABLED` / `DISABLED`, 与原型启用 / 停用一致 |
| `config_json` | 服务地址 + 传输方式 | 原型把 `config_json` 拆成可见字段展示, 服务层负责解析与回写 |
| `tenant_id` / `del_flag` | 不在界面展示 | 逻辑删除与租户隔离沿用基线机制 |

### 5.5 百炼（`qianwen`）接入的已核实差异（开发前必读）

一期只用阿里云百炼，以下四条按基线源码与种子 SQL 实测确认, 与原型界面存在口径差:

| 项 | 基线实情 | 对原型后台的影响 |
|---|---|---|
| 网关地址 | `QianWenChatServiceImpl` 构建对话模型时只传 `apiKey` 与 `modelName`, **不传 `baseUrl`**, 实际端点由 SDK 内置默认决定（百炼 Rerank 与多模态 Embedding 才读 `api_host`） | 供应商页 / 模型页的「网关地址」列对百炼对话仅展示、不生效, 需在表单说明中注明 |
| 深度思考 | `agent_info.enable_thinking` / `ChatRequest.enableThinking` 在 atlas、custom_api、anthropic、deepseek 等 provider 中被消费, **qianwen provider 完全忽略** | AI 工具编辑弹窗的「深度思考」开关对百炼无效, 一期保留字段并注明, 或按 `05` §14 T11 二开透传 |
| 模型密钥 | 单模型单 `api_key`, 无 Key 池、轮转与故障切换（同名测试类实测的是 embedding / rerank 缓存失效）; 运维仅有 `PUT /system/model/batchKeyByProvider` 批量覆盖 | 模型管理页不做多 Key 配置; Key 失效属运维事件, 预案见 `05` §9 第 2 条与 T10 |
| 种子数据 | `chat_provider` 有百炼行（id=14、`provider_code: qianwen`、`api_host: https://dashscope.aliyuncs.com`、状态正常）, 但 `chat_model` **无任何 qianwen 模型行**; 基线 `chat.default-model` 指向非百炼模型 | 上线前必须在后台新增百炼对话模型并配置密钥, 同时改默认模型, 否则调用直接失败 |

其余: 密钥只从 `chat_model.api_key` 读取, 配置文件与环境变量不参与解析; `ChatModelVo.apiKey` 已标 `@JsonProperty(access = WRITE_ONLY)`, 列表与导出不回显。

## 6. 需要二次开发的差异清单

### 6.1 模型启用状态 (已按复用优先收口)

`chat_model` 只有 `model_show` (是否在前台可见), 没有可用性字段。原型原先同时存在「启用开关」与「状态文本列」, 语义重复, 现已收敛为单个状态开关列。落地结论: 给 `chat_model` 增加一个 `status` 列 (0 正常 / 1 停用, 与 `chat_provider.status` 同风格), 这是模型页唯一的状态扩展列; 不再引入第二套启停字段。

### 6.2 供应商默认密钥 (已按复用优先取消)

原型原先在供应商上提供默认密钥占位并要求新增模型时下发, 需要额外一张扩展列与下发逻辑, 收益低。现按基线口径执行: 密钥只存在于 `chat_model.api_key`, 供应商页与表单不再出现密钥字段, 模型未配置密钥时列表显示「待配置」。真实密钥的存储加密与脱敏返回方式见 `05` §9。补充: 基线每个模型只有一个密钥, **无多 Key 轮转与故障切换**, Key 失效即该模型全线不可用, 运维手段仅有按供应商批量覆盖的接口（见 5.5 与 `05` §14 T10）。

### 6.3 门户内容域 (基线完全没有)

需新建以下领域对象, 表名建议统一前缀并沿用基线公共字段 (`tenant_id` `create_dept` `create_by` `create_time` `update_by` `update_time` `remark`, 需要逻辑删除的加 `del_flag`)。逐表字段、类型、索引与唯一键已在 `06` §3–§4 定稿, 本表保留作页面追溯:

| 领域对象 | 支撑的原型页面 | 要点 |
|---|---|---|
| 资源导航分类 | `#/categories` `#/navs` | 停用分类后前台整体隐藏 |
| 资源导航站点 | `#/navs` | 外链, 免登录免积分 |
| 资讯频道与文章 | `#/contents` | 频道 (资讯 / 政策 / 全球市场)、来源与来源链接、发布日期、快照日期、地区、行业、标签 |
| 公开课程与大纲 | `#/courses` | 讲师、层级、课时、时长、简介、有序大纲 |
| 工具箱目录 | `#/items` 工具箱视图 | 16 个业务环节 × 5 类形态 × 优先级, 一期仅目录 |
| 积分规则 | `#/rules` | 注册赠送、每日登录赠送、前台公告 |
| 积分账户与流水 | `#/users` `#/me/ledger` | 整数积分 + 可调账原因, 与 `sys_user.user_balance` 的浮点余额语义不同, 不复用该列 |
| 免费额度 | `#/items` `#/me` | 按工具维度的额度类型与次数 |
| 调用记录 | `#/invocations` | 输入、输出格式、计费与失败退回, 可与 `chat_message` 关联 |
| 智能体扩展配置 | `#/items` | 分类、输出格式 (Markdown / HTML)、单次积分、免费额度、输入字段定义 (建议独立子表)、首页固定位 |

### 6.4 门户用户与登录

1. `sys_user` 已有 `user_type` (枚举取值 `sys_user` / `app_user`) 与 `open_id`, C 端用户与后台账号同表, 门户侧写 `app_user`, 原型「用户管理」同表维护两类账号与此一致。该表**只有主键索引**, `user_name` 与 `email` 均无唯一约束, 邮箱注册需自建唯一索引, 细节与存量空邮箱的坑见 `06` §5 第 1 条。
2. 基线**有**注册端点 `POST /auth/register`, 但只支持「用户名 + 密码」, 请求体无 email 字段, 且受 `sys.account.registerUser` 开关控制（种子默认关闭）。一期「邮箱 + 密码、无验证码、昵称自动生成」的门户注册属二开范围, 不是配置项; 基线的邮箱能力（`grantType=email` 登录策略与邮箱验证码端点）只处理已存在用户的登录, 不会建号, 且 SMTP 默认关闭。方案见 `05` §9 第 5 条。
3. 登录令牌沿用 `sys_client` (`grant_type` `device_type` `active_timeout` `timeout`) + Sa-Token。已定: 门户前台与后台各用一条 `sys_client` 记录, 基线全局拦截会校验登录态与 `clientid` 一致, 门户接口必须带门户客户端标识（`05` §9 第 6 条、`06` §5 第 6 条）。
4. 游客浏览公开内容不产生账号, 使用消耗类能力时才要求登录并回跳保留输入。

### 6.5 一期不纳入的基线能力

知识库 (`knowledge_*`)、在线用户 (`SysUserOnlineController`)、岗位管理 (`sys_post`)、定时任务 (`sj_*` / snail-job)、代码生成 (`gen_table*`)、工作流 (`flow_*` / warm-flow)、短剧与媒体生成 (`shortdrama` / media 相关接口)、OSS 与站内信 (`sys_oss` `sys_notice`) 一期不进入后台界面, 二期评估。

## 7. 二次开发约束

1. 权限标识沿用基线风格 `模块:实体:动作`, 例如 `system:model:list` `system:model:add` `agent:agent:query`; 原型「菜单权限」页维护的按钮级标识需与之一一对应。
2. 后台写操作沿用 `@Log(title = "...", businessType = ...)` 留痕, 对应原型审计日志页; 含密钥类参数一律 `excludeParamNames` 排除。
3. 新增业务表不改动基线既有表结构语义; 需要扩展基线表时优先加列并保留默认值, 不重命名基线列。
4. 字典优先承载可枚举口径 (模型类别、启用状态、输出格式、频道等), 避免把枚举写死在代码里。
5. 原型中的企业租户与数据范围只做界面预留, 真实隔离能力是否启用在多租户方案中确定。

## 8. 待决策项（V1.1 收口状态）

| 编号 | 事项 | 状态 |
|---|---|---|
| T1 | `chat_model` 只扩展 `status` 与最大输出一列, 不再新增其他状态字段 | 已定 |
| T2 | 供应商不存密钥, 密钥只在 `chat_model.api_key` | 已定 |
| T3 | C 端用户与后台账号是否同用 `sys_user` | 建议口径: 同表, `user_type = app_user`; 待项目负责人签字（`05` §14） |
| T4 | 积分与免费额度的表设计 | 已给出可开发的设计: `06` §4.3–§4.6; 不复用 `sys_user.user_balance` |
| T5 | 管理端前端用 Vben 模板改造还是按原型重写 | 建议: 以配套前端仓库（基线文档称 `ruoyi-web`）为模板按原型改造; **该仓库尚未获取, 属交接阻塞项**（`07` §5 B1） |
| T6 | 是否启用多租户与数据范围真实隔离 | 建议: 保持基线 `tenant.enable: true` 与默认单租户, 一期不做企业间隔离, 「企业管理」页仅作展示维护; 待签字 |
| T7 | 向量库与知识库是否在一期启用 | 已定: 一期不部署、不启用; 基线 `vector-store.type` 默认指向 Weaviate, 部署时不启动该依赖 |

后续新增的 T8–T11（智能体接入模式、结果正文存储、百炼 Key 容灾、深度思考透传）登记在 `05` §14, 与本文一并作为交接确认清单。
