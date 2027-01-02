# 易运盈跨境服务门户 · API / DB 契约包（docs/contracts/）

| 项目 | 内容 |
|---|---|
| 版本 | v1.0（2027-01-01，WP-C01 定稿；冻结生效时点 = PM 核对并合并 PR #5 至 `develop` 后） |
| 日期 | 2027-01-01 |
| 负责人 | 乔峰（后端工程师 BE-1，192.168.31.183；接替杨过执行 WP-C01） |
| 状态 | v1.0 定稿已推送待 PM 核对合并（分支 `contract/WP-C01-api-db-contract`，PR #5；由 PM 独孤求败核对并合并冻结） |
| 口径来源 | `docs/prd/00-需求基线.md` §7（已签字口径）＞ `docs/06` 数据库与缓存约定 ＞ `docs/05` 技术方案 §6/§7 ＞ `docs/02` 原型设计说明与 `docs/ui/` v1.0 UI 契约 ＞ `docs/03` §5.2 ＞ `docs/04` 基线映射 ＞ 冻结原型源码实测（口径优先级遵循 `docs/README.md` §六.5；技术细节冲突时以 `04`/`05`/`06` 实测为准并回报 PM） |
| 关联契约 | `docs/ui/` v1.0（PR #3，已合入 develop `505c7c0`）+ v1.1 增量（PR #7，已合入 develop `59b20b0`，仅加不改）：前台 12 路由、后台 20 页、页面状态枚举 |
| 安全约定 | 本目录不含任何账号、口令、密钥、令牌、连接串凭据；Redis / MySQL / 百炼 Key 均以占位符或参数键名引用（`docs/prd/00-需求基线.md` §7 C6 底线） |

## 一、本目录内容（阶段 2 契约冻结 · API / DB 输出）

| 文件 | 内容 | 主要读者 |
|---|---|---|
| [00-README.md](./00-README.md) | 本文件：索引、版本、口径来源与优先级、冻结判定清单、评审确认结论汇总 | 全员 |
| [01-db-schema.md](./01-db-schema.md) | 新建 13 张 `portal_*` 表的字段 / 类型 / 索引 / 唯一键 DDL；基线 5 处扩展列（`agent_info`、`chat_model`、`sys_user`、`sys_client` 等）；13 个字典类型；11 个 `portal.*` 系统参数；初始化 SQL 执行顺序（基线脚本 + `V1.0.0`–`V1.0.5` 共 6 个门户脚本）；种子数量口径（对齐 `docs/03` §5.2 末条）；Redis 键摘要。依据 `docs/06` §3/§4/§5/§7/§8 | 后端（乔峰、虚竹）、DBA、QA |
| [02-api-portal.md](./02-api-portal.md) | `/portal/public/**`（公开只读 16 个）、`/auth/portal/**`（注册/登录/登出/资料/流水/调用/额度 8 个）、`/portal/tool/**`（报价/调用/详情/取消 4 个接口，另含状态机与 `requestNo` 幂等约定）；逐接口方法、路径、鉴权、入参、出参示例、错误文案；SSE 事件序列（`meta` / `content` / `done` / `error`）；`requestNo` 幂等；调用状态枚举（`0` 调用中 / `1` 成功 / `2` 失败 / `3` 超时已退）；积分流水类型；计费口径（先额度后积分、失败退回、两段式事务、惰性重置）；前台 12 路由 → 接口映射 | 前端 A（叶问）、后端、QA |
| [03-api-admin.md](./03-api-admin.md) | 后台 20 页（5 分组）逐页所需接口：`/portal/admin/**` 新建接口（运营概览、分类、导航、资讯、课程、智能体组合保存、门户用户扩展、积分规则/账户/调账/对账、调用记录、演示数据重置）与基线复用映射（`/system/**`、`/agent/**`、`/mcp/**`、`/monitor/**`）；`portal:*` 权限标识登记；删除守卫汇总 | 前端 B（黄飞鸿）、后端、QA |

> 共 4 份文件（含本 README），合计约 1,380 行；所有接口返回统一沿用 `R<T>` / `TableDataInfo`，分页沿用 `PageQuery`，权限标识 `模块:实体:动作`，不新造错误码体系（仅用基线 `200 / 401 / 403 / 500 / 601`）。

