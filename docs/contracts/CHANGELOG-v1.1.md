# 契约 v1.1（RO-C01）变更清单与交叉核对

| 项目 | 内容 |
|---|---|
| 版本 | v1.1（RO-C01 增量，2027-01-02） |
| 分支 | `contract/RO-C01-v1.1`（自 `develop` `19ee7ec` 切出，独立 worktree） |
| 负责人 | 乔峰（后端工程师 BE-1） |
| 任务单 | `docs/tasks/RO-C01-契约变更v1.1.md` |
| 依据 | `docs/prd/需求优化/RO-20270102-01-v1.0.md`、`RO-20270102-02-v1.0.md`、`RO-20270102-03-v1.0.md`（冻结版）；`docs/05` §4/§6/§7（V3.152 回写）；`docs/07` §7 V3.151–V3.153 |
| 变更方式 | **追加式**：三份契约新增 v1.1 增量节（`01` §11 / `02` §9 / `03` §13），v1.0 既有条目逐项保留不改写；被替代条目旁注「V3.152 口径以 v1.1 为准」 |
| 安全 | 契约零密钥：只出现配置键名、参数键名、环境变量名与占位符，不含任何 AccessKey/Secret/API Key 真实值 |

## 1. 版本号说明（契约 v1.1 vs 文件内既有补丁标号）

在 RO-C01 之前，三份契约头部在 2027-01-02 已分别带有三处小补丁标号，本次**保留不动**：

| 文件 | 既有头部标号 | 既有补丁内容 |
|---|---|---|
| `01-db-schema.md` | v1.1 | E6 `sys_config` 唯一键 + `V1.0.6` 脚本说明 |
| `02-api-portal.md` | v1.1 / v1.1.1 | DEF-RESULT-601-01 固定文案行（§1.3/§5.5/§5.6）；UI-R1.3-07 措辞补丁（§1.3 域界注、§8 第 7 条） |
| `03-api-admin.md` | v1.1 | 模型 `apiKeyConfigured` 出参口径（§4.2/§10） |

**本单定义的「契约 v1.1」= v1.0 + 上述既有补丁 + RO-C01 增量**。RO-C01 增量在三份契约中分别落位为新节，标题统一为「v1.1 增量（RO-C01，2027-01-02）」：

- `01-db-schema.md` → `## 11. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）`（§11.1–§11.8）
- `02-api-portal.md` → `## 9. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）`（§9.1–§9.7）
- `03-api-admin.md` → `## 13. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）`（§13.1–§13.10）

被替代的 v1.0 条目均在原文旁加旁注「**v1.1 旁注（V3.152 口径以 v1.1 为准）**」，原句不删不改；旁注位置与前后对照见 §3。

## 2. 变更清单（按文件）

### 2.1 `docs/contracts/01-db-schema.md`

