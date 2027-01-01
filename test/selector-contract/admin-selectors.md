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
