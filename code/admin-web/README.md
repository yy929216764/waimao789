# admin-web · 运营管理后台（WP-07a 工程骨架）

> EZTRAVIA 跨境服务门户管理后台。本目录当前为 **WP-07a 工程骨架**：仅包含工程配置、设计 Token、深色侧栏后台外壳、hash 路由、20 个占位页面路由与请求层占位，**不含业务页面实现**（业务页面按 WP-07 实现）。

## 技术栈

- Vue 3 + TypeScript + Vite 6 + vue-router 4（`createWebHashHistory`，hash 路由）
- 请求层基于原生 `fetch`（无 axios 依赖），样式基于自研 CSS（Token 变量见 `src/styles/tokens.css`）
- UI 组件库：待定（随 WP-07a 回报提交选型建议，由 PM 与貂蝉确定；骨架阶段使用自研最小样式）

## 快速开始

```bash
npm install
npm run dev      # http://127.0.0.1:5174
npm run build    # vue-tsc --noEmit && vite build，产物在 dist/
npm run preview  # 预览构建产物，http://127.0.0.1:5174
npm run typecheck
```

- 开发端口固定 **5174**（`strictPort: true`，避免与 portal-web 的 5173 冲突）。
- 需要 Node.js ≥ 20（本机验证环境 Node v22.19.0 / npm 11.6.2）。

## 环境变量

复制 `.env.example` 为 `.env.development`（本地文件，不入库；根 `.gitignore` 已忽略 `.env.*`，仅保留 `.env.example`）：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_API_BASE_URL` | `/api` | 前端请求统一前缀（见 `src/api/http.ts`） |
| `VITE_PROXY_TARGET` | `http://127.0.0.1:6039` | dev 代理目标（基线后端地址） |
| `VITE_PORTAL_URL` | `http://127.0.0.1:5173` | 侧栏「查看前台站点」链接 |

## 开发代理（dev proxy）

基线后端 `code/ruoyi-ai` 实测配置（`ruoyi-admin/src/main/resources/application.yml`）：

- `server.port: 6039`
- `server.servlet.context-path: /`（根路径，无额外前缀）

因此 `vite.config.ts` 中代理口径为：

```
/api/**  →  http://127.0.0.1:6039/**      （rewrite 去掉 /api 前缀）
```

即前端请求 `GET /api/auth/login` 实际到达 `http://127.0.0.1:6039/auth/login`。若后端端口/地址变化，只需改 `.env.development` 中 `VITE_PROXY_TARGET`。

## 请求层占位（`src/api/http.ts`）

| 项 | 口径 | 基线依据 |
|----|------|----------|
| BaseURL | `import.meta.env.VITE_API_BASE_URL`（默认 `/api`） | — |
| 令牌头 | `Authorization: Bearer <access_token>` | `sa-token.token-name: Authorization` + `common-satoken.yml` `token-prefix: "Bearer"`，仅读 header |
| 客户端头 | `clientid: <clientId>` | `LoginHelper.CLIENT_KEY = "clientid"`；`SecurityConfig` 校验请求头/参数 `clientid` 必须与令牌内一致，不一致抛 `-100` |
| 登录接口 | `POST /auth/login` → `R<LoginVo>`：`access_token` / `refresh_token` / `expire_in` / `refresh_expire_in` / `client_id` / `scope` / `openid` | `AuthController` + `LoginVo` |
| 响应包装 | `R<T> = { code, msg, data }`，`code === 200` 为成功；分页 `TableDataInfo = { code, msg, rows, total }` | `R` / `TableDataInfo` |
| 401 / 403 | HTTP 401 与业务 `code=401/403` 统一交给 `authHandlers`：默认 401 清会话 + 错误 Toast，403 弹无权限错误 Toast；WP-07 可通过 `setAuthHandlers` 覆盖（如 401 跳登录、403 跳 `#/403`） | `GlobalExceptionHandler` / `SaTokenExceptionHandler` |
| 错误 Toast | 统一 `showToast(msg, 'error')`（`src/components/toast.ts`），文案优先后端 `R.msg`，缺省按状态码兜底；`silent: true` 可关闭 | — |

会话存取占位：`src/stores/auth.ts`（localStorage 键 `admin-web.token` / `admin-web.clientid`；WP-07 接入登录后改为写入 `LoginVo.access_token` / `client_id`）。

> 骨架阶段不写任何凭据 / 口令；`.env.example` 仅含本地地址。

## 目录结构