| 变更点 | 变更前（v1.0） | 变更后（v1.1 追加） | 落点 |
|---|---|---|---|
| 课程课时模型 | 仅 `portal_course_outline`（章节大纲，无视频/文档内容） | 新建第 14 张 `portal_*` 表 `portal_course_lesson`（`lesson_title`、`content_type` 文档/视频、`content_md`、`video_url`、`video_oss_id`、`cover`、`duration_seconds`、`sort_order`，`idx_course_sort(course_id, sort_order)`、`idx_course_del(course_id, del_flag)`）；`outline` 保留兼容 | §11.2 |
| `lesson_count` 语义 | 人工填写与大纲条数不强制一致 | 有课时行后由服务端自动回写 `= COUNT(del_flag='0')`；从未创建课时保留原值 | §11.2 |
| 封面列 | `cover varchar(255)`（图标标识文本） | `portal_course.cover`、`portal_news_article.cover` 扩宽为 `varchar(500)` + 注释升级为 OSS 图片 URL；旧种子值兼容回退占位（只扩宽不缩短） | §11.2 |
| 智能体接入模式 | 固定模式 A；`platform_app_code` 仅预留 | `portal_agent_ext` 加 `access_mode char(1) NOT NULL DEFAULT '0'`（A/B）、`timeout_seconds int NOT NULL DEFAULT 120`（30–600）；`platform_app_code` 注释升级（B 必填 = 百炼应用 App ID）；存量 26 智能体自动 A/120 | §11.3 |
| 字典 | 13 个 `portal_*` 字典 | 15 个（新增 `portal_lesson_type`、`portal_agent_access_mode`） | §11.4 |
| 参数 | 11 个 `portal.*` 参数 | 17 个（新增 `portal.media.image.maxSizeMb`=5、`portal.media.video.maxSizeMb`=200、`portal.media.image.extensions`、`portal.media.video.extensions`、`portal.media.allowedDomains`、`portal.bailian.app.endpoint`）；`portal.invoke.timeout` 转为全局缺省/回退超时 | §11.4 |
| 种子 | `V1.0.3`/`V1.0.4`/`V1.0.5` | `V1.0.11__portal_seed_media.sql`：≥1 文档课时课程 + ≥1 视频课时课程；≥2 条带图/带视频资讯；**不新增智能体种子行**（26 不变）；种子 SQL 不写死环境 URL/凭据 | §11.5 |
| 缓存失效 | §10 键表 | 补充课时/媒体参数/智能体保存失效键；新增 `portal:media:policy`（TTL 300s） | §11.6 |
| OSS 配置接入 | 未约定 | 复用 `ruoyi-common-oss` + `sys_oss`/`sys_oss_config` + 基线后台接口；`V1.0.7` 设默认行 `aliyun`（`status='0'`、`access_policy='1'` 公开读、`is_https='Y'`、`prefix='portal'`）；注入变量 `PORTAL_OSS_*`、`PORTAL_BAILIAN_API_KEY`；`enablePublicAccess=true` ↔ `access_policy='1'`；删除/清理不物理删 OSS 对象 | §11.7 |
| SQL 脚本 | `V1.0.0`–`V1.0.6` | 新增 `V1.0.7`–`V1.0.11`（含 `R1.0.8`/`R1.0.9` 回滚）；执行顺序递增；`V1.0.3`/`V1.0.4`/`V1.0.5` 不改写 | §11.1 |

### 2.2 `docs/contracts/02-api-portal.md`

| 变更点 | 变更前（v1.0） | 变更后（v1.1 追加） | 落点 |
|---|---|---|---|
| 课程列表/详情封面 | `cover` 为图标标识 | 语义升级为 OSS 图片 URL；空或非 `https://` 原样返回、前台回退原图标 | §9.2 |
| 课程详情 `CourseDetail` | `{ intro, outline[], related[] }` | 新增 `lessons: [LessonVo]`（`id`/`lessonTitle`/`contentType`/`contentMd`/`videoUrl`/`cover`/`durationSeconds`/`sortOrder`）；文档 Markdown 白名单渲染；视频 `<video controls playsinline preload="metadata">` 不自动播放；`lessons=[]` 回退 `outline[]`；`outline[]` 保留 | §9.2 |
| 资讯封面与正文 | `cover` 图标标识；正文仅 Markdown/HTML 白名单 | 封面为 OSS 图片 URL / 空走占位；正文白名单扩展 `img`/`video`：图片 `https` + OSS 域名 ∪ `portal.media.allowedDomains`；视频仅 OSS 域名 + mp4/webm；拦截 `javascript:`/`data:`/`vbscript:`/`http:` 等；视频禁止 `autoplay`；出参结构不变 | §9.3 |
| 媒体策略查询 | 无 | 新增 `GET /portal/public/media/policy`（匿名），返回图片/视频限额与扩展名、`ossHosts`、`allowedImageHosts`；缓存 `portal:media:policy` TTL 300s；零凭据 | §9.4 |
| 智能体公开接口 | — | §3.13/§3.14 结构与字段不变（不暴露 `accessMode`/`platformAppCode`）；A/B 前台流程完全一致 | §9.5 |
| 模式 B 调用链 | 仅模式 A（基线编排） | B 模式服务端调百炼应用：`POST {portal.bailian.app.endpoint}/{platformAppCode}/completion`，`Authorization: Bearer <Key>`（复用百炼 `chat_model.api_key`，回退 `PORTAL_BAILIAN_API_KEY`）；请求体 `{"input":{"<fieldKey>":"<value>"},"parameters":{}}`（示例 appid `2f443439df1c4c4ca07d2ae322b13a2a`、`{"input":{"prompt":"<公司名称>"},"parameters":{}}`）；解析 `output.text`，默认 `output_format='0'` Markdown；不写 `chat_session`/`chat_message`；SSE/幂等/计费/取消/退回/结果渲染与 A 一致 | §9.5 |
| 超时与状态机 | 统一 `portal.invoke.timeout` | 有效超时 = `portal_agent_ext.timeout_seconds`（30–600，默认 120），A/B 统一；`portal.invoke.timeout` 仅作缺省/回退；超时终态仍 `3 超时已退` + 退回；补偿阈值 = 有效超时 + 60s；幂等锁 TTL = 有效超时 + 30s；固定失败文案不变 | §9.5（旁注 §2.1/§5.3/§5.4） |
| 前台路由映射 | §6 12 路由 | 增量：`#/content/:id` 媒体渲染、`#/course/:id` 课时区、封面回退、`media/policy` 预取 | §9.6 |
| 公开课程 `lessons` 不新增接口路径 | `GET /portal/public/courses/{id}` 路径与其余出参不变 | 仅出参增 `lessons[]`（向后兼容） | §9.2 |

