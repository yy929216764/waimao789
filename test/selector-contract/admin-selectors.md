# 后台选择器与会话校准表（admin-web）

适用：QA-2 Playwright `ADMIN` project（`code/qa/e2e/playwright.config.ts:65`，baseURL=ADMIN）。当前 `code/qa/e2e/tests/` 仅有门户 a-golden 套件；**后台黄金链路套件由陈圆圆按本表新建**，本文档只登记仓库事实。

## 1. 会话与请求头（与门户强隔离）

| 项 | 值 | 实码位置 |
|---|---|---|
| token 存储键 | `admin-web.token` | `src/stores/auth.ts:10` |
| clientid 存储键 | `admin-web.clientid` | `src/stores/auth.ts:11` |
| 请求头 | `Authorization: Bearer <token>`（sa-token `token-name: Authorization`）+ `clientid` | `src/api/http.ts:9–10,17`（`AUTH_HEADER`） |
| 登录流 | 账号+口令 → `loginWithPassword`（`stores/session.ts`）→ `/system/user/getInfo` + `/system/menu/getRouters` 拉权限与菜单 | `src/views/LoginView.vue:7,30`、`stores/auth.ts` 注释 |
| 路由守卫 | `meta.public` 白名单（login）；其余未登录跳 `/login?redirect=`；redirect 仅接受站内路径 | `src/router/index.ts:66,103`、`LoginView.vue:33` |
| 隔离声明（页面文案即锚点） | 「门户前台账号与后台账号相互隔离」 | `LoginView.vue:54` |

**QA 红线**：后台登录凭据只从环境变量注入（沿用 `fixtures/accounts.ts` 的 `env()` 口径）；口令不入仓库、消息、日志。登录成功判据用路由落地（URL `/` + 工作台渲染），不用存储键存在性。

## 2. 定位策略（Element Plus 按需引入的约束）

1. **优先语义**：`getByRole`（button/link/heading/table cell）+ 可见中文文案；表单用 label（`el-form` 为 `label-position="top"`，`LoginView.vue:56`）。
2. **允许的结构锚点**：自研外层类 `.login-page` / `.login-card` / `.login-brand`（LoginView 实码）与页面容器约定的 `data` 无关类名。
3. **禁止**：依赖 `.el-*` 内部 DOM 结构类（组件库升级即碎）；确需定位组件根时用 `[role=...]`/`aria` 或表单 label。
4. **一期不引入 `data-qaid`/`data-testid`**（V3.22 裁定二期独立工作包，本轮不改生产代码）。
5. 表格断言：行内容用文本 + `role`；分页/筛选交互断言结果行集合，不断言内部实现类。
6. 弹窗断言：Element Plus dialog 有 `role="dialog"`；确认框用按钮文案（如「确定」）定位。

## 3. 页面登记（WP-07 已入仓 22 视图）

`src/views/`：`DashboardView` `LoginView` `ItemsView` `CategoriesView` `NavsView` `ContentsView` `CoursesView` `ProvidersView` `ModelsView` `McpView` `RulesView` `InvocationsView` `UsersView` `RolesView` `DeptsView` `MenusView` `ConfigsView` `DictView` `LogsView` `LoginLogsView` `TenantsView` `ForbiddenView`。

- 每页路由 `meta.pageKey` 可作 QA 断言的稳定标识（`router/index.ts:80,87,119`）。
- 后台联调数据路径依赖乔峰 `sys_user` 令牌（`portal:credit:*` / `portal:invocation:*`，183 沙箱库），属 QA-1 API 侧；本页套件用后台自身账号体系。

## 4. v1.1.3 新增登记：模型密钥指示 pill（QA-2 `pillKey*` 键族）

| fixture 键 | 选择器/文案 | 实码位置 | 断言口径（契约 03 v1.1 裁定 A） |
|---|---|---|---|
| `pillKeyConfigured` | `.pill.pill-success` 文案「已配置」 | `src/views/ModelsView.vue:325` | 仅当 `row.apiKeyConfigured === true`；响应体不得含 `apiKey`/掩码 |
| `pillKeyPending` | `.pill.pill-warning` 文案「待配置」 | `ModelsView.vue:326` | 字段缺失或 false 一律「待配置」（漏字段可见，不静默伪装）；后端 `apiKeyConfigured` 上线前该态为预期 |
| （详情三态） | 文本「已配置（不回显）/ 待配置 / —」 | `ModelsView.vue:444–446`（`keyStatus` unknown→「—」） | 详情弹窗不误判 |

## 5. 冲突与开放项

见 `conflicts.md`（跨端会话隔离、D-2 文案区分、admin E2E 套件缺口三条与后台相关）。

## 6. v1.1.27 新增登记：契约 v1.1 RO 后台锚点批次（R-ADMIN-FE，黄飞鸿，PR feat/R-ADMIN-FE）

