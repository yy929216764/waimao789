# API 契约 · 03 管理后台接口（新建 `/portal/admin/**` + 基线复用映射）

> 版本：v1.0-draft（2027-01-01，WP-C01 草案，待 PM 评审后随 PR 合入 `develop` 冻结）
> 来源与优先级：`docs/04` §4/§4.1/§5/§6/§7 > `docs/05` §3/§7/§9 > `docs/02` §5 与 `docs/ui/02` §3 > 基线控制器源码实测；字段名与类型对齐 `01-db-schema.md`（DB 列 → 出参同名驼峰）。
> 范围：后台 20 页（5 分组）所需接口。**直接复用**基线页面只列映射（§10）；**扩展**（模型管理、用户管理、AI 工具管理）与**新建**（运营概览、分类管理、资源导航、资讯内容、公开课程、积分规则、调用记录）给出完整新接口。

## 1. 通用约定

| 项 | 约定 |
|---|---|
| 前缀 | `/portal/admin/**` 为新建；其余为基线既有路径，不改写 |
| 包装 | `R<T>` / `TableDataInfo` / `PageQuery`（同 `02-api-portal.md` §1.1）；`id` 一律字符串输出；`0/1` 标记字段（`official`、`hot`、`top`、`homeFlag`、`refundFlag`）出参转 `boolean`；`tags` 出参 `string[]`、入参 `string[]` |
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

### 4.4 公开课程 `/portal/admin/course`（`portal_course` + `portal_course_outline`）

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:course:list` | 入参 `courseName`、`level`、`status`（`0 上架 / 1 下架`）、`pageNum`、`pageSize`；`rows`: `{ id, courseName, subTitle, lecturer, orgName, cover, level, lessonCount, durationMinutes, tags[], status, sortOrder, outlineCount, createTime, updateTime }` |
| GET | `/{id}` | `portal:course:query` | 详情 = 列表行 + `{ intro, outline: [{ sortOrder, sectionTitle, content }] }`（按 `sortOrder` 升序） |
| POST | `` | `portal:course:add` | `{ courseName, subTitle, lecturer, orgName, cover, level, lessonCount, durationMinutes, tags[], intro, status, sortOrder, outline: [{ sectionTitle, content }] }`；必填 `courseName`（≤200）、`lecturer`、`lessonCount ≥ 1`、`durationMinutes ≥ 1`；`level` 字典 `portal_course_level`（`basic/intermediate/advanced`）；`outline` 整体覆盖保存（数组顺序即 `sort_order`）；`lessonCount` 与大纲条数不强制一致（种子可能存在无大纲课程） |
| PUT | `` | `portal:course:edit` | 同 POST + `id`；`outline` 整体覆盖（同事务先逻辑删后插） |
| PUT | `/changeStatus` | `portal:course:edit` | `{ id, status }`：`0` 上架 / `1` 下架 |
| DELETE | `/{ids}` | `portal:course:remove` | 批量逻辑删除；已上架须先下架（`500 已上架课程不可删除，请先下架`） |

## 5. AI 工具管理 `/portal/admin/agent`（扩展 + 组合保存）

> `agent_info` 为基线表；门户扩展在 `portal_agent_ext`（1:1 `agent_id`）与 `portal_agent_field`（1:N），见 `01-db-schema.md` §4.1–§4.2。**基线实测**：`agent_info.agent_show` 是 `varchar(255)` 图标/头像 URL（不是上下架开关）、`agent_info.status` 只有 `0 正常 / 1 停用` 两态。因此门户三态发布由 `portal_agent_ext.publish_status` 承载：`0` 上架（在线）/ `1` 草稿 / `2` 下架；`agent_info.status` 保持 `0 正常`（种子全部 `0`）。基线 `/agent/agent` 保持可用，后台页面一律走下列新接口（组合保存三表一致）。

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/list` | `portal:agent:list` | 入参 `agentName`、`categoryCode`、`publishStatus`（`0 上架 / 1 草稿 / 2 下架`）、`pageNum`、`pageSize`；`rows`: `AgentAdminRow` = `{ id, slug, agentName, subtitle, summary, icon, categoryCode, categoryName, outputFormat, pointsPerCall, quotaType, quotaCount, homeFlag, publishStatus, modelId, modelName, providerCode, providerName, enableThinking, mcpToolIds[], heatScore, rating, invocationCount, sortOrder, createTime, updateTime }` |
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