### 2.3 `docs/contracts/03-api-admin.md`

| 变更点 | 变更前（v1.0） | 变更后（v1.1 追加） | 落点 |
|---|---|---|---|
| 媒体上传接口 | 无（仅基线 `/resource/oss/upload`，`system:oss:upload`） | 新增 `POST /portal/admin/media/upload`（multipart `file` + `bizType`=`course`/`article`）；后台令牌；权限按 `bizType` 复用 `portal:course:add/edit` 或 `portal:article:add/edit`（无权限 403）；扩展名/大小/空文件/失败固定文案；出参 `{ url, fileName, ossId, bizType, mediaType, size, ext }`；`@Log` | §13.2 |
| OSS / 媒体配置 | 未约定门户侧 | 复用基线 OSS 配置与文件管理；`V1.0.7` 默认行；注入变量键名；**新增基线最小扩展：`SysOssConfigVo` 密钥掩码**（`secretKey` 置空/掩码、`accessKey` 部分掩码，保存遇掩码保留原值）；6 个新参数在 `/system/config` 维护 | §13.3、§13.8、§10 汇总末行 |
| 课程课时管理 | 仅课程 CRUD + `outline` | 新增 `/{courseId}/lesson/list`、`/{courseId}/lesson/{id}`、POST/PUT `/{courseId}/lesson`、PUT `/{courseId}/lesson/sort`、DELETE `/{courseId}/lesson/{ids}`；权限复用 `portal:course:query`/`portal:course:edit`；校验文案（标题/内容形态/文档正文/视频地址/时长/封面等）；`lesson_count` 回写；删除课程同事务逻辑删课时 | §13.4 |
| 课程保存校验 | `cover` 无格式校验 | `cover` 非空须为 OSS 图片 URL（旧值未改为存量非 https 时放行）；`lessonCount` 有课时行后忽略入参、自动回写 | §13.4 |
| 资讯保存校验 | `cover` 任意 ≤255 | 封面 OSS 图片 URL 校验（可空）；正文 `img`/`video` 来源白名单服务端校验与固定文案；`autoplay` 保存时自动剥离 | §13.5 |
| 智能体接入模式 | 固定 A；`platformAppCode` 预留；无超时字段 | 保存入参增 `accessMode`、`timeoutSeconds`（30–600 默认 120）、`providerCode`（B 必填 `qianwen`）；`platformAppCode` B 必填 + 格式校验；B 非百炼供应商拒绝；B 模式忽略提交的模型/提示词/MCP/深度思考（保留原值，前端置灰并注明「由百炼平台侧维护」）；列表/详情回显 `accessMode`/`timeoutSeconds`；列表可选筛选 `accessMode`；A 模式校验与 26 种子不变 | §13.6 |
| 守卫与重置 | 课程删除守卫、演示重置 20 计数键 | 课程删除同事务逻辑删课时；任何删除/替换不物理删 OSS 对象与 `sys_oss` 行，清理仅走基线 `/resource/oss`；重置恢复课时与媒体种子引用、**保留全部 OSS 文件与 `sys_oss` 行**、智能体重置 A/120、计数结构不变（20 键） | §13.7 |
| 权限与菜单 | §8 权限登记；`V1.0.4` 菜单种子 | **不新增权限标识**（全部复用课程/资讯/智能体既有权限）；菜单种子不改写 | §13.8 |
| 脚本与常量 | — | 脚本序 `V1.0.7`→`V1.0.11`；常量 `AGENT_TIMEOUT_MIN/MAX/DEFAULT_SECONDS=30/600/120`；媒体形态按扩展名判定 | §13.9 |