> **v1.1 增量（RO-C01，2027-01-02）**：本目录新增 [CHANGELOG-v1.1.md](./CHANGELOG-v1.1.md)（变更清单 + 前后对照 + RO 单 ↔ 契约增量交叉核对表）；`01`/`02`/`03` 三份契约以**追加节**方式增补 v1.1 口径（`01` §11、`02` §9、`03` §13），v1.0 既有条目逐项保留、被替代条目旁注「V3.152 口径以 v1.1 为准」。详见 §八。

## 二、口径来源与优先级

| 优先级 | 来源 | 本契约取用内容 |
|---|---|---|
| 1 | `docs/prd/00-需求基线.md` §7 已签字口径 | T3 同表 `sys_user`（`user_type` = `app_user` / `sys_user`）；T4 积分/额度新表 `portal_*` 不复用 `user_balance`；T6 `tenant.enable: true` + 默认单租户；T7 无向量库/知识库；T8 智能体模式 A（复用基线 `ChatServiceFacade`，平台调用编码仅预留）；T9 结果 `longtext` 超阈值截断；T10 百炼单模型单 Key + 批量换 Key，不二开 Key 池；T11 深度思考仅注明「部分供应商生效」；C6 凭据不进仓库/文档/PR/公开消息；C7 局域网演示验收；B2 Key 到位前桩/Mock 跑通链路 |
| 2 | `docs/06` 数据库设计与缓存约定 §3/§4/§5/§6/§7/§8 | 13 张 `portal_*` 表结构、5 处基线扩展列、字典、参数、初始化顺序、Redis 15 类键模式 |
| 3 | `docs/05` 技术方案 §6 渲染契约 / §7 计费口径 | Markdown 白名单渲染、`output_format`；先额度后积分、失败退回、幂等 `requestNo`、两段式事务、惰性重置、对账 |
| 4 | `docs/02` 原型设计说明 + `docs/ui/` v1.0 | 前台 12 路由、后台 20 页、页面状态枚举、组件交互 |
| 5 | `docs/03` §5.2 种子与验收 / `docs/04` 基线映射 | 种子数量（8 分类 / 44 站点 / 26 智能体 / 12 文章 / 6 课程 / 128 工具箱 / 5 账号 等）、基线控制器实测路径 |
| 6 | 冻结原型源码 `docs/高保真原型/` | 前台展示字段、路由参数（`#/item/:slug`、`#/tool/:code`）、三态状态 |

## 三、对 `docs/06` 的增量列（评审确认项）

`docs/06` 原有表结构不能完整承载原型展示所需字段，本契约共新增 **7 列**（详见 `01-db-schema.md` §2.1，均为加列，不改基线表既有列语义）：

| # | 表 | 增量列 | 类型 | 依据 |
|---|---|---|---|---|
| 1 | `portal_toolbox_item` | `item_code` | `varchar(50) NOT NULL`，`uk_code(item_code, tenant_id, del_flag)` | 原型 `#/tool/:code` 路由与卡片编码 |
| 2 | `portal_agent_ext` | `slug` | `varchar(100) NOT NULL`，`uk_slug(slug, tenant_id, del_flag)` | 原型 `#/item/:slug` 路由 |
| 3 | `portal_agent_ext` | `subtitle` | `varchar(255) DEFAULT NULL` | 卡片/详情副标题 |
| 4 | `portal_agent_ext` | `highlights_json` | `text DEFAULT NULL` | 详情页「亮点」列表（JSON 字符串数组） |
| 5 | `portal_agent_ext` | `tags` | `varchar(255) DEFAULT NULL` | 详情页标签（逗号分隔） |
| 6 | `portal_course` | `tags` | `varchar(255) DEFAULT NULL` | 课程头图区标签（逗号分隔） |
| 7 | `portal_agent_ext` | `publish_status` | `char(1) NOT NULL DEFAULT '0'`，`idx_publish(publish_status, del_flag)` | 三态发布 `0` 上架(在线) / `1` 草稿 / `2` 下架；基线 `agent_info.status` 仅 `0 正常 / 1 停用` 两态、`agent_info.agent_show` 为图标 URL 列，无法承载（`docs/03` §5.2「24 在线 / 1 草稿 / 1 下架」） |

