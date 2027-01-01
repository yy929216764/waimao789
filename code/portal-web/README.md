# portal-web · 易运盈跨境服务门户前台（WP-08a 工程骨架）

- 技术栈：Vue 3 + Vite + TypeScript + vue-router 4（hash）+ Pinia（`docs/05` §14 T12 已定稿，`docs/09` §5.2）
- 状态：**WP-08a 工程骨架**——路由占位、壳层静态结构、设计变量与请求层占位已就绪；业务页面待契约冻结后按 WP-08 派单实现
- 视觉口径：`docs/ui/01-design-tokens.md` v1.0（唯一 Token 来源，已原样落地 `src/styles/tokens.css`）；不复制 `docs/高保真原型/` 源码，不引外链 CDN
- 安全：仓库内不含任何凭据 / 口令 / Key；`.env*`（除 `.env.example`）不入库

## 运行

```bash
cd code/portal-web
npm install
npm run dev        # http://localhost:5173（strictPort，占用即报错）
npm run build      # vue-tsc --noEmit 类型检查 + vite build（产物 dist/，不入库）
npm run preview    # http://localhost:4173（预览构建产物）
npm run typecheck  # 仅类型检查
```

- 局域网联调（183 设备访问 114）：`npm run dev -- --host 0.0.0.0`，端口仍为 5173。
- Node ≥ 20.19（Vite 7 要求）；本骨架验证环境 Node 22.19.0 / npm 11.6.2。

## 代理配置（dev / preview）

| 项 | 值 | 依据 |
|---|---|---|
| 代理前缀 | `/prod-api` | `docs/05` §11 Nginx 反代口径 |
| 目标 | `http://127.0.0.1:6039` | 基线 `ruoyi-admin/src/main/resources/application.yml` 实测 `server.port: 6039` |
| context-path | `/`（无前缀） | 同上实测，故代理 `rewrite` 去掉 `/prod-api` 前缀后直转 |
| SSE | 代理透传，未加缓冲配置 | WP-06 联调时按 `05` §11 复核 |

例：前端请求 `/prod-api/portal/public/home` → 后端 `http://127.0.0.1:6039/portal/public/home`。

## 环境变量

复制 `.env.example` 为 `.env.local`（不入库）按需覆盖：

| 变量 | 默认 | 说明 |
|---|---|---|
| `VITE_API_BASE_URL` | `/prod-api` | 请求层 baseURL（`src/api/http.ts`） |
| `VITE_PORTAL_CLIENT_ID` | 空 | 门户 `sys_client` 的 clientid（非凭据）；登录接入前由后端 B 提供，写入本地 `.env.local` |

## 请求头口径（基线实测）

- `Authorization: Bearer <token>`：`application.yml` `sa-token.token-name: Authorization` + `ruoyi-common-satoken` `common-satoken.yml` `token-prefix: "Bearer"`
- `clientid: <clientId>`：基线 `LoginHelper.CLIENT_KEY` / `SecurityConfig` 校验 header `clientid` 与令牌客户端一致
- 两者由 `src/stores/auth.ts`（localStorage：`portal_token` / `portal_clientid`）读取，`src/api/http.ts` 统一注入；骨架不接真登录
- 错误映射：HTTP 401 → 清会话；403 / 404 / 405 / 408 / 500 / 504 与业务码 `R<T>{code,msg,data}`（200 成功 / 601 警告）统一抛 `ApiError`

## 目录结构

```
code/portal-web/
├── index.html
├── package.json / vite.config.ts / tsconfig.json
├── .env.example              # 环境变量样例（无凭据）
├── public/favicon.svg
└── src/
    ├── main.ts / App.vue     # 入口 + 壳层组装
    ├── env.d.ts
    ├── styles/
    │   ├── tokens.css        # docs/ui/01 设计变量唯一来源（含 8 套分类色 .cat-*）
    │   ├── reset.css         # 基础 reset + focus-visible / reduced-motion
    │   └── base.css          # 容器 / 按钮 / pill / 骨架屏等基础样式
    ├── router/index.ts       # hash 路由（17 条，见下表）
    ├── stores/auth.ts        # token / clientid 会话占位
    ├── api/http.ts           # fetch 封装：baseURL、错误映射、鉴权头
    ├── components/
    │   ├── shell/            # AppHeader / AppFooter / MobileTabBar / MobileDrawer / navigation.ts
    │   ├── base/             # BaseIcon / AppModal / AppToast / BaseCrumbs（面包屑唯一实现，类名 `.crumbs`）
    │   └── auth/ · account/ · tool/
    └── pages/                # 17 个业务视图（WP-08 已落地；WP-08a 的 PagePlaceholder 随 UI-R1.2-05 移除）
```

## 路由与页面清单（hash 模式，与 `docs/02` / `docs/ui/04` 一致）

| 路径 | 页面 | 视图组件 |
|---|---|---|
| `#/` | 首页 | HomeView |
| `#/navs` | 资源导航 | NavsView |
| `#/items` | AI 工具（双视图） | ItemsView |
| `#/item/:slug` | AI 智能体详情 | ItemDetailView |
| `#/tool/:code` | 工具箱工具详情 | ToolDetailView |
| `#/result/:id` | 调用结果 | ResultView |
| `#/contents` | 资讯（三子频道） | ContentsView |
| `#/content/:id` | 资讯详情 | ContentDetailView |
| `#/courses` | 公开课程 | CoursesView |
| `#/course/:id` | 课程详情 | CourseDetailView |
| `#/search` | 全局搜索 | SearchView |
| `#/me` | 个人中心 | MeView |
| `#/me/points` | 积分明细（`/me` 子页） | MePointsView |
| `#/me/records` | 调用记录（`/me` 子页） | MeRecordsView |
| `#/login` | 登录（兼容直达入口） | LoginView |
| `#/register` | 注册（兼容直达入口） | RegisterView |
| 其余路径 | 404 页面不存在 | NotFoundView |

> `/me/points`、`/me/records` 依据原型路由与 `docs/ui/02` / `04`「`#/me` 及子页」表述补列，已随 WP-08a 回报提请 UI 契约补注。

## 壳层骨架的简化项（WP-08 实现完整交互）

- 顶栏 72px、居中胶囊五主导航（首页 / 资源导航 / AI 工具 / 资讯 / 公开课程，高亮归属按 `docs/ui/03` §2）、右侧搜索与账号占位；≤980px 收入汉堡抽屉 + 底部 Tab。
- 搜索按钮与 `Ctrl/Cmd+K` 跳转 `#/search` 占位，**命令面板**（`docs/ui/03` §1）待 WP-08 实现。
- 账号区固定「登录 / 注册」入口；登录弹窗、注册流程、游客引导（`docs/ui/02` P 态）待 WP-04 / WP-08。
- 页脚「关于」列（用户协议 / 隐私政策 / 帮助与说明 / 管理后台）为不可点占位，待 WP-04 内容接口。
- 移动端底部 Tab 五项（首页 / 资源 / AI 工具 / 资讯 / 我的），资讯 Tab 在课程路由下同样高亮（原型口径）。

## UI 组件库

骨架未引入组件库依赖：以 `tokens.css` + 自研最小基础样式（按钮 / pill / 骨架屏）承载，符合 `docs/ui/03` 组件规范口径。选型建议随 WP-08a 回报提交 PM 与 UI 设计确认（`docs/09` §5.2），确认前不引整体组件库。
