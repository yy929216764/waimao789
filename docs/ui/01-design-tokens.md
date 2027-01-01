# UI 契约 · 01 Design Tokens（设计变量）

> 来源：`docs/高保真原型/assets/css/base.css` `:root`（逐值实测）＋ `02` §3.3 / §7 ＋ `catalog.js` / `app.js` 分类与类型色映射。
> 版本：v1.1 增量（2027-01-01；基于 v1.0 冻结口径，**不改既有取值与口径**，仅新增：§3/§4 正式变量名列、§5.1 补充取值/动效/尺寸正式命名、§6 断点变量名、§7 管理后台深色壳层与外壳尺寸 `--adm-*`）。
> 实现建议：在 `code/portal-web`（及后续管理端）建立单一 `tokens.css`，**原样保留下列 CSS 变量名与取值**；Tailwind 或组件主题仅做变量引用，不得另起一套色值。

## 1. 基础色板（Core）

| Token | 值 | 用途 |
|---|---|---|
| `--ink` | `#0a1020` | 正文主墨色、深色按钮底 |
| `--ink-2` | `#1e293b` | 次级标题、标签文字 |
| `--muted` | `#667085` | 次要说明、占位旁注 |
| `--muted-2` | `#98a2b3` | 弱化文字、占位符 |
| `--canvas` | `#f6f7f9` | 页面浅底 |
| `--surface` | `#ffffff` | 卡片/弹窗白底 |
| `--surface-2` | `#fbfcfe` | 次级面板底（骨架容器等） |
| `--line` | `rgba(10,16,32,.08)` | 发丝分隔线、卡片描边 |
| `--line-strong` | `rgba(10,16,32,.14)` | 输入框描边、次按钮描边 |
| `--brand` | `#045cf2` | 品牌蓝：主按钮、链接、选中态、焦点环 |
| `--brand-strong` | `#0348c4` | 品牌蓝悬停/深一阶文字 |
| `--brand-soft` | `#edf3ff` | 品牌浅底（选中徽标、柔和按钮） |
| `--brand-softer` | `#f5f8ff` | 品牌最浅底（图标底） |
| `--violet` | `#6d5efc` | 辅助紫（工具箱「AI 助手」类型色同值语义） |
| `--success` / `--success-soft` | `#0f9960` / `#e9f7f0` | 成功、退回积分提示胶囊 |
| `--warning` / `--warning-soft` | `#c77700` / `#fef4e5` | 警告、提示 |
| `--danger` / `--danger-soft` | `#d92d20` / `#fdecea` | 危险、错误、校验失败 |

补充取值（原型实测，未设变量但属口径）：
- 主按钮禁用底 `#b9c9e8`；`--btn` 全域 `:disabled` 透明度 `.55`
- 品牌焦点输入环 `0 0 0 4px rgba(4,92,242,.10)`；错误输入环 `0 0 0 4px rgba(217,45,32,.08)`
- 弹窗遮罩 `rgba(8,13,25,.48)` + `backdrop-filter: blur(6px)`
- Toast 底 `rgba(10,16,32,.92)`；成功图标 `#7ee2b8`；失败图标 `#ff9a8f`
- 品牌 logo 渐变 `linear-gradient(145deg,#0b6bff 0%,#045cf2 46%,#3b3fe0 100%)`

## 2. 分类色（8 套 `.cat-*`，分类 → 色 绑定）

每个分类提供三个变量：`--cat`（主色）、`--cat-soft`（浅底）、`--cat-grad`（135° 渐变底）。