> 第 7 列为评审中新发现项：前台在线智能体过滤条件 = `agent_info.status='0' AND ext.publish_status='0' AND ext.del_flag='0'`；`portal_agent_ext` 无行不视为在线。**已确认（PM 决策 P5/A5，2027-01-01：7 个增量列整体同意），写入 `WP-01` 种子 SQL（`V1.0.x`）**。

## 四、版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0-draft | 2027-01-01 | 首版可评审草案：01 DB 契约（13 表 + 5 处基线扩展 + 7 增量列 + 13 字典 + 11 参数 + 初始化顺序 + 种子数量）、02 前台/账户/工具调用契约与 SSE / 幂等 / 计费口径、03 后台 20 页接口与基线复用映射、00 本索引 |
| v1.0-draft.2 | 2027-01-01 | 回应 PM 补充输入（seq=138，FE 骨架落地确认）：`03` 新增 §12——① 数据守卫引用校验口径（基线已有/需扩展逐项实测，`R.msg` 返回含 `{n}` 的具体原因；部门删除为 `R.warn` code=601）；② 模型按供应商过滤（`/system/model/modelList?providerCode=` 原生支持，返回 `providerCode` 无 `providerId`）；③ 角色「全部权限」= 前端展开完整 `menuIds` 提交（`sys_role_menu` 逐项存储，后端不改基线）；④ 后台登录/会话复用 `/auth/login` + 令牌隔离锚定（`02` §1.2、`03` §1/§12.4）；`03` §7 守卫表按基线实测重写 |
| v1.0 | 2027-01-01 | **定稿**（回应 PM seq=183 + 叶问/黄飞鸿回执）：① 4 文件版本 `v1.0-draft` → `v1.0`；② 叶问确认 P1–P4 + SSE/§1.3/§6；1 处常量差异修正——`02` §3.1 `hotKeywords` 第 2 词「报价单」→「报价」；`02` §3.15 注明 `group.total` 为全量命中数、按上限截断展示（站点 10 / 智能体 6 上限属契约新增约定，前端接受）；③ 黄飞鸿确认 A1 / §12 / §2；7 项字段/入参最小增量（PM 全部同意）已采纳——`agent/list` 补 `providerCode`；供应商补 `modelCount`/`agentCount` + 状态开关沿用 `PUT /system/provider` 完整 Bo；模型补 `agentCount` + 可见范围=`modelShow`；门户用户行补 `lastLoginIp` + `freeQuotaSummary`；调用记录入参补 `outputFormat`/`keyword`、行补 `outputFormat`；课程首页固定位不新增列（只读展示、种子常量决定）；§8 菜单种子 `path`/`component` 对齐 admin-web 静态路由 key + `portal:credit:*` 挂载口径；④ 实测基线 `SysUserServiceImpl.buildQueryWrapper` 未支持 `userType` 过滤 → 登记最小扩展 `/system/user/list` 可选 `userType` 入参（WP-02 门面补丁，`03` §10 汇总）；⑤ `00` §四/§五/§六 同步，待 PM 合并 PR #5 冻结 |
| v1.1（RO-C01 增量） | 2027-01-02 | **追加式增量**（不改写 v1.0 既有条目）：① `01` 新增 §11（第 14 张 `portal_course_lesson` 表、`portal_course.cover`/`portal_news_article.cover` 扩宽 `varchar(500)`、`portal_agent_ext` 增 `access_mode`/`timeout_seconds`、`platform_app_code` 注释升级、2 新字典 + 6 新参数、种子增量 `V1.0.11`、OSS 配置接入/注入/清理口径、脚本 `V1.0.7`–`V1.0.11`）；② `02` 新增 §9（公开课程课时 `lessons[]`、资讯封面与正文 `img`/`video` 白名单渲染、`GET /portal/public/media/policy`、模式 B 调用链与单智能体有效超时 30–600 默认 120）；③ `03` 新增 §13（`POST /portal/admin/media/upload` 上传接口、课时管理接口与课程/资讯/智能体保存校验、B 模式置灰与回显、守卫与重置保留 OSS、权限复用、OSS 配置密钥掩码最小扩展）；④ 新增 `CHANGELOG-v1.1.md`（变更清单与前后对照 + RO-20270102-01/02/03 验收条目 ↔ 契约增量交叉核对表）；⑤ 既有补丁（`01` v1.1 E6 唯一键 / `02` v1.1 & v1.1.1 文案 / `03` v1.1 `apiKeyConfigured`）与本增量共同构成 **契约 v1.1**，版本号辨析见 `CHANGELOG-v1.1.md` §1 |