### 2.4 `docs/contracts/00-README.md`

| 变更点 | 内容 | 落点 |
|---|---|---|
| 文件索引注 | §一 表格后追加 v1.1 注：新增 `CHANGELOG-v1.1.md`，三份契约以追加节增补 | §一 |
| 版本记录 | §四 新增一行「v1.1（RO-C01 增量）」 | §四 |
| 新增章 | `## 八、v1.1 增量（RO-C01，2027-01-02）`：版本号说明、增量索引、SQL 脚本表、字典/参数合计、零密钥声明 | §八 |

### 2.5 新增文件

| 文件 | 内容 |
|---|---|
| `docs/contracts/CHANGELOG-v1.1.md` | 本文件：版本号说明、变更清单与前后对照、RO 单 ↔ 契约增量交叉核对表、SQL 脚本清单、零密钥自检、假设与待确认项 |

### 2.6 严禁触碰范围（已遵守）

`code/**`、`docs/prd/**`、`docs/01`–`07`、`docs/ui/**`、`docs/qa/**` 均未修改；仅改 `docs/contracts/**`。

## 3. 既有条目旁注位置（「V3.152 口径以 v1.1 为准」）

| 文件 | 旁注位置 | 被替代/扩展的 v1.0 条款 |
|---|---|---|
| `01-db-schema.md` | §3 DDL 块后 | `portal_course.cover` 语义与课程课时模型（指向 §11.2） |
| `01-db-schema.md` | §4 DDL 块后 | `portal_agent_ext.platform_app_code` 预留语义与新增两列（指向 §11.3） |
| `01-db-schema.md` | §7 参数说明后 | 11 参数保留、`portal.invoke.timeout` 改全局缺省/回退 + 6 新参数（指向 §11.4） |
| `01-db-schema.md` | §9 种子说明后 | 种子数量不变、`V1.0.11` 增量、26 智能体保持 A（指向 §11.5） |
| `01-db-schema.md` | §10 缓存段落后 | 新增 `portal:media:policy` 与失效键（指向 §11.6） |
| `02-api-portal.md` | §2.1 状态枚举表后 | 状态 `3` 超时判定改按单智能体有效超时（指向 §9.5） |
| `02-api-portal.md` | §3.7 资讯详情后 | 封面语义升级 + 正文 `img`/`video` 白名单（指向 §9.3） |
| `02-api-portal.md` | §3.9 课程详情后 | `cover` 升级 + `CourseDetail.lessons[]`（指向 §9.2） |
| `02-api-portal.md` | §5.3 超时与状态机后 | 有效超时、补偿阈值、幂等 TTL（指向 §9.5） |
| `02-api-portal.md` | §5.4 幂等后 | 幂等锁 TTL 改按有效超时（指向 §9.5） |
| `03-api-admin.md` | §4.3 文章表后 | 资讯封面/正文校验 + 上传入口（指向 §13.2/§13.5） |
| `03-api-admin.md` | §4.4 课程表后 | 课时管理接口 + 封面 + `lessonCount` 回写（指向 §13.2/§13.4） |
| `03-api-admin.md` | §5 保存校验表后 | 接入模式/超时/`providerCode` 入参与 B 模式置灰（指向 §13.6） |
| `03-api-admin.md` | §9 演示重置表后 | 重置保留 OSS 文件/恢复媒体种子/A 超时默认（指向 §13.7） |
| `03-api-admin.md` | §10 最小扩展汇总表末行 | 新增 OSS 配置密钥掩码最小扩展（指向 §13.3） |

## 4. RO 单 ↔ 契约增量交叉核对表

### 4.1 RO-20270102-01（课程真实内容：文档 / 视频，OSS 上传）

