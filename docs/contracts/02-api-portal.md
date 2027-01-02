# API 契约 · 02 门户前台接口（public / auth / tool）

> 版本：v1.1.1（v1.0 = 2027-01-01 WP-C01 定稿，冻结生效时点 = PM 合并 PR #5 至 `develop`；v1.1 = 2027-01-02 §1.3 补「调用记录不存在或已删除」固定文案行 + §5.5/§5.6 注串（DEF-RESULT-601-01，叶问 v1.1.23/1.1.24 回执确认应补，代码面 PR #56 合并 `89fbbc7`）；**v1.1.1 = 2027-01-02 措辞补丁：§1.3 域界注与 §8 第 7 条按 UI-R1.3-07 裁定改口（貂蝉 seq=727 判「改」，叶问 selector v1.1.25 登记），§1.3 固定文案行与其余条款未动**）
> 来源与优先级：`docs/05` §3/§6/§7/§9 > `docs/02` §3–§4 与 `docs/ui/01`/`02` > 原型 `assets/js/app.js`/`store.js` 实测；字段名与类型以 `01-db-schema.md` 为准（数据库列 → 出参为同名驼峰）。
> 范围：门户前台（游客 + C 端登录用户）使用的全部接口。管理后台接口见 `03-api-admin.md`。

## 1. 通用约定

### 1.1 前缀与传输

| 项 | 约定 |
|---|---|
| 契约路径 | 不含 Nginx/前端代理前缀；前端开发代理 `/prod-api` → `http://<host>:6039`，生产 Nginx 去掉 `/prod-api` 后转发（`docs/05` §11） |
| 后端上下文路径 | `server.servlet.context-path: /`（基线默认，不改） |
| 响应包装 | 统一 `R<T>`：`{ "code": 200, "msg": "操作成功", "data": ... }`；分页统一 `TableDataInfo`：`{ "code": 200, "msg": "查询成功", "rows": [...], "total": 0 }` |
| 分页入参 | 继承基线 `PageQuery`：`pageNum`（默认 1）、`pageSize`（默认 10，上限 100）、`orderByColumn`、`isAsc`；允许排序字段见各接口，非法值按默认排序 |
| 时间格式 | `yyyy-MM-dd HH:mm:ss`（datetime）；日期 `yyyy-MM-dd`（date），与基线 Jackson 全局配置一致 |
| ID 类型 | `id` / `userId` / `agentId` / `invocationId` 等 `Long` 在 JSON 中按**字符串**输出（防 JS 精度丢失；VO 加 `@JsonSerialize(using = ToStringSerializer.class)` 或全局配置）；FE 一律按 string 处理 |
| 空值 | 列表字段无数据返回 `[]`，不返回 `null`；对象字段可为 `null`，FE 需容错 |
| 标记字段 | 字符型 `0/1` 标记（`official`、`hot`、`top`、`homeFlag`、`isFree`）在出参转 `boolean`；状态/枚举码（`status`、`publishStatus`、`outputFormat`、`quotaType`、`changeType`）保持字符串码值原样输出（如 `"0"` / `"1"`） |
| 标签字段 | DB 中 `tags` 为逗号分隔 `varchar`，出参统一转 `string[]`；入参接受 `string[]`，服务端去重 trim 后以逗号拼接入库 |
| 幂等请求号 | `requestNo`：FE 生成 UUID v4（≤ 64 位），一次调用尝试一个值，重试/刷新重发沿用同值直至拿到终态 |

### 1.2 鉴权与客户端标识

| 接口分组 | 登录态 | `clientid` 请求头 | 说明 |
|---|---|---|---|
| `/portal/public/**` | 匿名可访问；可选携带 `Authorization: Bearer <token>` | 不需要 | 携带有效**门户**令牌时可识别用户（首页「为你推荐」）；携带无效/后台令牌时**忽略身份按游客处理**，不得报 401（游客浏览不得被令牌问题阻断） |
| `/auth/portal/**` | `register` / `login` / `legal` 免登录；其余需登录 | 不需要（服务端绑定门户客户端） | 门户令牌由 `/auth/portal/login`、`/auth/portal/register` 签发 |
| `/portal/tool/**` | 必须登录（门户令牌） | 不需要 | 后台令牌访问一律 401/403；未登录返回 401 |

- 请求头：`Authorization: Bearer <access_token>`（基线 `sa-token.token-name: Authorization` + `token-prefix: Bearer`）。
- 门户令牌所属 `sys_client` 为门户专用记录（`client_key='portal'`，见 `01-db-schema.md` §5 E3 / `docs/06` §5 第 6 条），与后台令牌权限隔离：门户令牌访问 `/portal/admin/**`、`/system/**`、`/agent/**`、`/mcp/**`、`/monitor/**` 返回 401（未登录）或 403（无权限）。
- 反向锚定：后台 admin-web 登录与会话**复用基线** `POST /auth/login`（`PasswordLoginBody`：`username` + `password` + `clientId` + `grantType="password"`；请求头 `clientid` 取基线后台 `pc` 客户端）+ `Authorization: Bearer <access_token>`；后台令牌访问 `/portal/tool/**`、`/auth/portal/**`（除 login/register/legal）一律 401/403（详见 `03-api-admin.md` §1、§12.4）。
- 公开接口白名单：`/portal/public/**`、`/auth/portal/register`、`/auth/portal/login` 加入 Sa-Token `excludePathPatterns`（或 `@SaIgnore`），匿名访问不得创建账号、不得写调用记录。

### 1.3 统一错误口径（不新造错误码体系）

沿用 `R` 的 `code`：`200` 成功 / `401` 未认证 / `403` 无权限 / `500` 业务或系统失败 / `601` 资源不存在或不可用。错误细节一律放 `msg`，前端按 `code` 分支 + `msg` 展示；下表为**固定文案**，后端不得随意改写：

| 场景 | code | msg（固定文案，`{x}` 为变量） | 前端处理 |
|---|---|---|---|
| 未登录 / 令牌过期 / 令牌客户端不匹配 | 401 | `登录状态已过期，请重新登录` | 当前页弹登录弹窗并记录 `redirect` 回跳；**不整页跳转**（`docs/ui/02` §2） |
| 访问他人调用结果 | 403 | `无权查看该结果` | 失败态页面 |
| 邮箱已注册 | 500 | `该邮箱已注册，请直接登录` | 弹窗自动切「登录」Tab 并保留已填邮箱（`docs/ui/02` §2.1） |
| 邮箱或密码错误 | 500 | `邮箱或密码错误` | 就地提示，不丢已填内容 |
| 账号被禁用 | 500 | `账号已被禁用，请联系管理员` | 就地提示 |
| 密码规则不符 | 500 | `密码长度需 8-32 位，且同时包含字母和数字` | 字段级错误提示 |
| 邮箱格式不符 | 500 | `请输入正确的邮箱地址` | 字段级错误提示 |
| 智能体/工具不存在或未上架 | 601 | `该工具已下架或不存在` | `.fail-state` + 返回 AI 工具 |
| 调用记录不存在或已删除（detail/cancel 查空） | 601 | `调用记录不存在或已删除` | `.fail-state`（结果页 h2 直透 msg） |
| 资讯不存在/未发布 | 601 | `该资讯已下架或不存在` | `.fail-state` + 返回资讯 |
| 课程不存在/未上架 | 601 | `该课程已下线或不存在` | `.fail-state` + 返回公开课程 |
| 工具箱项不存在 | 601 | `该工具不存在` | `.fail-state` + 返回工具箱 |
| 场景分类已停用/不存在 | 601 | `该场景分类暂未开放` | `.fail-state` + 浏览全部站点 |
| 积分不足 | 500 | `积分不足，还差 {n} 积分` | 禁用按钮并就地提示差额（`data.shortagePoints` 同步给出） |
| 输入参数缺失/不合法 | 500 | `{字段名}不能为空` / `{字段名}格式不正确` / `{字段名}超出长度上限 {max}` / `{字段名}超出范围` / `{字段名}取值不在可选范围` | 字段级错误提示，不丢草稿 |
| 触达限流 | 500 | `操作过于频繁，请稍后再试` | Toast 提示 |
| 登录失败次数过多 | 500 | `登录失败次数过多，请 {n} 分钟后重试` | 就地提示 |
| 幂等重复且原请求仍在处理中 | 500 | `该请求正在处理中，请稍候` | 普通 JSON 返回（`data.invocationId`），见 §5.4 |
| 模型调用失败 / 超时 / 空结果 / 取消 | — | 不以 `R` 返回，走 SSE `error` 事件，见 §5.2 | 失败态 + 退回提示 |