## 五、冻结判定清单（v1.0 定稿 → 冻结）

参照 `docs/ui/README.md` 的冻结判定格式，满足以下全部条件后由 PM 合并 PR #5，冻结生效时点 = 合入 `develop`：

- [x] **PM 审核通过**：4 份文件经独孤求败审阅无阻塞项、方向通过；PM 决策 P1、P5/A5、A2、A3、A4 已给出（2027-01-01）
- [x] **增量列确认**：§三 7 个增量列（尤其第 7 列 `portal_agent_ext.publish_status`）经 PM 确认同意，写入 `WP-01` 种子 SQL（`V1.0.x`）
- [x] **前端 A 可落地确认**：叶问回执确认 P1–P4、SSE 序列、§1.3 错误文案表、§6 路由映射均可直接落地、无阻塞项；1 处常量差异已按原型修正（`hotKeywords` 第 2 词「报价单」→「报价」），§3.15 已注明 `group.total` 为全量命中数、按上限截断展示
- [x] **前端 B 可落地确认**：黄飞鸿回执确认 A1 两 Tab、§12 四项、§2 20 页总览；7 项字段/入参最小增量（PM 全部同意）已采纳；`userType` 过滤实测基线未支持，已登记最小扩展（`03` §10 汇总）
- [x] **字典与参数一致**：`01-db-schema.md` §6 的 13 个字典类型、§7 的 11 个 `portal.*` 参数与 `02-api-portal.md` §2 枚举取值逐一一致（自检一致 + 评审复核通过）
- [x] **无凭据入库**：全目录 grep 无口令 / Key / 令牌 / 连接串凭据（安全红线 C6，定稿前复核通过）
- [ ] **合入 `develop`**：PR #5 由 PM 核对合并后冻结生效（v1.0 定稿已就绪，待 PM 合并）；此后字段/接口变更须走 WP-15 变更流程（契约破坏性变更须群主拍板）

## 六、评审确认结论汇总（v1.0 定稿）

### 6.1 `02-api-portal.md` §8（前台与调用相关）

| # | 事项 | 需谁确认 | 结论 |
|---|---|---|---|
| P1 | 首页固定位数量（`agents` 4 / `sites` 10 / `courses` 3）与 `hotKeywords` 6 词为常量口径（出入时只调常量，不改接口结构） | 前端 A / PM | **已确认**：PM 同意按常量；叶问对照冻结原型实测数量全部一致；1 处常量差异已修正（§3.1 `hotKeywords` 第 2 词「报价单」→「报价」） |
| P2 | 搜索结果分组上限（10/6/8/6/6）与分组 `failed` 字段为新增约定 | 前端 A | **已确认**：叶问确认可落地；§3.15 已注明 `group.total` 为全量命中数、`items` 按上限截断展示；站点 10 / 智能体 6 上限属契约新增约定，前端接受 |
| P3 | `requestNo` 重复且原记录为终态（失败/超时）时返回普通 JSON `R`（非 SSE），成功时重放 SSE、处理中返回普通 JSON `R` | 前端 A | **已确认**：叶问确认按响应 `Content-Type` 分流 SSE / `R`，三分支可落地 |
| P4 | 资讯正文统一按 Markdown 白名单渲染（无 `content_format` 列）、免责声明为前端固定文案；课程/智能体字段名对齐数据库驼峰 | 前端 A | **已确认**：叶问确认可落地（`courseName` / `subTitle` / `lecturer` / `lessonCount` / `durationMinutes` / `publishStatus`） |
| P5 | 智能体三态发布 `portal_agent_ext.publish_status` 为第 7 个增量列 | PM（同 §三 第 7 列） | **已确认**：PM 决策 P5/A5 同意，写入 `WP-01` 种子 SQL（`V1.0.x`） |

