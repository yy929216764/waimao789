# API 契约 · 03 管理后台接口（新建 `/portal/admin/**` + 基线复用映射）

> 版本：v1.1（v1.0 = 2027-01-01 WP-C01 定稿，冻结生效时点 = PM 合并 PR #5 至 `develop`；**v1.1 = 2027-01-02 PM 裁定模型 `apiKeyConfigured` 出参口径，修复 §4.2 与 §10 自相矛盾，其余条款逐项未改**）
> 来源与优先级：`docs/04` §4/§4.1/§5/§6/§7 > `docs/05` §3/§7/§9 > `docs/02` §5 与 `docs/ui/02` §3 > 基线控制器源码实测；字段名与类型对齐 `01-db-schema.md`（DB 列 → 出参同名驼峰）。
> 范围：后台 20 页（5 分组）所需接口。**直接复用**基线页面只列映射（§10）；**扩展**（模型管理、用户管理、AI 工具管理）与**新建**（运营概览、分类管理、资源导航、资讯内容、公开课程、积分规则、调用记录）给出完整新接口。

## 1. 通用约定

| 项 | 约定 |
|---|---|
| 前缀 | `/portal/admin/**` 为新建；其余为基线既有路径，不改写 |
| 包装 | `R<T>` / `TableDataInfo` / `PageQuery`（同 `02-api-portal.md` §1.1）；`id` 一律字符串输出；`0/1` 标记字段（`official`、`hot`、`top`、`homeFlag`、`refundFlag`）出参转 `boolean`；`tags` 出参 `string[]`、入参 `string[]` |
| 布尔入参同形 | `top`、`official`、`hot`、`homeFlag` **入参亦为 `boolean`**（与出参同形）：查询串 `GET /portal/admin/nav/list?official=&hot=`、`GET /portal/admin/news/article/list?top=` 与保存体 `NavSave.official/hot`、`ArticleSave.top`、`AgentSave.homeFlag`／`PUT /portal/admin/agent/home` 的 `homeFlag` 在服务层均为 `Boolean`；`isDraft`、`status` 类保持字典字符串（`"0"/"1"`/字典值），不做布尔转换。字段类型绑定失败（如 `top=abc`）走基线异常信封 `R.fail(400, "请求参数格式错误")`（`GlobalExceptionHandler.handleHttpMessageNotReadableException`），**非**业务 `500` 文案；该分支属基线通用行为，不作业务断言对象 |
| 鉴权 | 仅**后台账号令牌**可访问；门户令牌访问一律 401/403（`docs/03` §5.4、`docs/ui/02` §3）。后台登录/会话**复用基线** `POST /auth/login`：body `PasswordLoginBody`（`clientId` + `grantType="password"` + `username` + `password`，`tenantId` 可选），请求头 `clientid: <后台 pc 客户端 client_id>`，返回基线 `LoginVo`（`access_token` / `refresh_token` / `expire_in` / `refresh_expire_in` / `client_id` / `scope` / `openid`），后续请求 `Authorization: Bearer <access_token>`；与门户 `sys_client`（`client_key='portal'`）令牌隔离（门户令牌访问 `/system/**`、`/agent/**`、`/mcp/**`、`/monitor/**`、`/portal/admin/**` 一律 401/403，反之亦然） |
| 权限 | 新接口标 `@SaCheckPermission("portal:<实体>:<动作>")`，登记见 §8；复用接口沿用基线标识 |
| 留痕 | 新增/编辑/上下架/调价/调账/重置/调参均 `@Log(title, businessType)` → 审计日志；含密钥参数 `excludeParamNames`（`docs/04` §7 第 2 条） |
| 删除口径 | 逻辑删除写 `del_flag='2'`（`portal_*` 有该列的表）；被引用对象删除拦截返回 `500` + 具体原因（§7） |
| 状态开关 | 统一 `PUT .../changeStatus` 或对应枚举接口，列表用开关调用，不叠加独立状态文本列 |
| 失败文案 | 校验/拦截/保存失败 `R.fail(msg)`（code 500），弹窗不关闭、已填内容保留；列表操作失败 Toast 显示 `msg`（`docs/ui/02` §3） |
| 导出 | 复用基线 Excel 导出约定（`POST .../export`）；新增积分流水、对账异常、门户用户、调用记录 4 类导出 |
| 租户 | 一期单租户；新表 `tenant_id` 由基线多租户插件自动填充，不做跨租户隔离逻辑（`docs/prd/00-需求基线.md` §7） |

## 2. 后台 20 页 → 接口总览（5 分组）

| # | 分组 | 页面 | 新接口前缀 | 复用基线接口 | 权限前缀 |
|---|---|---|---|---|---|
| 1 | 工作台 | 运营概览 | `/portal/admin/dashboard/**` | — | `portal:dashboard:*` |
| 2 | 门户内容 | 分类管理 | `/portal/admin/category/**` | — | `portal:category:*` |
| 3 | 门户内容 | 资源导航 | `/portal/admin/nav/**` | — | `portal:nav:*` |
| 4 | 门户内容 | 资讯内容 | `/portal/admin/news/**` | — | `portal:channel:*`、`portal:article:*` |
| 5 | 门户内容 | 公开课程 | `/portal/admin/course/**` | — | `portal:course:*` |
| 6 | AI 能力 | AI 工具管理 | `/portal/admin/agent/**` | 下拉：`/system/model/modelList`、`/system/provider/list`、`/mcp/tool/options` | `portal:agent:*` |
| 7 | AI 能力 | 模型供应商 | — | `/system/provider/**` | `system:provider:*`（基线） |
| 8 | AI 能力 | 模型管理 | 扩展字段：`/system/model/**` 增 `status`、`maxOutput` | `/system/model/**` | `system:model:*`（基线） |
| 9 | AI 能力 | MCP 工具 | — | `/mcp/tool/**` | `mcp:tool:*`（基线） |
| 10 | 用户与计费 | 用户管理 | `/portal/admin/user/portal/**` | `/system/user/**` | `portal:user:*` + `system:user:*` |
| 11 | 用户与计费 | 积分规则 | `/portal/admin/rule/**` | 读写 `sys_config`（`portal.*`） | `portal:rule:*` |
| 12 | 用户与计费 | 调用记录 | `/portal/admin/invocation/**` | — | `portal:invocation:*` |
| 13 | 系统管理 | 组织架构 | — | `/system/dept/**` | `system:dept:*` |
| 14 | 系统管理 | 角色权限 | — | `/system/role/**` + `/system/menu/roleMenuTreeselect/{roleId}` | `system:role:*` |
| 15 | 系统管理 | 菜单权限 | — | `/system/menu/**` | `system:menu:*` |
| 16 | 系统管理 | 企业管理 | — | `/system/tenant/**`、`/system/tenant/package/**` | `system:tenant:*` |
| 17 | 系统管理 | 字典管理 | — | `/system/dict/type/**`、`/system/dict/data/**` | `system:dict:*` |
| 18 | 系统管理 | 参数设置 | — | `/system/config/**` | `system:config:*` |
| 19 | 系统管理 | 登录日志 | — | `/monitor/logininfor/**` | `monitor:logininfor:*` |
| 20 | 系统管理 | 审计日志 | — | `/monitor/operlog/**` | `monitor:operlog:*` |
| — | 全局 | 重置演示数据（原型「系统设置 → 重置演示数据」） | `POST /portal/admin/demo/reset` | — | `portal:demo:reset` |

> 工具箱（`portal_toolbox_item`，128 项）无后台维护页（20 页不含工具箱管理），数据由种子 SQL 初始化（`01-db-schema.md` §8 `V1.0.3`），后台暂不提供 CRUD；如需加页走 WP-15 变更流程。

## 3. 工作台 · 运营概览

### 3.1 `GET /portal/admin/dashboard/overview`

| 项 | 内容 |
|---|---|
| 权限 | `portal:dashboard:view` |
| 入参 | `days`（可选，统计窗口天数，默认 30，范围 7–90） |
| 出参 `data` | `DashboardVo`（见下） |
| 数据来源 | 各业务表实时聚合（`docs/04` §4 第 1 行） |

```json
{
  "cards": {
    "agentTotal": 26, "agentOnline": 24, "agentDraft": 1, "agentOffline": 1,
    "userTotal": 5, "portalUserTotal": 1, "siteTotal": 44, "articleTotal": 12, "courseTotal": 6,
    "invocationTotal": 4, "invocationSuccess": 3, "invocationFailed": 1, "invocationTimeout": 0,
    "pointsIssued": 190, "pointsConsumed": 8, "pointsBalanceTotal": 90
  },
  "trend": {
    "dates": ["2026-12-03", "…"],
    "invocations": [0, 1, "…"],
    "newUsers": [0, 0, "…"],
    "pointsConsumed": [0, 2, "…"]
  },
  "recentInvocations": [
    { "id": "1004", "agentName": "…", "userNickname": "…", "status": "1", "statusLabel": "成功", "costPoints": 2, "createTime": "…" }
  ],
  "topAgents": [
    { "agentId": "20001", "agentName": "…", "invocationCount": 2, "pointsConsumed": 4 }
  ]
}
```

- `agentOnline/agentDraft/agentOffline` 按 `portal_agent_ext.publish_status`（`0/1/2`）统计；`invocation*` 按 `portal_invocation.status`；`points*` 取自 `portal_credit_record` / `portal_credit_account`。
- `trend` 三个数组与 `dates` 等长（按日，无数据补 0）；`recentInvocations` 取最近 5 条；`topAgents` 取窗口内调用次数前 5（无数据 `[]`）；空库返回全 0 结构体 + 空数组，不报错。

## 4. 门户内容（4 页，新建 `/portal/admin/**`）

### 4.1 分类管理 `portal_nav_category` `/portal/admin/category`

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:category:list` | 入参 `categoryName`、`status`、`pageNum`、`pageSize`；`rows`: `{ id, categoryCode, categoryName, icon, description, sortOrder, status, siteCount, createTime }`（`siteCount` = 该分类下未删除站点数） |
| GET | `/{id}` | `portal:category:query` | 单条（同上行字段） |
| POST | `` | `portal:category:add` | `{ categoryCode, categoryName, icon, description, sortOrder, status, remark }`；`categoryCode` 未删除范围内唯一（重复 → `500 分类编码已存在`），必须为字典 `portal_nav_category_code` 的 8 个值之一（`market/product/marketing/sales/logistics/compliance/store/finance`，否则 `500 分类编码不在允许范围`）；`categoryName` ≤50 字 |
| PUT | `` | `portal:category:edit` | 同 POST + `id`；`categoryCode` 被站点引用后不可改 → `500 分类编码已被站点引用，不可修改` |
| PUT | `/changeStatus` | `portal:category:edit` | `{ id, status }`（`0 启用 / 1 停用`）；停用后前台分类、站点、关联智能体整体隐藏（`docs/03` §5.1/§5.2）；`@Log` |
| DELETE | `/{ids}` | `portal:category:remove` | `ids` 逗号分隔；**下有未删除站点 → 拒绝**：`500 该分类下有 {n} 个站点，请先移除或迁移站点` |

### 4.2 资源导航 `portal_nav_site` `/portal/admin/nav`

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:nav:list` | 入参 `siteName`、`categoryId`、`status`（`0 上架 / 1 下架`）、`official`、`hot`、`pageNum`、`pageSize`；`rows`: `{ id, siteName, siteUrl, logo, summary, tags[], categoryId, categoryCode, categoryName, official, hot, visitCount, sortOrder, status, createTime }` |
| GET | `/{id}` | `portal:nav:query` | 单条 |
| POST | `` | `portal:nav:add` | `{ siteName, siteUrl, logo, summary, tags[], categoryId, official, hot, sortOrder, status }`；`siteUrl` 必须 `http(s)://`（否则 `500 来源链接须为合法的 http(s) 地址`）；`categoryId` 存在且启用（否则 `500 分类不存在或已停用`）；`siteName` 未删除范围内唯一（`500 站点名称已存在`） |
| PUT | `` | `portal:nav:edit` | 同 POST + `id` |
| PUT | `/changeStatus` | `portal:nav:edit` | `{ id, status }`；下架（`status=1`）后前台立即隐藏 |
| DELETE | `/{ids}` | `portal:nav:remove` | 批量逻辑删除 |