| 分类（slug） | 颜色类 | `--cat` | `--cat-soft` | `--cat-grad` |
|---|---|---|---|---|
| 市场洞察 `market` | `.cat-blue` | `#045cf2` | `#eaf1ff` | `linear-gradient(135deg,#eef4ff 0%,#dbe8ff 100%)` |
| 选品与商品 `product` | `.cat-violet` | `#6d5efc` | `#f0edff` | `linear-gradient(135deg,#f3f0ff 0%,#e3ddff 100%)` |
| 营销与内容 `marketing` | `.cat-rose` | `#dd3f7c` | `#ffeef4` | `linear-gradient(135deg,#fff1f6 0%,#ffdfea 100%)` |
| 客户开发 `sales` | `.cat-cyan` | `#0891b2` | `#e6f7fb` | `linear-gradient(135deg,#eefbfe 0%,#d5f2f8 100%)` |
| 跨境物流 `logistics` | `.cat-amber` | `#d97706` | `#fef3e2` | `linear-gradient(135deg,#fff7ea 0%,#fde9c8 100%)` |
| 合规与关务 `compliance` | `.cat-emerald` | `#0f9960` | `#e7f7ef` | `linear-gradient(135deg,#effaf4 0%,#d3f1e0 100%)` |
| 店铺运营 `store` | `.cat-indigo` | `#4f46e5` | `#eef0ff` | `linear-gradient(135deg,#f2f3ff 0%,#e0e3ff 100%)` |
| 财务与核算 `finance` | `.cat-teal` | `#0d9488` | `#e6f7f4` | `linear-gradient(135deg,#effbf9 0%,#d0f0eb 100%)` |

约束：分类色由**后台分类记录的主题色字段**驱动（`color` ∈ 8 套），前端按 `cat-{color}` 挂类；新增分类不得引入第 9 套色。停用分类其下 AI 智能体与导航站点在前台整体隐藏（`02` §5.2）。

## 3. 频道色（资讯三子频道）

| 频道 key | 名称 | 颜色类 | 正式变量名（v1.1） | 主色 | 说明 |
|---|---|---|---|---|---|
| `news` | 资讯 | blue | `--channel-news` | `#045cf2` | 资讯卡片顶部色条、频道徽标 |
| `policy` | 政策 | emerald | `--channel-policy` | `#0f9960` | 同上 |
| `market` | 全球市场 | amber | `--channel-market` | `#d97706` | 同上 |

来源：`app.js` `CHANNELS` 的 `color` 字段（blue / emerald / amber）；卡片顶部 3px 渐变条 `linear-gradient(90deg,var(--cat),transparent 82%)`。
变量说明（v1.1 增量）：三个频道色正式命名为 `--channel-<频道 key>`，取值不变（与 `code/portal-web/src/styles/tokens.css` 已落变量一致）；频道相关样式只引用这三个变量或对应颜色类的 `--cat-*`，不得另起色值。

## 4. 工具箱类型色（5 类形态）

| 类型 | 颜色类 | 正式变量名（v1.1） | 主色 |
|---|---|---|---|
| AI 助手 | violet | `--type-ai` | `#6d5efc` |
| 计算 | teal | `--type-calc` | `#0d9488` |
| 模板 | blue | `--type-template` | `#045cf2` |
| 数据连接 | indigo | `--type-data` | `#4f46e5` |
| 导航 | amber | `--type-nav` | `#d97706` |

来源：`app.js` 两处 `colorMap`（工具列表与详情一致）。优先级标注：P0 首发 / P1 扩展 / P2 接入。
变量说明（v1.1 增量）：五种工具箱形态色正式命名为 `--type-*`（与 portal-web `tokens.css` 已落变量一致），取值不变。

## 5. 圆角、阴影与字体

| Token | 值 | 典型用途 |
|---|---|---|
| `--radius-sm` | `10px` | 胶囊单项、小控件、徽标底 |
| `--radius` | `14px` | 双视图/频道切换轨、Toast 容器、卡片常用圆角 |
| `--radius-lg` | `20px` | 大卡片 |
| `--radius-xl` | `28px` | 特大容器（按原型实际取用） |
| `--shadow-xs` | `0 1px 2px rgba(10,16,32,.04)` | 次按钮、选中 Tab |
| `--shadow-sm` | `0 2px 6px rgba(10,16,32,.035), 0 12px 28px -18px rgba(10,16,32,.18)` | 卡片、失败态卡片 |
| `--shadow-md` | `0 6px 16px rgba(10,16,32,.05), 0 28px 56px -28px rgba(10,16,32,.26)` | 浮层/大卡片 |
| `--shadow-brand` | `0 10px 28px -10px rgba(4,92,242,.45)` | 品牌主按钮投影 |
| `--font-sans` | `"Inter","SF Pro Text","Segoe UI Variable Text","Segoe UI","PingFang SC","HarmonyOS Sans SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif` | 正文、控件 |
| `--font-display` | `"Inter","SF Pro Display","Segoe UI Variable Display","Segoe UI","PingFang SC","HarmonyOS Sans SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif` | 标题（`h1–h4`，`letter-spacing:-.025em`）、编码/图标字符 |
| 正文基准 | `15px / line-height 1.6`，抗锯齿 | `body` |
| `--header-h` | `72px` | 顶栏高度 |