| RO v1.0 验收条目（§4） | 契约落点 | 覆盖状态 |
|---|---|---|
| 1. 后台课程编辑页可新增/编辑/排序/删除课时，课时可选文档或视频并完成 OSS 上传；无课程编辑权限账号上传/保存被拒（403） | `03` §13.2（上传 `bizType=course`，权限 `portal:course:add/edit`，无权限 403）、§13.4（课时 CRUD + `lesson/sort`，`portal:course:edit`） | 已覆盖 |
| 2. 白名单外类型或超大小文件被拒并给出明确提示（图片 ≤5MB、视频 ≤200MB）；上传成功文件可回读/预览、存在于 OSS | `03` §13.2 校验顺序与固定文案（`不支持的文件类型，仅支持图片 {imgExts} 或视频 {videoExts}`、`文件大小超过图片上限 {n}MB`、`文件大小超过视频上限 {n}MB`）；`01` §11.4 参数 `portal.media.*`（可调）；出参 `url/ossId` | 已覆盖 |
| 3. 前台课程详情按排序展示课时；文档课时按白名单渲染（标题/段落/列表/代码块/图片等）；视频课时可播放（播放/暂停/进度/全屏），不自动播放 | `02` §9.2（`CourseDetail.lessons[]` 顺序 `sort_order asc, id asc`；文档 Markdown 白名单；视频 `<video controls playsinline preload="metadata">` 无 `autoplay`）；`01` §11.2 `portal_course_lesson` 字段 | 已覆盖 |
| 4. 课程封面展示 OSS 上传图片；无封面回退原图标；媒体加载失败展示失败提示与重试；下架或不存在课程 601 失败态 | `02` §9.2（封面 OSS URL / 空或非 https 回退原图标；视频加载失败占位）；`03` §13.4（封面校验 `封面须为 OSS 上传的图片地址`）；`02` §3.9/§9.2（`601 该课程已下线或不存在` 不变） | 已覆盖 |
| 5. 游客免登录可阅读文档、播放视频，不消耗积分，不产生调用记录 | `02` §9.2（公开接口 `/portal/public/**` 匿名可访问，无计费/调用记录路径） | 已覆盖 |
| 6. 演示：≥1 门文档课时课程（文字）＋ ≥1 门视频课时课程（群主素材 mp4）；「重置演示数据」后 OSS 文件保留、引用恢复种子态 | `01` §11.5（`V1.0.11` 种子口径）、§11.7（演示重置保留）；`03` §13.7（重置增量） | 已覆盖 |
| 7. 构建/类型检查 0 error；契约（`01`/`02`/`03` 增量）更新到位；测试/E2E 覆盖用例 | 本文件 + `01` §11 / `02` §9 / `03` §13（契约侧完成；构建与测试属后续实现单范围） | 契约侧已覆盖 |

### 4.2 RO-20270102-02（资讯图片与视频）

| RO v1.0 验收条目（§4） | 契约落点 | 覆盖状态 |
|---|---|---|
| 1. 后台新建/编辑资讯可上传封面并保存；列表与详情 `cover` 返回可访问图片 URL；封面为空时前台占位正常 | `03` §13.2（上传 `bizType=article`）、§13.5（封面可空、OSS 图片 URL 校验、出参返回 URL）；`02` §9.3（空/非 https 占位）；`01` §11.2 `cover varchar(500)` | 已覆盖 |
| 2. 后台正文可插入图片（OSS 上传 / 白名单 https 外链）与视频（OSS 上传 mp4/webm）并保存；前台详情正确渲染 `img` 与 `video` 元素并可见可播 | `03` §13.5（正文媒体校验：图片 OSS 域名 ∪ `portal.media.allowedDomains`；视频仅 OSS 域名 mp4/webm）；`02` §9.3（白名单渲染 `img`/`video`）；`01` §11.4 参数与白名单 | 已覆盖 |
| 3. 前台资讯列表卡与首页资讯面板展示封面图；无封面回退占位；三断点无横向溢出/重叠破版 | `02` §9.3（列表/首页 `cover` 规则）、§9.6（路由映射增量；三断点属前端实现/QA 验收范围） | 契约侧已覆盖 |
| 4. 安全：仅 https / OSS 白名单域名加载，非白名单被拦截；`javascript:` 等非法 scheme 被拦截；视频不自动播放；外链带 `rel="noopener noreferrer"`；越权上传 403 | `02` §9.3（非法来源拦截、`autoplay` 禁止、`<a>` 仅 http(s) + `rel` 由前台加）；§9.4（`media/policy` 暴露域名白名单）；`03` §13.2（无资讯编辑权限 403）、§13.5（服务端映射校验与 `正文包含不允许的链接协议` 文案） | 已覆盖 |
| 5. 下架/草稿文章前台不可见（`601 该资讯已下架或不存在`）不变；游客免登录免费浏览 | `02` §3.6/§3.7/§9.3（不变项） | 已覆盖（不变） |
| 6. 上传类型/大小超限被拒并有明确提示（图片 jpg/png/webp/gif ≤5MB；视频 mp4/webm ≤200MB，可调）；上传/保存/下架写审计日志 | `03` §13.2（校验文案 + `@Log(title="门户媒体上传")`）、§13.5（保存/下架沿用 `@Log`）；`01` §11.4 参数可调 | 已覆盖 |
| 7. 构建/类型检查 0 error；契约更新到位；测试/E2E/安全用例 | 契约侧完成（`01` §11 / `02` §9 / `03` §13） | 契约侧已覆盖 |