### 4.3 资讯内容 `/portal/admin/news`（`portal_news_channel` + `portal_news_article`）

**频道**（种子 3 个：资讯 `news` / 政策 `policy` / 全球市场 `global`）：

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/channel/list` | `portal:channel:list` | `R<List>` 或 `TableDataInfo`：`[{ id, channelCode, channelName, sortOrder, status, articleCount }]`（`articleCount` 为该频道已发布数） |
| PUT | `/channel/changeStatus` | `portal:channel:edit` | `{ id, status }`（`0 启用 / 1 停用`）；停用后前台该频道与文章隐藏；频道增删不开放（`channelCode` 为字典 `portal_news_channel_code` 固定值） |

**文章** `portal_news_article`：

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/article/list` | `portal:article:list` | 入参 `title`、`channelId`、`channelCode`、`status`（`0 已发布 / 1 下架`）、`isDraft`（`0 否 / 1 是`）、`top`（可选）、`beginTime`、`endTime`（按 `publish_date`）、`pageNum`、`pageSize`；`rows`: `ArticleAdminRow` = `{ id, channelId, channelCode, channelName, title, summary, cover, sourceName, sourceUrl, publishDate, snapshotDate, region, industry, tags[], top, isDraft, status, viewCount, createTime, updateTime }`（列表不返回 `content`） |
| GET | `/{id}` | `portal:article:query` | 详情 = `ArticleAdminRow` + `{ content }` |
| POST | `` | `portal:article:add` | `{ channelId, title, cover, summary, content, sourceName, sourceUrl, publishDate, snapshotDate, region, industry, tags[], top, isDraft, status }`；必填：`channelId`（存在且启用）、`title`（≤200）、`content`、`publishDate`；`sourceName` 发布时必填（草稿可空）；`sourceUrl` 可为空、非空须合法 `http(s)`；`region`/`industry` 若填须在字典 `portal_news_region` / `portal_news_industry` 内；`snapshotDate` 缺省=当天；`isDraft='1'` 时 `status` 强制 `'1'`（草稿不进前台）；`status='0'` 且 `isDraft='0'` 即已发布 |
| PUT | `` | `portal:article:edit` | 同 POST + `id` |
| PUT | `/article/changeStatus` | `portal:article:edit` | `{ id, status }`：`0` 发布（同时 `isDraft='0'`）/ `1` 下架；`@Log`；前台缓存失效 |
| DELETE | `/article/{ids}` | `portal:article:remove` | 批量逻辑删除；**已发布（`status='0'`）须先下架** → `500 已发布文章不可删除，请先下架` |

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：`cover` 升级为 OSS 图片 URL（`varchar(500)`，非必填，缺省走占位）；保存时新增封面与正文 `img`/`video` 白名单校验（非法来源拒绝、`autoplay` 自动剥离）；上传走 `POST /portal/admin/media/upload`（`bizType=article`，需 `portal:article:add` 或 `portal:article:edit`）；删除/替换封面不物理删除 OSS 对象。详见 §13.2 / §13.5。