- 不新增 `errorCode` 枚举字段；前端不解析 `msg` 之外的新结构。
- 601 文案域界（v1.1 注）：工具/智能体域（智能体详情、报价、调用前置校验）用 `该工具已下架或不存在`；调用记录域（§5.5 详情 / §5.6 取消，记录查空）用 `调用记录不存在或已删除`（`PortalConstants.MSG_INVOCATION_NOT_FOUND`，code 仍 601）。结果页失败态 h2 直透 `msg` 不动；p 为前端静态句，按 UI-R1.3-07 裁定（貂蝉 seq=727 判「改」，叶问 selector v1.1.25 登记）定版为「记录可能已被清理，或链接已失效。」（原型 `app.js:1773` 的语义适配裁剪：非本人 403 已独立分域，故不取「或不属于当前账号」；p 不得复述 h2，也不得在网络类错误时断言业务原因）。
- 除 SSE 外的接口 HTTP 状态码一律 200（业务失败体现在 `code`）。

## 2. 枚举口径（与 `01-db-schema.md` §6 字典一致）

### 2.1 调用状态 `portal_invocation.status`（字典 `portal_invocation_status`）

| 值 | 文案 | 含义 | 是否终态 |
|---|---|---|---|
| `0` | 调用中 | 已扣费占位、模型生成中 | 否 |
| `1` | 成功 | 有有效结果正文 | 是 |
| `2` | 失败 | 模型报错 / 空结果 / 用户取消 / 补偿恢复 | 是（已退回） |
| `3` | 超时已退 | 超过 `portal.invoke.timeout` 未完成 | 是（已退回） |

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：状态 `3` 的超时判定，v1.1 起按「单智能体有效超时」`portal_agent_ext.timeout_seconds`（30–600，默认 120）计算，`portal.invoke.timeout` 仅作全局缺省与回退值；状态枚举值与终态语义不变（见 §9.5）。

### 2.2 积分流水类型 `portal_credit_record.change_type`（字典 `portal_credit_change_type`）

| 值 | 文案 | 符号 | 说明 |
|---|---|---|---|
| `register_gift` | 注册赠送 | + | 注册成功一次性（`portal.register.gift.*`），`invocation_id=NULL` |
| `daily_gift` | 每日登录赠送 | + | `portal.daily.gift.enabled=true` 时每日首次登录发放一次，`invocation_id=NULL` |
| `invoke` | 调用扣减 | − | 走积分计费时按 `points_per_call` 扣减，绑定 `invocation_id` |
| `refund` | 失败退回 | + | 失败/超时/取消时整笔退回，绑定同一 `invocation_id` |
| `admin_adjust` | 后台调整 | ± | 必填原因（`03-api-admin.md` §6.3） |
| `quota_reset` | 额度重置 | 0 | 仅记账标记，不影响积分余额（`points=0`、`invocation_id=NULL`） |

### 2.3 计费顺序（`docs/05` §7）

1. 免费额度优先：`portal_agent_ext.quota_type` 为 `0`（每日，`period=yyyyMMdd` 惰性重置）或 `1`（总量，`period=ALL`）且对应 `portal_free_quota` 行 `remaining = total_count - used_count > 0` 时，消耗 1 次额度，**不扣积分**（`costQuota=1, costPoints=0`，同时 `used_count+1`）；`quota_type=2`（不限）视为始终可用免费额度（`costQuota=1, costPoints=0`，`portal_free_quota` 仅统计次数不拦截）。
2. 否则按 `portal_agent_ext.points_per_call` 扣积分（`points_per_call=0` 的免费工具直接调用，不写积分流水、`costPoints=0`）；`costPoints = points_per_call`。
3. 余额不足（`points < points_per_call` 且无可用额度）→ `quote` 返回 `canInvoke=false` + `shortagePoints`；`invoke` 直接返回 500 固定文案，不创建调用记录、不写流水。
4. 失败 / 超时 / 取消：把第 1 或第 2 步消耗整笔退回（额度：`used_count-1, refund_count+1`；积分：写 `refund` 流水 `+cost_points` 并回补账户），`portal_invocation.refund_flag='1'`。
5. 同一 `requestNo` 只计费一次（§5.4）。

## 3. 公开只读接口 `/portal/public/**`

> 全部匿名可访问；后台写操作后由服务端主动失效缓存（`01-db-schema.md` §10），前台刷新即见。出参字段名 = 数据库列同名驼峰（`course_name → courseName` 等）。

### 3.1 `GET /portal/public/home` 首页聚合

| 项 | 内容 |
|---|---|
| 入参 | 无；可选请求头 `Authorization`（携带有效门户令牌时 `newsPanel.mode=recommend`） |
| 出参 `data` | `HomeVo`（见下） |
| 缓存 | `portal:home:aggregate`（游客版 TTL 300s）；登录版 `portal:recommend:user:{userId}`（TTL 600s，`docs/06` §4.7 / §6） |

```json
{
  "announcement": { "enabled": true, "text": "公告文案（portal.announcement.text；enabled=false 时前端不展示胶囊）" },
  "newsPanel": {
    "mode": "featured",
    "items": [
      { "id": "10231", "channelId": "11", "channelCode": "policy", "channelName": "政策", "title": "…", "summary": "…",
        "cover": "…", "sourceName": "商务部", "sourceUrl": "https://…", "publishDate": "2027-01-01",
        "snapshotDate": "2027-01-01", "region": "global", "industry": "compliance",
        "tags": ["关税"], "top": true, "viewCount": 128 }
    ],
    "total": 12
  },
  "agents": [
    { "id": "20001", "slug": "market-entry-report", "agentName": "海外市场进入报告", "subtitle": "…",
      "summary": "…", "icon": "…", "categoryCode": "market", "categoryName": "市场洞察",
      "outputFormat": "0", "pointsPerCall": 2, "quotaType": "1", "quotaCount": 1, "isFree": true,
      "homeFlag": true, "heatScore": 980, "rating": 4.9, "tags": ["市场", "国别"] }
  ],
  "agentTotal": 24,
  "sites": [
    { "id": "30001", "categoryId": "31", "categoryCode": "market", "categoryName": "市场洞察",
      "siteName": "…", "siteUrl": "https://…", "logo": "…", "summary": "…",
      "tags": ["海关", "数据"], "official": true, "hot": true, "visitCount": 320 }
  ],
  "siteTotal": 44,
  "courses": [
    { "id": "40001", "courseName": "…", "subTitle": "…", "lecturer": "…", "orgName": "…", "cover": "…",
      "level": "basic", "lessonCount": 8, "durationMinutes": 150, "tags": ["新手"] }
  ],
  "courseTotal": 6,
  "hotKeywords": ["海外经销商", "报价", "关税", "哈萨克斯坦", "TikTok", "利润测算"]
}
```

- `newsPanel`：游客或无有效门户令牌 → `top_flag='1'` 且 `status='0'` 且 `is_draft='0'` 的文章按 `publish_date desc` 取 6，`mode="featured"`；已登录且近 30 天有调用记录 → 按调用智能体的 `category_code` 偏好取同分类/同标签已发布文章，`mode="recommend"`；无偏好命中时回退 `featured` 且 `mode="featured"`（`docs/06` §4.7）。
- `agents`：在线智能体（`agent_info.status='0'` 且 `ext.publish_status='0'` 且 `ext.home_flag='1'` 且分类启用），按 `home_sort asc` 取 4；未满 4 个按 `heat_score desc` 补足；`agentTotal` 为在线智能体总数（24）。
- `sites`：常用资源固定位（`hot='1'` 且所属分类启用，取 10；未满按 `visit_count desc` 补足）；`siteTotal` 为启用分类下上架站点总数（44）。
- `courses`：已上架课程按 `sort_order asc, id asc` 取 3；`courseTotal` 为已上架总数（6）。
- `hotKeywords`：固定 6 词常量（与原型种子一致），不读 `sys_config`。

### 3.2 `GET /portal/public/nav/categories` 资源导航分类

- 出参 `data`：`[{ "id": "…", "categoryName": "市场洞察", "categoryCode": "market", "icon": "…", "sortOrder": 1, "siteCount": 6 }]`
- 仅返回 `status='0'`（启用）分类，按 `sort_order asc, id asc`；`siteCount` = 该分类下上架站点数。分类配色由前端 `categoryCode` 映射（8 套 `.cat-*`），接口不返回颜色。

