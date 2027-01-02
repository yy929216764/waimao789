# portal 门户模块 SQL 脚本说明

本目录为「易运盈跨境服务门户」一期（WP-01）数据库脚本，契约依据 `docs/contracts/01-db-schema.md`。

## 执行顺序（不可乱序）

| 序号 | 文件 | 内容 | 幂等策略 |
|---|---|---|---|
| 1 | `V1.0.0__portal_schema.sql` | 13 张 `portal_*` 新建表（内容域 7 + AI 工具与计费域 6），DDL 逐字对齐契约 §3/§4 | `CREATE TABLE IF NOT EXISTS` |
| 2 | `V1.0.1__baseline_ext.sql` | 基线最小扩展：E1 `sys_user.login_email` + `uk_login_email`；E2 `chat_model.status` / `max_output`；E3 `sys_client` 门户客户端行 | 先查 `information_schema` 再 `PREPARE/EXECUTE` 动态 DDL；E3 `WHERE NOT EXISTS` |
| 3 | `V1.0.2__portal_dict_config.sql` | 13 个 `portal_*` 字典类型 + 70 条字典数据；11 个 `portal.*` 系统参数 | 主键 / 唯一键 `ON DUPLICATE KEY UPDATE`（`sys_config.config_value` 不参与更新，保留运行时调整值） |
| 4 | `V1.0.3__portal_seed_content.sql` | 供应商 4 行生效（bailian/internal 新增、custom_api 改网关地址、dify 基线已有不重复）；模型 9 条（原型 8 + `qwen3.8-flash`）；MCP 工具 4 条；导航分类 8 / 站点 44；资讯频道 3 / 文章 12；课程 6 + 大纲 29；工具箱 128；智能体 `agent_info` 26 + `portal_agent_ext` 26 + `portal_agent_field` 88 | 主键 / 业务唯一键 `ON DUPLICATE KEY UPDATE`；`chat_model` 更新不覆盖 `api_key`；`mcp_tool_info` / 课程大纲按业务键 `WHERE NOT EXISTS` 防重 |
| 5 | `V1.0.4__portal_menu_perm.sql` | 后台菜单 5 目录 + 20 页面 + 91 按钮 = 116 行；角色 6 个（`super_admin` / `ops_admin` / `content_editor` / `service_agent` / `auditor` / `portal_user`）；`sys_role_menu` 授权 | `sys_menu` / `sys_role` 主键 `ON DUPLICATE KEY UPDATE`；`sys_role_menu` / `sys_user_role` `INSERT IGNORE` |
| 6 | `V1.0.5__portal_seed_demo.sql` | 演示账号 5（`sys_user` + `sys_user_role`）；积分账户 1 + 积分流水 6；调用记录 4；免费额度 1；登录日志 7；审计日志 5 | 主键 `ON DUPLICATE KEY UPDATE`（`sys_user` 更新不覆盖 `password`） |
| 7 | `V1.0.6__sys_config_key_unique.sql` | 基线 `sys_config` 加唯一键 `uk_config_key_tenant(config_key, tenant_id)`；执行前整行备份多余行到 `sys_config_dupbak_v106`，再按「同 `(config_key, tenant_id)` 保留最小 `config_id`」去重（群主 2027-01-02 批准方案 B） | 先查 `information_schema` 再 `PREPARE/EXECUTE` 动态 DDL；残余重复（空 `config_key`）时**不建索引并打印告警**，不静默放过 |
| 8 | `V1.0.7__portal_oss_config.sql` | 基线 `sys_oss_config` 默认行：`config_key='aliyun'`（内置 id=3）设默认 `status='0'`（其余行 `status='1'`）、`access_policy='1'`（公开读）、`is_https='Y'`、`prefix='portal'`（v1.1，`01` §11.7） | `INSERT ... WHERE NOT EXISTS` + 条件 `UPDATE`（值已一致时 0 行受影响）；**不写任何凭据**，`access_key`/`secret_key` 保持占位或空 |
| 9 | `V1.0.8__portal_media_schema.sql` | 第 14 张 `portal_*` 表 `portal_course_lesson`；`portal_course.cover`、`portal_news_article.cover` 扩宽为 `varchar(500)` 并更新注释（v1.1，`01` §11.2） | `CREATE TABLE IF NOT EXISTS`；扩宽列先查 `information_schema.COLUMNS`（列宽/注释）再 `PREPARE/EXECUTE`，已达标则跳过 |
| 10 | `V1.0.9__portal_agent_mode_b.sql` | `portal_agent_ext` 加 `access_mode`（默认 `'0'`）与 `timeout_seconds`（默认 120）；`platform_app_code` 注释更新为 B 模式调用依据（v1.1，`01` §11.3） | 逐列查 `information_schema.COLUMNS` 再 `PREPARE/EXECUTE`；`MODIFY` 注释仅在注释不一致时执行 |
| 11 | `V1.0.10__portal_media_dict_config.sql` | 2 个新字典类型（`portal_lesson_type`、`portal_agent_access_mode`）+ 4 条字典数据；6 个新参数（`portal.media.*` 5 个 + `portal.bailian.app.endpoint`）（v1.1，`01` §11.4） | 主键/唯一键 `ON DUPLICATE KEY UPDATE`（`sys_config.config_value` 不参与更新）；同时被「重置演示数据」重放，只含普通语句 |
| 12 | `V1.0.11__portal_seed_media.sql` | 课程课时种子（课程 2：文档课时 + 视频课时；课程 1：3 条文档课时）+ `lesson_count` 回写；资讯 1 图文、资讯 2 含 `<video>`（无 `autoplay`）；**不新增智能体种子行**（v1.1，`01` §11.5） | 课时按 `(course_id, lesson_title, del_flag='0')` `WHERE NOT EXISTS` 跳过；回写与资讯更新仅在值不同时执行；含 `https://<oss-host>/...` 联调回写占位（零凭据），同时被「重置演示数据」重放 |
| 回滚 | `R1.0.0__rollback.sql` | 仅用于 V1.0.0 首次执行失败时 DROP 13 张新建表；**基线扩展列保留，不 DROP** | 见下方「回滚」 |
| 回滚 | `R1.0.6__sys_config_key_unique_rollback.sql` | 撤销 V1.0.6：先 DROP 唯一索引 → `INSERT IGNORE` 从备份表恢复被去重行 → DROP 备份表（顺序不可颠倒） | 索引存在才删；恢复幂等 |
| 回滚 | `R1.0.8__portal_media_schema_rollback.sql` | 撤销 V1.0.8：封面列恢复 `varchar(255)` + 原注释（存在超过 255 字符的数据时跳过并告警，不截断）→ `DROP TABLE IF EXISTS portal_course_lesson` | 列宽/注释已回退则跳过；`DROP TABLE IF EXISTS` |
| 回滚 | `R1.0.9__portal_agent_mode_b_rollback.sql` | 撤销 V1.0.9：删除 `timeout_seconds`、`access_mode`（列存在才删），恢复 `platform_app_code` 原注释 | 列存在才 `DROP COLUMN`；注释已回退则跳过 |