**模型管理扩展（复用 `/system/model`）**：列表/详情 VO 增加 `status`（`0 正常 / 1 停用`，单状态开关列，`docs/04` §6.1）与 `maxOutput`（可空）；其余沿用基线 `GET /system/model/list`、`GET /system/model/{id}`、`POST /system/model`、`PUT /system/model`、`DELETE /system/model/{ids}`、`PUT /system/model/batchKeyByProvider`、`GET /system/model/modelList`、`GET /system/model/providerOptions`、`POST /system/model/export`。`apiKey` 出参不回显（基线 `WRITE_ONLY`），未配置密钥前端显示「待配置」（按 `apiKey` 为空判断）；模型 `status='1'` 时不可被新绑定、调用前置校验返回 601 `该工具已下架或不存在` 或 500 `模型已停用`（实现按调用前校验统一口径）。

## 6. 用户与计费（3 页）

### 6.1 用户管理（复用 `/system/user` + 门户扩展 `/portal/admin/user/portal`）

复用基线：`GET /system/user/list`、`GET /system/user/{userId}`、`POST /system/user`、`PUT /system/user`、`DELETE /system/user/{userIds}`、`PUT /system/user/resetPwd`、`PUT /system/user/changeStatus`、`GET /system/user/authRole/{userId}`、`PUT /system/user/authRole`、`GET /system/user/deptTree`、`GET /system/user/optionselect`、`POST /system/user/export`（新增后台账号：部门 + 角色 + 只读初始密码展示，`docs/03` §5.2）。