### 3.3 `GET /portal/public/nav/sites` 资源导航站点列表

| 项 | 内容 |
|---|---|
| 入参 | `categoryId`（可选）、`categoryCode`（可选）、`q`（可选，站点名/描述/标签模糊） |
| 出参 `data` | `{ "total": 44, "items": [ NavSiteVo ] }`（不分页，最多 44 条） |
| 失败 | `categoryId`/`categoryCode` 指向的分类不存在或已停用 → `601 该场景分类暂未开放`（`#/navs?cat=` 失败态，`docs/ui/02` §2） |

`NavSiteVo` = `{ id, categoryId, categoryCode, categoryName, siteName, siteUrl, logo, summary, tags[], official(true), hot(true), visitCount }`；排序 `hot desc, sort_order asc, visit_count desc`；仅上架（`status='0'`）且所属分类启用；`siteUrl` 仅 `http/https`。

### 3.4 `POST /portal/public/nav/sites/{id}/visit` 站点访问计数

- 匿名可调；`INCR portal:counter:visit:site:{siteId}`（`docs/06` §6），定时/读时回写 `portal_nav_site.visit_count`；站点不存在或分类停用 → 601；按 IP 限流（默认 `portal.rate.user.perMinute` 同量级，超限静默返回 500 文案或 200 空操作均可，前端失败不阻断跳转）。前端在整卡外链新窗口打开的同时异步调用。

### 3.5 `GET /portal/public/news/channels` 资讯频道

- 出参 `data`：`[{ "id": "…", "channelName": "资讯", "channelCode": "news", "sortOrder": 1, "articleCount": 4 }]`；返回 3 个启用频道（按 `sort_order`），`articleCount` = 该频道已发布文章数（`status='0' AND is_draft='0'`）；「全部」由前端自行拼（`total` 见列表接口）。

### 3.6 `GET /portal/public/news/articles` 资讯列表

| 项 | 内容 |
|---|---|
| 入参 | `channelId` 或 `channelCode`（可选，空=全部已发布）、`q`（可选，标题/摘要/标签）、`pageNum`、`pageSize`（默认 10）；默认 `publish_date desc, id desc` |
| 过滤 | `status='0' AND is_draft='0'` 且所属频道启用 |
| 出参 | `TableDataInfo`，`rows`: `ArticleCard` = `{ id, channelId, channelCode, channelName, title, summary, cover, sourceName, sourceUrl, publishDate, snapshotDate, region, industry, tags[], top, viewCount }` |
| 空态 | 0 条 `total=0, rows=[]` → `.empty-state`（`docs/ui/02` §2） |

### 3.7 `GET /portal/public/news/articles/{id}` 资讯详情

- 出参 `data`：`ArticleDetail` = `ArticleCard` + `{ content, related: [ArticleCard × ≤3] }`；`content` 为正文（种子为 Markdown 文本，按 `docs/05` §6 白名单 Markdown 渲染；若含 HTML 标签则走白名单过滤）。
- 来源免责声明为**前端固定文案**（`docs/01` §6.4），接口不下发；`sourceUrl` 仅 `http(s)`，前端加 `rel="noopener noreferrer"`。
- 未发布/草稿/不存在/频道停用 → `601 该资讯已下架或不存在`。`viewCount` 读时异步 +1（`view_count` 允许非实时）。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：`cover` 语义升级为 OSS 图片 URL（`varchar(500)`，可空；旧种子图标标识原样返回，前台按「非 `https://` 开头」走占位）；`content` 白名单渲染扩展 `img`/`video`（仅 https / OSS 白名单域名，拦截 `javascript:` 等非法 scheme，视频不自动播放）；`video` 仅 OSS 上传 mp4/webm。详见 §9.3。

### 3.8 `GET /portal/public/courses` 公开课程列表

- 入参：`q`（可选，课程名/副标题/讲师/机构/标签）、`level`（可选 `basic/intermediate/advanced`）、`pageNum`、`pageSize`（默认 12）；仅 `status='0'`；默认 `sort_order asc, id asc`。
- 出参 `TableDataInfo`，`rows`: `CourseCard` = `{ id, courseName, subTitle, lecturer, orgName, cover, level, lessonCount, durationMinutes, tags[] }`。

### 3.9 `GET /portal/public/courses/{id}` 课程详情

- 出参 `data`：`CourseDetail` = `CourseCard` + `{ intro, outline: [{ sortOrder, sectionTitle, content }], related: [CourseCard × ≤3] }`；`outline` 按 `sort_order asc`。
- 未上架/不存在 → `601 该课程已下线或不存在`。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：`cover` 语义升级为 OSS 图片 URL（可空，旧图标标识兼容回退）；`CourseDetail` 新增 `lessons[]`（课时列表与内容；`outline[]` 保留兼容）；`lessons=[]` 时前台仅展示 `outline`。详见 §9.2。

### 3.10 `GET /portal/public/toolbox/facets` 工具箱筛选面

- 出参 `data`：`{ "total": 128, "stages": [{ "code": "S01", "name": "市场与国别", "count": 8 }], "forms": [{ "code": "ai_assistant", "name": "AI 助手", "count": 26 }], "priorities": [{ "code": "P0", "name": "P0 首发", "count": 15 }] }`；16 个环节按字典 `portal_tool_stage` 顺序，5 类形态按字典 `portal_tool_form`，计数取上架（`status='0'`）项。

### 3.11 `GET /portal/public/toolbox` 工具箱列表

- 入参：`stage`（可选，`stage_code`，如 `S01`）、`form`（可选，`form_code`，如 `ai_assistant`）、`priority`（可选 `P0/P1/P2`）、`q`（可选，名称/用途/环节名）、`pageNum`、`pageSize`（默认 12）；仅 `status='0'`；默认 `item_code asc`。
- 出参 `TableDataInfo`，`rows`: `ToolboxCard` = `{ id, itemCode, itemName, stageCode, stageName, formCode, formName, priority, priorityName, summary, onlineFlag(false), isP0 }`（名称由字典 label 翻译；`isP0 = priority=='P0'`）。
- 一期仅目录展示，不发起调用。

### 3.12 `GET /portal/public/toolbox/{code}` 工具箱工具详情

- 路径 `code` = `item_code`（如 `A01`）；出参 `data`：`ToolboxDetail` = `ToolboxCard` + `{ usage: { role, input, output, check }, sourceName, sourceUrl, agentSuggestion: { agentId, slug, agentName } | null }`
  - `usage` 由 `usage_desc` JSON 解析；未配置时四个字段为空串。
  - `agentSuggestion`：`agent_id` 非空且对应智能体在线时返回，否则 `null`。
- 不存在或已下架 → `601 该工具不存在`。

### 3.13 `GET /portal/public/agents` 智能体列表

| 项 | 内容 |
|---|---|
| 入参 | `categoryCode`（可选，字典 `portal_nav_category_code` 8 值）、`cost`（可选 `free`=有可用免费额度或 `pointsPerCall=0` / `points`=需积分）、`outputFormat`（可选 `"0"` Markdown / `"1"` HTML）、`q`（可选，名称/副标题/摘要/标签/描述）、`sort`（可选 `popular` 默认=热度降序、`rating`=评分降序、`priceAsc`=积分升序）、`pageNum`、`pageSize`（默认 12） |
| 过滤 | `agent_info.status='0'` 且 `ext.publish_status='0'` 且 `ext.del_flag='0'` 且 `ext.category_code` 属于启用分类（`portal_nav_category_code` 8 值中分类状态=`0`） |
| 出参 | `TableDataInfo`，`rows`: `AgentCard` = `{ id, slug, agentName, subtitle, summary, icon, categoryCode, categoryName, outputFormat, pointsPerCall, quotaType, quotaCount, isFree, homeFlag, heatScore, rating, tags[] }` |
| `isFree` | `pointsPerCall == 0` 或 `quotaCount > 0`（存在免费额度） |

### 3.14 `GET /portal/public/agents/{slug}` 智能体详情

- 入参：路径 `slug`（`portal_agent_ext.slug`）；出参 `data`：`AgentDetail` = `AgentCard` + `{ description(即 agent_info.agent_describe), highlights[], form: [FieldDef], invokeHint }`
  - `FieldDef` = `{ fieldKey, fieldLabel, fieldType, required, placeholder, defaultValue, options: [{ label, value }], minValue, maxValue, sortOrder }`；`fieldType ∈ { text, textarea, number, select }`（字典 `portal_field_type`，仅 4 类）；`options` 仅 `select` 非空（来自 `options_json`）；`maxValue` 对 `number` 为数值上限、对 `text`/`textarea` 为长度上限（空则用 `portal.invoke.maxInputLength`）。
  - `invokeHint`：计费提示文案（由服务端按配置生成，如「本次 2 积分 · 首单免费 1 次」），前端直接展示。