## 执行方式

```bash
# 示例（任一 MySQL 客户端，目标库 waimao789）
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.0__portal_schema.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.1__baseline_ext.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.2__portal_dict_config.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.3__portal_seed_content.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.4__portal_menu_perm.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.5__portal_seed_demo.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.6__sys_config_key_unique.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.7__portal_oss_config.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.8__portal_media_schema.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.9__portal_agent_mode_b.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.10__portal_media_dict_config.sql
mysql -h <host> -P <port> -u <user> -p waimao789 < V1.0.11__portal_seed_media.sql
```

约定：
- 脚本内字符串单引号统一用反斜杠转义（`\'`），不使用 `''` 双写，便于按 `;` 切分的执行器直接逐句执行。
- **例外（PR #34 起，见 `docs/07` V3.35）**：`V1.0.6` / `R1.0.6` **不使用**反斜杠转义，一律顶层单引号字面量。原因：BE-2 在 `mysql` CLI `source` 实测 `\'` 触发 `Unknown command '\'`；这两个脚本没有嵌套字符串字面量，因此无需转义即可同时兼容 CLI 与按分号切分的执行器。历史脚本（如 `V1.0.1` 的动态 DDL 内含嵌套 `COMMENT \'…\'`）保持原约定不变。
- 全部脚本均可在已执行过的库上重复执行（幂等），复跑不报错、种子行数不增长。
- **v1.1（V1.0.7–V1.0.11）约定**：`V1.0.7`（DML 条件更新）、`V1.0.10`/`V1.0.11`（普通 INSERT/UPDATE，同时被「重置演示数据」按分号切分重放）**不使用**嵌套 `'` 转义；`V1.0.8`/`V1.0.9` 及 `R1.0.8`/`R1.0.9` 为安装期动态 DDL（`PREPARE/EXECUTE`），沿用 `V1.0.1` 的 `\'` 约定。`V1.0.11` 内全部 `https://<oss-host>/portal/seed/...` 为联调回写占位（3 个素材常量，零凭据），联调期替换为测试桶可访问 URL。
- 凭据（数据库口令、模型 Key）不进本目录任何文件；`chat_model.api_key` 仅为空串占位，由运维在库内直写。
- **V1.0.6 执行留档要求**：脚本第 0 步（执行前重复键清单）、第 3 步（残余重复）、第 5 步（`residual_dup_groups` 与索引列清单）三条输出必须原样贴进回报并按 `docs/09` §6 / WP-14 登记；`sys_config_dupbak_v106` 在验收通过前不删。