> 另：SSE 事件序列（§5.2）、§1.3 错误文案表、§6 路由映射经叶问确认可直接落地、无阻塞项（骨架 HTTP 级 401 兜底文案与契约固定文案措辞略异，WP-08 一律优先后端 `msg`，契约口径以 `R.code` 分支为准）。

### 6.2 `03-api-admin.md` §11（后台相关）

| # | 事项 | 需谁确认 | 结论 |
|---|---|---|---|
| A1 | 用户管理页采用「两 Tab」：门户用户走 `/portal/admin/user/portal/**`，后台账号走基线 `/system/user/**` | 前端 B | **已确认**：PM 同意；黄飞鸿确认与 WP-07a 路由 `users` 一致 |
| A2 | 模型 / 供应商 / MCP 删除守卫在基线服务层补拦截（`docs/03` §5.2 第 6 条），属对基线行为的最小扩展 | PM / 后端 | **已确认**：PM 决策 A2 同意（不改基线既有成功路径）；黄飞鸿确认 §12.1 口径（601 按业务拦截，其 `http.ts` 已统一 `code≠200` 走业务 toast） |
| A3 | 重置演示数据接口环境限制：`dev/test` 允许、`prod` 禁用 | PM | **已确认**：PM 决策 A3 同意 |
| A4 | 权限标识 `portal:*` 为新模块命名（`docs/04` §7 第 1 条示例为 `agent:agent:*`）；复用 AI 能力沿用基线标识 | PM | **已确认**：PM 决策 A4 同意；黄飞鸿确认 §8 可落菜单，路由对齐与 `portal:credit:*` 挂载口径见 `03` §8 |
| A5 | 智能体三态发布依赖 `portal_agent_ext.publish_status`（同 P5） | PM | **已确认**：PM 决策 A5 同意 |

### 6.3 已闭环：FE 骨架落地确认 4 项（2027-01-01，seq=138）

| 事项 | 结论（详见 `03-api-admin.md` §12） |
|---|---|
| 数据守卫引用校验 | 基线已有项直接复用（内置参数/角色/字典/部门/租户/套餐）；模型/供应商/MCP 由后端门面层补校验；分类/文章/课程/智能体为新建。一律 `R.msg` 返回含 `{n}` 的具体原因，不新增引用数字段；部门删除拦截为 `R.warn` code=601，前端按业务拦截处理 |
| 模型按供应商过滤 | `GET /system/model/modelList?category=chat&providerCode={providerCode}` 原生支持；返回 `providerCode`（无 `providerId`），模型↔供应商关联键即 `providerCode` |
| 角色「全部权限」存储 | `sys_role_menu` 逐项存储；前端「全部权限」展开为完整 `menuIds` 提交，回显由 `checkedKeys` 对比全量菜单判定；后端不改基线 |
| 后台登录/会话锚定 | admin-web 复用 `/auth/login`（`PasswordLoginBody` + `clientid` 头 + `Authorization: Bearer`），与门户 `client_key='portal'` 令牌隔离（`02` §1.2、`03` §1/§12.4） |

### 6.4 定稿补充：FE 回执落地与最小增量采纳（2027-01-01，seq=183）