- 草稿 / 下架 / 不存在 / 分类停用 → `601 该工具已下架或不存在`。

### 3.15 `GET /portal/public/search` 全局搜索

| 项 | 内容 |
|---|---|
| 入参 | `q`（必填，trim 后 1–50 字符；空串返回 200 空结果）+ 可选 `type`（`all` 默认 / `sites` / `agents` / `toolbox` / `articles` / `courses`） |
| 出参 `data` | `SearchResult`: `{ "q": "…", "total": 12, "groups": { "sites": {...}, "agents": {...}, "toolbox": {...}, "articles": {...}, "courses": {...} } }`，每组 = `{ "total": N, "items": [ …对应 Card ], "failed": false }`；`type≠all` 时仅返回该组 |
| 条数上限 | `sites` 10、`agents` 6、`toolbox` 8、`articles` 6、`courses` 6；各组 `total` 为**全量命中数**，`items` 按上限截断展示（组头计数与「查看全部」用 `total`）；顶层 `total` = 各组命中总数之和。其中 `toolbox` 8 / `articles` 6 / `courses` 6 与原型一致，**`sites` 10 / `agents` 6 上限属契约新增约定**（原型为全量渲染，前端接受，`group.total` 保留全量数） |
| 匹配范围 | 站点（site_name/summary/tags，仅上架且分类启用）、智能体（agentName/subtitle/summary/tags，仅在线）、工具箱（itemCode/itemName/summary + 环节名，仅上架）、文章（title/summary/tags，仅已发布）、课程（courseName/subTitle/lecturer/tags，仅上架）；MySQL `LIKE` |
| 失败隔离 | 单组异常 → 该组 `{ "total": 0, "items": [], "failed": true }`，整体仍 200（`docs/ui/02` §2） |

### 3.16 `GET /portal/public/legal/{type}` 协议 / 隐私 / 帮助

- `type`：`user-agreement` | `privacy` | `help`；出参 `data`：`{ type, title, content, updatedAt }`；内容为**服务端静态常量**（按新口径文案维护，不新增 `sys_config` 键；`docs/03` §5.1 最后一条）。`type` 非上述三值 → 601。

## 4. 账户接口 `/auth/portal/**`

### 4.1 `POST /auth/portal/register` 邮箱注册（自动登录）

| 项 | 内容 |
|---|---|
| 入参 | `{ "email": "user@example.com", "password": "Abcd1234", "tenantId": "000000"(可选，缺省默认租户) }` |
| 校验 | 邮箱正则且 ≤100 字符；密码 8–32 位且同时含字母与数字；`email` trim + 小写后存储/比对 |
| 行为 | ① 查重（`sys_user.login_email` + 租户 + 未删除）→ 重复返回 `500 该邮箱已注册，请直接登录`；② 建 `sys_user`：`user_type='app_user'`、`user_name=email`（若同租户已存在同 `user_name` 则拼随机后缀仅保证内部唯一，不影响登录）、`nick_name=邮箱前缀`（截断 20 位，重名追加 2 位数字）、`login_email=email`、`status='0'`、随机强口令编码存储；③ 写 `portal_credit_account` 并按 `portal.register.gift.enabled/points` 发放 `register_gift`（每用户仅一条，幂等）；④ 签发门户令牌（同 4.2 响应） |
| 出参 `data` | `PortalLoginVo`（见 4.2）+ `giftPoints`（本次赠送积分，0 表示未开启） |
| 限流 | IP 维度 `@RateLimiter`（10 次/分钟）；不启用验证码（`captcha.enable=false` 口径） |
| 不通过 | 不放开基线 `sys.account.registerUser` 开关（`docs/05` §9 第 5 条） |

### 4.2 `POST /auth/portal/login` 邮箱登录

| 项 | 内容 |
|---|---|
| 入参 | `{ "email": "…", "password": "…", "tenantId": "000000"(可选) }` |
| 校验 | 仅 `user_type='app_user'` 且未删除且 `status='0'` 的账号走此入口；后台账号在此入口统一返回 `500 邮箱或密码错误`（不暴露账号存在性），后台账号仍走基线 `/auth/login` |
| 行为 | 校验密码；失败计数 `portal:login:fail` 类键（Redis，5 次锁 10 分钟，键模式由实现自定，不属 `docs/06` §6 列表）；成功：若 `portal.daily.gift.enabled=true` 且当日未发 → 写 `daily_gift` 流水（幂等）；签发门户令牌 |
| 出参 `data` | `PortalLoginVo` = 基线 `LoginVo` 形状 `{ access_token, refresh_token, expire_in, refresh_expire_in, client_id, scope, openid }` + 扩展 `{ userId, email, nickname, avatar, points, giftPoints }` |
| 失败 | 见 §1.3 固定文案 |

### 4.3 `POST /auth/portal/logout` 退出

- 需登录；注销当前令牌；`R<Void>`。

### 4.4 `GET /auth/portal/me` 个人中心聚合

- 需登录；出参 `data`：`{ userId, email, nickname, avatar, points, totalEarned, totalUsed, invocationCount, registerTime, quotas: [QuotaRow] }`
  - `points`/`totalEarned`/`totalUsed` 取自 `portal_credit_account`（`total_earned` 含 register/daily/refund/admin+；`total_used` 为 `invoke` 绝对值累计）。
  - `QuotaRow` = `{ agentId, agentName, agentSlug, quotaType, period, totalCount, usedCount, refundCount, remaining }`；`quotas` 列出当前有效周期内 `quotaType ∈ {0,1}` 且 `usedCount>0` 或 `totalCount>0` 的额度行（按剩余降序，最多 10 条）。

### 4.5 `PUT /auth/portal/me` 修改昵称

- 入参 `{ "nickname": "…" }`（1–20 字符，非空白）；仅改 `sys_user.nick_name`；`R<Void>`。

### 4.6 `GET /auth/portal/me/ledger` 积分明细

- 入参：`changeType`（可选）、`pageNum`、`pageSize`（默认 10）；默认 `create_time desc, id desc`。
- 出参 `TableDataInfo`，`rows`: `LedgerRow` = `{ id, changeType, changeTypeLabel, points(带符号整数), balanceAfter, reason, invocationId, agentId, agentName, createTime }`；仅本人数据（服务端按当前登录 `userId` 强制过滤）。

### 4.7 `GET /auth/portal/me/invocations` 调用记录

- 入参：`status`（可选 `0/1/2/3`）、`pageNum`、`pageSize`（默认 10）；默认 `create_time desc, id desc`。
- 出参 `TableDataInfo`，`rows`: `InvocationRow` = `{ id, agentId, agentName, agentSlug, outputFormat, status, statusLabel, costPoints, costQuota, refundFlag(boolean), durationMs, failReason, createTime, finishTime }`。

### 4.8 `GET /auth/portal/me/quotas` 免费额度

- 出参 `data`：`[QuotaRow]`（同 4.4）。`period`：`quota_type=1`（总量）为 `"ALL"`；`quota_type=0`（每日）为 `yyyyMMdd` 当日（读取时惰性重置：旧周期行视为过期并新建当期行，`docs/05` §7.4 / `01-db-schema.md` §4.7）；`quota_type=2`（不限）返回 `{ totalCount: 0, usedCount: <统计>, refundCount, remaining: -1 }`（`-1` 表示不限）。

## 5. 工具调用接口 `/portal/tool/**`（必须登录）

### 5.1 `GET /portal/tool/agents/{agentId}/quote` 调用前报价

- 路径 `agentId`（`agent_info.id`）；出参 `data`：`QuoteVo` = `{ agentId, slug, agentName, pointsPerCall, quotaType, freeQuota: { period, totalCount, usedCount, remaining }, balance, canInvoke, shortagePoints, costPreview: "free" | "points" | "free_tool" }`
  - `costPreview`：有可用免费额度或 `quota_type=2` → `"free"`；`pointsPerCall=0` → `"free_tool"`；否则 `"points"`。
  - `canInvoke=false`：工具不可用（601 直接返回）或（`costPreview="points"` 且 `balance < pointsPerCall`），此时 `shortagePoints = pointsPerCall - balance`（非不足场景为 0）。
- 前端在详情页挂载时/点击「开始使用」前调用，用于按钮禁用与差额提示。

