# RO-IMP-00 需求优化实现编排（契约 v1.1 冻结后派单，2027-01-02）

> 依据：RO-20270102-01/02/03 v1.0（`docs/prd/需求优化/`）；**契约 v1.1 已冻结**（`docs/contracts/` v1.1，merge 70839ee；变更说明 `CHANGELOG-v1.1.md`；PM 对 §7 的 8 项假设裁定见 `docs/07` §7 V3.154）；口径回写 V3.152；拍板 V3.151。
> 波次：**W1＝OSS 媒体上传基础设施（前置）＋ RO-01/02/03 并行**（契约已冻结=Gate 0 已过，前端可依契约 + mock 先行，不等后端联调）。

## 一、工作包总表（每包 7 字段见下）

| 任务 ID | 负责人 | 范围（契约落点） | 前置依赖 | 目标分支 |
|---|---|---|---|---|
| R-OSS-BE | 虚竹（BE-2） | OSS 媒体上传基础设施后端 ＋ RO-02 资讯后端 | 契约 v1.1 | `feat/R-OSS-BE` |
| R-01-03-BE | 乔峰（BE-1） | RO-01 课程后端 ＋ RO-03 模式 B 后端 ＋ SQL 脚本 ＋ 公共文件 | 契约 v1.1 | `feat/R-01-03-BE` |
| R-ADMIN-FE | 黄飞鸿（FE-2） | 管理后台 admin-web：OSS 配置/上传、课程课时管理、资讯封面与正文媒体、AI 工具模式 B | 契约 v1.1（可先 mock） | `feat/R-ADMIN-FE` |
| R-PORTAL-FE | 叶问（FE-1） | 门户前台 portal-web：课程课时阅读/视频播放、资讯封面/正文 img-video 白名单渲染、失败态 | 契约 v1.1（可先 mock） | `feat/R-PORTAL-FE` |
| R-QA1 | 赵飞燕（QA-1） | 接口/契约用例（含 OSS 上传/课时/资讯媒体/模式 B/超时）＋ 客户背调真调取证 | 契约 v1.1（用例先写；执行待实现合入） | `test/R-QA1-RO` |
| R-QA2 | 陈圆圆（QA-2） | E2E/视觉三断点/安全用例（白名单拦截、越权、视频播放、手动取消） | 契约 v1.1（用例先写；执行待实现合入） | `test/R-QA2-RO` |

公共纪律（防冲突）：

- **公共/共享文件一律归乔峰**：`code/ruoyi-ai/ruoyi-modules/ruoyi-portal/src/main/java/org/ruoyi/portal/controller/portal/PortalPublicController.java`、`controller/admin/PortalAdminExceptionHandler.java`、`PortalConstants.java`、各模块 `pom.xml`、基线补丁（`SysUser`/门面等，同 V3.8 口径）、`PortalDemoController.java`（重置演示数据单一入口）。虚竹不得改这些文件；需要时在群里报 PM，由乔峰串行合入。
- 虚竹独占：新建 `PortalMedia*.java`（上传接口 `POST /portal/admin/media/upload`、`GET /portal/public/media/policy` 可放新建 controller，不加进 PortalPublicController）＋ `PortalNewsAdminController` / 资讯服务与校验 / `PortalNewsArticle` 及 mapper 的 RO-02 改造。需触碰新闻 domain 公共列（cover 扩宽）时 SQL 归乔峰脚本，虚竹只改 Java 读取。
- 乔峰独占：`PortalCourseAdminController`、`PortalCourse*`、新建 `PortalCourseLesson*`、`PortalAgentAdminController`、`PortalAgentExt*`、`PortalAgentField*`、`PortalBailianChannel`/billing 相关（模式 B 分支、超时）、`PortalPublicController`（课程详情 lessons 出参）、`PortalDemoController`（重置保留媒体）、SQL `V1.0.7`–`V1.0.11`（`V1.0.7` sys_oss_config、`V1.0.8` 课时表+cover 扩宽、`V1.0.9` 模式 B、`V1.0.10` 字典/参数、`V1.0.11` 种子媒体；全幂等；不写真实凭据）。
- 前端各包独占：叶问 `code/portal-web/**`；黄飞鸿 `code/admin-web/**`。
- QA 独占：`test/**` 下各自资产；测试数据前缀 `qa1_` / `qa2_`；不碰业务代码。
- 任何 PR：先 rebase develop 最新再提，自测证据按 SOP 附录 B；审合分离（作者不自合）；PM 合并。