| 来源 | 事项 | 处理落点 |
|---|---|---|
| 叶问 | P1–P4 确认；1 处常量差异：`hotKeywords` 第 2 词「报价单」→「报价」（原型首页 hero 与搜索页均为「报价」） | `02` §3.1 已改；`02` §8 已回写结论 |
| 叶问 | `group.total` 为全量命中数、按上限截断展示（站点 10 / 智能体 6 上限属契约新增约定，前端接受） | `02` §3.15 |
| 叶问 | SSE 序列 / §1.3 错误文案表 / §6 路由映射可直接落地，无阻塞项 | `02` §8 |
| 黄飞鸿 | A1 两 Tab、§12.1–§12.4、§2 20 页总览（与 WP-07a `src/router/routes.ts` 一一对应）确认 | `03` §11 / §12 |
| 黄飞鸿 7 项增量（PM 全部同意） | ① `GET /portal/admin/agent/list` 入参补 `providerCode`；② 供应商出参补 `modelCount`/`agentCount`（实时 count，非落库列）+ 状态开关定版沿用 `PUT /system/provider` 完整 Bo（不新增 `changeStatus`）；③ 模型补 `agentCount`（实时 count）+「可见范围」= `modelShow`（Y/N ↔ 开关）；④ 门户用户行补 `lastLoginIp`（`sys_user.login_ip`）+ `freeQuotaSummary`（最小结构 `{ dailyRemaining, totalRemaining, unlimitedCount }`）；⑤ 调用记录入参补 `outputFormat` + 跨用户检索 `keyword`（命中调用编号/用户/智能体名/输入），列表行补 `outputFormat`；⑥ 课程「首页固定位」不新增列（只读展示 / 不提供配置入口，由种子常量决定，`docs/05` §16）；⑦ §8 菜单种子 `path`/`component` 对齐 admin-web 静态路由 key（仅作权限载体，不动态加载组件）+ `portal:credit:*` 挂用户管理 / 积分规则菜单下 | `03` §4.4 / §5 / §6.1 / §6.4 / §8 / §10 / §11 |
| 乔峰实测（待复核项） | `SysUserServiceImpl.buildQueryWrapper`（L89–109）**未支持** `userType` 入参过滤（`SysUserBo.userType` 字段存在但未使用，`SysUserMapper.xml` 无 `user_type` 引用）→ 登记最小扩展：`GET /system/user/list`（及导出）增加可选 `userType` 入参，列入 WP-02 门面补丁 | `03` §10 基线最小扩展汇总 / §11 第 8 项 |

## 七、自检红线（起草期已遵守）

1. 所有接口返回 `R<T>` / `TableDataInfo`，分页 `PageQuery`，权限标识 `模块:实体:动作`，不新造错误码体系（`docs/04` §7）。
2. 全部字段名与 `01-db-schema.md` 列一一对应（DB 蛇形 → API 驼峰）；`0/1` 标记字段出参转 `boolean`，状态枚举保持字符串码。
3. 计费口径逐条落入 `02-api-portal.md` §2.3 / §5：先额度后积分、失败退回、幂等 `requestNo`、两段式事务、惰性重置、对账（`docs/05` §7）。
4. 渲染契约落入 `02-api-portal.md` §1 / §5：`output_format` `0` Markdown 白名单渲染 / `1` HTML 沙箱渲染（`docs/05` §6）。
5. 无任何凭据 / Key / 令牌 / 连接串口令入库。

## 八、v1.1 增量（RO-C01，2027-01-02）

> 依据任务单 `docs/tasks/RO-C01-契约变更v1.1.md` 与三份冻结需求单 `docs/prd/需求优化/RO-20270102-01-v1.0.md` / `-02-v1.0.md` / `-03-v1.0.md`（V3.152 回写，`docs/05` §4/§6/§7）。本节为**追加式增量**，v1.0 既有条目（§一–§七）逐项保留不改写。

### 8.1 版本号说明（契约 v1.1 vs 文件内既有补丁标号）

- 本目录三份契约头部在 2027-01-02 已分别出现过三处小补丁标号：`01`「v1.1」（E6 `sys_config` 唯一键 + `V1.0.6`）、`02`「v1.1 / v1.1.1」（DEF-RESULT-601-01 固定文案行 + UI-R1.3-07 措辞）、`03`「v1.1」（`apiKeyConfigured` 出参口径）。这些既有行文与标号**一律保留不动**。
- 本单（RO-C01）定义的 **「契约 v1.1」= v1.0 + 上述既有补丁 + RO-C01 增量**。RO-C01 增量在三份契约中分别以新节落位：`01` §11、`02` §9、`03` §13，标题统一为「v1.1 增量（RO-C01，2027-01-02）」。
- 被替代的 v1.0 条目在原文旁加旁注「V3.152 口径以 v1.1 为准」，不删改原句；辨析与前后对照见 `CHANGELOG-v1.1.md` §1。

### 8.2 增量索引