### 5.2 `POST /portal/tool/invoke` 调用智能体（SSE）

| 项 | 内容 |
|---|---|
| 请求头 | `Authorization: Bearer <token>`；`Accept: text/event-stream`；`Content-Type: application/json` |
| 请求体 | `{ "agentId": "20001", "requestNo": "uuid-v4", "inputs": { "fieldKey": "value", … } }` |
| 前置校验（不通过直接返回普通 JSON `R`，HTTP 200，不开 SSE） | ① 未登录 401；② 智能体不存在/草稿/下架/分类停用 → 601；③ 按 `portal_agent_field` 校验 `inputs`（必填、`fieldType` 类型：number 数值且 `minValue≤v≤maxValue`；text/textarea 为字符串且长度 ≤ `maxValue` 或 `portal.invoke.maxInputLength`；select 值必须在 `options` 内；未定义的多余 key 忽略）→ 500 固定文案；④ 余额/额度不足 → 500 `积分不足，还差 {n} 积分`；⑤ 限流（`portal.rate.user.perMinute` 用户维度 + `portal.rate.global.perMinute` 全局维度）→ 500 固定文案；⑥ `requestNo` 幂等分支见 §5.4 |
| SSE 响应头 | `Content-Type: text/event-stream;charset=UTF-8`、`Cache-Control: no-cache`、`X-Accel-Buffering: no`（Nginx 需关闭代理缓冲，`docs/05` §11） |
| 鉴权说明 | SSE 走 `Authorization` 请求头；`EventSource` 原生不支持自定义头，前端使用 `fetch` + `ReadableStream` 解析 SSE，禁止把令牌放 URL query |

**事件序列**（`event:` 名称固定，严格按序）：

| 序 | event | data（JSON） | 说明 |
|---|---|---|---|
| 1 | `meta` | `{ "invocationId": "1001", "requestNo": "…", "status": "0", "outputFormat": "0", "createTime": "2027-01-01 10:00:00" }` | 已落调用记录（调用中），已扣额度/积分占位 |
| 2..n | `content` | `{ "invocationId": "1001", "delta": "文本片段" }` | 一期按基线 `ChatServiceFacade` 一次性推送**全文**（1 条 `content`）；若后续改流式，前端按 `delta` **顺序拼接**兼容两种模式 |
| 3 成功 | `done` | `{ "invocationId": "1001", "status": "1", "costPoints": 2, "costQuota": 0, "durationMs": 8421, "finishTime": "…", "replayed": false }` | 终态；正文超 `portal.invoke.maxResultLength` 时服务端截断后入库（`longtext`），截断不单独下发标记，`done` 仅表示成功 |
| 3 失败 | `error` | `{ "invocationId": "1001", "code": 500, "msg": "模型调用失败，本次消耗已退回", "refunded": true, "costPoints": 0, "costQuota": 0 }` | 终态；`msg` 固定文案：模型报错 → `模型调用失败，本次消耗已退回`；超时 → `模型响应超时，本次消耗已退回`；空结果 → `模型返回为空，本次消耗已退回`；取消 → `已取消调用，本次消耗已退回` |

- `done`/`error` 之后不得再有事件，服务端随即关闭流；客户端断开（关页/断网）时服务端后台任务继续执行并在终态落库，前端重连后走 §5.5 查询。
- 事件间保活注释行 `: keepalive`（每 15s），前端解析忽略 `:` 开头行。
- 事件格式：`event: <name>\ndata: <单行 JSON>\n\n`；JSON 内不允许裸换行。

### 5.3 超时与状态机

- 调用总超时 = `portal.invoke.timeout` 秒（默认 120，`sys_config` 可调即时生效，`docs/03` §5.4）；超时后中断模型调用，记录置 `3 超时已退`，退回并写 `refund` 流水，连接仍在时下发 `error` 事件。
- 补偿：定时任务（每 1 分钟）扫描 `status='0'` 且 `create_time` 超过 `portal.invoke.timeout + 60s` 的记录，统一置 `2 失败`（`fail_reason='调用超时补偿'`）并退回，保证无长期挂起记录（`docs/05` §7、`docs/03` §5.4）。
- 迁移：`0 → 1`（成功）｜`0 → 2`（模型报错/空结果/取消/补偿）｜`0 → 3`（超时）；终态不可再变。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：`portal.invoke.timeout` 改为「全局缺省/回退」；单次调用（A/B 两种接入模式一致）有效超时 = `portal_agent_ext.timeout_seconds`（30–600，默认 120）；超时终态仍为 `3 超时已退` 并退回；补偿扫描与幂等锁 TTL 按有效超时计算。详见 §9.5。

### 5.4 `requestNo` 幂等

1. 服务端以 `portal_invocation.uk_request_no(request_no, tenant_id, del_flag)` + Redis `portal:idem:req:{requestNo}` 锁（TTL = timeout + 30s）防并发重入。
2. 重复提交同一 `requestNo`：
   - 原记录 `status=1`：**不再次扣费**，按原结果重放 SSE（`meta` → 原全文 `content` → `done`，`done` 带 `"replayed": true`）。
   - 原记录 `status=0`（处理中/锁存在）：返回普通 JSON `R`：`{ "code": 500, "msg": "该请求正在处理中，请稍候", "data": { "invocationId": "1001" } }`；前端可轮询 §5.5 或稍后用同 `requestNo` 重试。
   - 原记录 `status ∈ {2,3}`：不重复扣费；返回普通 JSON `R` `{ "code": 500, "msg": "{failReason 对应固定文案}", "data": { "invocationId": "1001", "status": "2" } }`；前端展示失败态，重试须**生成新 `requestNo`**。
   - 同一 `requestNo` 携带不同 `agentId`/`inputs`：以首次请求为准，后续不一致请求返回 `500 请求号已被使用`。
3. 扣费与流水：`invoke` 流水 `(change_type='invoke', invocation_id, tenant_id)` 与 `refund` 流水各自唯一（`uk_biz`），保证同一调用最多一扣一退。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：第 1 条幂等锁 TTL 由 `timeout + 30s` 改为「有效超时（`portal_agent_ext.timeout_seconds`）+ 30s」；三分支与 `请求号已被使用` 逻辑不变，B 模式（百炼应用）同样适用（§9.5）。

### 5.5 `GET /portal/tool/invocations/{id}` 调用结果

- 仅本人（`portal_invocation.user_id = 当前用户`）；非本人 → `403 无权查看该结果`；不存在 → 601 `调用记录不存在或已删除`（§1.3）。
- 出参 `data`：`InvocationDetail` = `InvocationRow` + `{ requestNo, inputValues: {…}, resultContent(成功时为 Markdown/HTML 全文，其余 null), totalTokens, sessionId, messageId }`
- 路由 `#/result/:id`：SSE 结束后以本接口兜底/刷新（防流中断）；`status='0'` 时前端展示 `.gen-skeleton`；结果按 `outputFormat` 渲染：`"0"` Markdown 白名单渲染、`"1"` 沙箱 iframe（`docs/05` §6：`sandbox="allow-scripts"` 不含 `allow-same-origin`，`postMessage` 握手 `{source:'ez', type:'ready'/'error'}` 高度自适应，失败降级 `.sandbox-fallback`）。
- 结果正文存 `portal_invocation.result_content`（`longtext`，超 `portal.invoke.maxResultLength` 截断），出参仅本人可见。

### 5.6 `POST /portal/tool/invocations/{id}/cancel` 取消生成中调用

- 仅本人且 `status='0'`；置 `2 失败`、`fail_reason='已取消调用'`，退回额度/积分并写 `refund` 流水，`refund_flag='1'`；返回 `R<Void>`；非 `0` 状态 → `500 当前状态不可取消`；非本人 → 403；记录不存在（查空）→ 601 `调用记录不存在或已删除`（§1.3）。前端「生成中 + 可取消」态（`docs/08` §6）；取消后结果页转失败态。

## 6. 前台路由 → 接口映射（`docs/ui/02` §2 全量 12 路由 + 弹窗）