### 4.3 RO-20270102-03（百炼平台智能体接入：模式 B，保留模式 A）

| RO v1.0 验收条目（§4） | 契约落点 | 覆盖状态 |
|---|---|---|
| 1. 后台可选接入模式 A/B；B 模式下 appid 必填、供应商非百炼被拦截、「绑定模型/提示词/MCP/深度思考」置灰并显示「由百炼平台侧维护」；A 模式原校验与 26 种子不受影响（回归） | `03` §13.6（校验文案 `接入模式不合法`、`平台应用编码不能为空`、`平台应用编码格式不正确`、`百炼应用模式仅支持阿里云百炼供应商`；置灰与固定文案「由百炼平台侧维护」；A 模式校验沿用）；`01` §11.3（存量 26 行自动 A/120）、§11.5（不新增智能体种子） | 已覆盖 |
| 2. B 模式表单字段由后台配置且 `fieldKey` 与百炼入参同名；「客户背调」单字段「公司名称」（`prompt` 必填）；缺失时前置校验给出明确提示 | `03` §13.6（字段构建器共用 `portal_agent_field`，`fieldKey` = `input` key）；`02` §9.5（前置校验沿用 `portal_agent_field` 必填/类型/范围文案）；`01` §11.5（示例由验收期后台配置） | 已覆盖 |
| 3. 真调成功样本 ≥1：示例智能体输入「易运盈」经 `/portal/tool/invoke` SSE 完成，结果页展示并落调用记录；计入 500 台账并记账 | `02` §9.5（B 模式请求 `{"input":{"prompt":"<公司名称>"},"parameters":{}}`、响应解析 `output.text`、SSE `meta/content/done`、落 `portal_invocation` 记账）；`01` §11.3（真调台账不改表） | 契约侧已覆盖（实际真调属实现单/验收） |
| 4. 失败与退回：上游报错/超时/空结果 → 终态正确、扣费自动退回、流水可追溯；超时按单智能体配置生效（默认 120s，范围 30–600s） | `02` §9.5（有效超时 = `timeout_seconds`；超时 `3 超时已退` + 退回；补偿阈值/幂等 TTL；固定文案不变）；`03` §13.6（`timeoutSeconds` 30–600 校验文案 `超时秒数超出范围（30-600）`）；`01` §11.3（常量与回退） | 已覆盖 |
| 5. 幂等与并发：同 `requestNo` 重放不重复扣费、不重复生成记录（覆盖 B 模式 1 例） | `02` §9.5 + §5.4 旁注（三分支与 `请求号已被使用` 不变、B 模式同样适用） | 已覆盖 |
| 6. 在线用户可见链路：B 模式调用全流程与 A 模式无感差异；游客引导登录不变 | `02` §9.5（公开 `AgentCard`/`AgentDetail` 结构不变；A/B 前台流程一致）、§9.6；§1.2/§5 登录不变 | 已覆盖 |
| 7. 构建/类型检查 0 error；契约 `01`/`02`/`03` 与 `docs/05` §4 增量更新到位；测试/E2E 覆盖 | 契约侧完成；`docs/05` 属 V3.152 回写（本单禁改 `docs/05`，已引用其口径） | 契约侧已覆盖（`docs/05` 属 PM 回写范围） |
| 8. 安全：appid/endpoint 可入库；调用 Key 不出现在接口出参、后台列表、日志、调用记录与结果快照；`@Log` 排除密钥 | `02` §9.5（Key 仅服务端出站请求头，不出现在 SSE/记录/结果）、§9.4（policy 出参零凭据）；`03` §13.3（注入变量名 + 掩码 + `@Log` 排除）、§13.6（列表/详情无 Key 回显）；`01` §11.7 凭据红线 | 已覆盖 |

