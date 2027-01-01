# 易运盈跨境服务门户 · API / DB 契约包（docs/contracts/）

| 项目 | 内容 |
|---|---|
| 版本 | v1.0-draft（2027-01-01，WP-C01 首版可评审草案；冻结生效时点 = PM 审核通过并合入 `develop` 后） |
| 日期 | 2027-01-01 |
| 负责人 | 乔峰（后端工程师 BE-1，192.168.31.183；接替杨过执行 WP-C01） |
| 状态 | 草案已推送待评审（分支 `contract/WP-C01-api-db-contract`，PR 由 PM 独孤求败创建与评审） |
| 口径来源 | `docs/prd/00-需求基线.md` §7（已签字口径）＞ `docs/06` 数据库与缓存约定 ＞ `docs/05` 技术方案 §6/§7 ＞ `docs/02` 原型设计说明与 `docs/ui/` v1.0 UI 契约 ＞ `docs/03` §5.2 ＞ `docs/04` 基线映射 ＞ 冻结原型源码实测（口径优先级遵循 `docs/README.md` §六.5；技术细节冲突时以 `04`/`05`/`06` 实测为准并回报 PM） |
| 关联契约 | `docs/ui/` v1.0（PR #3，已合入 develop `505c7c0`）：前台 12 路由、后台 20 页、页面状态枚举 |
| 安全约定 | 本目录不含任何账号、口令、密钥、令牌、连接串凭据；Redis / MySQL / 百炼 Key 均以占位符或参数键名引用（`docs/prd/00-需求基线.md` §7 C6 底线） |

## 一、本目录内容（阶段 2 契约冻结 · API / DB 输出）

| 文件 | 内容 | 主要读者 |
|---|---|---|
| [00-README.md](./00-README.md) | 本文件：索引、版本、口径来源与优先级、冻结判定清单、待评审确认项汇总 | 全员 |
| [01-db-schema.md](./01-db-schema.md) | 新建 13 张 `portal_*` 表的字段 / 类型 / 索引 / 唯一键 DDL；基线 5 处扩展列（`agent_info`、`chat_model`、`sys_user`、`sys_client` 等）；13 个字典类型；11 个 `portal.*` 系统参数；初始化 SQL 执行顺序（基线脚本 + `V1.0.0`–`V1.0.5` 共 6 个门户脚本）；种子数量口径（对齐 `docs/03` §5.2 末条）；Redis 键摘要。依据 `docs/06` §3/§4/§5/§7/§8 | 后端（乔峰、虚竹）、DBA、QA |
| [02-api-portal.md](./02-api-portal.md) | `/portal/public/**`（公开只读 16 个）、`/auth/portal/**`（注册/登录/登出/资料/流水/调用/额度 8 个）、`/portal/tool/**`（报价/调用/详情/取消 4 个接口，另含状态机与 `requestNo` 幂等约定）；逐接口方法、路径、鉴权、入参、出参示例、错误文案；SSE 事件序列（`meta` / `content` / `done` / `error`）；`requestNo` 幂等；调用状态枚举（`0` 调用中 / `1` 成功 / `2` 失败 / `3` 超时已退）；积分流水类型；计费口径（先额度后积分、失败退回、两段式事务、惰性重置）；前台 12 路由 → 接口映射 | 前端 A（叶问）、后端、QA |
| [03-api-admin.md](./03-api-admin.md) | 后台 20 页（5 分组）逐页所需接口：`/portal/admin/**` 新建接口（运营概览、分类、导航、资讯、课程、智能体组合保存、门户用户扩展、积分规则/账户/调账/对账、调用记录、演示数据重置）与基线复用映射（`/system/**`、`/agent/**`、`/mcp/**`、`/monitor/**`）；`portal:*` 权限标识登记；删除守卫汇总 | 前端 B（黄飞鸿）、后端、QA |

> 共 4 份文件（含本 README），合计约 1,380 行；所有接口返回统一沿用 `R<T>` / `TableDataInfo`，分页沿用 `PageQuery`，权限标识 `模块:实体:动作`，不新造错误码体系（仅用基线 `200 / 401 / 403 / 500 / 601`）。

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

> 第 7 列为评审中新发现项：前台在线智能体过滤条件 = `agent_info.status='0' AND ext.publish_status='0' AND ext.del_flag='0'`；`portal_agent_ext` 无行不视为在线。**需 PM / 群主确认后写入 `WP-01`**。

## 四、版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0-draft | 2027-01-01 | 首版可评审草案：01 DB 契约（13 表 + 5 处基线扩展 + 7 增量列 + 13 字典 + 11 参数 + 初始化顺序 + 种子数量）、02 前台/账户/工具调用契约与 SSE / 幂等 / 计费口径、03 后台 20 页接口与基线复用映射、00 本索引 |
| v1.0-draft.2 | 2027-01-01 | 回应 PM 补充输入（seq=138，FE 骨架落地确认）：`03` 新增 §12——① 数据守卫引用校验口径（基线已有/需扩展逐项实测，`R.msg` 返回含 `{n}` 的具体原因；部门删除为 `R.warn` code=601）；② 模型按供应商过滤（`/system/model/modelList?providerCode=` 原生支持，返回 `providerCode` 无 `providerId`）；③ 角色「全部权限」= 前端展开完整 `menuIds` 提交（`sys_role_menu` 逐项存储，后端不改基线）；④ 后台登录/会话复用 `/auth/login` + 令牌隔离锚定（`02` §1.2、`03` §1/§12.4）；`03` §7 守卫表按基线实测重写 |

## 五、冻结判定清单（v1.0-draft → v1.0）

参照 `docs/ui/README.md` 的冻结判定格式，满足以下全部条件后由 PM 将版本定稿为 `v1.0`，冻结生效时点 = 合入 `develop`：