## 主键 / 编码段约定（避免与基线冲突）

| 对象 | 主键段 |
|---|---|
| `portal_*` 13 张表 | 自增；种子显式 id 见下（导航分类 1–8、站点 1–44、频道 1–3、文章 1–12、课程 1–6、工具箱自增 1–128、`portal_agent_ext`/`portal_agent_field` 见下） |
| `agent_info` 种子 | `20001`–`20026`（对应原型 `itm_01`–`itm_26`） |
| `portal_agent_ext` 种子 | `id = agent_id`（`20001`–`20026`） |
| `portal_agent_field` 种子 | `id = agent_id * 100 + 序号`（`2000101`–`2002688`） |
| `portal_credit_record` / `portal_invocation` / `portal_free_quota` | `2300000000000040001`–`006` / `1001`–`1004` / `2300000000000050001` |
| `sys_user` 演示账号 / `sys_user_role` | `2300000000000010001`–`005` |
| `sys_logininfor` / `sys_oper_log` | `2300000000000020001`–`007` / `2300000000000060001`–`005` |
| `chat_provider` 种子 | `2100000000000000001`–`0003`（`custom_api` 走基线既有行 UPDATE，不新插） |
| `chat_model` 种子 | `2100000000000000101`–`0108`（原型 8 条）+ `2100000000000000110`（`qwen3.8-flash`） |
| `mcp_tool_info` 种子 | `2100000000000001101`–`1104` |
| `sys_dict_type` / `sys_dict_data` / `sys_config` | `2200000000000001001`–`1013` / `2200000000000002001` 起 70 条 / `2200000000000003001`–`3011`；v1.1 增量：`1014`–`1015` / `2071`–`2074` / `3012`–`3017` |
| `portal_course_lesson` 种子 | `41001`–`41005`（课程 2：`41001` 文档、`41002` 视频；课程 1：`41003`–`41005` 文档） |
| `sys_menu` | 目录 `2300000000000000001`–`0005`；页面 `2300000000000000101`–`0120`；按钮 `2300000000000002001` 起 91 条 |
| `sys_role` | `2300000000000001001`–`1006` |

## 口径说明（与契约的显式约定）

1. **`qwen3.8-flash`（id `2100000000000000110`）**：`provider_code='custom_api'`、`api_host` 写百炼工作区网关 `https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`（真调 baseUrl 取 `chat_model.api_host`）、`api_key=''` 空占位（由 PM 在库内直写，不落仓库/消息）、`model_show='Y'`、`status='0'`、`max_output=8192`。26 条 `agent_info.model_id` 全部指向它。
2. **`chat_provider` 4 通道**：`bailian`（id 3，sort 1）= 阿里云百炼；`internal`（id 2，sort 2）= 自建 AI 中台；`custom_api`（基线 id 18，sort 8）改名「阿里云百炼（工作区网关）」并写网关地址；`dify` 基线已存在（id 2070700000000000001，sort 9），脚本仅在缺失时补齐、不改原值。
3. **`portal_agent_ext.platform_app_code` 26 条全部 `NULL`**（契约口径；原型 `externalCode` 不落库）。
4. **`agent_info.enable_thinking` 26 条全部 `'0'`**；`agent_info.status` 全部 `'0'`；`agent_info` 不加 `del_flag`（契约 01 §5 / 03 §5：删除智能体 = `portal_agent_ext.del_flag='2'` + `agent_info.status='1'`）。
5. **`portal_agent_ext.publish_status`** 分布 `0` 上架 24 / `1` 草稿 1 / `2` 下架 1；`home_flag='1'` 5 条（`itm_01/04/10/13/22`，`home_sort` 1–5）。
6. **菜单条数**：本脚本按「完整权限优先」生成 5 目录 + 20 页面 + 91 按钮 = **116** 行（覆盖契约 `03-api-admin.md` §4/§5/§8 中全部 portal 权限标识与后台 20 页所需的复用模块按钮权限）。原型/`docs/03` §5.2 演示重置口径记 81 条菜单（5 目录 + 20 页面 + 56 按钮），两者差异需在 WP-06「重置演示数据」实现时统一（见下方「已知差异」）。
7. **演示账号口令**：`V1.0.5` 全部写 BCrypt 占位串（`$2a$10$` 后接 53 个 `0`，共 60 位），不写任何明文口令；正式口令由运维/上线初始化时重置。`sys_user` 的 `user_name`：后台演示账号用英文名（`ezadmin` / `chensiyuan` / `heyutong` / `gunanqiao`），门户演示用户用邮箱（`demo@eztravia.com`，`user_type='app_user'`、`login_email='demo@eztravia.com'`）；`login_email` 对 5 个演示账号均写邮箱，便于后台展示与门户登录。
8. **积分流水与账户自洽**：林知夏账户 `points=90 / total_earned=116 / total_used=26`，6 条流水变动值合计 = 90（`+100 -12 -8 -6 +6 +10`），`balance_after` 快照逐条对齐；`invoke`/`refund` 流水带 `invocation_id`（`1001/1002/1003`）满足 `uk_biz(change_type, invocation_id, tenant_id)`。
9. **登录日志 / 审计日志**：`sys_logininfor` 7 条（`client_key`：后台=`pc`、前台=`portal`；`status`：成功=`0`、失败=`1`）；`sys_oper_log` 5 条对应原型审计日志（`tenant_id='000000'`）。