### 4.4 前置项：OSS 媒体上传基础设施

| 任务单要求 | 契约落点 |
|---|---|
| 后台账号（具备课程/资讯编辑权限）的上传接口；前台用户不可上传 | `03` §13.2（仅后台令牌；按 `bizType` 复用 `portal:course:add/edit` 或 `portal:article:add/edit`；无权限 403；门户令牌 401/403） |
| 路径/鉴权/入参（`bizType` + `file`） | `03` §13.2（`POST /portal/admin/media/upload`，multipart `file` + `bizType`） |
| 类型与大小校验（图片 jpg/png/webp/gif ≤5MB；视频 mp4/webm ≤200MB，可参数化） | `03` §13.2 校验顺序与固定文案；`01` §11.4 参数 `portal.media.*` |
| 出参（可访问 URL、`ossId`/文件名） | `03` §13.2 出参 `{ url, fileName, ossId, bizType, mediaType, size, ext }` |
| 失败文案 | `03` §13.2 固定文案表（空文件/业务类型/不支持类型/超大小/上传失败） |
| OSS 配置接入复用基线 + 配置键名 + 注入方式 + `enablePublicAccess` 语义 + endpoint/bucket/自定义域名/前缀 | `01` §11.7、`03` §13.3（`sys_oss_config` 列名、`V1.0.7`、`PORTAL_OSS_*`、`access_policy='1'` ↔ `enablePublicAccess=true`、`prefix='portal'`、`domain`） |
| 媒体访问语义（公开可读 URL / 白名单域名） | `01` §11.7、`02` §9.3、§9.4 |
| 删除/清理策略（演示重置保留 OSS 文件，仅重置引用） | `01` §11.7、`03` §13.7、§9 旁注 |

## 5. SQL 脚本清单（命名与顺序；实际 SQL 文件属后续实现单）

目录：`code/ruoyi-ai/docs/script/sql/portal/`；全部幂等（`information_schema` 判存、`INSERT ... ON DUPLICATE KEY UPDATE`、`UPDATE ... WHERE`）；`V1.0.0`–`V1.0.6` 为既有脚本不改写。

| 序 | 脚本 | 内容 | 回滚 |
|---|---|---|---|
| 1 | `V1.0.7__portal_oss_config.sql` | `sys_oss_config`：默认行 `aliyun` 设 `status='0'`（其余 `status='1'`）、`access_policy='1'`、`is_https='Y'`、`prefix='portal'`；**不写真实凭据** | — |
| 2 | `V1.0.8__portal_media_schema.sql` | `CREATE TABLE IF NOT EXISTS portal_course_lesson (...)`；`portal_course.cover`、`portal_news_article.cover` 扩宽 `varchar(500)` + 注释 | `R1.0.8__portal_media_schema_rollback.sql` |
| 3 | `V1.0.9__portal_agent_mode_b.sql` | `portal_agent_ext` 加 `access_mode`、`timeout_seconds`（默认 120）；`platform_app_code` 注释更新 | `R1.0.9__portal_agent_mode_b_rollback.sql` |
| 4 | `V1.0.10__portal_media_dict_config.sql` | 字典 `portal_lesson_type`、`portal_agent_access_mode`；6 个 `portal.media.*` / `portal.bailian.app.endpoint` 参数 | — |
| 5 | `V1.0.11__portal_seed_media.sql` | ≥2 门课程课时种子（≥1 文档 + ≥1 视频）、≥2 条资讯媒体引用种子（旧 12 条其余保持）；幂等 | — |

## 6. 零密钥自检