> 依据 PM seq=90 G5：FE 实现 PR 同笔登记新锚；登记坐标＝本分支头 `code/admin-web/src` 实码（分支合入 develop 后行号若因合并偏移，以「文案＋角色＋作用域」三件套为准复核，行号仅作辅助）。
> 定位纪律沿用 §2：优先 `getByRole`＋可见中文文案＋label；Element Plus `el-dialog`/`el-drawer` 均为 `role="dialog"`（含 `aria-modal="true"`），抽屉标题即 `课时管理 · {课程名}` 前缀匹配。

### 6.1 课时管理（RO-01，`views/CoursesView.vue`）

| 键 | 选择器/文案（角色＋作用域） | 实码 | 状态 |
|---|---|---|---|
| `btnCourseLessons` | 行内 link 按钮文案「课时」（课程操作列内，`getByRole('button', { name: '课时' })`＋scope 行） | `CoursesView.vue:511` | 已对齐 |
| `drawerLessons` | `role="dialog"`＋标题前缀「课时管理 ·」 | `CoursesView.vue:611` | 已对齐 |
| `btnLessonAdd` | drawer 内 button「+ 新增课时」 | `CoursesView.vue:613` | 已对齐 |
| `rowLessonCountText` | drawer 顶部说明文案 `共 {n} 个有效课时；文档＝Markdown 白名单渲染，视频＝OSS mp4/webm`（静态串前缀「共 」） | `CoursesView.vue:615` | 已对齐 |
| `dialogLessonForm` | `role="dialog"`＋标题精确「新增课时」/「编辑课时」（append-to-body，注意与 drawer 标题前缀区分：表单标题无「课时管理」前缀） | `CoursesView.vue:655` | 已对齐 |
| `lblLessonTitle` | form label「课时标题」输入（必填 ≤200） | `CoursesView.vue:657` | 已对齐 |
| `radioContentType` | form label「内容形态」radio：「文档（Markdown）」/「视频（OSS）」 | `CoursesView.vue:661–664` | 已对齐 |
| `taLessonContentMd` | form label「文档正文」textarea；错误文案「文档正文不能为空」 | `CoursesView.vue:666–668` | 已对齐 |
| `btnLessonDocInsertImg` | button 文案「插入图片（OSS）」（文档正文下方） | `CoursesView.vue:671` | 已对齐 |
| `fldLessonVideo` | form label「课时视频」（MediaUploadField，见 6.4）；固定校验文案「视频地址须为 OSS 上传的 mp4/webm 地址」 | `CoursesView.vue:677` | 已对齐 |
| `fldLessonDuration` | form label「时长(秒)」input-number | `CoursesView.vue:680` | 已对齐 |
| `fldLessonCover` | form label「课时封面」 | `CoursesView.vue:685` | 已对齐 |
| `btnLessonMoveUp/Down` | 课时表行内 link「↑」「↓」（排序成功 toast「课时顺序已更新」；服务端失败文案「课时排序数据不合法」） | `CoursesView.vue:638–639` | 已对齐 |
| `btnLessonDelete` | 行内 link「删除」；确认框正文含「仅解除引用，OSS 文件与 sys_oss 记录不物理删除」 | `CoursesView.vue:641,378` | 已对齐 |
| `fldCourseCover` | 课程弹窗 form label「课程封面」（存量非 https 值时旁注「当前为存量图标标识（非 https），保持原样可保存」） | `CoursesView.vue:574–577` | 已对齐 |

### 6.2 资讯媒体（RO-02，`views/ContentsView.vue`）

| 键 | 选择器/文案（角色＋作用域） | 实码 | 状态 |
|---|---|---|---|
| `fldArticleCover` | 文章弹窗 form label「封面图」（MediaUploadField；旧值旁注文案同 6.1 `fldCourseCover`） | `ContentsView.vue:428–431` | 已对齐 |
| `btnArticleInsertImg` | button「插入图片（OSS）」（正文下方） | `ContentsView.vue:442` | 已对齐 |
| `btnArticleInsertVideo` | button「插入视频（OSS）」 | `ContentsView.vue:443` | 已对齐 |
| `tipArticleMediaRule` | 正文 form-tip 静态文案前缀「每行渲染为一段；图片仅允许 https + 本站 OSS/白名单域名外链」 | `ContentsView.vue:445` | 已对齐 |
| `thumbArticleCover` | 列表「文章」列 `img[alt$="封面"]`（仅 `/^https:/` 值渲染；存量值行内注「存量封面标识」） | `ContentsView.vue:334–337` | 已对齐 |

### 6.3 AI 工具接入模式 A/B（RO-03，`views/ItemsView.vue`）