## 已知差异与待办（WP-06 对齐）

- **菜单 116 vs 重置口径 81**：`V1.0.4` 覆盖完整权限标识（含复用模块 `system:*` / `mcp:tool:*` / `monitor:*` 按钮），重置演示数据（WP-06，`docs/contracts/03` §9）的 `menus: 81` 需由 WP-06 按实际行为对齐，或由 PM 在 WP-15 文档中裁定口径；在此之前以本脚本实际行数（116）为准。
- `portal_nav_site.official` 原型无对应字段，统一 `'0'`；`portal_nav_site.visit_count` 取原型 `popularity`；`portal_news_article.region` 原型「中国」「空」映射为 `NULL`，其余映射字典值；`portal_news_article.industry` 原型「外贸」映射 `cross_border`。

## 回滚

- **V1.0.6 回滚**：执行 `R1.0.6__sys_config_key_unique_rollback.sql`（先删唯一索引 → 从 `sys_config_dupbak_v106` 恢复被去重行 → 删备份表）。若业务运行期已按「唯一」语义改过参数值，恢复只作留档、不覆盖现值（`INSERT IGNORE` 遇同主键跳过）。
- **V1.0.8 回滚**：执行 `R1.0.8__portal_media_schema_rollback.sql`（封面列恢复 `varchar(255)`，存在超过 255 字符的数据时跳过缩列并告警 → `DROP TABLE IF EXISTS portal_course_lesson`）。
- **V1.0.9 回滚**：执行 `R1.0.9__portal_agent_mode_b_rollback.sql`（删除 `timeout_seconds`、`access_mode`，恢复 `platform_app_code` 原注释；回滚会丢失已配置的接入模式与单智能体超时，先备份）。
- **V1.0.7 / V1.0.10 / V1.0.11**：无独立回滚脚本（默认 OSS 配置、字典参数与种子增量可重复执行；如需撤销按新增主键段/键名清理即可）。
- **V1.0.0 首次失败**：执行 `R1.0.0__rollback.sql`（仅 DROP 13 张 `portal_*` 表；E1/E2 列与 E3 行保留）。
- **V1.0.2–V1.0.5 清理**（如需重来）：按主键段删除种子行即可，不删基线行：
  - `DELETE FROM sys_menu WHERE menu_id BETWEEN 2300000000000000001 AND 2300000000000009999;`（连带 `sys_role_menu`）
  - `DELETE FROM sys_role WHERE role_id BETWEEN 2300000000000001001 AND 2300000000000001006;`
  - `DELETE FROM sys_dict_data WHERE dict_type LIKE 'portal\_%';` / `DELETE FROM sys_dict_type WHERE dict_type LIKE 'portal\_%';`
  - `DELETE FROM sys_config WHERE config_key LIKE 'portal.%';`
  - 演示数据：按 `sys_user`/`sys_logininfor`/`sys_oper_log` 的 `23000000000000x…` 段与 `portal_credit_*` / `portal_invocation` / `portal_free_quota` 主键段删除。
  - `chat_model` 种子 `2100000000000000101`–`0110`、`agent_info` `20001`–`20026`、`chat_provider` 新增 `bailian`/`internal` 行、`mcp_tool_info` `…1101`–`1104` 同段删除（`custom_api` 行与 `dify` 行属基线，不删）。