| 路由 / 组件 | L 加载数据 | 主要接口 | 空态/异常/权限 |
|---|---|---|---|
| `#/` 首页 | `home` | `GET /portal/public/home`（可选带令牌） | 公告 `enabled=false` 不显示；资讯面板空 → 空态文案并隐藏「全部 0 条」；接口失败区块级重试 |
| `#/navs` 资源导航 | `nav/categories` + `nav/sites` | `GET /portal/public/nav/categories`、`GET /portal/public/nav/sites?categoryId=&q=`、`POST …/sites/{id}/visit` | 分类停用 601 → 失败态；无结果空态 + 清空筛选 |
| `#/items` AI 智能体 | `agents` | `GET /portal/public/agents?categoryCode=&cost=&sort=&q=` | 加载失败重试；空态 + 重置筛选 |
| `#/items?tab=toolbox` 工具箱 | `toolbox/facets` + `toolbox` | `GET /portal/public/toolbox/facets`、`GET /portal/public/toolbox?stage=&form=&q=` | 同上；仅目录不调用 |
| `#/tool/:code` 工具详情 | `toolbox/{code}` | `GET /portal/public/toolbox/{code}` | 601 失败态 + 返回工具箱 |
| `#/item/:slug` 智能体详情 | `agents/{slug}` + 登录态 `quote` | `GET /portal/public/agents/{slug}`；已登录 `GET /portal/tool/agents/{id}/quote`；点「开始使用」未登录 → 弹登录弹窗记 `redirect=#/item/:slug`；已登录 → `POST /portal/tool/invoke`(SSE) → 跳 `#/result/:invocationId` | 601 失败态；未登录不阻断浏览；余额不足按钮禁用 + 差额；调用中 loading 防重复提交（同 `requestNo` 重试不重复扣费） |
| `#/result/:id` 结果页 | 查询 `invocations/{id}` | `GET /portal/tool/invocations/{id}`；生成中可 `POST …/cancel`；SSE 流中断以本接口为准 | 未登录 → 当前页弹登录弹窗记 `redirect`；403 → 无权查看失败态；失败态展示 `failReason` + 退回提示（`.refund-note`） |
| `#/contents` 资讯列表 | `news/channels` + `news/articles` | `GET /portal/public/news/channels`、`GET /portal/public/news/articles?channelCode=&q=&pageNum=&pageSize=` | 频道 0 条空态；失败重试 |
| `#/content/:id` 资讯详情 | `news/articles/{id}` | 同上详情 | 601 失败态 + 返回资讯 |
| `#/courses` 公开课程 | `courses` | `GET /portal/public/courses?q=&pageNum=&pageSize=` | 空态；失败重试 |
| `#/course/:id` 课程详情 | `courses/{id}` | `GET /portal/public/courses/{id}` | 601 失败态 + 返回公开课程 |
| `#/search?q=` 全局搜索 & 命令面板 | `search` | `GET /portal/public/search?q=&type=` | `.search-empty` 四快捷入口；单组 `failed=true` 不阻塞其他组 |
| `#/me` 及子页（资料/积分明细/调用记录/额度） | `me` + `me/ledger` / `me/invocations` / `me/quotas` | `GET /auth/portal/me`、`GET /auth/portal/me/ledger`、`GET /auth/portal/me/invocations`、`GET /auth/portal/me/quotas`、`PUT /auth/portal/me` | 未登录 → 弹登录弹窗记 `redirect`；列表无数据行内空态；失败重试 |
| 登录/注册弹窗（`#/login`、`#/register` 兼容入口自动转弹窗） | — | `POST /auth/portal/login`、`POST /auth/portal/register`、`POST /auth/portal/logout`、`GET /portal/public/legal/{type}` | 校验就地提示不丢内容；重复邮箱切登录 Tab；无「演示账号一键登录」入口（`docs/ui/02` §2.1） |

## 7. 与非功能验收的对应（`docs/03` §5.4）

| 验收项 | 契约落点 |
|---|---|
| 端到端真实调用百炼 | §5.2 SSE；`meta → content → done` 或 `error` |
| 同一 `requestNo` 只扣一次 | §5.4 + `uk_request_no` + `uk_biz(change_type, invocation_id, tenant_id)` |
| 并发 20 路无超扣无负余额 | 扣减走 `portal_credit_account` 行锁 + `version` 乐观锁 + `CHECK (points >= 0)`（`01-db-schema.md` §4.3/§4.7） |
| 失败三类退回 | 模型报错 / 超时 / 空结果分别见 §5.2 固定文案；取消同口径 |
| 账本一致 | `/me` 的 `points` 与 `ledger` 累加一致；后台对账见 `03-api-admin.md` §6.3 |
| 密钥不出现在出参/日志 | 前台接口出参不含任何 `api_key`；`@Log` 排除密钥字段（`docs/04` §7 第 2 条） |
| 限流即时生效 | `portal.rate.user.perMinute` / `portal.rate.global.perMinute`（`sys_config` 读时短 TTL 缓存） |
| 门户/后台令牌隔离 | §1.2；门户令牌调后台接口 401/403 |
| 只读接口 P95 ≤ 300ms | 公开接口走缓存（`01-db-schema.md` §10 / `docs/06` §6） |

## 8. 评审确认结论（v1.0 定稿，本文件相关）

> 2027-01-01 定稿：以下各项均已确认，按结论落入本文件相应章节。

1. 首页固定位数量（`agents` 4 / `sites` 10 / `courses` 3）与 `hotKeywords` 6 词为常量口径 —— **已确认**。PM 同意按常量；叶问对照冻结原型实测数量全部一致（agents 4 / sites 10 / courses 3 / hotKeywords 6）；1 处常量差异已修正：§3.1 示例 `hotKeywords` 第 2 词由「报价单」改为「报价」（原型首页 hero 与搜索页均为「报价」，其余 5 词一致）。
2. 搜索结果分组上限（10/6/8/6/6）与分组 `failed` 字段 —— **已确认**。叶问确认可落地（单组 `failed=true` 仅渲染该组失败提示、不阻塞其他组）；§3.15 已注明 `group.total` 为全量命中数、`items` 按上限截断展示；站点 10 / 智能体 6 上限属契约新增约定，前端接受。
3. `requestNo` 重复三分支（成功重放 SSE / 处理中普通 JSON / 终态普通 JSON）—— **已确认**。叶问确认按响应 `Content-Type` 分流（`text/event-stream` → SSE 解析；`application/json` → `R` 分支），三分支均可落地。
4. 资讯正文统一按 Markdown 白名单渲染（无 `content_format` 列）、免责声明为前端固定文案；课程/智能体字段名已对齐数据库驼峰（`courseName`、`subTitle`、`lecturer`、`lessonCount`、`durationMinutes`、`publishStatus`）—— **已确认**。
5. 智能体三态发布 `portal_agent_ext.publish_status`（`0 上架 / 1 草稿 / 2 下架`）为对 `docs/06` 的第 7 个增量列 —— **已确认**。PM 决策 P5/A5 同意，7 个增量列整体同意并写入 `WP-01` 种子 SQL（`V1.0.x`）。
6. SSE 事件序列（`meta` / `content` / `done` / `error`，§5.2）、错误固定文案表（§1.3）、12 路由映射（§6）—— **已确认**，叶问确认可直接落地，无阻塞项（骨架 HTTP 级 401 兜底文案与契约略有差异，WP-08 一律优先后端 `msg`，契约口径以 `R.code` 分支为准，无冲突）。
7. **v1.1 补行（2027-01-02，DEF-RESULT-601-01）**：§1.3 新增「调用记录不存在或已删除（detail/cancel 查空）| 601 | `调用记录不存在或已删除` | `.fail-state`（结果页 h2 直透 msg）」固定文案行，§5.5/§5.6 注串，并注 601 文案域界（工具域仍 `该工具已下架或不存在`）—— 叶问（契约主要读者，v1.1.23/1.1.24 回执）确认应补；代码面已由虚竹最小修（`PortalInvokeServiceImpl.detail()/cancel()` 查空改抛 `MSG_INVOCATION_NOT_FOUND`，`PortalConstants:71`，code 仍 601），PR #56 由 PM 合入 `develop`（merge `89fbbc7`）。运行时兑现另绑 6039 部署点（合并≠兑现）。结果页 p 文案：初判「近似重复、不改码」后经貂蝉 seq=727 裁定 **UI-R1.3-07＝「改」**（原型该格 p 本为不同域，被实码写成 h2 同义句），`ResultView.vue:160` 静态 p 定版为「记录可能已被清理，或链接已失效。」（h2 直透 msg 不动）；叶问 selector-contract v1.1.25 已登记，验收绑两级红线（码面 ≥`89fbbc7` ∧ 6039 部署批），§1.3 域界注已按新裁定改口（本文件 v1.1.1）。

## 9. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）