| 键 | 选择器/文案（角色＋作用域） | 实码 | 状态 |
|---|---|---|---|
| `selFilterAccessMode` | 筛选区 form label「接入模式」select（选项「A 基线编排」/「B 百炼应用」） | `ItemsView.vue:468–472` | 已对齐 |
| `tagAccessMode` | 列表「模型接入」列 `el-tag` 文案「A 基线编排」/「B 百炼应用」（B 态同格 `appid ` 前缀 mono 副行） | `ItemsView.vue:524–527` | 已对齐 |
| `radioAccessMode` | 弹窗「AI 接入配置」区 form label「接入模式」radio：「A 基线编排」/「B 百炼应用」 | `ItemsView.vue:672–676` | 已对齐 |
| `fldTimeoutSeconds` | form label「超时秒数」input-number（30–600 步进 30，默认 120；越界前端文案「超时秒数超出范围（30-600）」） | `ItemsView.vue:679–681` | 已对齐 |
| `fldPlatformAppCodeB` | B 模式 label 变体「平台应用编码（App ID）」＋required（A 模式为「平台调用编码」）；固定文案「平台应用编码不能为空」/「平台应用编码格式不正确」 | `ItemsView.vue:605–608` | 已对齐 |
| `noteMaintainedByBailian` | **置灰旁注**：B 模式下「绑定对话模型/深度思考/可调用 MCP 工具/系统提示词」四处 form-tip 含静态文案「由百炼平台侧维护」；「系统提示词」textarea placeholder 亦为该文案 | `ItemsView.vue:90,677,693,697,709,713` | 已对齐 |
| `ctlDisabledModeB` | B 模式禁用态：供应商 select（`:684`）、绑定模型 select（`:690`）、深度思考 switch（`:696`）、MCP select（`:700`）、提示词 textarea（`:713`）均 `aria-disabled="true"`（Element Plus disabled 落属性） | 同左 | 已对齐 |

### 6.4 媒体上传组件与 OSS 配置页（前置项，`components/MediaUploadField.vue` + `views/OssView.vue`）

| 键 | 选择器/文案（角色＋作用域） | 实码 | 状态 |
|---|---|---|---|
| `btnMediaUpload` | button 文案「上传图片」/「上传视频」（空态）；上传后变「替换」＋「移除」；busy 态文案「上传中…」。**注意**：同 DOM 内有隐藏 `input[type=file][aria-label=上传图片|上传视频]`，按 role=button 定位勿用 name 匹配 input | `MediaUploadField.vue:109,118–124` | 已对齐 |
| `alertMediaError` | 上传失败区 `div[role="alert"].muf-error`（文案＝契约 §13.2/§13.4/§13.5 固定失败文案或「当前账号无权执行该操作」403 兜底） | `MediaUploadField.vue:129` | 已对齐 |
| `tipNoUploadPerm` | 无权限注记文案「当前账号无上传权限（需对应内容的新增/编辑权限）」 | `MediaUploadField.vue:128` | 已对齐 |
| `pageOss` | 侧栏「媒体存储（OSS）」→ 路由 `#/oss`；页 `h1#page-title` 文案「媒体存储（OSS）」；`meta.pageKey='oss'` | `OssView.vue:133`、`router/routes.ts` | 已对齐 |
| `btnOssAdd` | button「新增配置」（perm `system:ossConfig:add`） | `OssView.vue:137` | 已对齐 |
| `cellOssKeyMask` | 表列「密钥状态」固定文案 `SK 已配置（不回显）`／`AK 未配置`（AK 为服务端掩码串）——**零明文断言点** | `OssView.vue:207–208` | 已对齐 |
| `phOssSecret` | 编辑弹窗 SecretKey placeholder：编辑态「留空 = 维持服务端原值」/ 新建态「请输入 SecretKey（保存后不再回显）」；AccessKey placeholder「留空或保留掩码 = 维持服务端原值」 | `OssView.vue:271,274` | 已对齐 |
| `cardMediaParams` | 「媒体上传参数」卡静态口径：`portal.media.allowedDomains` 键名与「空 = 仅本站 OSS 域名」 | `OssView.vue:152–155` | 已对齐 |

### 6.5 消费方切换注记（陈圆圆）

- 你 R-QA2 用例集中 `[临时锚]` 标注的后台侧锚（课时区/播放器封面占位/媒体失败态/模式 B 置灰旁注）可按本表 6.1–6.4 换正式锚；门户前台侧（播放器、封面回退）归叶问 R-PORTAL-FE 同笔登记。
- G6 口径已按裁定落码：「可选附件」不单列字段——文档课时正文即 Markdown 内 OSS 链接，断言走 `taLessonContentMd` 内容态。
- G4 口径 admin 侧天然满足：`src/api/http.ts` 无独立请求超时（fetch 无 AbortSignal.timeout），管理端不消费 SSE 长调用。
- 上传成功/失败 toast：「图片已上传」「视频已上传」「图片已插入文档正文」「视频已插入正文」「文件上传失败，请稍后重试」（固定文案，§13.2⑥）。