| 检查项 | 结果 |
|---|---|
| `docs/contracts/**` 是否出现 OSS AccessKey/Secret、百炼 API Key 真实值 | **否**：仅出现 `sys_oss_config` 列名（`access_key`/`secret_key` 作为键名）、`PORTAL_OSS_*` / `PORTAL_BAILIAN_API_KEY` 环境变量名、`YOUR_API_KEY` 类占位符 |
| 是否出现本地密钥文件内容（`waimao789\aliyun-oss配置\链接密钥.txt` 等）| **否**：仅提及路径与字段名（`enablePublicAccess`），无任何值回显 |
| 公开非密钥信息 | 仅保留 RO-03 E 口径公开项：示例 appid `2f443439df1c4c4ca07d2ae322b13a2a`、百炼应用 endpoint 前缀（`https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/api/v1/apps`）、请求体形态 |
| 接口出参/列表/日志/调用记录是否约定不含 Key | 是：`02` §9.5、§9.4；`03` §13.3（掩码 + `@Log` 排除）、§13.6 |
| 种子 SQL 是否约定不写死环境 URL/凭据 | 是：`01` §11.5、§11.7 |

## 7. 假设与待确认项（非阻塞，随实现/验收核对）

| # | 项 | 当前契约口径 | 说明 |
|---|---|---|---|
| 1 | `bizType` 取值域 | 仅 `course` / `article`（按内容域决定所需权限） | 图片/视频形态按扩展名判定；如实现单需更细粒度（如 `lesson`）应视为等价映射不改语义 |
| 2 | 媒体上传返回 `mediaType`/`size`/`ext` | 契约新增出参字段（在基线 `url/fileName/ossId` 之上） | 供后台回显与前端预览；不改变基线 `/resource/oss/upload` 出参 |
| 3 | 课程列表/详情 `cover` 旧值 | 非 `https://` 存量值原样返回、前台回退原图标/占位 | 是否在种子增量中统一替换为 OSS 图片由 `V1.0.11` 种子实现决定（至少 ≥2 条资讯为媒体种子） |
| 4 | 百炼 Key 解析优先级 | 该智能体绑定模型 → 同供应商（`qianwen`）任一启用对话模型 → 环境变量 `PORTAL_BAILIAN_API_KEY` | 与群主 seq=49「复用现有百炼账号同一个 Key」口径一致；实现按此顺序，不可用时报模型调用失败并退回 |
| 5 | B 模式 `output_format` | 缺省 `'0'`（Markdown）；真调返回若是 HTML 由验收期调整智能体 `outputFormat='1'` 走沙箱渲染 | 对应 RO-03 §5.1 待确认小项，不阻塞契约 |
| 6 | B 模式 `providerCode` 必填 | 保存入参 `providerCode` 必填且须 `qianwen`；后台编辑页切换 B 时自动锁定 | 若后续前端无法提交该字段，可改由 `modelId` 反查供应商，二者任一可判定为 `qianwen` 即可（实现单在 PM 确认后按此宽松口径） |
| 7 | 500 次真调台账 | 不改表/不加列，为验收期对 `portal_invocation` 记录的统计动作 | 对应 RO-03 A3 |
| 8 | `docs/05` §4/§6 增量 | 本单禁止触碰 `docs/05`，按 V3.152 已回写口径引用 | 如 `docs/05` 尚未完成对应回写，由 PM 在冻结前核对 |

## 8. 完成自检（对应任务单完成定义）

- [x] 三份契约文档均追加 v1.1 增量节（`01` §11、`02` §9、`03` §13），v1.0 既有条目未改写；被替代条目旁注「V3.152 口径以 v1.1 为准」
- [x] `00-README.md` §四新增版本记录行 + §八 v1.1 增量说明
- [x] 新增 `docs/contracts/CHANGELOG-v1.1.md`（变更清单与前后对照 + 交叉核对表，见 §1–§4）
- [x] 每条增量对应 RO v1.0 验收条目（§4 交叉核对表逐条列出）
- [x] 契约零密钥（§6 自检）
- [x] 未触碰 `code/**`、`docs/prd/**`、`docs/01`–`07`、`docs/ui/**`、`docs/qa/**`
- [ ] 提交 PR 到 `develop`（描述附「RO 单 ↔ 契约增量」交叉核对摘要）→ 待 PM 核对合并后冻结 **契约 v1.1**