门户扩展：

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/portal/admin/user/portal/list` | `portal:user:list` | 入参 `email`、`nickname`、`status`、`pageNum`、`pageSize`；仅 `user_type='app_user'` 且 `del_flag='0'`；`rows`: `{ userId, email, nickname, avatar, status, points, totalEarned, totalUsed, invocationCount, registerTime, lastLoginTime }`（`email` 取 `login_email`，空时回退 `user_name`；`points` 来自 `portal_credit_account`，无账户显示 `0`；`lastLoginTime` 取 `sys_user.login_date`，可为 null） |
| GET | `/portal/admin/user/portal/{userId}` | `portal:user:query` | 详情 = 上行 + `{ quotas: [QuotaRow], recentRecords: [LedgerRow × ≤5] }` |
| POST | `/portal/admin/user/portal/export` | `portal:user:export` | 导出（不含口令/令牌） |
| PUT | `/portal/admin/user/portal/{userId}/status` | `portal:user:edit` | `{ status }`（`0 正常 / 1 停用`），仅门户用户；同步 `sys_user.status` |

> 后台账号（`user_type='sys_user'`）的增删改查/角色/重置密码/启停全部走基线 `/system/user/**`，不改基线字段语义；用户管理页以两个 Tab（后台账号 / 门户用户）分别对接两组接口。门户用户积分调整在 6.3 `/portal/admin/credit/adjust`。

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
| GET | `/list` | `portal:invocation:list` | 入参 `userId`、`email`、`agentId`、`agentName`、`status`（`0/1/2/3`）、`requestNo`、`beginTime`、`endTime`、`pageNum`、`pageSize`；默认 `create_time desc`；`rows`: `{ id, requestNo, userId, userNickname, userEmail, agentId, agentName, status, statusLabel, costPoints, costQuota, refundFlag(boolean), durationMs, failReason, createTime, finishTime }` |
| GET | `/{id}` | `portal:invocation:query` | 详情 = 行 + `{ outputFormat, inputValues: {…}, resultContent, contentOmitted(boolean), totalTokens, sessionId, messageId, clientIp, records: [{ id, changeType, changeTypeLabel, points, balanceAfter, reason, createTime }] }`；`resultContent` 超 20000 字符时截断返回并 `contentOmitted=true`（防前端卡死，DB 存全量）；`records` 为该调用关联的扣费/退回流水；加载失败提示 + 重试（`docs/ui/02` §3） |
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
| 文章 | **新建** | `500 已发布文章不可删除，请先下架` | `/portal/admin/news/article` DELETE |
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

## 9. 重置演示数据 `POST /portal/admin/demo/reset`

| 项 | 内容 |
|---|---|
| 权限 | `portal:demo:reset`；前端危险操作确认弹窗（红色主按钮，`docs/ui/02` §3） |
| 行为 | 单事务内清空并重建演示种子数据至 `docs/03` §5.2 末条口径：8 分类 / 44 站点全上架 / 26 智能体（`publish_status` 24 上架、1 草稿、1 下架）/ 12 条资讯 / 6 门课程 / 128 项工具箱 / 5 个账号（1 门户用户 90 积分 + 4 后台账号）/ 9 部门 / 6 角色（3 内置）/ 81 条菜单 / 3 企业租户 + 3 套餐 / 3 供应商 + 8 模型 + 4 MCP 工具 / 7 字典类型 + 8 系统参数 / 4 条调用记录 / 7 条登录日志 / 5 条审计日志；同步重建演示用户积分账户（90 积分）与自洽流水（`register_gift +100`、`invoke −10` 等使 `points == SUM(流水)`）；清空/重建门户相关 Redis 缓存键 |
| 出参 | `R<{ resetAt, counts: { categories: 8, sites: 44, agents: 26, articles: 12, courses: 6, toolbox: 128, accounts: 5, depts: 9, roles: 6, menus: 81, tenants: 3, packages: 3, providers: 3, models: 8, mcpTools: 4, dictTypes: 7, configs: 8, invocations: 4, loginLogs: 7, operLogs: 5 } }>` |
| 约束 | 不重置 `sys_client`（保留门户客户端行）、不删除 `portal_*` 字典/参数新增项、不重置当前登录后台账号口令；演示环境专用：非 `dev/test` profile 返回 `500 当前环境不允许重置演示数据`；整体失败回滚；`@Log` |

## 10. 基线复用接口映射（逐页）

| 页面 | 基线接口（前缀与代表端点，均以基线控制器实测为准） | 前端行为要点 |
|---|---|---|
| 模型供应商 | `GET/POST/PUT /system/provider`、`GET /system/provider/{id}`、`DELETE /system/provider/{ids}`、`POST /system/provider/export`、`GET /system/provider/list` | 7 列：供应商 / 接入协议 / 网关地址 / 模型数 / 绑定智能体数 / 状态 / 操作；**无密钥字段**（`docs/03` §5.2 第 3 条）；删除前查引用（§7） |
| 模型管理 | `GET /system/model/list`、`/modelList`、`/providerOptions`、`/{id}`；`POST/PUT /system/model`、`DELETE /system/model/{ids}`、`PUT /system/model/batchKeyByProvider`、`POST /system/model/export` | 扩展 `status`（单开关列）与 `maxOutput`；密钥按模型配置、出参不回显、未配置显示「待配置」；「网关地址」「深度思考」对百炼不生效——表单说明文案（`docs/04` §5.5）；`status` 需落列（`01-db-schema.md` E2） |
| MCP 工具 | `GET /mcp/tool/list`、`/all`、`/options`、`/{id}`；`POST/PUT /mcp/tool`、`DELETE /mcp/tool/{ids}`、`PUT /mcp/tool/{id}/status`、`POST /mcp/tool/{id}/test`、`POST /mcp/tool/export` | `config_json` 拆为服务地址 + 传输方式展示/回写（`docs/04` §5.4）；删除前查 `agent_info.mcp_tool_ids` 引用 |
| 用户管理（后台账号） | `GET /system/user/list`、`/list/dept/{deptId}`、`/{userId}`、`/getInfo`、`/optionselect`、`/authRole/{userId}`、`/deptTree`；`POST/PUT /system/user`、`DELETE /system/user/{userIds}`、`PUT /system/user/resetPwd`、`PUT /system/user/changeStatus`、`PUT /system/user/authRole`、`POST /system/user/export` | 新增后台账号：部门 + 角色 + 只读初始密码；门户用户走 §6.1 新接口；积分调整走 §6.3 |
| 组织架构 | `GET /system/dept/list`、`/list/exclude/{deptId}`、`/{deptId}`、`/optionselect`；`POST/PUT /system/dept`、`DELETE /system/dept/{deptId}` | 部门树增删改与守卫（有子级/在职账号拦截） |
| 角色权限 | `GET /system/role/list`、`/{roleId}`、`/optionselect`、`/authUser/allocatedList`、`/authUser/unallocatedList`、`/deptTree/{roleId}`；`POST/PUT /system/role`、`PUT /system/role/dataScope`、`PUT /system/role/changeStatus`、`DELETE /system/role/{roleIds}`、`PUT /system/role/authUser/cancel|cancelAll|selectAll`；菜单树 `GET /system/menu/roleMenuTreeselect/{roleId}` | 权限树形级联、取消目录取消其下菜单与按钮、全选/清空、全部权限回显不丢失（`docs/03` §5.2 第 9 条） |
| 菜单权限 | `GET /system/menu/list`、`/{menuId}`、`/treeselect`、`/getRouters`、`/roleMenuTreeselect/{roleId}`；`POST/PUT /system/menu`、`DELETE /system/menu/{menuId}`、`DELETE /system/menu/cascade/{menuIds}` | 三级树与按钮类型字段联动；新菜单种子（§8） |
| 企业管理 | `GET /system/tenant/list`、`/{id}`、`/dynamic/{tenantId}`；`POST/PUT /system/tenant`、`PUT /system/tenant/changeStatus`、`DELETE /system/tenant/{ids}`；套餐 `/system/tenant/package/**`（list / {id} / POST / PUT / DELETE / changeStatus，按基线控制器） | 默认租户不可删；在用套餐不可删；续期 = `PUT /system/tenant` 改到期字段 |
| 字典管理 | `GET /system/dict/type/list`、`/{dictId}`、`/optionselect`、`DELETE /system/dict/type/refreshCache`；`POST/PUT /system/dict/type`、`DELETE /system/dict/type/{dictIds}`；`GET /system/dict/data/list`、`/{dictCode}`、`/type/{dictType}`；`POST/PUT /system/dict/data`、`DELETE /system/dict/data/{dictCodes}` | 主从维护；`portal_*` 字典由种子写入（`01-db-schema.md` §6） |
| 参数设置 | `GET /system/config/list`、`/{configId}`、`/configKey/{configKey}`；`POST/PUT /system/config`、`PUT /system/config/updateByKey`、`DELETE /system/config/{configIds}`、`DELETE /system/config/refreshCache`、`POST /system/config/export` | `portal.*` 参数唯一性、内置参数不可删；`portal.invoke.*`、`portal.rate.*` 在本页维护并即时生效 |
| 登录日志 | `GET /monitor/logininfor/list`、`DELETE /monitor/logininfor/{infoIds}`、`DELETE /monitor/logininfor/clean`、`GET /monitor/logininfor/unlock/{userName}`、`POST /monitor/logininfor/export` | 解锁与清空 |
| 审计日志 | `GET /monitor/operlog/list`、`DELETE /monitor/operlog/{operIds}`、`DELETE /monitor/operlog/clean`、`POST /monitor/operlog/export` | 关键操作检索（含门户新接口的 `@Log` 记录） |

> 复用接口为满足本项目验收如需补扩展（模型 `status`/`maxOutput`、用户 `loginEmail`、门户用户筛选），只**加列与可选入参**，不改基线既有字段语义与出参结构（`docs/04` §7 第 3 条）。

## 11. 待评审确认项（本文件相关）

1. 用户管理页采用「两 Tab」：门户用户走 `/portal/admin/user/portal/**`，后台账号走基线 `/system/user/**`；需前端 B 确认。
2. 模型 / 供应商 / MCP 删除守卫需在基线服务层补拦截（`docs/03` §5.2 第 6 条），属对基线行为的最小扩展，由后端在 WP-02/WP-07 落地时确认实现层（门面层补丁优先，`docs/04` §7）。
3. 重置演示数据接口环境限制：暂定 `dev/test` 允许、`prod` 禁用；如验收需在 `test` 执行按此口径。
4. 权限标识 `portal:*` 为新模块命名（`docs/04` §7 第 1 条示例为 `agent:agent:*`）；新建领域统一 `portal:<实体>:<动作>`，复用 AI 能力沿用基线标识，需 PM 确认后写入种子 SQL。
5. 智能体三态发布依赖 `portal_agent_ext.publish_status`（对 `docs/06` 的第 7 个增量列，见 `01-db-schema.md` §2.1 / `02-api-portal.md` §8 第 5 条），需评审确认。

## 12. FE 骨架落地确认口径（2027-01-01 补充，回应 WP-C01 补充输入 seq=138）

> 以下 4 项均基于基线源码实测（`code/ruoyi-ai` @ 998adf9），前端 B（admin-web）按此口径对接即可；不新增独立接口、不改基线既有出参结构。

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