```
code/admin-web/
├─ index.html
├─ vite.config.ts              # 端口 5174 + /api 代理
├─ tsconfig.json
├─ .env.example
├─ README.md
└─ src/
   ├─ main.ts                  # 应用入口（引入 tokens.css / admin.css）
   ├─ App.vue
   ├─ env.d.ts                 # ImportMetaEnv 类型
   ├─ api/http.ts              # 请求层占位（fetch + 鉴权头 + 401/403 + 错误映射）
   ├─ stores/auth.ts           # 会话存取占位
   ├─ layouts/AdminLayout.vue  # 后台外壳：深色侧栏 + 顶栏 + 内容区
   ├─ components/
   │  ├─ AppIcon.vue           # 线性 SVG 图标（内联路径，无外链）
   │  ├─ icons.ts
   │  ├─ PlaceholderPage.vue   # 占位页通用组件
   │  └─ toast.ts              # 统一 Toast
   ├─ router/
   │  ├─ routes.ts             # 导航分组 / 20 页元信息（单一来源）
   │  └─ index.ts              # hash 路由 + 标题同步
   ├─ styles/
   │  ├─ tokens.css            # docs/ui/01-design-tokens.md 全部 Token + reset
   │  └─ admin.css             # 后台外壳样式（深色侧栏等）
   └─ views/                   # 20 个占位视图 + ForbiddenView（403）
```

## 页面与占位清单（5 分组 / 20 页）

| 分组 | 页面（key） | 路由 |
|------|-------------|------|
| 工作台 | 运营概览（dashboard） | `#/dashboard` |
| 门户内容 | 分类管理（categories）、资源导航（navs）、资讯内容（contents）、公开课程（courses） | `#/categories` `#/navs` `#/contents` `#/courses` |
| AI 能力 | AI 工具管理（items）、模型供应商（providers）、模型管理（models）、MCP 工具（mcp） | `#/items` `#/providers` `#/models` `#/mcp` |
| 用户与计费 | 用户管理（users）、积分规则（rules）、调用记录（invocations） | `#/users` `#/rules` `#/invocations` |
| 系统管理 | 组织架构（depts）、角色权限（roles）、菜单权限（menus）、企业管理（tenants）、字典管理（dict）、参数设置（configs）、登录日志（loginlogs）、审计日志（logs） | `#/depts` `#/roles` `#/menus` `#/tenants` `#/dict` `#/configs` `#/loginlogs` `#/logs` |

- 每个占位页显示页面标题 +「骨架占位，待 WP-07 实现」，并标注对应路由 hash。
- 辅助路由：`#/403` 无权限页（对应 `docs/ui/02-page-states.md` §3「403 无权限页」已采纳项）；未匹配路由重定向到 `#/dashboard`。
- 侧栏分组可折叠（`aria-expanded` / `aria-controls`）；宽度 ≤980px 时侧栏收起为顶部横向滚动导航。

## WP-07 业务页面接入指引

1. **登录与会话**：实现登录页后调用 `POST /auth/login`（基线 `PasswordLoginBody`：`clientId` / `grantType` / `tenantId` / `username` / `password`，`captcha.enable: false`），将返回的 `access_token` 与 `client_id` 写入 `setSession()`；在 `main.ts` 调用 `setAuthHandlers({ onUnauthorized })` 注入 401 跳转逻辑，403 可 `router.push('/403')`。
2. **接口模块**：在 `src/api/` 下按域新增模块（如 `categories.ts`），统一经 `http.get/post/put/del` 发起请求；分页列表使用 `http.get<TableResult<T>>(...)`。
3. **页面替换**：逐页将 `src/views/XxxView.vue` 的 `PlaceholderPage` 替换为真实页面；路由元信息统一在 `src/router/routes.ts` 维护（改标题/图标只改这一处）。
4. **状态规范**：按 `docs/ui/02-page-states.md` §3 后台采纳项实现「表格加载骨架 / 空态 / 表单校验与失败 / 确认弹窗 / 数据守卫 / 菜单无权与按钮无权 / 401 跳登录、403 无权限页」；视觉与组件按 `docs/ui/03-components.md` §4 后台组件与 `docs/ui/01-design-tokens.md`。
5. **顶栏租户**：当前为占位「默认租户 · 000000」，WP-07 从登录会话/租户接口取真实租户信息。
6. **提示**：统一走 `showToast(message, type)`；不要新增外链 CDN 资源。

## 已知口径缺口（骨架阶段只记录，不修改 `docs/ui/`）

- `docs/ui/01-design-tokens.md` 未定义**深色侧栏色板**（侧栏宽度、渐变底色、文字/激活/悬停/焦点色等），骨架按 `docs/高保真原型/admin.html` 视觉实测取值，集中在 `src/styles/admin.css` 顶部的 `--adm-*` 变量中（注释标注来源）。建议 UI 在 Token 文档补充 `--side-*` 系列变量以便后台/前台统一。
- 顶栏高度与内容区最大宽度同理暂按原型视觉取值（`--adm-topbar-h`、`--adm-content-max`）。