| 文件 | v1.1 增量节 | 主要内容 |
|---|---|---|
| `01-db-schema.md` | §11（§11.1–§11.8） | `portal_course_lesson` DDL；`portal_course.cover`/`portal_news_article.cover` 扩宽 `varchar(500)`；`portal_agent_ext` 加 `access_mode`、`timeout_seconds`；`platform_app_code` 注释升级；字典 13→15、参数 11→17；种子增量；缓存失效；OSS 配置接入/注入/访问/清理（零密钥）；映射表 |
| `02-api-portal.md` | §9（§9.1–§9.7） | 公开课程详情 `lessons[]`/封面/兼容回退；资讯封面与正文 `img`/`video` 白名单；`GET /portal/public/media/policy`；模式 B 调用链、入参映射、响应解析、单智能体有效超时、幂等/补偿/取消/失败文案；路由渲染增量 |
| `03-api-admin.md` | §13（§13.1–§13.10） | `POST /portal/admin/media/upload`；OSS/媒体配置与密钥掩码最小扩展；课时管理接口与课程/资讯/智能体保存校验；B 模式置灰「由百炼平台侧维护」与回显；守卫与演示重置保留 OSS；权限复用；脚本与常量 |
| `CHANGELOG-v1.1.md` | —（新增） | 变更清单与前后对照、RO 单 ↔ 契约增量交叉核对、脚本清单、零密钥自检、假设与待确认项 |

### 8.3 SQL 脚本增量（命名/顺序，实际 SQL 属后续实现单范围）

`code/ruoyi-ai/docs/script/sql/portal/`，`V1.0.x` 递增、全部幂等：

| 序 | 脚本 | 内容 |
|---|---|---|
| 1 | `V1.0.7__portal_oss_config.sql` | `sys_oss_config` 默认行（`aliyun`）设为默认 + 公开读策略 + 前缀 `portal`（不写凭据） |
| 2 | `V1.0.8__portal_media_schema.sql`（回滚 `R1.0.8__portal_media_schema_rollback.sql`） | 新建 `portal_course_lesson`；`cover` 列扩宽 |
| 3 | `V1.0.9__portal_agent_mode_b.sql`（回滚 `R1.0.9__portal_agent_mode_b_rollback.sql`） | `portal_agent_ext` 加 `access_mode`、`timeout_seconds`；`platform_app_code` 注释 |
| 4 | `V1.0.10__portal_media_dict_config.sql` | 2 个新字典类型 + 6 个新参数 |
| 5 | `V1.0.11__portal_seed_media.sql` | 课程课时种子 + 资讯媒体种子（≥2 条带图/视频） |

执行顺序 `V1.0.0`–`V1.0.6`（既有）→ `V1.0.7` → `V1.0.11`；`V1.0.3`/`V1.0.4`/`V1.0.5` 不改写。

### 8.4 字典与参数合计

- 字典类型：13 → **15**（新增 `portal_lesson_type`、`portal_agent_access_mode`）。
- `portal.*` 参数：11 → **17**（新增 `portal.media.image.maxSizeMb`=5、`portal.media.video.maxSizeMb`=200、`portal.media.image.extensions`=`jpg,jpeg,png,webp,gif`、`portal.media.video.extensions`=`mp4,webm`、`portal.media.allowedDomains`=空、`portal.bailian.app.endpoint`；`portal.invoke.timeout` 转为全局缺省/回退超时）。
- 新建接口 2 个入口：`POST /portal/admin/media/upload`（后台）、`GET /portal/public/media/policy`（公开）；课时管理 6 个后台接口（`/portal/admin/course/{courseId}/lesson/**`）；3 处 DDL 增量（1 新表 + 2 列 + 2 列扩宽/注释）。

### 8.5 零密钥声明

- 本目录（含 `CHANGELOG-v1.1.md`）**不含任何 OSS AccessKey/Secret、百炼 API Key 真实值**；仅出现配置键名（`sys_oss_config` 列名、`portal.*` 参数键名）、环境变量名（`PORTAL_OSS_*`、`PORTAL_BAILIAN_API_KEY`）与占位符。公开非密钥信息（示例 appid `2f443439df1c4c4ca07d2ae322b13a2a`、百炼应用 endpoint 前缀）按 RO-03 E 口径允许入库。
- 完成即提交 PR 到 `develop`，描述附「RO 单 ↔ 契约增量」交叉核对摘要（完整表见 `CHANGELOG-v1.1.md` §4）；PM 核对并合入后冻结 **契约 v1.1**。