> 本节为**追加式增量**：§1–§8 的既有条款逐项保留不改写；被替代条目已在对应位置旁注「V3.152 口径以 v1.1 为准」。
> 依据：`docs/prd/需求优化/RO-20270102-01-v1.0.md`、`RO-20270102-02-v1.0.md`、`RO-20270102-03-v1.0.md`、`docs/05` §4/§6/§7（V3.152 回写）；数据面口径见 `01-db-schema.md` §11，后台接口见 `03-api-admin.md` §13。
> 安全约定：本节只出现**配置键名、参数键名与占位符**，不出现任何 OSS AccessKey/Secret、百炼 API Key 真实值。

### 9.1 版本与替代标注

| 项 | 口径 |
|---|---|
| 本文件版本标称 | 头部既有版本行保留（v1.1.1 = 2027-01-02 措辞补丁）；「契约 v1.1（RO-C01）」= v1.0 + 既有补丁 + 本节 §9 增量，由 `CHANGELOG-v1.1.md` 统一说明 |
| 被替代条目旁注位置 | §2.1 状态 `3` 超时来源、§3.7 资讯正文渲染与封面、§3.9 课程详情、§5.3 超时与补偿、§5.4 幂等锁 TTL |
| 不变项（红线） | 统一 `R<T>` / `TableDataInfo` / `PageQuery`、错误码 `200/401/403/500/601` 与 §1.3 固定文案、SSE 事件名与事件结构（`meta`/`content`/`done`/`error`）、`requestNo` 幂等三分支、计费顺序（额度优先→积分）、失败/超时/取消整笔退回、路由与接口前缀均不变 |

### 9.2 公开课程接口增量（补充 §3.1 / §3.8 / §3.9）

| 项 | 口径 |
|---|---|
| `CourseCard.cover`（§3.1/§3.8/§3.9/§3.15） | 语义升级为 OSS 图片 URL（`portal_course.cover` 扩宽 `varchar(500)`，可空）；为空或非 `https://` 开头（存量图标标识文本）时**原样返回**，前台回退原图标样式，不报错 |
| `CourseDetail` 增字段 | `CourseCard` + `{ intro, outline[], related[] }` **新增** `lessons: [LessonVo]`（仅 `del_flag='0'`，按 `sort_order asc, id asc`；无课时返回 `[]`，不返回 `null`）；`outline[]` 保留兼容 |
| `LessonVo` | `{ id, lessonTitle, contentType("0" 文档 / "1" 视频), contentMd(文档正文 Markdown；视频课时为 null), videoUrl(视频 OSS URL；文档课时为 null), cover(课时封面 OSS 图片 URL，可空), durationSeconds(视频时长秒，可空), sortOrder }`；ID 按字符串输出 |
| 文档课时渲染 | `contentMd` 按 `docs/05` §6 白名单 Markdown 渲染（与资讯正文同口径，见 §9.3 媒体节点规则） |
| 视频课时播放 | `videoUrl` 由 `<video controls playsinline preload="metadata">` 播放（**无 `autoplay`**）；`videoUrl` 非 `https://` 或 host 非本站 OSS 域名时前台不渲染播放器、展示「视频暂不可用」占位 |
| `lessonCount` 语义 | **出参一律按真实有效课时行数派生** `COUNT(del_flag='0')`（DEF-RO-COURSE-01，V3.175 裁定）：课程卡片/首页课程位取该课程实际课时行数，与同出参 `lessons[]` 恒等；从未创建过课时行的课程出参为 `0`（不再显示 `portal_course.lesson_count` 的计划值），空态文案由前端呈现。服务端仍按后台课时写操作自动回写该列（`01-db-schema.md` §11.2），列值仅作库侧冗余，不参与前台出参 |
| 兼容回退 | `lessons=[]` 的存量课程前台仅展示 `outline[]`，与原行为一致；未上架/不存在仍 `601 该课程已下线或不存在` |
| 缓存 | 课时/课程写操作后服务端失效 `portal:course:detail:{courseId}`、`portal:course:list`、`portal:home:aggregate`（`01-db-schema.md` §11.6），前台刷新即见 |

`CourseDetail` 增量示例（仅列新增部分）：

```json
{
  "id": "40001",
  "courseName": "外贸新手入门",
  "cover": "https://<oss-host>/portal/2027/01/02/<uuid>.jpg",
  "lessonCount": 2,
  "outline": [ { "sortOrder": 1, "sectionTitle": "…", "content": "…" } ],
  "lessons": [
    { "id": "41001", "lessonTitle": "课程导学（文档）", "contentType": "0",
      "contentMd": "## 导学\n\n正文…", "videoUrl": null, "cover": null, "durationSeconds": null, "sortOrder": 1 },
    { "id": "41002", "lessonTitle": "发起询价与跟进报价操作教程（视频）", "contentType": "1",
      "contentMd": null, "videoUrl": "https://<oss-host>/portal/2027/01/02/<uuid>.mp4",
      "cover": "https://<oss-host>/portal/2027/01/02/<uuid>.jpg", "durationSeconds": 482, "sortOrder": 2 }
  ],
  "related": []
}
```

### 9.3 资讯封面与正文媒体渲染增量（补充 §3.6 / §3.7）

| 项 | 口径 |
|---|---|
| 封面 `cover` | 语义升级为 OSS 图片 URL（`varchar(500)`，可空）；为空 **或** 非 `https://` 开头（存量旧种子图标标识）→ 接口原样返回，前台展示**占位图**（不破图、不报错）；封面可选（允许无封面文章） |
| 正文 `content` | 仍为 Markdown 文本；解析/渲染白名单按 `docs/05` §6 媒体行扩展：在 v1.0 Markdown 白名单基础上支持 `img` 与 `video`（HTML 写法或 Markdown 图片语法等价） |
| 图片来源白名单 | `src` 必须为 `https://` 且 host ∈ {本站 OSS 域名} ∪ `portal.media.allowedDomains`（§9.4 `allowedImageHosts`）；允许属性仅 `src`、`alt`、`title`；剥离 `on*` 事件属性与 `style` |
| 视频来源白名单 | 仅 `<video controls playsinline preload="metadata" src="https://<本站 OSS host>/….mp4|.webm">`（可含 `poster` 同为 OSS 图片 URL 或 `source` 子标签）；**禁止 `autoplay`**（出现则移除该属性）、禁止 `loop` 之外的自定义脚本行为；`src` 必须为 `https://` + 本站 OSS 域名 + 扩展名 ∈ `portal.media.video.extensions`（默认 `mp4,webm`） |
| 非法来源拦截 | `javascript:`、`data:`、`vbscript:`、`file:`、`http:`（明文）等非白名单 scheme/host 一律**拦截**：不生成可点击/可加载节点（节点降级为纯文本或被移除），不执行脚本；站内链接协议相对/非 http(s) 同样拦截；`<a>` 外链仅 `http(s)`，前台加 `rel="noopener noreferrer"` |
| 加载失败兜底 | 图片加载失败展示 `alt` 文本（无 `alt` 展示「图片加载失败」占位）；视频加载失败展示「视频暂不可用」占位，不阻断正文其余内容渲染 |
| 出参与字段 | §3.6 `ArticleCard`、§3.7 `ArticleDetail` 字段名与结构**不变**（无新增字段）；`cover` 取值规则同上；渲染主体仍在前端按白名单执行，接口不预渲染 HTML |
| 白名单配置来源 | 前台启动/首次渲染前调 `GET /portal/public/media/policy`（§9.4）取域名与限额；`portal.media.allowedDomains` 为空时仅本站 OSS 域名放行 |

### 9.4 `GET /portal/public/media/policy` 媒体白名单与限额（新增公开接口）

