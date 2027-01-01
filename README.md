# 易运盈跨境服务门户（waimao789）

> 仓库名 `waimao789` 为项目代号；本项目实际名称为 **易运盈跨境服务门户** —— 面向跨境从业者的资讯、资源导航、公开课程与 AI 智能体工具门户（含管理后台）。

## 仓库结构

```
waimao789/                  仓库根（两台设备统一路径 D:\work\workspace\yiyunying_work\waimao789）
├── code/                   代码统一目录（前后端同仓协作）
│   ├── ruoyi-ai/           后端：基于 RuoYi-AI 3.1.0（上游 HEAD c61adb7）二次开发，含上游 LICENSE 与 README
│   └── portal-web/         门户前台：Vue 3 + Vite（待 WP-08 初始化）
├── docs/                   需求与技术文档集（SSOT：README + 01–09、高保真原型/、布局参考/）
├── .editorconfig
├── .gitignore
└── README.md
```

## 文档索引（`docs/`）

| 文档 | 内容 |
|---|---|
| `README.md` | 文档集总目录 |
| `01-项目需求说明书（PRD）.md` | 需求与范围 |
| `02-原型设计说明.md` | 原型与页面说明 |
| `03-一期实施规划.md` | 实施规划与验收条目 |
| `04-后台技术基线与RuoYi-AI映射.md` | 基线映射与复用策略 |
| `05-技术方案与集成设计.md` | 接口、集成、部署技术口径 |
| `06-数据库设计与缓存约定.md` | 表结构、缓存键、SQL 脚本顺序 |
| `07-研发交接清单与决策记录.md` | 待确认项、阻塞项与变更流程 |
| `08-开发任务分解与角色分工.md` | 波次、工作包（WP）与 DoD |
| `09-环境搭建与仓库规范.md` | 环境、仓库、启动与安全清单 |
| `高保真原型/` | 唯一视觉基准（只读参考） |
| `布局参考/` | 布局参考资料 |

## 本地启动（摘要，详见 `docs/09` §4）

1. 后端：`code/ruoyi-ai`，JDK 17 + Maven 3.9.6，主类 `RuoYiAIApplication`，默认端口 `6039`。
2. 数据库：本机 MySQL 库 `waimao789` + Redis `127.0.0.1:6379`（环境与凭据口径见 `docs/09` §2）。
3. 门户前台：`code/portal-web`，Vue 3 + Vite（开发端口 5173）。
4. 本地配置（`.env`、`application-local.yml` 等）不入库，按 `docs/09` §2 注入。

## 协作约定（详见 `docs/08` 与群规则 `software-delivery-collaboration` v2.1.0）

- 分支：`main`（可发布）/ `develop`（集成）/ `feature/WP-xx-简述` / `fix/简述`；`main` 与 `develop` 禁止直推与 force push，走 PR。
- 提交信息：Conventional Commits，正文标注工作包编号（如 `WP-01`）与验收映射。
- 严禁把 API Key、数据库密码、SSH 私钥、个人 Token 提交进仓库；仓库只提交 `.env.example` 模板。