原型固定尺寸（组件契约用，非全局 Token）：按钮 42 / 小 34 / 大 52；输入与下拉高 44、圆角 11；弹窗圆角 22、宽 `min(520px,100%)`（宽版 720）；Pill 高 24；模态标题 19px/700；`fail-state h2` 20px/750。

### 5.1 补充取值、动效与组件尺寸的正式变量名（v1.1 新增）

v1.0 §1「补充取值」、§6 动效与固定尺寸此前只有取值没有变量名；v1.1 统一命名如下（取值全部沿用 v1.0，未改）。

| 正式变量名 | 值 | 用途 |
|---|---|---|
| `--brand-grad` | `linear-gradient(145deg,#0b6bff 0%,#045cf2 46%,#3b3fe0 100%)` | 品牌 logo 渐变底 |
| `--brand-disabled` | `#b9c9e8` | 主按钮禁用底 |
| `--btn-disabled-opacity` | `.55` | 按钮全域禁用透明度 |
| `--focus-ring` | `0 0 0 4px rgba(4,92,242,.10)` | 品牌焦点输入环 |
| `--error-ring` | `0 0 0 4px rgba(217,45,32,.08)` | 错误输入环 |
| `--mask` | `rgba(8,13,25,.48)` | 弹窗遮罩底 |
| `--mask-blur` | `blur(6px)` | 弹窗遮罩背景模糊 |
| `--toast-bg` | `rgba(10,16,32,.92)` | Toast 底 |
| `--toast-success` | `#7ee2b8` | Toast 成功图标 |
| `--toast-fail` | `#ff9a8f` | Toast 失败图标 |
| `--nav-track-bg` | `rgba(10,16,32,.035)` | 顶栏导航胶囊轨底 |
| `--skeleton-from` / `--skeleton-to` | `#eef1f6` / `#f6f8fb` | 骨架渐变两端 |
| `--dur-toast` / `--dur-modal` / `--dur-shimmer` / `--dur-header` | `.32s` / `.28s` / `1.4s` / `.22s` | 动效时长（`prefers-reduced-motion: reduce` 下全部降为 `0.001ms`） |
| `--ease-modal` | `cubic-bezier(.2,.9,.25,1)` | 弹窗/抽屉缓动 |
| `--btn-h` / `--btn-h-sm` / `--btn-h-lg` | `42px` / `34px` / `52px` | 按钮三档高 |
| `--input-h` / `--input-radius` | `44px` / `11px` | 输入/下拉高与圆角 |
| `--modal-radius` | `22px` | 弹窗圆角 |
| `--pill-h` | `24px` | 徽标高 |

命名收敛约定（v1.1）：上表为**规范名**；`code/portal-web` 现有同名变量即规范名，不变。`code/admin-web` 现有等价别名——`--overlay`（=`--mask`）、`--logo-grad`（=`--brand-grad`）、`--btn-disabled-bg`（=`--brand-disabled`）、`--focus-ring-error`（=`--error-ring`）、`--toast-icon-success`（=`--toast-success`）、`--toast-icon-error`（=`--toast-fail`）——由 WP-07 收敛为规范名（收敛前两者等价，不得新增第三套命名）。

## 6. 容器、栅格与断点