- [ ] **PM 审核通过**：4 份文件（含 §六 待评审确认项处理结论）经独孤求败审阅无阻塞项，或阻塞项均已按评审意见修订
- [ ] **增量列确认**：§三 7 个增量列（尤其第 7 列 `portal_agent_ext.publish_status`）经 PM / 群主确认，写入 `WP-01` 种子 SQL（`V1.0.x`）
- [ ] **前端 A 可落地确认**：`02-api-portal.md` 字段名（`courseName`、`subTitle`、`lecturer`、`lessonCount`、`durationMinutes`、`publishStatus` 等）、SSE 事件序列、`requestNo` 幂等重放、搜索分组上限与 `failed` 字段，经前端 A（叶问）确认与 `docs/ui/` v1.0 可对齐
- [ ] **前端 B 可落地确认**：`03-api-admin.md` 20 页接口映射、用户管理「两 Tab」、`portal:*` 权限标识、基线复用扩展字段（模型 `status`/`maxOutput`、用户 `loginEmail`），经前端 B（黄飞鸿）确认
- [ ] **字典与参数一致**：`01-db-schema.md` §6 的 13 个字典类型、§7 的 11 个 `portal.*` 参数与 `02-api-portal.md` §2 枚举取值逐一一致（已自检一致，待评审复核）
- [ ] **无凭据入库**：全目录 grep 无口令 / Key / 令牌 / 连接串凭据（安全红线 C6）
- [ ] **合入 `develop`**：PR 由 PM 创建并合并后，将本行版本与状态由 `v1.0-draft` 改为 `v1.0` 并冻结；此后字段/接口变更须走 WP-15 变更流程（契约破坏性变更须群主拍板）

## 六、待评审确认项汇总

### 6.1 `02-api-portal.md` §8（前台与调用相关）

| # | 事项 | 需谁确认 |
|---|---|---|
| P1 | 首页固定位数量（`agents` 4 / `sites` 10 / `courses` 3）与 `hotKeywords` 6 词为常量口径，需与冻结原型实测核对（出入时只调常量，不改接口结构） | 前端 A / PM |
| P2 | 搜索结果分组上限（10/6/8/6/6）与分组 `failed` 字段为新增约定 | 前端 A |
| P3 | `requestNo` 重复且原记录为终态（失败/超时）时返回普通 JSON `R`（非 SSE），成功时重放 SSE | 前端 A |
| P4 | 资讯正文统一按 Markdown 白名单渲染（无 `content_format` 列）、免责声明为前端固定文案；课程/智能体字段名已对齐数据库驼峰 | 前端 A |
| P5 | 智能体三态发布 `portal_agent_ext.publish_status` 为第 7 个增量列 | PM（同 §三 第 7 列） |

### 6.2 `03-api-admin.md` §11（后台相关）

| # | 事项 | 需谁确认 |
|---|---|---|
| A1 | 用户管理页采用「两 Tab」：门户用户走 `/portal/admin/user/portal/**`，后台账号走基线 `/system/user/**` | 前端 B |
| A2 | 模型 / 供应商 / MCP 删除守卫在基线服务层补拦截（`docs/03` §5.2 第 6 条），属对基线行为的最小扩展 | PM / 后端 |
| A3 | 重置演示数据接口环境限制：暂定 `dev/test` 允许、`prod` 禁用 | PM |
| A4 | 权限标识 `portal:*` 为新模块命名（`docs/04` §7 第 1 条示例为 `agent:agent:*`）；复用 AI 能力沿用基线标识 | PM |
| A5 | 智能体三态发布依赖 `portal_agent_ext.publish_status`（同 P5） | PM |

### 6.3 已闭环：FE 骨架落地确认 4 项（2027-01-01，seq=138）

| 事项 | 结论（详见 `03-api-admin.md` §12） |
|---|---|
| 数据守卫引用校验 | 基线已有项直接复用（内置参数/角色/字典/部门/租户/套餐）；模型/供应商/MCP 由后端门面层补校验；分类/文章/课程/智能体为新建。一律 `R.msg` 返回含 `{n}` 的具体原因，不新增引用数字段；部门删除拦截为 `R.warn` code=601，前端按业务拦截处理 |
| 模型按供应商过滤 | `GET /system/model/modelList?category=chat&providerCode={providerCode}` 原生支持；返回 `providerCode`（无 `providerId`），模型↔供应商关联键即 `providerCode` |
| 角色「全部权限」存储 | `sys_role_menu` 逐项存储；前端「全部权限」展开为完整 `menuIds` 提交，回显由 `checkedKeys` 对比全量菜单判定；后端不改基线 |
| 后台登录/会话锚定 | admin-web 复用 `/auth/login`（`PasswordLoginBody` + `clientid` 头 + `Authorization: Bearer`），与门户 `client_key='portal'` 令牌隔离（`02` §1.2、`03` §1/§12.4） |

## 七、自检红线（起草期已遵守）

1. 所有接口返回 `R<T>` / `TableDataInfo`，分页 `PageQuery`，权限标识 `模块:实体:动作`，不新造错误码体系（`docs/04` §7）。
2. 全部字段名与 `01-db-schema.md` 列一一对应（DB 蛇形 → API 驼峰）；`0/1` 标记字段出参转 `boolean`，状态枚举保持字符串码。
3. 计费口径逐条落入 `02-api-portal.md` §2.3 / §5：先额度后积分、失败退回、幂等 `requestNo`、两段式事务、惰性重置、对账（`docs/05` §7）。
4. 渲染契约落入 `02-api-portal.md` §1 / §5：`output_format` `0` Markdown 白名单渲染 / `1` HTML 沙箱渲染（`docs/05` §6）。
5. 无任何凭据 / Key / 令牌 / 连接串口令入库。