---

## 二、各包详细

### R-OSS-BE ｜ OSS 媒体上传基础设施后端 ＋ RO-02 资讯后端（虚竹）

- 前置依赖：契约 v1.1 冻结（已满足）
- 关联契约：`docs/contracts/03-api-admin.md` §13.2（上传）、§13.3（OSS 配置/参数/掩码）、§13.5（资讯保存校验）；`docs/contracts/02-api-portal.md` §9.3、§9.4（media/policy）、§9.6
- 产出：
  1. `POST /portal/admin/media/upload`（multipart `file` + `bizType=course|article`；权限 `portal:course:add/edit` 或 `portal:article:add/edit`；校验顺序与固定文案按 §13.2；出参 `url/fileName/ossId/bizType/mediaType/size/ext`；`@Log(title="门户媒体上传")`）
  2. `GET /portal/public/media/policy`（返回允许的图片/视频域名/格式白名单与大小上限，零凭据）
  3. 复用基线 `ruoyi-common-oss` 与 `sys_oss_config`（按 §13.3 的列/参数/`PORTAL_OSS_*` 注入口径；凭据只从本机未跟踪配置注入，不落库明文/不进仓库/日志/出参）
  4. 资讯侧：`cover` 改为图片 URL（长度 500，校验按 §13.5）；正文图片/视频白名单校验（OSS 域名 ∪ `portal.media.allowedDomains`；视频仅 OSS mp4/webm）；草稿/下架/601 不变
- DoD：契约 §13.2/§13.4/§13.5 逐条可验证；上传越权 403、类型/大小超限文案命中；单测 + 接口自测日志；无密钥回显

### R-01-03-BE ｜ RO-01 课程后端 ＋ RO-03 模式 B 后端 ＋ SQL（乔峰）

- 前置依赖：契约 v1.1 冻结（已满足）
- 关联契约：`01-db-schema.md` §11；`03-api-admin.md` §13.4/§13.6/§13.7；`02-api-portal.md` §9.2/§9.5；`05-技术方案` §4（V3.152 回写）
- 产出：
  1. `portal_course_lesson` 表与大课时代码：后台 `/portal/admin/course/**` 课时 CRUD/sort/删除守卫/@Log；课程封面 OSS 图片 URL 校验；`lesson_count` 口径
  2. 公开课程接口 `GET /portal/public/courses/{id}` 出参增 `lessons[]`（排序 `sort_order asc, id asc`）
  3. 模式 B：`portal_agent_ext.access_mode`（A 默认/B）、`timeout_seconds`（30–600，默认 120）；`platform_app_code` 启用为调用依据；后台保存校验（B 缺码/非百炼供应商/超时越界文案按 §13.6）；B 模式调用分支（百炼应用 endpoint、`{"input":{"prompt":"<公司名称>"},"parameters":{}}`、解析 `output.text`、Key 解析顺序＝该模型→同供应商启用对话模型→`PORTAL_BAILIAN_API_KEY`）；超时生效与「超时已退」退回；幂等/取消/配额/调用记录链路沿用；B 真调计 500 台账（不改表）
  4. 重置演示数据 `PortalDemoController` 保留 OSS 文件仅重置引用；`PortalDemoController` 仍为单一入口
  5. SQL `V1.0.7`–`V1.0.11` 幂等脚本（`V1.0.7` sys_oss_config 默认行、`V1.0.8` 课时表+两张 cover 扩宽 `varchar(500)`、`V1.0.9` 模式 B 列、`V1.0.10` 字典与 6+1 参数、`V1.0.11` 种子媒体：≥1 文档课时＋≥1 视频课时（视频＝群主素材 mp4，联调时上传 OSS）、≥2 条带图/带视频资讯）；脚本不写真实凭据