| 项 | 规则 |
|---|---|
| 容器 | `width: min(1600px, calc(100% - 64px))`；`≤640px` 时 `calc(100% - 32px)`；宽屏内容区最大 1600px（1440 视口下约 1376px） |
| 首页 Hero | 桌面约 `1.618 : 1` 双栏；`≥1600px` 视口改 `1.5 : 1`，大搜索框最大宽 760px |
| 首页 AI 工具 | 桌面 4 列；`≤1180px` 2 列；`≤640px` 1 列 |
| 常用资源 | 桌面 5×2；移动自适应 |
| 首页公开课程 | 桌面 3 列横向卡片；`≤1180px` 单列 |
| 列表页（AI 智能体 / 资讯 / 课程 / 工具箱） | 桌面 3 列；`≤640px` 单列 |
| 资源导航站点 | 桌面 3 列 |
| 断点 | `≤1600px` Hero 比例与搜索宽；`≤1320px` 顶栏导航收紧；`≤1180px` 卡片列数降级；`≤980px` 两栏→单栏、Hero 上下堆叠、顶栏导航收起（移动端）；`≤768px` 页面边距缩小；`≤640px` 列表单列、频道切换横向滚动、课程头图纵排；`≤560px` 登录注册弹窗变底部抽屉、容器边距 32px |
| 断点变量名（v1.1） | `--bp-1600: 1600px`、`--bp-1320: 1320px`、`--bp-1180: 1180px`、`--bp-980: 980px`、`--bp-768: 768px`、`--bp-640: 640px`、`--bp-560: 560px`。说明：CSS 媒体查询无法读取自定义属性，这组变量仅作命名口径与 JS `matchMedia`/脚本引用，样式内 `@media (max-width: …)` 仍写数值；除表列 7 个外不设其他断点（后台壳层折叠断点见 §7 `--adm-side-collapse`） |
| 顶栏（`02` §7 实测） | 导航胶囊轨 `padding:5px; gap:3px; radius:14px; 底 rgba(10,16,32,.035)+1px 内描边`；单项 `padding:8px 21px; radius:10px; 14px`，选中白底双层轻投影；`≤1320px` 单项 `padding:7px 15px; 13.5px`；滚动 >6px 加 `.scrolled` 投影 `0 12px 26px -20px`，过渡 `0.22s`；栏高 72px；不设通栏公告条 |
| 图标 | 原型内置 SVG 图标集 `EZ_ICONS`（`icons.js`），无外链；生产实现用等价本地图标集，不引入外链 CDN |
| 动效 | Toast `toastIn .32s`、弹窗 `modalIn .28s cubic-bezier(.2,.9,.25,1)`、骨架 `shimmer 1.4s`、`prefers-reduced-motion` 下全部降为 `0.001ms` |
| 焦点与无障碍 | `:focus-visible` 2px 品牌蓝外描边 offset 2px；弹窗 `role="dialog" aria-modal="true"`；开关 `aria-pressed` + `aria-label`；表单 label 与控件关联；Esc 关闭弹窗 |

## 7. 管理后台深色壳层与外壳尺寸（v1.1 新增）

来源：冻结原型 `docs/高保真原型/assets/css/admin.css` 实测，与 `code/admin-web/src/styles/admin.css` 顶部自补 `--adm-*` 逐值核对一致（骨架曾临时自补，v1.1 起收编为正式 Token，WP-07 将 `--adm-*` 从 `admin.css` 迁入 `tokens.css` 并删去 `admin.css` 的 `:root` 自补块）。

### 7.1 深色侧栏色板