| 项 | 内容 |
|---|---|
| 方法与路径 | `GET /portal/public/media/policy` |
| 鉴权 | 匿名可访问（同 `/portal/public/**`）；无需 `clientid` |
| 入参 | 无 |
| 缓存 | 服务端缓存 `portal:media:policy`（TTL 300s）；`portal.media.*` 参数或 OSS 默认配置变更时主动失效（`01-db-schema.md` §11.6） |
| 出参 `data` | `{ "image": { "maxSizeMb": 5, "extensions": ["jpg","jpeg","png","webp","gif"] }, "video": { "maxSizeMb": 200, "extensions": ["mp4","webm"] }, "ossHosts": ["<本站 OSS 域名 host>"], "allowedImageHosts": ["<portal.media.allowedDomains 拆分后的 host>"] }` |
| 说明 | 数值来源 `portal.media.image.maxSizeMb` / `portal.media.video.maxSizeMb` / `portal.media.image.extensions` / `portal.media.video.extensions` / `portal.media.allowedDomains`（`01-db-schema.md` §11.4）；`ossHosts` 取默认 `sys_oss_config` 行可访问 host（`domain` 非空取 `domain` host，否则 `endpoint` 去协议/端口）；`allowedImageHosts` 为空数组表示仅 `ossHosts` 放行 |
| 安全 | 出参仅含域名、扩展名、大小上限，**不含任何凭据/桶密钥**；用于前台渲染前校验与上传前提示，服务端仍以自身校验为准（后台保存校验见 `03-api-admin.md` §13.5） |
| 失败 | 参数缺失按 `01-db-schema.md` §11.4 默认值回退，不报错；接口异常时前台使用内置默认值 |

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": {
    "image": { "maxSizeMb": 5, "extensions": ["jpg", "jpeg", "png", "webp", "gif"] },
    "video": { "maxSizeMb": 200, "extensions": ["mp4", "webm"] },
    "ossHosts": ["bucket-name.oss-cn-beijing.aliyuncs.com"],
    "allowedImageHosts": []
  }
}
```

### 9.5 百炼应用（模式 B）调用链与单智能体超时增量（补充 §3.13 / §3.14 / §5.2 / §5.3 / §5.4 / §5.5 / §5.6）

| 项 | 口径 |
|---|---|
| 公开出参不变 | §3.13 `AgentCard` / §3.14 `AgentDetail` 结构与字段**不变**（不暴露 `accessMode` / `platformAppCode` / 供应商）；A/B 两种模式对前台**可见流程完全一致**：详情 → `quote` → `invoke`(SSE) → 结果页/记录/取消，计费、幂等、限流、退回规则一致 |
| 接入模式取值 | `portal_agent_ext.access_mode`：`0` 基线编排（A，默认，全部存量智能体）/ `1` 百炼应用（B）；B 模式调用依据 `portal_agent_ext.platform_app_code`（= 百炼应用 App ID）+ 供应商 `qianwen`（阿里云百炼） |
| 前置校验 | §5.2 ①–⑥ 不变（含 `portal_agent_field` 对 `inputs` 的必填/类型/范围校验）；B 模式同样按 `portal_agent_field.fieldKey` 收集入参；B 模式配置脏数据（`platform_app_code` 为空/供应商非百炼）时通过前置校验后在生成阶段按「模型调用失败」落终态（见下） |
| B 模式请求（服务端→百炼） | `POST {portal.bailian.app.endpoint}/{platformAppCode}/completion`；请求头 `Authorization: Bearer <百炼 API Key>`（运行时从既有百炼 `chat_model.api_key` 解析，缺失回退环境变量 `PORTAL_BAILIAN_API_KEY`；**Key 不入库、不出现在接口/日志/调用记录/结果快照/`@Log` 参数**）；请求体 `{"input": {"<fieldKey>": "<value>", …}, "parameters": {}}`（`input` 键 = 该智能体已定义字段的 `fieldKey`，值 = 用户提交值；「客户背调」示例 appid `2f443439df1c4c4ca07d2ae322b13a2a`、`{"input":{"prompt":"<公司名称>"},"parameters":{}}`） |
| B 模式响应解析 | 取响应 `output.text` 作为结果正文（成功条件：`output.text` 非空）；空/缺失 → 空结果失败；HTTP 非 2xx、超时、网络错、业务错码 → 模型调用失败/超时（按 §5.3 映射）；`usage` 可用时取 `totalTokens`（不可用为 `null`） |
| B 模式落库差异 | 不写 `chat_session`/`chat_message`（`portal_invocation.session_id`/`message_id` 为 `null`）；`portal_invocation` 其余字段照常写入（`status`、`cost_points`/`cost_quota`、`refund_flag`、`duration_ms`、`fail_reason`、`result_content` 截断规则不变）；`output_format` 缺省为 `'0'`（Markdown），按智能体配置 `output_format` 渲染（同 §5.5） |
| 单智能体有效超时 | 有效超时 = `portal_agent_ext.timeout_seconds`（合法 30–600 时）；为 `NULL` 或越界脏数据时回退 `portal.invoke.timeout`（默认 120）；**A/B 两种模式统一适用**；超时后中断调用、记录置 `3 超时已退`、整笔退回并写 `refund` 流水，SSE 下发 `error` 事件 `模型响应超时，本次消耗已退回`（文案不变） |
| 补偿与幂等锁 | §5.3 补偿扫描阈值改为「有效超时 + 60s」；§5.4 第 1 条幂等锁 TTL 改为「有效超时 + 30s」；三分支与 `请求号已被使用` 语义不变，B 模式同样适用 |
| 取消 | §5.6 `POST /portal/tool/invocations/{id}/cancel` 不变；B 模式取消即中止在途 HTTP 调用，置 `2 失败`、`fail_reason='已取消调用'`、退回并写 `refund` 流水，SSE（若连接仍在）下发 `error` `已取消调用，本次消耗已退回` |
| 失败固定文案（§5.2 不变） | 模型报错 → `模型调用失败，本次消耗已退回`；超时 → `模型响应超时，本次消耗已退回`；空结果 → `模型返回为空，本次消耗已退回`；取消 → `已取消调用，本次消耗已退回`；B 模式配置脏数据 → 按 `模型调用失败，本次消耗已退回` |
| 真调台账 | B 模式真实调用与 A 模式同样计入 `portal_invocation` 记录（不新增表/列）；RO-03 验收的 500 次真调台账为验收期对调用记录的统计动作，不改契约结构 |
| 安全 | 百炼 Key 只在服务端出站请求头使用；`portal_invocation`、SSE 事件、结果页、后台列表/详情/日志出参均不含 Key；`@Log` 对 `apiKey`/`accessKey`/`secretKey` 等参数排除 |

B 模式调用时序（与 A 模式共用同一 SSE 契约）：

```
FE                       Portal 后端                        百炼应用
 │ POST /portal/tool/invoke  │                                  │
 │──────────────────────────>│ ①–⑥ 前置校验 → 扣额度/积分占位    │
 │<── SSE meta (status=0) ───│                                  │
 │                           │ POST {endpoint}/{appCode}/completion
 │                           │ Authorization: Bearer <Key>       │
 │                           │ {"input":{...},"parameters":{}}  │
 │                           │─────────────────────────────────>│
 │                           │<─────────────── output.text ─────│
 │<── SSE content(delta) ────│ 落库 result_content，status=1     │
 │<── SSE done ──────────────│                                  │
 │  （失败/超时/空结果/取消：统一走 SSE error + 整笔退回）       │
```

### 9.6 前台路由 → 接口映射增量（补充 §6）

| 路由 / 组件 | 增量要点 |
|---|---|
| `#/content/:id` 资讯详情 | 正文按 §9.3 白名单渲染 `img`/`video`（视频不自动播放、非法来源拦截、受限域名外链拦截降级）；封面为空/旧图标标识 → 占位图；接口仍为 `GET /portal/public/news/articles/{id}` |
| `#/course/:id` 课程详情 | 新增课时区：按 `lessons[]` 渲染；文档课时 Markdown 白名单渲染、视频课时 `<video controls playsinline preload="metadata">` 播放；`lessons=[]` 回退 `outline[]`；封面为空/旧图标标识 → 回退原图标样式；接口仍为 `GET /portal/public/courses/{id}` |
| 首页 / 列表 / 搜索 | 课程与资讯封面沿用 `cover` 字段：`https://` 开头按图片渲染，否则回退原图标/占位；接口不变 |
| 全局（启动/首渲染前） | 调 `GET /portal/public/media/policy` 取域名与限额（可缓存）；接口失败用内置默认值 |

### 9.7 对 RO v1.0 的映射（本文件相关，全量映射见 `CHANGELOG-v1.1.md`）

| RO 条目 | 本文件落点 |
|---|---|
| RO-20270102-01 §4.1–4.7（公开课程详情展示课时/文档/视频/封面/兼容回退） | §9.2、§9.6；数据面 `01` §11.2，后台 `03` §13.4 |
| RO-20270102-02 §4.1–4.7（资讯封面 URL、正文 img/video 白名单渲染、非法来源拦截、限额查询） | §9.3、§9.4、§9.6；数据面 `01` §11.2/§11.4，后台 `03` §13.5 |
| RO-20270102-03 §4.2/§4.3/§4.4/§4.5/§4.7（模式 B 同流程调用、入参映射、超时生效、幂等、失败退回、取消、结果渲染、无密钥泄露） | §9.5；数据面 `01` §11.3，后台 `03` §13.6/§13.8 |