- DoD：契约 §11/§13.4/§13.6/§13.7、§9.2/§9.5 逐条可验证；A 模式 26 种子回归不变；单测+接口自测；SQL 全量幂等复跑 0 ERROR

### R-ADMIN-FE ｜ 管理后台 admin-web（黄飞鸿）

- 前置依赖：契约 v1.1 冻结；接口按契约 mock 先行，后端合入后联调
- 关联契约：`03-api-admin.md` §13.2–§13.6；RO-01/02/03 v1.0
- 产出：① 课程管理页「课时管理」（列表/新增/编辑/排序/删除；文档＝Markdown 编辑；视频＝上传；封面上传 OSS）；② 资讯编辑页封面图上传/替换/移除、正文插入图片/视频（上传组件，走 `/portal/admin/media/upload`）；③ AI 工具编辑弹窗：接入模式 A/B（默认 A）、平台调用编码必填校验、单智能体超时秒数（30–600 默认 120）、B 模式置灰「绑定模型/提示词/MCP/深度思考」并注明「由百炼平台侧维护」、列表/详情回显；④ 上传失败提示、无权限 403 提示；⑤ OSS 配置入口（若 admin-web 未含，按 §13.3 接入基线 OSS 管理/配置页——只提单不含明文回显）
- DoD：页面可走通契约 §13 全部后台流程；`npm run build`/`vue-tsc` 0 error；截图/操作证据；三断点无破版（与 UI/QA 配合）

### R-PORTAL-FE ｜ 门户前台 portal-web（叶问）

- 前置依赖：契约 v1.1 冻结；接口按契约 mock 先行
- 关联契约：`02-api-portal.md` §9.2/§9.3/§9.4/§9.6；`05` §6（V3.152 媒体行）
- 产出：① 课程详情：课时列表按序、文档 Markdown 白名单渲染、视频 `<video controls playsinline preload="metadata">` 不自动播放、封面 OSS 图/无封面回退原图标、失败提示与重试、下架 601 态、游客免登录免费；② 资讯：列表卡/首页面板/详情封面图（无封面占位）、正文 `img`/`video` 白名单渲染（仅 https/OSS 白名单域名、拦截 `javascript:`、不自动播放、外链 `rel`）；③ 三断点（1440/1920/390）不破版
- DoD：`npm run build`/`vue-tsc` 0 error；与 §9 逐条对照自测清单；三断点截图

### R-QA1 ｜ 赵飞燕（QA-1）

- 前置依赖：契约 v1.1（用例即刻开写）；执行待对应实现合入 develop 后
- 产出：接口/契约用例集（OSS 上传越权/类型/大小/文案、课时 CRUD、课程公开 lessons、资讯保存校验、模式 B 保存校验与调用链、超时 30–600、幂等/退回/取消回归）；**客户背调真调取证 ≥1 次**（PM 签发 1 次真调额度，计入 500 台账现 17/500→18/500；仅得 1 次签发，失败不重复真调，需 PM 再签）；报告落 `docs/qa/`

### R-QA2 ｜ 陈圆圆（QA-2）

- 前置依赖：契约 v1.1（用例即刻开写）；执行待实现合入与 5175 重钉后
- 产出：E2E（课时文档/视频、资讯图文与视频、封面占位、失败态、游客免登录）、三断点视觉走查配合 UI、安全用例（白名单拦截、非法 scheme、越权 403、无 Key 回显）、手动取消退款语义回归；报告落 `docs/qa/`

---

## 三、统一回报（SOP 单行格式）

`任务ID｜状态（开工/阻塞/完成）｜证据（分支/PR/提交）｜下一步`

- 开工：回报负责人 + 分支 + worktree 路径；完成：PR + 自测证据；阻塞：现象 + 已尝试 + 需要谁。
- 依赖卡点先找 PM；不跨包改文件、不擅自改契约（发现契约缺口 → 群里报 PM → 走 V3.15x 登记）。