| Token（正式名） | 值 | 原型依据 | 用途 |
|---|---|---|---|
| `--adm-side-w` | `244px` | `.admin-shell` 栅格首列 | 侧栏宽（桌面） |
| `--adm-side-collapse` | `980px` | 契约统一口径：原型分组侧栏折叠在 `≤900px`，v1.1 统一取前台移动断点 `980px`（与 WP-07a 骨架实装一致） | 该断点以下侧栏折叠为顶部横向滚动条、隐藏分组标题与底部区、顶栏降为 `--adm-topbar-h-sm` |
| `--adm-side-bg` | `linear-gradient(180deg,#0b1324 0%,#0a1020 62%,#0b1220 100%)` | `.admin-side` | 深色侧栏渐变底 |
| `--adm-side-ink` | `#a7b3c8` | `.side-nav a` / `.side-foot a,button` | 导航项与底部按钮默认文字 |
| `--adm-side-ink-dim` | `#7c8aa5` | `.logo-cn` / `.side-admin-info span` | 品牌副标、账号角色副文 |
| `--adm-side-ink-strong` | `#ffffff` | `.side-nav a.active` / `.side-admin-info b` | 激活项、品牌名、账号名 |
| `--adm-side-ink-hover` | `#e2e8f0` | `.side-nav a:hover` | 导航项 hover 文字 |
| `--adm-side-label` | `#5b6a85` | `.side-label` | 分组标题 |
| `--adm-side-arrow` | `#56657f` | `.side-group-arrow` | 分组折叠箭头 |
| `--adm-side-icon` | `#7d8ca6` | `.side-nav a svg` | 导航图标默认 |
| `--adm-side-icon-hover` | `#cbd5e1` | `.side-nav a:hover svg` / `.side-group-head:hover` 文字 | hover 图标与分组标题 hover 文字 |
| `--adm-side-icon-active` | `#7db5ff` | `.side-nav a.active svg` | 激活图标 |
| `--adm-side-focus` | `#7db5ff` | `:focus-visible`（admin.css 骨架口径） | 深色侧栏焦点 2px 外描边，offset -2px |
| `--adm-side-hover` | `rgba(255,255,255,.055)` | `.side-nav a:hover` | 导航项 hover 底 |
| `--adm-side-hover-soft` | `rgba(255,255,255,.045)` | `.side-group-head:hover` | 分组标题 hover 底 |
| `--adm-side-hover-strong` | `rgba(255,255,255,.06)` | `.side-foot-btn:hover` | 底部按钮 hover 底 |
| `--adm-side-line` | `rgba(255,255,255,.07)` | `.side-foot` / `.side-admin` 上边线 | 底部分隔线 |
| `--adm-side-border` | `rgba(255,255,255,.04)` | `.admin-side` border-right | 侧栏外描边（折叠后为底边） |
| `--adm-side-active` | `linear-gradient(90deg,rgba(59,130,246,.22),rgba(59,130,246,.1))` | `.side-nav a.active` | 激活项底 |
| `--adm-side-accent` | `#4f9cff` | `.side-nav a.active::before` | 激活项左侧 3px 指示条 |
| `--adm-side-track` | `rgba(255,255,255,.12)` | 侧栏滚动条 thumb | 滚动条 |
| `--adm-side-badge-ink` / `--adm-side-badge-bg` | `#9fb0c9` / `rgba(255,255,255,.07)` | `.side-badge` | 侧栏计数徽标 |
| `--adm-side-tag-ink` / `--adm-side-tag-bg` / `--adm-side-tag-line` | `#93c5fd` / `rgba(59,130,246,.14)` / `rgba(59,130,246,.25)` | `.admin-brand-tag` | 侧栏顶部角色标签 |
| `--adm-side-danger-ink` / `--adm-side-danger-bg` | `#fca5a5` / `rgba(239,68,68,.16)` | `.side-admin button:hover` | 退出按钮 hover |

### 7.2 后台顶栏与内容区尺寸

| Token（正式名） | 值 | 原型依据 | 用途 |
|---|---|---|---|
| `--adm-topbar-h` | `66px` | `.admin-topbar` | 后台顶栏高（桌面） |
| `--adm-topbar-h-sm` | `56px` | 折叠后顶栏 | `≤980px` 顶栏高 |
| `--adm-topbar-bg` | `rgba(255,255,255,.86)` | `.admin-topbar` | 顶栏半透底 |
| `--adm-topbar-blur` | `saturate(180%) blur(16px)` | `.admin-topbar` | 顶栏 `backdrop-filter` |
| `--adm-topbar-pad-x` / `--adm-topbar-pad-x-sm` | `30px` / `16px` | `.admin-topbar` | 顶栏左右内边距 |
| `--adm-content-max` | `1460px` | `.admin-content` | 后台内容区最大宽 |
| `--adm-content-pad` / `--adm-content-pad-sm` | `26px 30px 64px` / `18px 16px 56px` | `.admin-content` | 内容区内边距 |

### 7.3 归属表态（portal-web 是否需要对应命名）

- `--adm-*` 是**管理后台壳层专属命名空间**（深色侧栏 + 后台顶栏 + 后台内容区）。**portal-web 不需要对应命名，也不得引用 `--adm-*`**；前台壳层继续使用 v1.0 的 `--header-h`（72px）及 §1–§6 既有 token。
- 后台业务内容区（卡片、表格、表单、弹窗）不得使用 `--adm-*`，一律回到 §1 基础色板（`--canvas` / `--surface` / `--ink` / `--brand` 等）与 §5 圆角阴影、§5.1 规范名；`--adm-*` 只用于壳层（侧栏 / 顶栏 / 内容区内边距）。
- 后续若前台出现与后台同构的深色区域（如结果页看板等），另行在 v1.x 增量提出，不挪用 `--adm-*`。