### 4.4 公开课程 `/portal/admin/course`（`portal_course` + `portal_course_outline`）

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:course:list` | 入参 `courseName`、`level`、`status`（`0 上架 / 1 下架`）、`pageNum`、`pageSize`；`rows`: `{ id, courseName, subTitle, lecturer, orgName, cover, level, lessonCount, durationMinutes, tags[], status, sortOrder, outlineCount, createTime, updateTime }` |
| GET | `/{id}` | `portal:course:query` | 详情 = 列表行 + `{ intro, outline: [{ sortOrder, sectionTitle, content }] }`（按 `sortOrder` 升序） |
| POST | `` | `portal:course:add` | `{ courseName, subTitle, lecturer, orgName, cover, level, lessonCount, durationMinutes, tags[], intro, status, sortOrder, outline: [{ sectionTitle, content }] }`；必填 `courseName`（≤200）、`lecturer`、`lessonCount ≥ 1`、`durationMinutes ≥ 1`；`level` 字典 `portal_course_level`（`basic/intermediate/advanced`）；`outline` 整体覆盖保存（数组顺序即 `sort_order`）；`lessonCount` 与大纲条数不强制一致（种子可能存在无大纲课程） |
| PUT | `` | `portal:course:edit` | 同 POST + `id`；`outline` 整体覆盖（同事务先逻辑删后插） |
| PUT | `/changeStatus` | `portal:course:edit` | `{ id, status }`：`0` 上架 / `1` 下架 |
| DELETE | `/{ids}` | `portal:course:remove` | 批量逻辑删除；已上架须先下架（`500 已上架课程不可删除，请先下架`） |

> **课程「首页固定位」口径（v1.0）**：`portal_course` **不新增列**——一期不做首页推荐位可配置（`docs/02` §5 注 / `docs/05` §16）；首页课程固定位由种子常量决定（`02-api-portal.md` §3.1：已上架课程按 `sort_order asc, id asc` 取 3）；课程管理页该列仅只读展示 / 不提供配置入口。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：`cover` 升级为 OSS 图片 URL（可空，无封面回退原图标样式）；新增**课时管理**接口 `/portal/admin/course/{courseId}/lesson/**`（列表/详情/新增/编辑/排序/删除，课时文档或视频二选一）；`lessonCount` 在有课时行后由服务端按有效课时数自动回写；上传走 `POST /portal/admin/media/upload`（`bizType=course`）；删除课程同事务逻辑删除课时、不物理删除 OSS 对象。详见 §13.2 / §13.4。

## 5. AI 工具管理 `/portal/admin/agent`（扩展 + 组合保存）

> `agent_info` 为基线表；门户扩展在 `portal_agent_ext`（1:1 `agent_id`）与 `portal_agent_field`（1:N），见 `01-db-schema.md` §4.1–§4.2。**基线实测**：`agent_info.agent_show` 是 `varchar(255)` 图标/头像 URL（不是上下架开关）、`agent_info.status` 只有 `0 正常 / 1 停用` 两态。因此门户三态发布由 `portal_agent_ext.publish_status` 承载：`0` 上架（在线）/ `1` 草稿 / `2` 下架；`agent_info.status` 保持 `0 正常`（种子全部 `0`）。基线 `/agent/agent` 保持可用，后台页面一律走下列新接口（组合保存三表一致）。

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:agent:list` | 入参 `agentName`、`categoryCode`、`providerCode`（可选，按绑定模型所属供应商编码过滤：`agent_info.model_id ∈ chat_model(id)` 且 `chat_model.provider_code = providerCode`；与模型管理 `providerCode` 同口径）、`publishStatus`（`0 上架 / 1 草稿 / 2 下架`）、`pageNum`、`pageSize`；`rows`: `AgentAdminRow` = `{ id, slug, agentName, subtitle, summary, icon, categoryCode, categoryName, outputFormat, pointsPerCall, quotaType, quotaCount, homeFlag, publishStatus, modelId, modelName, providerCode, providerName, enableThinking, mcpToolIds[], heatScore, rating, invocationCount, sortOrder, createTime, updateTime }` |
| GET | `/{id}` | `portal:agent:query` | 详情 `AgentAdminDetail` = `AgentAdminRow` + `{ description, highlights[], tags[], systemPrompt, platformAppCode, fields: [FieldDef], remark }`；`agent_info` 无行 → 601 |
| POST | `` | `portal:agent:add` | 组合保存（事务，见下） |
| PUT | `` | `portal:agent:edit` | 同 POST + `id` |
| PUT | `/publishStatus` | `portal:agent:edit` | `{ id, publishStatus }`（`0 上架 / 1 草稿 / 2 下架`）；`@Log`；前台缓存失效 |
| PUT | `/home` | `portal:agent:edit` | `{ id, homeFlag, homeSort }`（首页固定位标记与顺序，一期仅标记不提供推荐位/复杂排序，`docs/03` §5.2 倒数第 2 条） |
| DELETE | `/{ids}` | `portal:agent:remove` | 批量逻辑删除（`agent_info` 无 `del_flag`：`ext.del_flag='2'` + `agent_info.status='1'`）；**有调用记录（`portal_invocation` 引用）→ 拒绝**：`500 该智能体已有 {n} 条调用记录，不可删除，请改为下架` |
| GET | `/{id}/fields` | `portal:agent:query` | `R<List<FieldDef>>`（按 `sortOrder`） |
| PUT | `/{id}/fields` | `portal:agent:edit` | 入参 `[{ fieldKey, fieldLabel, fieldType, required, placeholder, defaultValue, options[], minValue, maxValue, sortOrder }]`；整体覆盖保存；`fieldKey` 同智能体内唯一、正则 `^[a-zA-Z][a-zA-Z0-9_]{0,39}$`；`fieldType ∈ {text, textarea, number, select}`（字典 `portal_field_type`）；`select` 必须提供非空 `options` 且 `value` 不重复；允许 0 字段；字段改动不影响历史调用记录（`portal_invocation.input_json` 存快照） |

**保存请求体（POST/PUT `/portal/admin/agent`）**：

```json
{
  "id": "20001",
  "slug": "market-entry-report",
  "agentName": "海外市场进入报告",
  "subtitle": "输入目标国家与品类，生成市场进入策略摘要",
  "icon": "icon-url-or-id",
  "summary": "一句话摘要（≤100 字）",
  "description": "工具说明（写入 agent_info.agent_describe）",
  "categoryCode": "market",
  "outputFormat": "0",
  "pointsPerCall": 2,
  "quotaType": "1",
  "quotaCount": 1,
  "homeFlag": false,
  "homeSort": 0,
  "publishStatus": "0",
  "highlights": ["多维度数据", "附落地建议"],
  "tags": ["市场", "国别"],
  "platformAppCode": "",
  "modelId": "14",
  "enableThinking": false,
  "systemPrompt": "…",
  "mcpToolIds": ["5001"],
  "fields": [
    { "fieldKey": "country", "fieldLabel": "目标国家", "fieldType": "text", "required": true,
      "placeholder": "如：哈萨克斯坦", "defaultValue": "", "options": [], "minValue": null,
      "maxValue": 100, "sortOrder": 1 }
  ],
  "remark": ""
}
```

**保存字段落表**：`agent_info` ← `agentName`(`agent_name`)、`description`(`agent_describe`)、`icon`(`agent_show`)、`modelId`(`model_id`)、`enableThinking`(`enable_thinking` 0/1)、`systemPrompt`(``system_prompt``)、`mcpToolIds`(`mcp_tool_ids` JSON)、`status='0'`；`portal_agent_ext` ← `slug`、`icon`、`summary`、`subtitle`、`highlights_json`、`tags`、`category_code`、`output_format`、`points_per_call`、`quota_type`、`quota_count`、`platform_app_code`、`home_flag`、`home_sort`、`publish_status`、`heat_score`、`rating`、`sort_order`、`remark`。

**保存校验（不通过 → `R.fail(msg)`，弹窗保留）**：

| 校验 | 文案 |
|---|---|
| `slug` 未删除范围内唯一、正则 `^[a-z0-9][a-z0-9-]{1,79}$` | `平台调用编码已存在` / `平台调用编码格式不正确` |
| `categoryCode` 必须为字典 `portal_nav_category_code` 的 8 值之一且该分类启用 | `分类不存在或已停用` |
| `outputFormat ∈ {'0','1'}`；`pointsPerCall` 为 0–9999 整数；`quotaType ∈ {'0','1','2'}`；`quotaCount` 为 0–100000 整数（`quotaType='2'` 时建议 0） | `计费参数不合法` |
| `publishStatus ∈ {'0','1','2'}` | `发布状态不合法` |
| 能力提供方（由 `modelId` 反查 `chat_provider`）存在且 `chat_provider.status='0'` | `所选供应商已停用，无法绑定` |
| `modelId` 存在、`chat_model.category='chat'`、`chat_model.provider_code` 与所选供应商一致、模型 `status='0'`（`docs/03` §5.2 第 5 条） | `仅支持绑定对话类模型` / `所选模型与供应商不匹配` / `所选模型已停用` |
| `mcpToolIds` 每个 ID 存在且 `mcp_tool_info.status='ENABLED'`（停用工具不可新选） | `所选 MCP 工具不存在或已停用` |

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：保存入参新增 `accessMode`（`0` 基线编排 A 默认 / `1` 百炼应用 B）、`timeoutSeconds`（30–600，默认 120）、`providerCode`（可选；B 必填且须为 `qianwen`）；`platformAppCode` 由预留升级为 **B 模式必填**；B 模式下「绑定模型 / 提示词 / MCP 工具 / 深度思考」置灰不可编辑并注明「由百炼平台侧维护」；列表/详情出参回显 `accessMode`、`timeoutSeconds`（详情含 `platformAppCode`）；A 模式既有校验与 26 个种子不变。详见 §13.6。

**模型管理扩展（复用 `/system/model`）**：列表/详情 VO 增加 `status`（`0 正常 / 1 停用`，单状态开关列，`docs/04` §6.1）、`maxOutput`（可空）与 `agentCount`（**实时 count，非落库列**：绑定该模型的智能体数 = `agent_info.model_id = chat_model.id` 且对应 `portal_agent_ext.del_flag='0'` 的智能体数，含草稿/下架）；「可见范围」即基线 `chat_model.model_show`（`Y` ↔ 开关开（可见）/ `N` ↔ 关（隐藏），不改列名与语义）；其余沿用基线 `GET /system/model/list`、`GET /system/model/{id}`、`POST /system/model`、`PUT /system/model`、`DELETE /system/model/{ids}`、`PUT /system/model/batchKeyByProvider`、`GET /system/model/modelList`、`GET /system/model/providerOptions`、`POST /system/model/export`。`apiKey` 出参一律不回显（基线 `WRITE_ONLY`，**掩码串也不返回**）；「是否已配置密钥」改由新增出参 **`apiKeyConfigured: boolean`** 表达，后端判据固定为 `chat_model.api_key IS NOT NULL AND api_key <> ''`（列表与详情同源），前端「待配置」只读该布尔位，**不得**用 `apiKey` 空值推断（出参恒为空会导致永远显示「待配置」，v1.0 该行两处表述自相矛盾，PM 2027-01-02 裁定取此口径，见 `07` V3.26）；模型 `status='1'` 时不可被新绑定、调用前置校验返回 601 `该工具已下架或不存在` 或 500 `模型已停用`（实现按调用前校验统一口径）。

## 6. 用户与计费（3 页）

### 6.1 用户管理（复用 `/system/user` + 门户扩展 `/portal/admin/user/portal`）

复用基线：`GET /system/user/list`、`GET /system/user/{userId}`、`POST /system/user`、`PUT /system/user`、`DELETE /system/user/{userIds}`、`PUT /system/user/resetPwd`、`PUT /system/user/changeStatus`、`GET /system/user/authRole/{userId}`、`PUT /system/user/authRole`、`GET /system/user/deptTree`、`GET /system/user/optionselect`、`POST /system/user/export`（新增后台账号：部门 + 角色 + 只读初始密码展示，`docs/03` §5.2）。

门户扩展：

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/portal/admin/user/portal/list` | `portal:user:list` | 入参 `email`、`nickname`、`status`、`pageNum`、`pageSize`；仅 `user_type='app_user'` 且 `del_flag='0'`；`rows`: `{ userId, email, nickname, avatar, status, points, totalEarned, totalUsed, freeQuotaSummary, invocationCount, registerTime, lastLoginTime, lastLoginIp }`（`email` 取 `login_email`，空时回退 `user_name`；`points` 来自 `portal_credit_account`，无账户显示 `0`；`lastLoginTime` 取 `sys_user.login_date`、`lastLoginIp` 取 `sys_user.login_ip`，均可为 null/空串；`freeQuotaSummary` 见下注） |
| GET | `/portal/admin/user/portal/{userId}` | `portal:user:query` | 详情 = 上行 + `{ quotas: [QuotaRow], recentRecords: [LedgerRow × ≤5] }` |
| POST | `/portal/admin/user/portal/export` | `portal:user:export` | 导出（不含口令/令牌） |
| PUT | `/portal/admin/user/portal/{userId}/status` | `portal:user:edit` | `{ status }`（`0 正常 / 1 停用`），仅门户用户；同步 `sys_user.status` |

> `freeQuotaSummary`（最小可用结构，实时汇总 `portal_free_quota` 当前有效行）：`{ "dailyRemaining": 1, "totalRemaining": 3, "unlimitedCount": 1 }`——`dailyRemaining` = `quota_type='0'` 且 `period` 为当日 `yyyyMMdd` 的行 `GREATEST(total_count - used_count, 0)` 之和（旧周期行按惰性重置口径不计）；`totalRemaining` = `quota_type='1'`（`period='ALL'`）的行 `GREATEST(total_count - used_count, 0)` 之和；`unlimitedCount` = `quota_type='2'`（不限）的有效行数；无有效行时三项均为 `0`；仅作列表展示，明细以详情 `quotas` 为准。

> 后台账号（`user_type='sys_user'`）的增删改查/角色/重置密码/启停全部走基线 `/system/user/**`，不改基线字段语义；用户管理页以两个 Tab（后台账号 / 门户用户）分别对接两组接口（后台账号 Tab 传 `userType=sys_user`，见 §10 最小扩展汇总）。门户用户积分调整在 6.3 `/portal/admin/credit/adjust`。

### 6.2 积分规则 `/portal/admin/rule`

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/detail` | `portal:rule:list` | 出参 `data`：`{ registerGiftEnabled, registerGiftPoints, dailyGiftEnabled, dailyGiftPoints, announcementEnabled, announcementText, updatedBy, updatedTime }`（读自 `sys_config`：`portal.register.gift.enabled/points`、`portal.daily.gift.enabled/points`、`portal.announcement.enabled/text`；读时短缓存 60s） |
| PUT | `` | `portal:rule:edit` | 入参同上 6 个可写字段；校验：积分 0–100000 整数；`announcementText` ≤120 字（`01-db-schema.md` §7）；经 `ISysConfigService` 批量写 `sys_config` 并刷新缓存；`@Log(title="积分规则")` |

> `portal.invoke.timeout`、`portal.invoke.maxInputLength`、`portal.invoke.maxResultLength`、`portal.rate.user.perMinute`、`portal.rate.global.perMinute` 在「参数设置」（基线 `/system/config`）按 `portal.*` 键维护，保存后刷新缓存即时生效；内置 `portal.*` 参数不提供删除入口。

### 6.3 积分账户、流水、调账与对账 `/portal/admin/credit`

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/account/list` | `portal:credit:list` | 入参 `email`、`nickname`、`pageNum`、`pageSize`；`rows`: `{ userId, email, nickname, points, totalEarned, totalUsed, lastChangeTime, version }` |
| POST | `/adjust` | `portal:credit:adjust` | 入参 `{ userId, points(非 0 整数，-100000~100000), reason(必填，2–100 字) }`；`reason` 为空 → `500 调整原因不能为空`；事务：行锁 + 乐观锁更新 `portal_credit_account`（不足扣 → `500 调账后余额不能为负`）→ 写 `portal_credit_record(change_type='admin_adjust', points, balance_after, reason, agent_id=NULL, invocation_id=NULL, create_by=当前后台账号)`；返回 `{ userId, points(调整后余额), recordId }`；`@Log` 记录调整前后余额与原因 |
| GET | `/record/list` | `portal:credit:record:list` | 入参 `userId`、`email`、`changeType`、`invocationId`、`beginTime`、`endTime`、`pageNum`、`pageSize`；`rows`: `LedgerRow` + `operatorName`（`create_by` 解析，仅 `admin_adjust` 有值） |
| POST | `/record/export` | `portal:credit:export` | 导出流水（按上述筛选） |
| GET | `/reconcile` | `portal:credit:reconcile` | 逐用户校验：`points == SUM(record.points)`、`totalEarned == SUM(points>0)`、`totalUsed == SUM(-points where points<0)`；免费额度 `used_count == 消耗次数 - 退回次数`（`≥0`）；出参 `data`：`{ checkedAt, accountCount, ok, anomalies: [{ userId, email, points, ledgerSum, diff, earnedMismatch, usedMismatch, quotaAnomalies: [{ agentId, period, usedCount, refundCount, expectedUsed }] }] }`；无异常 `anomalies=[]`、`ok=true` |
| POST | `/reconcile/export` | `portal:credit:reconcile` | 导出异常明细（无异常时返回 `500 无异常数据` 或空模板，前端提示） |

### 6.4 调用记录 `/portal/admin/invocation`（`portal_invocation`）

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:invocation:list` | 入参 `userId`、`email`、`agentId`、`agentName`、`status`（`0/1/2/3`）、`outputFormat`（可选 `"0"` Markdown / `"1"` HTML）、`requestNo`、`keyword`（可选，跨用户检索：模糊匹配调用编号 `request_no` / 用户邮箱 `login_email` 与昵称 `nick_name` / 智能体名称 `agent_name` / 输入 `input_json`，命中任一即匹配）、`beginTime`、`endTime`、`pageNum`、`pageSize`；默认 `create_time desc`；`rows`: `{ id, requestNo, userId, userNickname, userEmail, agentId, agentName, outputFormat, status, statusLabel, costPoints, costQuota, refundFlag(boolean), durationMs, failReason, createTime, finishTime }` |
| GET | `/{id}` | `portal:invocation:query` | 详情 = 行 + `{ inputValues: {…}, resultContent, contentOmitted(boolean), totalTokens, sessionId, messageId, clientIp, records: [{ id, changeType, changeTypeLabel, points, balanceAfter, reason, createTime }] }`；`resultContent` 超 20000 字符时截断返回并 `contentOmitted=true`（防前端卡死，DB 存全量）；`records` 为该调用关联的扣费/退回流水；加载失败提示 + 重试（`docs/ui/02` §3） |
| POST | `/export` | `portal:invocation:export` | 导出（不含 `resultContent`） |
| POST | `/reconcile/timeout` | `portal:invocation:reconcile` | 手动触发「扫描超时/遗留调用中记录」（与定时任务同一逻辑，幂等）：出参 `{ scanned, failedCount, timeoutCount }` |

## 7. 数据守卫（删除/停用拦截）汇总（`docs/ui/02` §3；基线实测 2027-01-01）

> 统一口径：守卫拦截一律通过 `R.msg` 返回**具体原因文案**（不新增独立「引用数查询」接口；需要数量时把 `{n}` 直接写进 `msg`，前端通用 Toast 展示 `msg` 即可）。注意基线 `SysDeptController.remove` 用 `R.warn(...)` 返回 **code=601**（不是 500），前端请求层须把 601 视为业务拦截（展示 `msg`，不弹网络错误）。

| 对象 | 基线现状（实测） | 拦截结果 | 落点 |
|---|---|---|---|
| 内置参数 `sys_config` | **已有**：`SysConfigServiceImpl` 抛 `内置参数【{configKey}】不能删除` | `500` + 具体键名 | `/system/config` DELETE |
| 角色（已分配用户） | **已有**：`SysRoleServiceImpl` 删除校验 `{roleName}已分配，不能删除!`；禁用校验 `角色已分配，不能禁用!`；系统内置管理员角色标识符不可改 | `500` + 具体角色名 | `/system/role` DELETE / changeStatus |
| 字典类型（已分配数据） | **已有**：`SysDictTypeServiceImpl` 抛 `{dictName}已分配,不能删除` | `500` + 具体字典名 | `/system/dict/type` DELETE |
| 部门 | **已有**：`SysDeptController.remove` 返回 `默认部门,不允许删除` / `存在下级部门,不允许删除` / `部门存在用户,不允许删除` / `部门存在岗位,不允许删除` | **`601`** + 具体原因 | `/system/dept` DELETE |
| 租户 | **已有**：`超管租户不能删除`、`不允许操作管理租户` | `500` + 原因 | `/system/tenant` DELETE / 操作 |
| 租户套餐（在用） | **已有**：`SysTenantPackageServiceImpl` 抛 `租户套餐已被使用` | `500` + 原因 | `/system/tenant/package` DELETE |
| 分类（下有站点） | **新建** | `500 该分类下有 {n} 个站点，请先移除或迁移站点` | `/portal/admin/category` DELETE |
| 文章 | **新建** | `500 已发布文章不可删除，请先下架` | `/portal/admin/news/article/{ids}` DELETE（§4.3 权威路径；新建/编辑为根路径 `/portal/admin/news`，详情 `/portal/admin/news/{id}`） |
| 课程 | **新建** | `500 已上架课程不可删除，请先下架` | `/portal/admin/course` DELETE |
| 智能体（有调用记录） | **新建**（基线 `AgentServiceImpl.deleteByIds` 直接删，无校验） | `500 该智能体已有 {n} 条调用记录，不可删除，请改为下架` | `/portal/admin/agent` DELETE |
| 模型（被智能体绑定） | **扩展基线**（基线 `ChatModelServiceImpl` 删除校验为 TODO） | `500 该模型已被 {n} 个智能体绑定，不可删除` | `/system/model` DELETE（门面层补丁） |
| 供应商（有模型/智能体） | **扩展基线**（基线 `ChatProviderServiceImpl` 删除校验为 TODO） | `500 该供应商下存在 {n} 个模型、{m} 个智能体，不可删除` | `/system/provider` DELETE（门面层补丁） |
| MCP 工具（被智能体引用） | **部分已有**：仅过滤内置工具（`所选工具均为内置工具，不允许删除`），无智能体引用校验 | `500 该 MCP 工具已被 {n} 个智能体引用，不可删除` | `/mcp/tool` DELETE（门面层补丁） |

- 前端：所有拦截以 `msg` 文案展示（弹窗不关闭/列表行保留）；不要求后端提供独立引用数字段；若后续 WP-07 实现需要前置展示引用数，由前端在删除前调用对应列表接口计数（`GET /portal/admin/agent/list?modelId=` 等不在本期范围，按需在 WP-15 变更）。
- 扩展实现层：模型 / 供应商 / MCP 的引用校验为对基线行为的**最小增量**（`docs/03` §5.2 第 6 条），实现优先放模块门面/服务扩展点，不改基线既有成功路径；`{n}` 为本次校验实时 `count` 结果。

## 8. 权限标识登记（新建 `portal:*`；复用项标基线来源）

| 页面/模块 | 权限标识 | 说明 |
|---|---|---|
| 运营概览 | `portal:dashboard:view` | 菜单 |
| 分类管理 | `portal:category:list` / `:query` / `:add` / `:edit` / `:remove` | 菜单 + 按钮 |
| 资源导航 | `portal:nav:list` / `:query` / `:add` / `:edit` / `:remove` | 菜单 + 按钮 |
| 资讯内容 | `portal:channel:list` / `portal:channel:edit`；`portal:article:list` / `:query` / `:add` / `:edit` / `:remove` | 菜单 + 按钮 |
| 公开课程 | `portal:course:list` / `:query` / `:add` / `:edit` / `:remove` | 菜单 + 按钮 |
| AI 工具管理 | `portal:agent:list` / `:query` / `:add` / `:edit` / `:remove` | 菜单 + 按钮（含发布状态、首页固定位、字段配置） |
| 用户管理（门户扩展） | `portal:user:list` / `:query` / `:edit` / `:export` | 基线 `system:user:*` 继续管后台账号 |
| 积分规则 | `portal:rule:list` / `:edit` | 菜单 + 按钮 |
| 积分账户与对账 | `portal:credit:list` / `:adjust` / `:record:list` / `:export` / `:reconcile` | 按钮挂在用户管理 / 积分规则页 |
| 调用记录 | `portal:invocation:list` / `:query` / `:export` / `:reconcile` | 菜单 + 按钮 |
| 重置演示数据 | `portal:demo:reset` | 仅超级管理员角色授权 |
| 复用页 | `system:provider:*`、`system:model:*`、`mcp:tool:*`、`system:user:*`、`system:dept:*`、`system:role:*`、`system:menu:*`、`system:tenant:*`、`system:dict:*`、`system:config:*`、`monitor:logininfor:*`、`monitor:operlog:*` | 沿用基线既有权限标识（`docs/04` §7 第 1 条） |

- 菜单与按钮种子由 `V1.0.4__portal_menu_perm.sql` 写入 `sys_menu` / `sys_role_menu`（`01-db-schema.md` §5 E6、§8；`docs/03` §5.2 重置口径 81 条菜单）：5 个一级分组目录（工作台、门户内容、AI 能力、用户与计费、系统管理）+ 20 个页面菜单 + 各页按钮；角色授权按 `docs/02` §5 权限矩阵（3 类角色）落 `sys_role_menu`。
- **路由对齐口径（v1.0）**：菜单种子的 `path` / `component` 与 admin-web 静态路由 key 对齐（`dashboard` / `categories` / `navs` / `contents` / `courses` / `items` / `providers` / `models` / `mcp` / `users` / `rules` / `invocations` / `depts` / `roles` / `menus` / `tenants` / `dict` / `configs` / `loginlogs` / `logs`，仅作权限载体，admin-web 不动态加载组件）；admin-web 按 `getRouters` / `getInfo` 返回的菜单与权限集合过滤侧栏可见性与按钮显隐。
- **`portal:credit:*` 挂载口径（v1.0）**：`portal:credit:*` 按钮挂在用户管理 / 积分规则菜单下（作为其子菜单按钮），保证 `GET /system/user/getInfo` 能返回对应权限集合。

## 9. 重置演示数据 `POST /portal/admin/demo/reset`

| 项 | 内容 |
|---|---|
| 权限 | `portal:demo:reset`；前端危险操作确认弹窗（红色主按钮，`docs/ui/02` §3） |
| 行为 | 单事务内清空并重建演示种子数据至 `docs/03` §5.2 末条口径：8 分类 / 44 站点全上架 / 26 智能体（`publish_status` 24 上架、1 草稿、1 下架）/ 12 条资讯 / 6 门课程 / 128 项工具箱 / 5 个账号（1 门户用户 90 积分 + 4 后台账号）/ 9 部门 / 6 角色（3 内置）/ 81 条菜单 / 3 企业租户 + 3 套餐 / 3 供应商 + 8 模型 + 4 MCP 工具 / 7 字典类型 + 8 系统参数 / 4 条调用记录 / 7 条登录日志 / 5 条审计日志；同步重建演示用户积分账户（90 积分）与自洽流水（`register_gift +100`、`invoke −10` 等使 `points == SUM(流水)`）；清空/重建门户相关 Redis 缓存键 |
| 出参 | `R<{ resetAt, counts: { categories: 8, sites: 44, agents: 26, articles: 12, courses: 6, toolbox: 128, accounts: 5, depts: 9, roles: 6, menus: 81, tenants: 3, packages: 3, providers: 3, models: 8, mcpTools: 4, dictTypes: 15, configs: 17, invocations: 4, loginLogs: 7, operLogs: 5 } }>` |
| 约束 | 不重置 `sys_client`（保留门户客户端行）、不删除 `portal_*` 字典/参数新增项、不重置当前登录后台账号口令；演示环境专用：拒绝语义见下方「HTTP 拒绝语义族表」（案三由一因一对扩为两因两对 `code`＋固定文案）；整体失败回滚；`@Log` |



**HTTP 拒绝语义族表（§9 · 案三：一因一对 → 两因两对）**

| 场景 | code | msg（固定文案，`{x}` 为变量位） | 配置项 | 消费方（用例 ID） | 前端处理 |
|---|---|---|---|---|---|
| 非 `dev/test` profile 调用重置 | 500 | `当前环境不允许重置演示数据` | — | `ADM-05`／`RO-H03` | 危险操作确认弹窗后 Toast 显示 `msg`；不自动重试 |
| 服务端开关未放行（profile 合法） | 500 | `开关未开启，演示数据重置不可执行` | `portal.demo.reset.enabled` | `RO-H05`（**立案未入库**） | 同上；首词「开关」与上一行「当前」互异，QA 取前缀锚 `/^开关未开启/` |
| `@RepeatSubmit` 幂等拦截（非 §9 门禁之因） | 500 | `不允许重复提交，请稍候再试` | — | `RO-H05`（同上）前置：同 token 两次发射间隔 > 5 s | 提示后人工重试；本支不计入 §9 门禁语义 |

> 本表是 §9 与 §13.7 拒绝文案的**单一来源**：两处的验收判据是「定语与内容不矛盾」，不是「两处文案逐字一致」。
> 前两行的 `msg` 为一等契约字面串，后端不得随意改写（同 `02` §1.3 口径）；源码侧常量锚＝
> `PortalConstants.MSG_DEMO_RESET_PROFILE_BLOCKED`／`MSG_DEMO_RESET_SWITCH_OFF`／`CONFIG_DEMO_RESET_ENABLED`，
> 改文案必留可见 diff。第三行文案来自基线 i18n（`RepeatSubmit.message()` 默认值 `{repeat.submit.message}`
> → `messages*.properties:46`），**不是** `PortalConstants.MSG_RATE_LIMITED`——后者仅由
> `PortalInvokeServiceImpl:138`／`PortalLoginGuard:59` 抛出，`demo/reset` 不经该路（限流面另案登记）。
>
> **消费方列的可解析性（赵飞燕 seq=1168 §二 提出、乔峰 seq=1138 件内原写法为空指，我台第二手已证）**：现头一手
> `git grep -n "ADM-05|RO-H01|RO-H02|RO-H03|RO-H05" 95aba44 -- docs code` ⇒ `ADM-05`＝`50-admin.js:71`、
> `RO-H01`＝`90-ro-regressions.js:769`、`RO-H02`＝`:799`、`RO-H03`＝`:805` 四枚**可解析**；**`RO-H05` 在 `code/qa/**` 与
> `docs/qa/**` 零命中、只在 `docs/07` 台账立案（V3.184⑰p，属主 QA-1、件未入库）**⇒ 第 2／3 行按「立案 ID ∧ 入库状态」两写，
> 等 QA-1 件落地后由她同批改实。**契约的 owner 列不许指向空**（否则 ⑰ad 那条「定语与内容不矛盾」的验收照样绿，因为它比的是文字）。
>
> **test 面落点（PM seq=1146 §二.1 拍 ＋ 赵飞燕 seq=1168 §四 指出我 v1 漏写）**：本仓无 `application-test.yml`
> （现头一手 `ls-tree -r` 仅 dev／prod／base 三枚，乔／赵两台同值）。
> ⇒ test profile 下该键**无 yml 落点、必须显式注入**（环境变量 `PORTAL_DEMO_RESET_ENABLED=true`
> 或启动参数 `--portal.demo.reset.enabled=true`）。取值口径是「非 `true` 即拒」，键缺省即拒＝安全侧，
> 故 test 侧不设落点不产生放行风险；代价是 dev／test 两态可用性等值不成立，另笔登记、不混进案三。
> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：重置重建课程/资讯种子时同步恢复 V1.0.11 课时与媒体引用；**保留全部 `sys_oss` 行与 OSS 对象、不删除任何 OSS 文件**；26 个智能体重置为 `access_mode='0'`、`timeout_seconds=120`；出参 `counts` 仍为 20 个计数键（结构不变）。详见 §13.7。

## 10. 基线复用接口映射（逐页）

| 页面 | 基线接口（前缀与代表端点，均以基线控制器实测为准） | 前端行为要点 |
|---|---|---|
| 模型供应商 | `GET/POST/PUT /system/provider`、`GET /system/provider/{id}`、`DELETE /system/provider/{ids}`、`POST /system/provider/export`、`GET /system/provider/list` | 7 列：供应商 / 接入协议 / 网关地址 / 模型数 / 绑定智能体数 / 状态 / 操作；**无密钥字段**（`docs/03` §5.2 第 3 条）。**最小扩展**：`GET /system/provider/list`（及 `GET /system/provider/{id}`）出参在基线 `ChatProviderVo` 字段外补 `modelCount`（该供应商下 `chat_model.provider_code` 匹配的模型数，`chat_model` 无 `del_flag`，按行数实时 count）与 `agentCount`（绑定该供应商下模型的智能体数：`agent_info.model_id ∈ 该供应商模型` 且 `portal_agent_ext.del_flag='0'`，实时 count），均**非落库列**；**状态开关沿用 `PUT /system/provider` 提交完整 Bo**（不新增 `changeStatus` 接口：列表开关切换时先按 `/{id}` 取详情再回写完整 Bo）；删除守卫见 §7（`{n}` 个模型、`{m}` 个智能体） |
| 模型管理 | `GET /system/model/list`、`/modelList`、`/providerOptions`、`/{id}`；`POST/PUT /system/model`、`DELETE /system/model/{ids}`、`PUT /system/model/batchKeyByProvider`、`POST /system/model/export` | 扩展 `status`（单开关列）、`maxOutput`（可空）与 `agentCount`（**实时 count，非落库列**：`agent_info.model_id = chat_model.id` 且 `portal_agent_ext.del_flag='0'` 的智能体数），列表/详情 VO 同步返回；「可见范围」即基线 `chat_model.model_show`（`Y` ↔ 开关开（可见）、`N` ↔ 关（隐藏））；密钥按模型配置、出参一律不回显（含掩码）、「已配置与否」只读新增出参 `apiKeyConfigured`（见 §4.2 模型管理扩展段与 `07` V3.26）；「网关地址」「深度思考」对百炼不生效——表单说明文案（`docs/04` §5.5）；`status` / `maxOutput` 需落列（`01-db-schema.md` E2） |
| MCP 工具 | `GET /mcp/tool/list`、`/all`、`/options`、`/{id}`；`POST/PUT /mcp/tool`、`DELETE /mcp/tool/{ids}`、`PUT /mcp/tool/{id}/status`、`POST /mcp/tool/{id}/test`、`POST /mcp/tool/export` | `config_json` 拆为服务地址 + 传输方式展示/回写（`docs/04` §5.4）；删除前查 `agent_info.mcp_tool_ids` 引用 |
| 用户管理（后台账号） | `GET /system/user/list`、`/list/dept/{deptId}`、`/{userId}`、`/getInfo`、`/optionselect`、`/authRole/{userId}`、`/deptTree`；`POST/PUT /system/user`、`DELETE /system/user/{userIds}`、`PUT /system/user/resetPwd`、`PUT /system/user/changeStatus`、`PUT /system/user/authRole`、`POST /system/user/export` | 新增后台账号：部门 + 角色 + 只读初始密码；门户用户走 §6.1 新接口；积分调整走 §6.3；后台账号 Tab 传 `GET /system/user/list?userType=sys_user` 与门户用户隔离（**最小扩展**：基线不支持 `userType` 过滤，见下汇总） |
| 组织架构 | `GET /system/dept/list`、`/list/exclude/{deptId}`、`/{deptId}`、`/optionselect`；`POST/PUT /system/dept`、`DELETE /system/dept/{deptId}` | 部门树增删改与守卫（有子级/在职账号拦截） |
| 角色权限 | `GET /system/role/list`、`/{roleId}`、`/optionselect`、`/authUser/allocatedList`、`/authUser/unallocatedList`、`/deptTree/{roleId}`；`POST/PUT /system/role`、`PUT /system/role/dataScope`、`PUT /system/role/changeStatus`、`DELETE /system/role/{roleIds}`、`PUT /system/role/authUser/cancel|cancelAll|selectAll`；菜单树 `GET /system/menu/roleMenuTreeselect/{roleId}` | 权限树形级联、取消目录取消其下菜单与按钮、全选/清空、全部权限回显不丢失（`docs/03` §5.2 第 9 条） |
| 菜单权限 | `GET /system/menu/list`、`/{menuId}`、`/treeselect`、`/getRouters`、`/roleMenuTreeselect/{roleId}`；`POST/PUT /system/menu`、`DELETE /system/menu/{menuId}`、`DELETE /system/menu/cascade/{menuIds}` | 三级树与按钮类型字段联动；新菜单种子（§8） |
| 企业管理 | `GET /system/tenant/list`、`/{id}`、`/dynamic/{tenantId}`；`POST/PUT /system/tenant`、`PUT /system/tenant/changeStatus`、`DELETE /system/tenant/{ids}`；套餐 `/system/tenant/package/**`（list / {id} / POST / PUT / DELETE / changeStatus，按基线控制器） | 默认租户不可删；在用套餐不可删；续期 = `PUT /system/tenant` 改到期字段 |
| 字典管理 | `GET /system/dict/type/list`、`/{dictId}`、`/optionselect`、`DELETE /system/dict/type/refreshCache`；`POST/PUT /system/dict/type`、`DELETE /system/dict/type/{dictIds}`；`GET /system/dict/data/list`、`/{dictCode}`、`/type/{dictType}`；`POST/PUT /system/dict/data`、`DELETE /system/dict/data/{dictCodes}` | 主从维护；`portal_*` 字典由种子写入（`01-db-schema.md` §6） |
| 参数设置 | `GET /system/config/list`、`/{configId}`、`/configKey/{configKey}`；`POST/PUT /system/config`、`PUT /system/config/updateByKey`、`DELETE /system/config/{configIds}`、`DELETE /system/config/refreshCache`、`POST /system/config/export` | `portal.*` 参数唯一性、内置参数不可删；`portal.invoke.*`、`portal.rate.*` 在本页维护并即时生效 |
| 登录日志 | `GET /monitor/logininfor/list`、`DELETE /monitor/logininfor/{infoIds}`、`DELETE /monitor/logininfor/clean`、`GET /monitor/logininfor/unlock/{userName}`、`POST /monitor/logininfor/export` | 解锁与清空 |
| 审计日志 | `GET /monitor/operlog/list`、`DELETE /monitor/operlog/{operIds}`、`DELETE /monitor/operlog/clean`、`POST /monitor/operlog/export` | 关键操作检索（含门户新接口的 `@Log` 记录） |

> 复用接口扩展只**加列、加实时 count 出参字段与可选入参**，不改基线既有字段语义与出参结构（`docs/04` §7 第 3 条）。

**基线最小扩展汇总（WP-02 门面补丁，v1.0 定稿）**

| 扩展项 | 基线现状（2027-01-01 实测） | 最小扩展 | 落点 |
|---|---|---|---|
| `/system/user/list` 按 `userType` 过滤 | **未支持**：`SysUserBo.userType` 字段存在，但 `SysUserServiceImpl.buildQueryWrapper`（L89–109）与 `selectUserExportList` 均无 `userType` 条件，`SysUserMapper.xml` 无 `user_type` 引用；`sys_user.user_type` 列存在（默认 `sys_user`） | `GET /system/user/list`（及 `POST /system/user/export`）增加可选入参 `userType`；`buildQueryWrapper` 在 `user.getUserType()` 非空时追加 `.eq(SysUser::getUserType, ...)`，不传时行为不变 | WP-02 门面补丁 |
| 模型 `status` / `maxOutput` 落列 + `agentCount` 出参 | `chat_model` 仅有 `model_show`（Y/N）；无 `status` / `max_output` 列、无绑定智能体数 | 加列 `status`、`max_output`（`01-db-schema.md` E2）；列表/详情 VO 补 `agentCount`（实时 count，不落列）；`model_show` 映射为「可见范围」开关 | WP-02 |
| 模型 `apiKeyConfigured` 出参（v1.1） | v1.0 §4.2 与 §10 对「apiKey 不回显」与「按 apiKey 空值判断待配置」两处表述自相矛盾；出参恒为空使前端无法区分「未配置」与「已配置但不回显」 | 列表/详情 VO 补 `apiKeyConfigured: boolean`（判据 `api_key IS NOT NULL AND api_key <> ''`），`apiKey` 出参一律不回显且不提供掩码；前端「待配置」只读该布尔位 | WP-02（后端补字段）/ WP-07（前端已防御，待对齐） |
| 供应商 `modelCount` / `agentCount` 出参 + 状态开关 | `ChatProviderVo` 无引用计数；无 `/changeStatus` 接口 | `/system/provider/list` 与 `/{id}` VO 补 `modelCount`、`agentCount`（实时 count，不落列）；状态开关不新增接口，沿用 `PUT /system/provider` 提交完整 Bo | WP-02 / WP-07 |
| 模型 / 供应商 / MCP 工具删除守卫 | 模型、供应商删除校验为 TODO；MCP 仅过滤内置工具（§7、§12.1） | 门面层补引用校验，`R.msg` 返回含 `{n}` 的具体原因 | WP-02 / WP-07 |
| OSS 配置出参密钥掩码（v1.1） | 基线 `/resource/oss/config` 出参 `SysOssConfigVo` 实测回显 `accessKey` / `secretKey` 原文 | 门面补丁：`secretKey` 置空/掩码、`accessKey` 部分掩码；保存时遇掩码或空保留原值；`@Log` 排除 `accessKey`/`secretKey`；不新增接口 | WP-02 / WP-07 |

## 11. 评审确认结论（v1.0 定稿，本文件相关）

> 2027-01-01 定稿：PM 决策与前端 B（黄飞鸿）回执均已到齐，以下各项按结论落入本文件相应章节。

| # | 事项 | 结论 |
|---|---|---|
| 1 | 用户管理「两 Tab」 | **已确认**。PM 同意；黄飞鸿确认与 WP-07a 路由 `users` 一致（门户用户走 `/portal/admin/user/portal/**`，后台账号走基线 `/system/user/**`） |
| 2 | 模型 / 供应商 / MCP 删除守卫在门面层补拦截 | **已确认**。PM 决策 A2 同意（不改基线既有成功路径）；黄飞鸿确认 §12.1 口径（其 `http.ts` 已统一 `code≠200` 走业务 toast，`601` 无需特判） |
| 3 | 重置演示数据环境限制 | **已确认**。PM 决策 A3：`dev/test` 允许、`prod` 禁用 |
| 4 | 权限标识 `portal:*` 命名 | **已确认**。PM 决策 A4：新建领域统一 `portal:<实体>:<动作>`，复用 AI 能力沿用基线标识；黄飞鸿确认 §8 可落菜单，路由对齐与 `portal:credit:*` 挂载口径见 §8（v1.0 补充） |
| 5 | 智能体三态发布 `publish_status` | **已确认**。PM 决策 P5/A5 同意，写入 `WP-01` 种子 SQL（`V1.0.x`） |
| 6 | §12 四项（12.1 守卫与 601 / 12.2 模型按 `providerCode` 过滤 / 12.3 角色展开 `menuIds` / 12.4 后台登录与会话锚定）与 §2 20 页总览 | **已确认**。黄飞鸿逐项确认可落地、无阻塞项；§2 20 个页面 key 与 WP-07a `src/router/routes.ts` 一一对应 |
| 7 | 黄飞鸿 7 项字段/入参最小增量（PM 全部同意） | **已采纳并落入 v1.0**：① §5 `GET /portal/admin/agent/list` 入参补 `providerCode`；② §10 供应商出参补 `modelCount` / `agentCount`（实时 count，非落库列）+ 状态开关定版沿用 `PUT /system/provider` 完整 Bo；③ §5/§10 模型补 `agentCount`（实时 count）+「可见范围」= `modelShow`（Y/N ↔ 开关）；④ §6.1 门户用户行补 `lastLoginIp` 与 `freeQuotaSummary`（最小结构见 §6.1 注）；⑤ §6.4 调用记录入参补 `outputFormat` + `keyword`（跨用户检索口径见 §6.4），列表行补 `outputFormat`；⑥ §4.4 课程「首页固定位」不新增列（只读展示 / 不提供配置入口，由种子常量决定）；⑦ §8 菜单种子 `path`/`component` 对齐 admin-web 静态路由 key + `portal:credit:*` 挂用户管理 / 积分规则菜单下 |
| 8 | `SysUserServiceImpl.buildQueryWrapper` 是否支持 `userType` 过滤（待复核） | **已实测（2027-01-01）**：基线**未支持**（`SysUserBo.userType` 字段存在但 `buildQueryWrapper` L89–109 无该条件，`SysUserMapper.xml` 无 `user_type` 引用）→ 登记**最小扩展**：`/system/user/list`（及导出）增加可选 `userType` 入参，列入 WP-02 门面补丁（见 §10 基线最小扩展汇总） |

## 12. FE 骨架落地确认口径（2027-01-01 补充，回应 WP-C01 补充输入 seq=138）

> 以下 4 项均基于基线源码实测（`code/ruoyi-ai` @ 998adf9），前端 B（admin-web）按此口径对接即可；不新增独立接口、不改基线既有出参结构。
> v1.0 定稿注（2027-01-01）：以下 4 项经黄飞鸿回执逐项确认可落地、无阻塞项。

### 12.1 数据守卫引用校验（逐项见 §7）

| 项 | 结论 |
|---|---|
| 具体原因返回 | 所有守卫拦截均通过 `R.msg` 返回**具体原因文案，含被引用对象名或数量 `{n}`**（如 `该模型已被 2 个智能体绑定，不可删除`、`内置参数【portal.invoke.timeout】不能删除`、`{roleName}已分配，不能删除!`）；**不新增**「引用数」独立返回字段/接口 |
| 基线已有、直接复用 | 内置参数（`sys_config` 删除）、角色（删除 + 禁用已分配校验）、字典类型（已分配）、部门（默认部门/下级部门/存在用户/存在岗位 4 条）、租户（超管租户不可删/不允许操作管理租户）、租户套餐（已被使用） |
| 基线返回码差异 | 部门删除拦截用 `R.warn` → **code=601**，其余为 `ServiceException` → code=500；前端请求层需把 **601 与 500 同等视为业务拦截**（Toast `msg`，不关弹窗/不清表单） |
| 契约新建（`/portal/admin/**`） | 分类（下站点数 `{n}`）、文章（已发布须先下架）、课程（已上架须先下架）、智能体（调用记录条数 `{n}`） |
| 需扩展基线（门面层补丁） | 模型（被智能体绑定数 `{n}`）、供应商（模型数 `{n}` + 智能体数 `{m}`）、MCP 工具（被智能体引用数 `{n}`）；基线 `ChatModelServiceImpl` / `ChatProviderServiceImpl` 删除校验为 `TODO` 占位、`McpToolServiceImpl` 仅过滤内置工具、`AgentServiceImpl.deleteByIds` 直接删 |
| 前端行为 | 直接展示 `msg` 即可，无需先查引用数；如 WP-07 需要前置计数展示，走 WP-15 变更再议 |

### 12.2 模型按供应商过滤

| 项 | 结论 |
|---|---|
| 基线能力 | `GET /system/model/modelList` **已支持** query 参数 `providerCode`（`ChatModelSelectQuery.providerCode`）；`category` 缺省即 `chat`；服务内 `queryAvailableList` 只返回**启用供应商**（`chat_provider.status='0'`）下的模型 |
| 返回字段 | `ChatModelSelectVo` = `{ id, modelName, modelDescribe, providerCode, category, sortOrder }`；**没有 `providerId`**，模型↔供应商的关联键是 **`providerCode`（字符串）**（`ChatModelBo` / `ChatModelVo` 也只有 `providerCode`，无 `providerId`） |
| 前端口径 | AI 工具编辑弹窗：选定供应商后取其 `providerCode`，调用 `GET /system/model/modelList?category=chat&providerCode={providerCode}`；无需拉全量再过滤，但需允许前端二次过滤 |
| 模型管理列表 | `GET /system/model/list` 支持 `providerCode`、`modelName`、`category` 等过滤条件；每行返回 `providerCode`（无 `providerName`），前端用供应商列表 `providerCode → providerName` 本地映射 |
| 新增模型 | 基线 `ChatModelBo.providerCode` 必填并在服务层校验供应商存在且启用（`chatProviderService.requireEnabled`），与契约 §5「保存校验」一致 |

### 12.3 角色「全部权限」存储

| 项 | 结论 |
|---|---|
| 基线存储 | `sys_role_menu` **逐项存 `(role_id, menu_id)`**，无「全部权限」单标记列；`SysRoleBo` 入参为 `menuIds: Long[]` + `menuCheckStrictly: Boolean`；`GET /system/menu/roleMenuTreeselect/{roleId}` 返回 `{ menus, checkedKeys }` |
| 提交口径 | 前端「全部权限」仅作 UI 归一操作：勾选 = 取 `menus` 树展开后的**全部 `menu_id` 列表**，`POST /system/role` / `PUT /system/role` 提交完整展开的 `menuIds` 数组（`menuCheckStrictly=false` 父子联动时须含父目录 id）；**后端不改基线，不支持单标记** |
| 回显口径 | 由 `checkedKeys` 与全量菜单 id 集对比判定是否呈现「全部权限」态；取消目录联动取消其下菜单与按钮在前端完成（`docs/03` §5.2 第 9 条） |

### 12.4 后台登录/会话锚定

- admin-web 复用基线 `POST /auth/login`：body `PasswordLoginBody`（`username` + `password` + `clientId` + `grantType="password"`，`tenantId` 可选）+ 请求头 `clientid: <后台 pc 客户端 client_id>` → 返回 `LoginVo`（下划线字段 `access_token` / `refresh_token` / `expire_in` / `refresh_expire_in` / `client_id` / `scope` / `openid`）；后续请求 `Authorization: Bearer <access_token>`；登出 `POST /auth/logout`；当前用户菜单/权限走 `GET /system/menu/getRouters` 与 `GET /system/user/getInfo`。
- 令牌隔离：后台令牌属基线 `pc` 客户端（`sys_client` id=1），门户令牌属门户专用 `client_key='portal'` 行（`01-db-schema.md` §5 E3）；两类令牌互不通用（见 §1 通用约定与 `02-api-portal.md` §1.2）。

## 13. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）

> 本节为**追加式增量**：§1–§12 的既有条款逐项保留不改写；被替代条目已在对应位置旁注「V3.152 口径以 v1.1 为准」。
> 依据：`docs/prd/需求优化/RO-20270102-01-v1.0.md`、`RO-20270102-02-v1.0.md`、`RO-20270102-03-v1.0.md`、`docs/05` §4/§6/§7（V3.152 回写）；数据面口径见 `01-db-schema.md` §11，前台接口见 `02-api-portal.md` §9。
> 安全约定：本节只出现**配置键名、参数键名、环境变量名与占位符**，不出现任何 OSS AccessKey/Secret、百炼 API Key 真实值。

### 13.1 版本与替代标注

| 项 | 口径 |
|---|---|
| 本文件版本标称 | 头部既有版本行保留（v1.1 = 2027-01-02 `apiKeyConfigured` 出参口径）；「契约 v1.1（RO-C01）」= v1.0 + 既有补丁 + 本节 §13 增量，由 `CHANGELOG-v1.1.md` 统一说明 |
| 被替代条目旁注位置 | §4.3 资讯文章（封面与正文媒体校验）、§4.4 公开课程（课时管理与封面）、§5 智能体保存/详情（接入模式/超时/置灰）、§9 演示重置（媒体保留）、§10 基线最小扩展汇总（OSS 配置密钥掩码） |
| 不变项（红线） | 统一 `R<T>` / `TableDataInfo` / `PageQuery`、错误码 `200/401/403/500/601`、后台令牌与门户令牌隔离、`@Log` 留痕口径、逻辑删除与守卫拦截用 `msg` 给具体原因、权限命名 `portal:<实体>:<动作>`、20 页菜单与 `V1.0.4` 菜单种子均不变；**不新增独立上传权限标识**（复用课程/资讯新增编辑权限） |

### 13.2 媒体上传接口 `POST /portal/admin/media/upload`（新增；OSS 媒体上传基础设施）

| 项 | 内容 |
|---|---|
| 方法与路径 | `POST /portal/admin/media/upload`；`Content-Type: multipart/form-data` |
| 鉴权 | 仅后台账号令牌；门户令牌 → 401/403（同 §1） |
| 权限 | 按 `bizType` 判定（任一满足，`@SaCheckPermission(value={…}, mode=OR)`）：`bizType=course` → `portal:course:add` 或 `portal:course:edit`；`bizType=article` → `portal:article:add` 或 `portal:article:edit`；无权限 → **403**。不新增权限标识，菜单种子不改 |
| 入参 | `file`（multipart 文件，必填）；`bizType`（必填，`course` 课程/课时媒体 ｜ `article` 资讯媒体；决定所需权限） |
| 媒体形态判定 | 按上传文件扩展名（小写、不含点）：命中 `portal.media.image.extensions`（默认 `jpg,jpeg,png,webp,gif`）→ 图片限额；命中 `portal.media.video.extensions`（默认 `mp4,webm`）→ 视频限额；均不命中 → 拒绝 |
| 校验顺序（固定失败文案，`R.fail`，code 500；无权限为 403） | ① 未携带文件/空文件 → `上传文件不能为空`（沿用基线文案）；② `bizType` 缺失或非 `course`/`article` → `业务类型不合法`；③ 无权限 → 403；④ 扩展名不在允许列表 → `不支持的文件类型，仅支持图片 {imgExts} 或视频 {videoExts}`（`{imgExts}`/`{videoExts}` 为当前参数值逗号拼接）；⑤ 超大小：图片 → `文件大小超过图片上限 {n}MB`；视频 → `文件大小超过视频上限 {n}MB`（`{n}` 取 `portal.media.image.maxSizeMb` / `portal.media.video.maxSizeMb`，默认 5 / 200）；⑥ 基线上传异常 → `文件上传失败，请稍后重试` |
| 行为 | 校验通过后调用基线 `ISysOssService.upload(file)`（写 `sys_oss` 行，不改基线实现），对象键按默认 `sys_oss_config` 行 `prefix`（`portal`）与日期路径生成；默认配置行须 `access_policy='1'`（公开可读，见 §13.3） |
| 实际可达上限受容器约束（DEF-RO-MEDIA-01，V3.187 同步） | ⑤ 的逐字限额文案只在**应用层**校验命中时返回；文件若在参数解析阶段就超过容器上限（`spring.servlet.multipart.max-file-size` / `max-request-size`，`ruoyi-admin/src/main/resources/application.yml`），请求在进入服务层前即被拒。**契约的 200MB/5MB 数值不因配置改动**，但「实际可达上限受 `max-file-size` 约束」为现状口径：`max-file-size ≥ portal.media.video.maxSizeMb` 且 `max-request-size ≥ max-file-size`（现值 `210MB` / `220MB`，含表单字段与 multipart 头部余量），由 `ruoyi-admin` 侧 `MultipartUploadLimitMediaPolicyTest` 锁定；若后续上调 `video.maxSizeMb`，须同步上调 multipart 上限，否则超限文件回的是基线通用异常信封而非 ⑤ 的逐字文案 |
| 出参 `data` | `{ url, fileName, ossId, bizType, mediaType("image"｜"video"), size(字节), ext }`；`url` 为 `https` 可访问地址（公开可读）；`ossId` 字符串输出 |
| 留痕 | `@Log(title="门户媒体上传", businessType=INSERT)` 记录文件名/大小/业务类型；不记录任何凭据 |
| 删除/替换口径 | 删除课时/文章、替换封面仅解除数据库引用，**不物理删除 OSS 对象、不删 `sys_oss` 行**；确需清理由系统管理员走基线 `/resource/oss`（`DELETE /resource/oss/{ossIds}`，`system:oss:remove`），见 §13.7 |
| 复用于 | 课程封面、课时封面、课时视频、资讯封面、资讯正文图片/视频（`bizType` 按所属内容域选择 `course`/`article`） |

```text
POST /portal/admin/media/upload
Content-Type: multipart/form-data; boundary=----x

------x
Content-Disposition: form-data; name="bizType"

course
------x
Content-Disposition: form-data; name="file"; filename="lesson.mp4"
Content-Type: video/mp4

<binary>
------x--
```

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "url": "https://<oss-host>/portal/2027/01/02/<uuid>.mp4",
    "fileName": "lesson.mp4",
    "ossId": "9001",
    "bizType": "course",
    "mediaType": "video",
    "size": 20670781,
    "ext": "mp4"
  }
}
```

### 13.3 媒体配置与 OSS 接入（复用基线，零密钥）

| 项 | 口径 |
|---|---|
| 复用基线 | 后台「OSS 配置」`/resource/oss/config/**`（`system:ossConfig:*`）、「OSS 管理」`/resource/oss/**`（`system:oss:*`）、`sys_oss` 表；**不新建 OSS 表/接口**（文件管理页为第 20 页之外的基线页，按基线菜单授权） |
| 默认配置与 `enablePublicAccess` | `V1.0.7__portal_oss_config.sql` 幂等把默认行（`config_key='aliyun'`）设为 `status='0'`（默认）、`access_policy='1'`（public，即测试桶密钥文件 `enablePublicAccess=true` 语义：对象公开可读）、`is_https='Y'`、`prefix='portal'`；`false` ↔ `access_policy='0'`（PRIVATE）；`'2'`（CUSTOM）。配置键名：`endpoint`、`domain`、`prefix`、`bucket_name`、`region`、`is_https`、`access_policy`、`access_key`、`secret_key` |
| 注入方式（只写键名/变量名） | 本地/测试：环境变量 `PORTAL_OSS_ACCESS_KEY`、`PORTAL_OSS_SECRET_KEY`、`PORTAL_OSS_ENDPOINT`、`PORTAL_OSS_BUCKET`、`PORTAL_OSS_REGION`、`PORTAL_OSS_PREFIX`、`PORTAL_OSS_DOMAIN`、`PORTAL_OSS_IS_HTTPS`、`PORTAL_OSS_ACCESS_POLICY`，`application-local.yml` 与本地 `.env` 不入库（只写 `${PORTAL_OSS_*:}` 占位）；联调/生产由管理员在后台「OSS 配置」页录入。百炼 Key（B 模式）复用既有百炼 `chat_model.api_key`，缺失回退环境变量 `PORTAL_BAILIAN_API_KEY` |
| 密钥掩码（基线最小扩展） | 基线 `/resource/oss/config` 出参实测回显 `SysOssConfigVo.accessKey`/`secretKey` 原文 → 门面补丁：`secretKey` 置空/掩码、`accessKey` 部分掩码，保存时遇掩码或空值保留原值；`@Log` 参数 `excludeParamNames` 排除 `accessKey`/`secretKey`/`apiKey`；门户新增接口出参一律不含凭据 |
| 新增参数（「参数设置」`/system/config` 维护，内置不可删，保存后刷新缓存即时生效） | `portal.media.image.maxSizeMb`=5、`portal.media.video.maxSizeMb`=200、`portal.media.image.extensions`=`jpg,jpeg,png,webp,gif`、`portal.media.video.extensions`=`mp4,webm`、`portal.media.allowedDomains`=空串、`portal.bailian.app.endpoint`=`https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/api/v1/apps`（`V1.0.10` 幂等写入，`01-db-schema.md` §11.4） |
| 参数变更失效 | `portal.media.*` 或默认 OSS 配置变更 → 删 `portal:media:policy`（TTL 300s 兜底，`01-db-schema.md` §11.6） |

### 13.4 课时管理与课程保存校验增量（补充 §4.4，路径前缀 `/portal/admin/course`）

**新增课时接口（`portal_course_lesson`，`01-db-schema.md` §11.2）**：

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/{courseId}/lesson/list` | `portal:course:query` | 返回 `R<List<LessonAdminRow>>`，按 `sort_order asc, id asc`，仅 `del_flag='0'`；`LessonAdminRow` = `{ id, courseId, lessonTitle, contentType("0"/"1"), contentMd, videoUrl, videoOssId, cover, durationSeconds, sortOrder, createTime, updateTime }` |
| GET | `/{courseId}/lesson/{id}` | `portal:course:query` | 单条（同上字段）；课程/课时不存在 → 601 `课程不存在或已删除` / `课时不存在或已删除` |
| POST | `/{courseId}/lesson` | `portal:course:edit` | 新增课时；体见下；`@Log(title="课程课时", businessType=INSERT)` |
| PUT | `/{courseId}/lesson` | `portal:course:edit` | 同 POST + `id`；`@Log(title="课程课时", businessType=UPDATE)` |
| PUT | `/{courseId}/lesson/sort` | `portal:course:edit` | `{ "lessonIds": ["41002", "41001"] }`（数组顺序即新的 `sort_order`，从 1 递增）；`lessonIds` 须为该课程有效课时的完整集合（缺漏/越界 → `500 课时排序数据不合法`）；`@Log` |
| DELETE | `/{courseId}/lesson/{ids}` | `portal:course:edit` | 批量逻辑删除（`del_flag='2'`）；不物理删除 OSS 对象；`@Log(title="课程课时", businessType=DELETE)` |

**课时保存请求体（POST/PUT）**：

```json
{
  "id": "41002",
  "lessonTitle": "发起询价与跟进报价操作教程（视频）",
  "contentType": "1",
  "contentMd": null,
  "videoUrl": "https://<oss-host>/portal/2027/01/02/<uuid>.mp4",
  "videoOssId": "9001",
  "cover": "https://<oss-host>/portal/2027/01/02/<uuid>.jpg",
  "durationSeconds": 482,
  "sortOrder": 2
}
```

**课时保存校验（不通过 → `R.fail(msg)`，弹窗保留）**：

| 校验 | 文案 |
|---|---|
| 课程存在且未删除（`del_flag='0'`） | `601 课程不存在或已删除` |
| `lessonTitle` 必填且 ≤200 字 | `课时标题不能为空` / `课时标题超出长度上限 200` |
| `contentType ∈ {'0','1'}`（文档/视频二选一） | `内容形态不合法` |
| `contentType='0'`：`contentMd` 必填非空白；图片引用按 §13.5 正文白名单校验 | `文档正文不能为空`；媒体引用文案同 §13.5 |
| `contentType='1'`：`videoUrl` 必填，须 `https://` + host ∈ 本站 OSS 域名 + 扩展名 ∈ `portal.media.video.extensions` | `视频地址不能为空` / `视频地址须为 OSS 上传的 mp4/webm 地址` |
| `durationSeconds` 可空；非空须为正整数 | `视频时长不合法` |
| `videoOssId` 可空；非空须在 `sys_oss` 存在 | `视频文件不存在` |
| `cover` 可空；非空须 `https://` + host ∈ 本站 OSS 域名 + 扩展名 ∈ `portal.media.image.extensions` | `封面须为 OSS 上传的图片地址` |
| `sortOrder` 可空；缺省时新增取当前最大值 + 1 | — |

**课程保存（§4.4 POST/PUT）校验与语义增量**：

| 项 | 口径 |
|---|---|
| `cover` 校验 | 非空须为 OSS 图片 URL（`https://` + 本站 OSS 域名 + 图片扩展名），否则 `500 封面须为 OSS 上传的图片地址`；可为空（无封面回退原图标样式）；**旧值兼容例外**：提交值与库中现值完全一致且为存量非 https 图标标识时放行（不强制改造存量） |
| `lessonCount` | 该课程**已有课时行（含逻辑删除）**时，入参 `lessonCount` 被忽略，服务端以有效课时数自动回写 `= COUNT(del_flag='0')`；从未创建过课时时沿用入参校验（`≥ 1`）与落库（`01-db-schema.md` §11.2） |
| 回写时机 | 课时新增/编辑/删除/排序成功后同事务回写 `portal_course.lesson_count`，并失效 `portal:course:detail:{courseId}`、`portal:course:list`、`portal:home:aggregate` |
| 出参 `lessonCount` 口径（DEF-RO-COURSE-01，V3.175 裁定） | 列表（§4.4 GET `/list`）与详情（GET `/{id}`）的 `lessonCount` **一律按真实有效课时行数** `COUNT(portal_course_lesson WHERE course_id=? AND del_flag='0')` 派生（列表用单次 `group by course_id` 聚合，不逐行查询），**不采信 `portal_course.lesson_count` 冗余列**；因此从未有过课时行的种子课程出参为 `0`，与前台卡片/详情同值（`02-api-portal.md` §9.2）。列值仍按上两行回写，仅作库侧/BI 冗余 |
| 删除课程（§4.4 DELETE） | 既有守卫 `500 已上架课程不可删除，请先下架` 不变；删除时同事务逻辑删除其下全部课时（`del_flag='2'`）；不物理删除 OSS 对象、不删 `sys_oss` 行 |
| 详情（§4.4 GET `/{id}`） | 列表行 + `{ intro, outline[] }` 结构不变；课时由 `/{courseId}/lesson/list` 单独获取（不改详情出参结构，避免破坏既有 FE）；`lessonCount` 按真实有效课时行数派生（见上一行） |

### 13.5 资讯保存校验增量（补充 §4.3）

| 项 | 口径 |
|---|---|
| `cover` 校验 | 非空须为 OSS 图片 URL（`https://` + 本站 OSS 域名 + 图片扩展名），否则 `500 封面须为 OSS 上传的图片地址`；可为空（封面非必填，缺省走占位）；**旧值兼容例外**：提交值与库中现值完全一致且为存量非 https 图标标识时放行 |
| 正文媒体校验（`content`，保存时解析 `img`/`<video>`/Markdown 图片语法） | ① 媒体 `src` **与 `a[href]`、Markdown 链接目标**为 `javascript:`、`data:`、`vbscript:`、`file:`、`mailto:` 等非 `http(s)` scheme → `500 正文包含不允许的链接协议`（同口径，见「正文链接与框架嵌入」行）；② 图片 `src` 非 `https://` 或 host 不在 {本站 OSS 域名} ∪ `portal.media.allowedDomains` → `500 正文图片地址不在允许范围`；③ 视频 `src` 非 `https://`、host 非本站 OSS 域名或扩展名不在 `portal.media.video.extensions` → `500 正文视频地址须为 OSS 上传的 mp4/webm 地址` |
| 正文图片不校验扩展名（缺口 A 裁定，V3.187 注记） | ② 只判协议与 host，**不校验图片扩展名**（有意不收紧）：白名单域下的非图片对象（如 `https://<oss>/a.mp4` 写进 `<img>`）按一期口径放行，由浏览器侧解码失败降级（前台按 `02-api-portal.md` §9.3「加载失败兜底」显示 `alt` 文本或「图片加载失败」占位，不破图、不阻断正文）。不做硬校验的理由：一期无「按内容域二次确认 MIME」的上传侧强约束，收紧会误伤存量白名单图链；如需收紧走变更流程 |
| 正文链接与框架嵌入（DEF-RO-SEC-03 纵深防御，V3.187） | 前台渲染已中和（`safeLinkUrl` 仅放行 `http(s)`、正文内站内 hash 链接降级纯文本），故本行为**入库侧**加固：④ `<a>` 的 `href`（双引号/单引号/无引号）与 Markdown `[文本](目标)` 与媒体同口径判 scheme，非法协议 → `500 正文包含不允许的链接协议`；`https://`、`http://`、站内相对路径与 `#/...` 片段照常放行且不改动正文；⑤ **一期整类禁止框架嵌入**（§13.5 未放行 `iframe`）：出现 `<iframe`/`</iframe` 标签 → `500 正文不支持 iframe 等框架嵌入标签`（`<iframeholder>` 等前缀同名标签不误伤）。scheme 判定前会还原数字字符实体与具名冒号实体、并剥离协议名内空白（`&#58;`、`&#x3A;`、`&colon;`、`jav&#x44;ascript:`、`java&#09;script:`）；还原仅用于判定，**不改动入库正文**（残留：具名实体字母变形如 `jav&Tab;ascript:` 不覆盖，由前台 `safeLinkUrl` 兜底）。校验器为 `PortalMediaContentGuard`（纯函数），单测见 `PortalMediaContentGuardTest` |
| 视频属性规范化 | 保存时自动移除 `<video>` 的 `autoplay` 属性（不报错、不拒绝）；前台渲染同样禁止自动播放（`02-api-portal.md` §9.3） |
| 上传 | 封面/正文图片/视频统一走 `POST /portal/admin/media/upload`（`bizType=article`）；外链图片仅允许白名单 https 域名（`portal.media.allowedDomains`，默认空=仅本站 OSS 域名） |
| 留痕 | 文章新增/编辑/上下架/删除沿用既有 `@Log`；媒体上传记录见 §13.2；保存时记录媒体地址变更不记凭据 |
| 出参 | 列表行 `cover` 返回可访问 URL（存量旧值原样返回）；其余字段结构不变 |

### 13.6 智能体接入模式（模式 B）后台增量（补充 §5，路径前缀 `/portal/admin/agent`）

**保存入参增量（POST/PUT `/portal/admin/agent`，追加字段）**：

```json
{
  "accessMode": "0",
  "providerCode": "",
  "platformAppCode": "",
  "timeoutSeconds": 120,
  "modelId": "14",
  "systemPrompt": "…",
  "mcpToolIds": ["5001"],
  "enableThinking": false
}
```

| 字段 | 口径 |
|---|---|
| `accessMode` | `"0"` 基线编排（A，默认；缺省按 `'0'`）；`"1"` 百炼应用（B）；字典 `portal_agent_access_mode` |
| `platformAppCode` | ≤100；**B 模式必填** = 百炼应用 App ID（如示例 `2f443439df1c4c4ca07d2ae322b13a2a`）；A 模式可空（保留兼容） |
| `providerCode` | 可选；B 模式必填且须为 `qianwen`（`chat_provider.provider_code='qianwen'`，阿里云百炼，内置 id=14）；A 模式提供时按既有口径与绑定模型一致校验 |
| `timeoutSeconds` | 整数 30–600，缺省 120；落 `portal_agent_ext.timeout_seconds`；A/B 均生效（有效超时，见 `02-api-portal.md` §9.5） |
| `modelId` / `systemPrompt` / `mcpToolIds` / `enableThinking` | **B 模式置灰不可编辑**（前端禁用并注明「由百炼平台侧维护」）：保存时忽略提交值、保留库中原值（不报错）；`modelId` 为空时保留原绑定。A 模式沿用 §5 既有必填与一致性校验 |

**保存校验（在 §5 既有校验基础上新增；不通过 → `R.fail(msg)`，弹窗保留）**：

| 校验 | 文案 |
|---|---|
| `accessMode ∈ {'0','1'}` | `接入模式不合法` |
| B 模式：`platformAppCode` 非空 | `平台应用编码不能为空` |
| B 模式：`platformAppCode` 格式 `^[a-zA-Z0-9][a-zA-Z0-9_-]{7,99}$`（8–100 位字母/数字/下划线/连字符） | `平台应用编码格式不正确` |
| B 模式：`providerCode` 非空且 = `qianwen`（供应商存在且启用） | `百炼应用模式仅支持阿里云百炼供应商` |
| `timeoutSeconds` 整数且 30 ≤ v ≤ 600（缺省取 120） | `超时秒数超出范围（30-600）` |
| A 模式：`modelId` 必填、供应商启用、对话模型、供应商一致、模型启用、MCP 启用 | 沿用 §5 既有文案不变 |
| `slug` / `categoryCode` / 计费参数 / `publishStatus` 等 | 沿用 §5 既有校验不变 |

**列表与详情出参增量**：

| 接口 | 增量 |
|---|---|
| `GET /portal/admin/agent/list` | 入参新增可选 `accessMode`（`"0"`/`"1"`）；`AgentAdminRow` 追加 `accessMode`、`timeoutSeconds`（其余字段不变） |
| `GET /portal/admin/agent/{id}` | `AgentAdminDetail` 追加 `accessMode`、`timeoutSeconds`（`platformAppCode`、`providerCode` 既有字段照常回显）；**不回显任何 Key/凭据** |
| 保存响应 | 同既有返回；保存后失效 `portal:agent:list:*`、`portal:agent:detail:{id}`、`portal:home:aggregate` |

**B 模式后台交互口径（前端契约）**：

| 项 | 口径 |
|---|---|
| 接入模式控件 | 「AI 接入配置」区新增「接入模式」单选：A 基线编排（默认）／ B 百炼应用；切换 B 时 `platformAppCode` 变为必填、「供应商」锁定为 `qianwen`（阿里云百炼） |
| 置灰字段 | B 模式下「绑定模型」「系统提示词（提示词）」「MCP 工具」「深度思考」四个控件 `disabled`，旁注固定文案 **「由百炼平台侧维护」**（A 模式恢复正常可编辑） |
| 表单字段构建器 | B 模式与 A 模式共用 `portal_agent_field`（`PUT /{id}/fields` 不变）；**`fieldKey` 必须与百炼应用入参同名**（即 `input` 对象 key，如「客户背调」`fieldKey=prompt` 标签「公司名称」必填 `text`）；后台保存字段时不校验百炼侧入参声明，由验收真调核对 |
| 供应商判定 | B 模式以入参 `providerCode` 判定（`qianwen`）；调用期百炼 Key 取既有百炼 `chat_model.api_key`（优先该智能体绑定模型，缺失回退同供应商任一启用对话模型，再回退环境变量 `PORTAL_BAILIAN_API_KEY`），Key 不出现在任何后台出参/日志/审计参数/调用记录 |
| 审计 | 保存/上下架/首页/删除沿用既有 `@Log`；`accessMode`/`platformAppCode`/`timeoutSeconds` 变更随保存入参留痕（无密钥字段） |

### 13.7 守卫、删除与演示重置增量（补充 §7 / §9）

| 项 | 口径 |
|---|---|
| 课程删除守卫（§7 既有） | `500 已上架课程不可删除，请先下架` 不变；删除课程同事务逻辑删除其下课时，不物理删除 OSS 对象与 `sys_oss` 行 |
| 课时删除 | 无引用守卫（逻辑删除 `del_flag='2'` 直接生效）；不物理删除 OSS 对象与 `sys_oss` 行 |
| 文章 / 智能体守卫（§7 既有） | 不变（`已发布文章不可删除，请先下架`、`该智能体已有 {n} 条调用记录，不可删除，请改为下架`） |
| OSS 清理口径 | 后台任何门户删除/替换操作均不删 OSS 文件；确需清理仅由系统管理员在基线「OSS 管理」手工执行 `DELETE /resource/oss/{ossIds}`（`system:oss:remove`） |
| 演示重置（§9 增量） | 单事务重建种子时：课程课时与资讯媒体引用同步恢复为 `V1.0.11` 种子态（≥2 门课程带课时、≥2 条资讯带图/视频引用）；**保留全部 `sys_oss` 行与 OSS 对象、不删除任何 OSS 文件**；26 个智能体重置为 `access_mode='0'`、`timeout_seconds=120`；出参 `counts` 仍为 20 个计数键（结构不变，`courses: 6`、`articles: 12` 等数值不变）；清空/重建门户相关 Redis 缓存键并额外删除 `portal:media:policy` |
| 演示重置约束（案三改两因，指向 §9） | 拒绝语义与固定文案以 §9「HTTP 拒绝语义族表」为单一来源（两因两对 `code`＋固定文案；新增服务端开关 `portal.demo.reset.enabled`，缺省关闭，test 面无 yml 落点须显式注入）；失败整体回滚；`@Log` |

### 13.8 权限登记与基线最小扩展增量（补充 §8 / §10）

| 项 | 口径 |
|---|---|
| 权限登记 | **不新增权限标识**：媒体上传复用 `portal:course:add`/`portal:course:edit`（`bizType=course`）与 `portal:article:add`/`portal:article:edit`（`bizType=article`）；课时接口复用 `portal:course:query` / `portal:course:edit`；智能体接入模式/超时复用 `portal:agent:*`；`V1.0.4` 菜单权限种子不改写 |
| 基线最小扩展（新增 1 项） | `/resource/oss/config` 出参 `SysOssConfigVo` 密钥掩码（`secretKey` 置空/掩码、`accessKey` 部分掩码；保存遇掩码/空保留原值；`@Log` 排除 `accessKey`/`secretKey`）；见 §10 汇总表末行 |
| 参数维护页 | 6 个新增 `portal.*` 参数（§13.3）在基线「参数设置」`/system/config` 维护；`portal.invoke.timeout` 保留为全局缺省/回退超时；内置参数不可删（基线既有守卫） |
| 新增字典 | `portal_lesson_type`（文档/0、视频/1）、`portal_agent_access_mode`（基线编排（A）/0、百炼应用（B）/1）由 `V1.0.10` 幂等写入，字典管理页自动可见；`01-db-schema.md` §11.4 |

### 13.9 常量与脚本增量为准（引用 `01-db-schema.md` §11.1 / §11.4）

| 项 | 口径 |
|---|---|
| SQL 脚本（`code/ruoyi-ai/docs/script/sql/portal/`，V1.0.x 递增） | `V1.0.7__portal_oss_config.sql` → `V1.0.8__portal_media_schema.sql`（回滚 `R1.0.8__portal_media_schema_rollback.sql`）→ `V1.0.9__portal_agent_mode_b.sql`（回滚 `R1.0.9__portal_agent_mode_b_rollback.sql`）→ `V1.0.10__portal_media_dict_config.sql` → `V1.0.11__portal_seed_media.sql`；执行顺序 V1.0.7→V1.0.11；`V1.0.3`/`V1.0.4`/`V1.0.5` 不改写 |
| 契约常量（不入 `sys_config`） | `AGENT_TIMEOUT_MIN_SECONDS=30`、`AGENT_TIMEOUT_MAX_SECONDS=600`、`AGENT_TIMEOUT_DEFAULT_SECONDS=120`；媒体形态按扩展名判定；媒体默认限额与扩展名以 `portal.media.*` 参数为准 |

### 13.10 对 RO v1.0 的映射（本文件相关，全量映射见 `CHANGELOG-v1.1.md`）

| RO 条目 | 本文件落点 |
|---|---|
| RO-20270102-01 §2.1–§2.5 / §4.1–4.7（课时管理 CRUD/排序、上传校验与越权 403、封面 OSS、删除保护、演示重置保留 OSS） | §13.2、§13.3、§13.4、§13.7；数据面 `01` §11.2/§11.7，前台 `02` §9.2 |
| RO-20270102-02 §2.1–§2.5 / §4.1–4.7（封面上传/替换/移除可选、正文 img/video 白名单校验、越权 403、限额参数化、审计、重置保留） | §13.2、§13.3、§13.5、§13.7；数据面 `01` §11.2/§11.4，前台 `02` §9.3/§9.4 |
| RO-20270102-03 §2.1/§2.2/§4.1/§4.2/§4.4/§4.8（接入模式保存校验、appid 必填/格式、非百炼供应商拦截、置灰「由百炼平台侧维护」、超时 30–600 默认 120、列表/详情回显、无密钥泄露） | §13.6、§13.3、§13.8；数据面 `01` §11.3，调用链 `02` §9.5 |
