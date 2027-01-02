# 易运盈跨境服务门户 · 契约 01 数据库 Schema（DB 契约）

> 版本：`v1.1`（v1.0 = 2027-01-01 WP-C01 定稿，冻结生效时点 = PM 合并 PR #5 至 `develop`；**v1.1 = 2027-01-02 增补 E6 `sys_config` 唯一键，群主批准方案 B 的表结构变更**，其余条款逐项未改）
> 作者：乔峰（BE-1）｜任务：WP-C01｜分支：`contract/WP-C01-api-db-contract`（基线 `origin/develop` = `505c7c0`）
> 依据：`docs/06` §1–§8（表/索引/缓存/字典/顺序）、`docs/05` §5 / §7（调用与计费）、`docs/02` §4–§5（页面字段）、`docs/03` §5.2（种子数量）、`docs/prd/00-需求基线.md` §7（已签字口径）、`docs/ui/` v1.0
> 安全约定：本文与配套 SQL 不出现任何口令、密钥、令牌与真实 API Key。

## 1. 约定（对齐 `docs/06` §1）

1. 新建表统一前缀 `portal_`；字符集 `utf8mb4`、`InnoDB`、`ROW_FORMAT=DYNAMIC`。
2. 公共字段顺序：`tenant_id`、`create_dept`、`create_by`、`create_time`、`update_by`、`update_time`、`remark`；需要逻辑删除的表加 `del_flag char(1) NOT NULL DEFAULT '0'`（`0` 存在 / `2` 删除，与基线一致）。
3. 新建表 `tenant_id` 一律 `varchar(20) NOT NULL DEFAULT '000000'`；与 `agent_info`（`tenant_id` 为 `bigint`）关联只用主键 `id`，不用 `tenant_id` 做连接条件。
4. 状态列统一 `char(1)`：`0` 正常 / 启用 / 上架，`1` 停用 / 下架（与基线 `chat_provider.status`、`agent_info.status` 同风格）；唯一索引命名 `uk_xxx`，普通索引 `idx_xxx`；涉及逻辑删除的唯一键必须包含 `del_flag`。
5. 时间列统一 `datetime`；积分一律 `int`；不建外键（沿用基线风格，级联由服务层保证）；不建全文索引。
6. 初始化脚本目录：`code/ruoyi-ai/docs/script/sql/portal/`，按版本递增命名，全部 **幂等**（`CREATE TABLE IF NOT EXISTS` / `INSERT ... ON DUPLICATE KEY UPDATE` / 先查 `information_schema` 再执行 DDL）。
7. 本文 DDL 为依据 `docs/06` 转写的契约级定义；`WP-01` 落地脚本必须与本文字段、类型、索引逐项一致。

## 2. 表清单总览（新建 13 张 + 基线扩展 5 处）

| # | 表 / 对象 | 类别 | 用途 | 关键索引 |
|---|---|---|---|---|
| 1 | `portal_nav_category` | 新建 | 资源导航分类（8 套配色） | `uk_code(category_code, tenant_id, del_flag)`、`idx_status_sort` |
| 2 | `portal_nav_site` | 新建 | 资源导航站点（44 个种子） | `idx_category_status`、`idx_name` |
| 3 | `portal_news_channel` | 新建 | 资讯子频道（资讯 / 政策 / 全球市场） | `uk_code(channel_code, tenant_id, del_flag)` |
| 4 | `portal_news_article` | 新建 | 资讯文章（12 条种子） | `idx_channel_status_date`、`idx_top`、`idx_title` |
| 5 | `portal_course` | 新建 | 公开课程（6 门种子） | `idx_status_sort`、`idx_name` |
| 6 | `portal_course_outline` | 新建 | 课程大纲（有序要点） | `idx_course_sort` |
| 7 | `portal_toolbox_item` | 新建 | 工具箱目录（128 项种子） | `uk_code(item_code, tenant_id, del_flag)`、`idx_stage_form`、`idx_priority` |
| 8 | `portal_agent_ext` | 新建 | 智能体门户扩展（1:1 `agent_info`） | `uk_agent(agent_id, tenant_id, del_flag)`、`uk_slug(slug, tenant_id, del_flag)`、`idx_category`、`idx_home`、`idx_publish` |
| 9 | `portal_agent_field` | 新建 | 智能体输入字段定义（1:N） | `uk_agent_key(agent_id, field_key, del_flag)`、`idx_ext` |
| 10 | `portal_credit_account` | 新建 | 积分账户（一人一行，主键 `user_id`） | 主键 |
| 11 | `portal_credit_record` | 新建 | 积分流水（只增账本） | `uk_biz(change_type, invocation_id, tenant_id)`、`idx_user_time`、`idx_invocation` |
| 12 | `portal_free_quota` | 新建 | 免费额度（用户 × 工具 × 周期） | `uk_user_agent_period(user_id, agent_id, period, tenant_id)` |
| 13 | `portal_invocation` | 新建 | 调用记录与结果 | `uk_request_no(request_no, tenant_id, del_flag)`、`idx_user_time`、`idx_agent_time`、`idx_status_time` |
| E1 | `sys_user` | 基线扩展 | 新增列 `login_email` + 唯一索引 | `uk_login_email(login_email, tenant_id, del_flag)` |
| E2 | `chat_model` | 基线扩展 | 新增列 `status`、`max_output` | — |
| E3 | `sys_client` | 基线种子 | 新增门户客户端记录（与 `pc`/`app`/`web` 隔离） | — |
| E4 | `sys_dict_type` / `sys_dict_data` | 基线种子 | 13 个 `portal_*` 字典类型与字典值 | — |
| E5 | `sys_config` | 基线种子 | 11 个 `portal.*` 参数键 | — |
| E6 | `sys_menu` / `sys_role_menu` | 基线种子 | 后台 5 分组 20 页菜单与按钮权限标识 | — |

不得复用：`sys_user.user_balance`（`double(20,2)` 余额语义，门户积分用 `portal_credit_account`）、`flow_category`（工作流分类）、`sys_notice`（站内公告）、`adi_user`（死实体，无建表语句）。

### 2.1 对 `docs/06` 的增量补充（原型必需，共 7 列，评审确认）

`docs/06` 各表已给全量字段；以下 7 列为冻结原型路由 / 字段的最小必需补充，均非破坏性（加列），已评审确认（PM 决策 P5/A5，2027-01-01），写入 `WP-01`：

| 表 | 增量列 | 类型 | 依据 |
|---|---|---|---|
| `portal_toolbox_item` | `item_code` | `varchar(50) NOT NULL`，`uk_code(item_code, tenant_id, del_flag)` | 原型 `#/tool/:code` 路由与卡片「编码」（`02` §4.4 / §4.5），种子编码 `A01`–`Hxx` |
| `portal_agent_ext` | `slug` | `varchar(100) NOT NULL`，`uk_slug(slug, tenant_id, del_flag)` | 原型 `#/item/:slug` 路由（`02` §4.6），种子取 `catalog.js` 各智能体 `slug` |
| `portal_agent_ext` | `subtitle` | `varchar(255) DEFAULT NULL` | 原型卡片副标题 / 详情页副标题（`02` §4.3 / §4.6） |
| `portal_agent_ext` | `highlights_json` | `text DEFAULT NULL` | 详情页「亮点」列表（`02` §4.6），JSON 字符串数组 |
| `portal_agent_ext` | `tags` | `varchar(255) DEFAULT NULL` | 详情页标签（`02` §4.6），逗号分隔（同 `portal_nav_site.tags` 口径） |
| `portal_agent_ext` | `publish_status` | `char(1) NOT NULL DEFAULT '0'`，`idx_publish(publish_status, del_flag)` | 原型 `ITEMS.status` 三态 `online / draft / offline`（`docs/03` §5.2「24 在线 / 1 草稿 / 1 下架」）；基线 `agent_info.status` 只有 `0 正常 / 1 停用` 两态、`agent_info.agent_show` 实为图标 URL 列（`varchar(255)`，见基线 `ruoyi-ai.sql`），**不能**承载三态；取值：`0 上架(在线) / 1 草稿 / 2 下架` |
| `portal_course` | `tags` | `varchar(255) DEFAULT NULL` | 课程头图区标签（`02` §4.8），逗号分隔 |

> 其余原型展示字段（课时角标 `lesson_count`、时长 `duration_minutes`、讲师 `lecturer`、机构 `org_name`、层级 `level`、封面/图标 `cover`、课程简介 `intro`）均已在 `06` §3.4 覆盖，不新增列。
> 工具箱详情的「适用角色 / 输入要求 / 产出说明 / 核对要点」由 `usage_desc`（`text`）按固定 JSON 存：`{"role":"外贸公司","input":"...","output":"...","check":"..."}`，不新增列。
> 门户展示状态口径（上架/草稿/下架）统一由 `portal_agent_ext.publish_status` 承载；`agent_info.status` 保持基线语义（`0 正常 / 1 停用`，种子全部为 `0`），前台在线过滤条件 = `agent_info.status='0' AND ext.publish_status='0' AND ext.del_flag='0'`；`portal_agent_ext` 行不存在时不视为在线智能体。

## 3. 新建表 DDL（内容域）

```sql
-- 3.1 资源导航分类
CREATE TABLE IF NOT EXISTS portal_nav_category (
  id            bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  category_name varchar(50)  NOT NULL COMMENT '分类名',
  category_code varchar(50)  NOT NULL COMMENT '分类编码：对应前端 .cat-* 配色，8 套之一，字典 portal_nav_category_code',
  icon          varchar(255) DEFAULT NULL COMMENT '图标标识',
  description   varchar(255) DEFAULT NULL COMMENT '仅后台可见说明，前台不展示',
  sort_order    int          NOT NULL DEFAULT 0 COMMENT '排序（升序）',
  status        char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 启用 1 停用（停用后前台整体隐藏其下站点与智能体）',
  tenant_id     varchar(20)  NOT NULL DEFAULT '000000' COMMENT '租户编号',
  create_dept   bigint       DEFAULT NULL COMMENT '创建部门',
  create_by     bigint       DEFAULT NULL COMMENT '创建者',
  create_time   datetime     DEFAULT NULL COMMENT '创建时间',
  update_by     bigint       DEFAULT NULL COMMENT '更新者',
  update_time   datetime     DEFAULT NULL COMMENT '更新时间',
  remark        varchar(500) DEFAULT NULL COMMENT '备注',
  del_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_code (category_code, tenant_id, del_flag),
  KEY idx_status_sort (status, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户导航分类';

-- 3.2 资源导航站点
CREATE TABLE IF NOT EXISTS portal_nav_site (
  id            bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  category_id   bigint       NOT NULL COMMENT '分类ID → portal_nav_category.id',
  site_name     varchar(100) NOT NULL COMMENT '站点名',
  site_url      varchar(500) NOT NULL COMMENT '外链，服务端校验仅 http/https',
  logo          varchar(255) DEFAULT NULL COMMENT '图标 URL 或图标字符',
  summary       varchar(255) DEFAULT NULL COMMENT '卡片描述',
  tags          varchar(255) DEFAULT NULL COMMENT '逗号分隔，一期不做标签表',
  official      char(1)      NOT NULL DEFAULT '0' COMMENT '是否官方/推荐：0 否 1 是',
  hot           char(1)      NOT NULL DEFAULT '0' COMMENT '首页固定位标记：0 否 1 是（一期固定，后台不可排序）',
  sort_order    int          NOT NULL DEFAULT 0 COMMENT '排序',
  status        char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 上架 1 下架',
  visit_count   int          NOT NULL DEFAULT 0 COMMENT '点击计数，允许非实时',
  tenant_id     varchar(20)  NOT NULL DEFAULT '000000' COMMENT '租户编号',
  create_dept   bigint       DEFAULT NULL,
  create_by     bigint       DEFAULT NULL,
  create_time   datetime     DEFAULT NULL,
  update_by     bigint       DEFAULT NULL,
  update_time   datetime     DEFAULT NULL,
  remark        varchar(500) DEFAULT NULL,
  del_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  KEY idx_category_status (category_id, status, sort_order),
  KEY idx_name (site_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户导航站点';

-- 3.3 资讯子频道
CREATE TABLE IF NOT EXISTS portal_news_channel (
  id           bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  channel_name varchar(50)  NOT NULL COMMENT '频道名（资讯 / 政策 / 全球市场）',
  channel_code varchar(50)  NOT NULL COMMENT '频道编码：news / policy / global，字典 portal_news_channel_code',
  sort_order   int          NOT NULL DEFAULT 0 COMMENT '排序',
  status       char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 启用 1 停用',
  tenant_id    varchar(20)  NOT NULL DEFAULT '000000',
  create_dept  bigint       DEFAULT NULL,
  create_by    bigint       DEFAULT NULL,
  create_time  datetime     DEFAULT NULL,
  update_by    bigint       DEFAULT NULL,
  update_time  datetime     DEFAULT NULL,
  remark       varchar(500) DEFAULT NULL,
  del_flag     char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_code (channel_code, tenant_id, del_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户资讯频道';

-- 3.4 资讯文章
CREATE TABLE IF NOT EXISTS portal_news_article (
  id            bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  channel_id    bigint       NOT NULL COMMENT '频道ID → portal_news_channel.id',
  title         varchar(200) NOT NULL COMMENT '标题',
  cover         varchar(255) DEFAULT NULL COMMENT '封面/图标标识',
  summary       varchar(500) DEFAULT NULL COMMENT '列表摘要',
  content       longtext     COMMENT '正文（白名单 HTML / Markdown，渲染规则 05 §6）',
  source_name   varchar(100) DEFAULT NULL COMMENT '来源',
  source_url    varchar(500) DEFAULT NULL COMMENT '来源链接（详情页必展示，仅 http/https）',
  publish_date  date         NOT NULL COMMENT '发布日期（前台排序与展示口径）',
  snapshot_date date         DEFAULT NULL COMMENT '快照日期',
  region        varchar(50)  DEFAULT NULL COMMENT '地区，字典 portal_news_region',
  industry      varchar(50)  DEFAULT NULL COMMENT '行业，字典 portal_news_industry',
  tags          varchar(255) DEFAULT NULL COMMENT '标签，逗号分隔',
  top_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '精选（首页资讯面板固定位）：0 否 1 是',
  view_count    int          NOT NULL DEFAULT 0 COMMENT '浏览数',
  status        char(1)      NOT NULL DEFAULT '1' COMMENT '状态：0 已发布 1 下架',
  is_draft      char(1)      NOT NULL DEFAULT '0' COMMENT '草稿：0 否 1 是（草稿不进前台）',
  tenant_id     varchar(20)  NOT NULL DEFAULT '000000',
  create_dept   bigint       DEFAULT NULL,
  create_by     bigint       DEFAULT NULL,
  create_time   datetime     DEFAULT NULL,
  update_by     bigint       DEFAULT NULL,
  update_time   datetime     DEFAULT NULL,
  remark        varchar(500) DEFAULT NULL,
  del_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  KEY idx_channel_status_date (channel_id, status, is_draft, publish_date),
  KEY idx_top (top_flag, publish_date),
  KEY idx_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户资讯文章';

-- 3.5 公开课程
CREATE TABLE IF NOT EXISTS portal_course (
  id               bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  course_name      varchar(200) NOT NULL COMMENT '课程名称',
  sub_title        varchar(255) DEFAULT NULL COMMENT '副标题',
  lecturer         varchar(100) DEFAULT NULL COMMENT '讲师',
  org_name         varchar(100) DEFAULT NULL COMMENT '机构',
  level            varchar(20)  DEFAULT NULL COMMENT '层级：入门 / 进阶 / 实战，字典 portal_course_level',
  lesson_count     int          NOT NULL DEFAULT 0 COMMENT '课时数',
  duration_minutes int          NOT NULL DEFAULT 0 COMMENT '课程时长（分钟）',
  cover            varchar(255) DEFAULT NULL COMMENT '封面/图标标识',
  intro            text         COMMENT '课程简介',
  tags             varchar(255) DEFAULT NULL COMMENT '标签，逗号分隔（06 增量补充）',
  sort_order       int          NOT NULL DEFAULT 0 COMMENT '排序',
  status           char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 上架 1 下架',
  enroll_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '报名预留：一期恒为 0（不开放报名）',
  tenant_id        varchar(20)  NOT NULL DEFAULT '000000',
  create_dept      bigint       DEFAULT NULL,
  create_by        bigint       DEFAULT NULL,
  create_time      datetime     DEFAULT NULL,
  update_by        bigint       DEFAULT NULL,
  update_time      datetime     DEFAULT NULL,
  remark           varchar(500) DEFAULT NULL,
  del_flag         char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  KEY idx_status_sort (status, sort_order),
  KEY idx_name (course_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户公开课程';

-- 3.6 课程大纲
CREATE TABLE IF NOT EXISTS portal_course_outline (
  id            bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  course_id     bigint       NOT NULL COMMENT '课程ID → portal_course.id',
  section_title varchar(200) NOT NULL COMMENT '章节标题',
  content       varchar(500) DEFAULT NULL COMMENT '有序要点',
  sort_order    int          NOT NULL DEFAULT 0 COMMENT '排序',
  tenant_id     varchar(20)  NOT NULL DEFAULT '000000',
  create_dept   bigint       DEFAULT NULL,
  create_by     bigint       DEFAULT NULL,
  create_time   datetime     DEFAULT NULL,
  update_by     bigint       DEFAULT NULL,
  update_time   datetime     DEFAULT NULL,
  remark        varchar(500) DEFAULT NULL,
  del_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  KEY idx_course_sort (course_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户课程大纲';

-- 3.7 工具箱目录（一期只展示目录，不进调用链路）
CREATE TABLE IF NOT EXISTS portal_toolbox_item (
  id          bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  item_code   varchar(50)  NOT NULL COMMENT '工具编码（原型 #/tool/:code，06 增量补充）',
  item_name   varchar(100) NOT NULL COMMENT '工具名',
  stage_code  varchar(50)  NOT NULL COMMENT '业务环节，16 项，字典 portal_tool_stage',
  form_code   varchar(50)  NOT NULL COMMENT '工具形态，5 类，字典 portal_tool_form',
  priority    varchar(10)  NOT NULL COMMENT '优先级：P0 / P1 / P2，字典 portal_tool_priority',
  summary     varchar(255) DEFAULT NULL COMMENT '用途说明',
  usage_desc  text         COMMENT '使用说明 JSON：{"role","input","output","check"}',
  online_flag char(1)      NOT NULL DEFAULT '0' COMMENT '是否已接入调用：一期全部为 0',
  agent_id    bigint       DEFAULT NULL COMMENT '接入后指向 agent_info.id，一期留空',
  source_name varchar(100) DEFAULT NULL COMMENT '参考来源名',
  source_url  varchar(500) DEFAULT NULL COMMENT '参考来源链接',
  sort_order  int          NOT NULL DEFAULT 0 COMMENT '排序',
  status      char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 上架 1 下架',
  tenant_id   varchar(20)  NOT NULL DEFAULT '000000',
  create_dept bigint       DEFAULT NULL,
  create_by   bigint       DEFAULT NULL,
  create_time datetime     DEFAULT NULL,
  update_by   bigint       DEFAULT NULL,
  update_time datetime     DEFAULT NULL,
  remark      varchar(500) DEFAULT NULL,
  del_flag    char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_code (item_code, tenant_id, del_flag),
  KEY idx_stage_form (stage_code, form_code, status),
  KEY idx_priority (priority, status),
  KEY idx_name (item_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户工具箱目录';
```

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：§3.4 `portal_news_article.cover`、§3.5 `portal_course.cover` 的「封面/图标标识 `varchar(255)`」语义升级为 **OSS 图片可访问 URL，长度放宽至 `varchar(500)`**；§3.6 `portal_course_outline` 保留（章节大纲兼容展示），课程内容由新表 `portal_course_lesson`（课时）承载。DDL 增量、旧数据兼容与脚本见 §11。

## 4. 新建表 DDL（AI 工具与计费域）

```sql
-- 4.1 智能体门户扩展（1:1 关联 agent_info；不改 agent_info 结构）
CREATE TABLE IF NOT EXISTS portal_agent_ext (
  id                bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  agent_id          bigint       NOT NULL COMMENT 'agent_info.id（唯一）',
  slug              varchar(100) NOT NULL COMMENT '前台路由 slug（06 增量补充）',
  category_code     varchar(50)  DEFAULT NULL COMMENT '智能体分类（前端筛选与配色）',
  icon              varchar(255) DEFAULT NULL COMMENT '门户展示图标',
  summary           varchar(255) DEFAULT NULL COMMENT '门户摘要',
  subtitle          varchar(255) DEFAULT NULL COMMENT '卡片/详情副标题（06 增量补充）',
  highlights_json   text         COMMENT '详情亮点 JSON 字符串数组（06 增量补充）',
  tags              varchar(255) DEFAULT NULL COMMENT '标签，逗号分隔（06 增量补充）',
  output_format     char(1)      NOT NULL DEFAULT '0' COMMENT '输出格式：0 Markdown 1 HTML，字典 portal_output_format',
  points_per_call   int          NOT NULL DEFAULT 0 COMMENT '单次积分，0 表示不消耗积分',
  quota_type        char(1)      NOT NULL DEFAULT '0' COMMENT '额度类型：0 每日 1 总量 2 不限，字典 portal_quota_type',
  quota_count       int          NOT NULL DEFAULT 0 COMMENT '额度次数',
  platform_app_code varchar(100) DEFAULT NULL COMMENT '平台调用编码（预留，不作调用依据）',
  home_flag         char(1)      NOT NULL DEFAULT '0' COMMENT '首页 AI 工具精选固定位：0 否 1 是',
  home_sort         int          NOT NULL DEFAULT 0 COMMENT '首页固定位顺序',
  publish_status    char(1)      NOT NULL DEFAULT '0' COMMENT '门户发布状态：0 上架(在线) 1 草稿 2 下架（06 增量补充）',
  heat_score        int          NOT NULL DEFAULT 0 COMMENT '热度（排序展示用）',
  rating            decimal(3,1) NOT NULL DEFAULT 0.0 COMMENT '评分展示',
  sort_order        int          NOT NULL DEFAULT 0 COMMENT '列表排序',
  tenant_id         varchar(20)  NOT NULL DEFAULT '000000',
  create_dept       bigint       DEFAULT NULL,
  create_by         bigint       DEFAULT NULL,
  create_time       datetime     DEFAULT NULL,
  update_by         bigint       DEFAULT NULL,
  update_time       datetime     DEFAULT NULL,
  remark            varchar(500) DEFAULT NULL,
  del_flag          char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_agent (agent_id, tenant_id, del_flag),
  UNIQUE KEY uk_slug (slug, tenant_id, del_flag),
  KEY idx_category (category_code, del_flag),
  KEY idx_home (home_flag, home_sort),
  KEY idx_publish (publish_status, del_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户智能体扩展配置';

-- 4.2 智能体输入字段（1:N）
CREATE TABLE IF NOT EXISTS portal_agent_field (
  id            bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  agent_id      bigint       NOT NULL COMMENT 'agent_info.id（冗余便于直查）',
  ext_id        bigint       NOT NULL COMMENT 'portal_agent_ext.id',
  field_key     varchar(50)  NOT NULL COMMENT '提交参数名',
  field_label   varchar(50)  NOT NULL COMMENT '展示名',
  field_type    varchar(20)  NOT NULL COMMENT 'text / textarea / number / select，字典 portal_field_type',
  required      char(1)      NOT NULL DEFAULT '1' COMMENT '必填：0 否 1 是',
  placeholder   varchar(255) DEFAULT NULL COMMENT '占位提示',
  default_value varchar(500) DEFAULT NULL COMMENT '默认值',
  options_json  text         COMMENT 'select 选项 JSON 数组；其余为空',
  min_value     int          DEFAULT NULL COMMENT 'number 最小值或文本长度下限',
  max_value     int          DEFAULT NULL COMMENT 'number 最大值或文本长度上限',
  sort_order    int          NOT NULL DEFAULT 0 COMMENT '字段顺序',
  tenant_id     varchar(20)  NOT NULL DEFAULT '000000',
  create_dept   bigint       DEFAULT NULL,
  create_by     bigint       DEFAULT NULL,
  create_time   datetime     DEFAULT NULL,
  update_by     bigint       DEFAULT NULL,
  update_time   datetime     DEFAULT NULL,
  remark        varchar(500) DEFAULT NULL,
  del_flag      char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_agent_key (agent_id, field_key, del_flag),
  KEY idx_ext (ext_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户智能体输入字段';

-- 4.3 积分账户（一人一行，不复用 sys_user.user_balance）
CREATE TABLE IF NOT EXISTS portal_credit_account (
  user_id          bigint       NOT NULL COMMENT '主键 = sys_user.user_id',
  points           int          NOT NULL DEFAULT 0 COMMENT '当前积分，禁止负数',
  total_earned     int          NOT NULL DEFAULT 0 COMMENT '累计获得',
  total_used       int          NOT NULL DEFAULT 0 COMMENT '累计消耗',
  version          int          NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
  last_change_time datetime     DEFAULT NULL COMMENT '最近变动时间',
  tenant_id        varchar(20)  NOT NULL DEFAULT '000000',
  create_dept      bigint       DEFAULT NULL,
  create_by        bigint       DEFAULT NULL,
  create_time      datetime     DEFAULT NULL,
  update_by        bigint       DEFAULT NULL,
  update_time      datetime     DEFAULT NULL,
  remark           varchar(500) DEFAULT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT chk_portal_points_nonneg CHECK (points >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户积分账户（无 del_flag，随用户注销失效）';

-- 4.4 积分流水（只增账本，不改不删）
CREATE TABLE IF NOT EXISTS portal_credit_record (
  id             bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id        bigint       NOT NULL COMMENT '用户ID',
  change_type    varchar(20)  NOT NULL COMMENT 'register_gift / daily_gift / invoke / refund / admin_adjust / quota_reset，字典 portal_credit_change_type',
  points         int          NOT NULL COMMENT '变动值：正数入账、负数出账',
  balance_after  int          NOT NULL COMMENT '变更后余额快照',
  agent_id       bigint       DEFAULT NULL COMMENT '关联智能体',
  invocation_id  bigint       DEFAULT NULL COMMENT '关联调用记录',
  reason         varchar(255) NOT NULL COMMENT '调整必填原因；退回写失败摘要',
  tenant_id      varchar(20)  NOT NULL DEFAULT '000000',
  create_dept    bigint       DEFAULT NULL,
  create_by      bigint       DEFAULT NULL,
  create_time    datetime     DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_biz (change_type, invocation_id, tenant_id),
  KEY idx_user_time (user_id, create_time),
  KEY idx_invocation (invocation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户积分流水（账本不可变，无 update_*）';

-- 4.5 免费额度（用户 × 工具 × 周期）
CREATE TABLE IF NOT EXISTS portal_free_quota (
  id           bigint      NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id      bigint      NOT NULL COMMENT '用户ID',
  agent_id     bigint      NOT NULL COMMENT '智能体ID',
  quota_type   char(1)     NOT NULL COMMENT '快照自 portal_agent_ext.quota_type：0 每日 1 总量 2 不限',
  period       varchar(10) NOT NULL COMMENT '周期：yyyyMMdd（每日）或 ALL（总量）',
  total_count  int         NOT NULL DEFAULT 0 COMMENT '本期发放次数',
  used_count   int         NOT NULL DEFAULT 0 COMMENT '已用次数',
  refund_count int         NOT NULL DEFAULT 0 COMMENT '退回次数',
  tenant_id    varchar(20) NOT NULL DEFAULT '000000',
  create_dept  bigint      DEFAULT NULL,
  create_by    bigint      DEFAULT NULL,
  create_time  datetime    DEFAULT NULL,
  update_by    bigint      DEFAULT NULL,
  update_time  datetime    DEFAULT NULL,
  remark       varchar(500) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_agent_period (user_id, agent_id, period, tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户免费额度';

-- 4.6 调用记录与结果
CREATE TABLE IF NOT EXISTS portal_invocation (
  id             bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  request_no     varchar(64)  NOT NULL COMMENT '客户端幂等键（前端生成 UUID）',
  user_id        bigint       NOT NULL COMMENT '调用用户',
  agent_id       bigint       NOT NULL COMMENT '智能体ID',
  agent_name     varchar(200) DEFAULT NULL COMMENT '智能体名称快照',
  session_id     bigint       DEFAULT NULL COMMENT '关联 chat_session.id（可空）',
  message_id     bigint       DEFAULT NULL COMMENT '关联 chat_message.id（可空）',
  input_json     text         NOT NULL COMMENT '表单字段值快照 JSON',
  output_format  char(1)      NOT NULL DEFAULT '0' COMMENT '渲染方式快照：0 Markdown 1 HTML',
  result_content longtext     COMMENT '结果正文（Markdown 原文或 HTML 片段，超阈值截断）',
  status         char(1)      NOT NULL DEFAULT '0' COMMENT '状态：0 调用中 1 成功 2 失败 3 超时已退，字典 portal_invocation_status',
  fail_reason    varchar(500) DEFAULT NULL COMMENT '失败原因',
  cost_points    int          NOT NULL DEFAULT 0 COMMENT '实际扣积分',
  cost_quota     int          NOT NULL DEFAULT 0 COMMENT '实际抵扣额度次数',
  refund_flag    char(1)      NOT NULL DEFAULT '0' COMMENT '是否已退回：0 否 1 是',
  duration_ms    int          DEFAULT NULL COMMENT '耗时（毫秒）',
  total_tokens   int          DEFAULT NULL COMMENT 'token 用量（模型监听器埋点回写）',
  client_ip      varchar(128) DEFAULT NULL COMMENT '调用来源 IP',
  tenant_id      varchar(20)  NOT NULL DEFAULT '000000',
  create_dept    bigint       DEFAULT NULL,
  create_by      bigint       DEFAULT NULL,
  create_time    datetime     DEFAULT NULL COMMENT '调用创建时间（列表排序用）',
  update_by      bigint       DEFAULT NULL,
  update_time    datetime     DEFAULT NULL COMMENT '终态回写时间',
  remark         varchar(500) DEFAULT NULL,
  del_flag       char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  UNIQUE KEY uk_request_no (request_no, tenant_id, del_flag),
  KEY idx_user_time (user_id, create_time),
  KEY idx_agent_time (agent_id, create_time),
  KEY idx_status_time (status, create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户调用记录';
```

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：§4.1 `portal_agent_ext.platform_app_code` 的「平台调用编码（预留，不作调用依据）」升级为 **B 模式（百炼应用）调用依据与必填项**；`portal_agent_ext` 新增 `access_mode`（接入模式 A/B，默认 `0` A）与 `timeout_seconds`（单智能体超时秒数 30–600，默认 120）两列；§4.1 的其余列与 §4.2–§4.6 不变。DDL 增量、旧数据兼容与脚本见 §11。

### 4.7 关键约束与不变式

1. `portal_credit_record.uk_biz(change_type, invocation_id, tenant_id)`：同一调用「扣费 / 退回」各一条（`change_type` 区分），天然幂等；`register_gift`、`daily_gift`、`admin_adjust`、`quota_reset` 的 `invocation_id` 置 `NULL`（MySQL 唯一索引不约束 NULL，允许多条非调用类流水）。
2. `portal_invocation.uk_request_no`：同租户同 `requestNo` 只允许一条有效记录（`del_flag=0`），重复提交直接回读既有记录。
3. `portal_credit_account.points >= 0` 由 `CHECK` + 行锁（`SELECT ... FOR UPDATE`）+ `version` 乐观锁共同保证。
4. `portal_free_quota` 以 `(user_id, agent_id, period, tenant_id)` 唯一：`quota_type=1`（总量）固定 `period='ALL'`，`quota_type=0`（每日）`period='yyyyMMdd'`，惰性重置时把旧周期行视为过期并新建当期行（`05` §7.4）。
5. 写入顺序（`05` §5）：单事务内「扣额度/扣积分 → 写 `portal_credit_record` → 写 `portal_invocation(status=0)`」提交，再发起外部调用，结束后另起事务写结果/退回；外部调用不入事务。

## 5. 基线表扩展（只加列，不改语义）

```sql
-- E1 sys_user：新增门户登录邮箱列 + 唯一索引（06 §5 第 1 条推荐方案：不动基线 email 列语义）
-- 幂等写法：先查 information_schema.COLUMNS，不存在再 ADD COLUMN
ALTER TABLE sys_user
  ADD COLUMN login_email varchar(100) DEFAULT NULL COMMENT '门户登录邮箱（仅门户账号使用，唯一）';
ALTER TABLE sys_user
  ADD UNIQUE KEY uk_login_email (login_email, tenant_id, del_flag);

-- E2 chat_model：仅两列扩展（04 §6.1 / T1 已定）
ALTER TABLE chat_model
  ADD COLUMN status char(1) NOT NULL DEFAULT '0' COMMENT '状态：0 正常 1 停用',
  ADD COLUMN max_output int DEFAULT NULL COMMENT '最大输出（调用上下文上限口径）';
```

| 扩展 | 内容 | 说明 |
|---|---|---|
| E1 `sys_user` | `login_email varchar(100)` + `uk_login_email(login_email, tenant_id, del_flag)` | 门户注册账号唯一键；存量 `email` 空串重复坑不触发（新列 NULL 可重复）；`user_type` 取 `app_user`（门户）/ `sys_user`（后台），不自定义新枚举值；`user_balance` 保持不动 |
| E2 `chat_model` | `status char(1) DEFAULT '0'`、`max_output int` | 模型管理页唯一状态扩展列 + 最大输出 |
| E3 `sys_client` | 新增 1 条门户客户端记录：`client_key='portal'`、`grant_type='password'`、`device_type='pc'`、`active_timeout=43200`、`timeout=604800`、`status='0'` | `client_id` / `client_secret` 在种子脚本中写占位值（非机密，仓库可公开），**上线前按 `09` §7 替换为环境专用值**；与后台 `pc` 客户端令牌隔离 |
| E4 字典 | 13 个 `portal_*` 字典类型 + 字典值（§6） | 走 `sys_dict_type` / `sys_dict_data` |
| E5 参数 | 11 个 `portal.*` 参数（§7） | 走 `sys_config`，内置参数不可删除 |
| E6 `sys_config` 唯一键（v1.1 新增） | `uk_config_key_tenant (config_key, tenant_id)` | 群主 2027-01-02 批准方案 B 的表结构变更。根因是基线 `selectConfigByKey` 用 `selectOne(eq(configKey))` 而 `config_key` 无任何索引 → 同租户同键双行即抛 `TooManyResultsException`，`/home` 与公告读写 500 不自愈。**唯一键必须带 `tenant_id`**：基线种子 `sys.index.skinName` / `sys.user.initPassword` / `sys.account.registerUser` 在 `tenant_id='000000'` 与 `'154726'` 各一行，单列唯一在建索引时即 `duplicate entry` 失败并破坏 §1 多租户语义。落地脚本 `V1.0.6__sys_config_key_unique.sql`（先整行备份 `sys_config_dupbak_v106` → 按「同 `(config_key,tenant_id)` 保留最小 `config_id`」去重 → 幂等加索引；空键重复时不建索引并告警），回滚 `R1.0.6__sys_config_key_unique_rollback.sql`。收紧效果：后台「参数管理」同租户新增同名键返回唯一键冲突属预期行为，需 QA 一条回归用例；门户「缺行不兜底建行」的代码层规避继续保留，两层防护并存。详见 `docs/06` §5 第 8 条与该目录 README |
| E6 菜单 | 后台 5 分组 20 页菜单 + 按钮权限标识（`03-api-admin.md` §2） | 走 `sys_menu` / `sys_role_menu`，按 3 类角色授权（`02` §5 权限矩阵） |
| 不改 | `agent_info`（无 `del_flag`、`tenant_id` 为 `bigint`）、`sys_user.user_balance`、`chat_provider`、`mcp_tool_info` | 见 `06` §5 |

## 6. 字典定义（`sys_dict_type` / `sys_dict_data`）

| 字典类型 | 字典值（`dict_label` / `dict_value`） |
|---|---|
| `portal_output_format` | Markdown / `0`；HTML / `1` |
| `portal_field_type` | 单行文本 / `text`；多行文本 / `textarea`；数字 / `number`；下拉选择 / `select` |
| `portal_quota_type` | 每日额度 / `0`；总量额度 / `1`；不限 / `2` |
| `portal_nav_category_code` | 市场洞察 / `market`；选品与商品 / `product`；营销与内容 / `marketing`；客户开发 / `sales`；跨境物流 / `logistics`；合规与关务 / `compliance`；店铺运营 / `store`；财务与核算 / `finance`（按 `catalog.js` 8 分类，对应 8 套配色） |
| `portal_tool_stage` | 16 项（`catalog.js` 实测）：市场与国别 / 选品与竞对 / 海外获客 / 客户背调 / 营销与内容 / 询盘与销售 / 采购与供应 / 报价与样品 / 店铺与独立站 / 广告与增长 / 合同与合规 / 订单与单证 / 物流与海外仓 / 收付与利润 / 售后与复购 / 团队与经营（`dict_value` 取按序编码 `S01`–`S16`，`dict_label` 为中文名） |
| `portal_tool_form` | AI 助手 / `ai_assistant`；计算 / `calculator`；模板 / `template`；数据连接 / `data_connector`；导航 / `navigation` |
| `portal_tool_priority` | P0 首发 / `P0`；P1 扩展 / `P1`；P2 接入 / `P2` |
| `portal_news_channel_code` | 资讯 / `news`；政策 / `policy`；全球市场 / `global` |
| `portal_news_region` | 全球 / `global`；东南亚 / `sea`；中东 / `me`；欧洲 / `eu`；北美 / `na`；拉美 / `latam`；中亚 / `ca`；非洲 / `africa` |
| `portal_news_industry` | 跨境电商 / `cross_border`；物流仓储 / `logistics`；支付结算 / `payment`；合规关务 / `compliance`；供应链 / `supply_chain` |
| `portal_course_level` | 入门 / `basic`；进阶 / `intermediate`；实战 / `advanced` |
| `portal_credit_change_type` | 注册赠送 / `register_gift`；每日登录赠送 / `daily_gift`；调用消耗 / `invoke`；失败退回 / `refund`；后台调整 / `admin_adjust`；额度重置 / `quota_reset` |
| `portal_invocation_status` | 调用中 / `0`；成功 / `1`；失败 / `2`；超时已退 / `3` |

> 模型类别、启用状态沿用基线既有字典；`portal_tool_stage` 的 16 项中文名与 `catalog.js` 逐项一致（实测清单如上），若种子实现选择 `dict_value` 用中文名，只需本表与种子同时保持一致，二选一在 `WP-01` 定稿时回写本表。

## 7. 系统参数（`sys_config`，11 个）

| 键 | 含义 | 建议初值 | 依据 |
|---|---|---|---|
| `portal.register.gift.enabled` | 注册赠送积分开关 | `true` | `01` §4.2 / `06` §7 |
| `portal.register.gift.points` | 注册赠送积分 | `100` | `01` §4.2「演示种子为注册赠 100 积分」 |
| `portal.daily.gift.enabled` | 每日登录赠送开关 | `false`（一期默认关闭，可后台配置） | `01` §4.2 |
| `portal.daily.gift.points` | 每日登录赠送积分 | `10`（开关关闭时不生效，值待运营确认） | `06` §7 |
| `portal.announcement.enabled` | 首页公告胶囊开关 | `true` | `02` §4.1 / `06` §7 |
| `portal.announcement.text` | 公告文案（≤120 字，单行胶囊） | 沿用原型种子文案 | `02` §4.1 / `06` §7 |
| `portal.invoke.timeout` | 单次调用超时（秒） | `120` | `05` §10 / `06` §7 |
| `portal.invoke.maxInputLength` | 单字段最大长度 | `4000` | `05` §6 / `06` §7 |
| `portal.invoke.maxResultLength` | 结果正文入库上限 | `200000` | `05` §14 T9 / `06` §7 |
| `portal.rate.user.perMinute` | 单用户调用限流（次/分钟） | `20` | `05` §10 / `06` §7 |
| `portal.rate.global.perMinute` | 全局调用限流（次/分钟） | `100` | `05` §10 / `06` §7 |

新增参数键须走 `WP-15` 变更记录；内置参数在「参数设置」页不提供删除入口。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：§7 的 11 个参数全部保留（`portal.invoke.timeout` 语义补充为「全局缺省/回退超时」）；v1.1 新增 6 个参数（媒体类型/大小上限、外链白名单域名、百炼应用调用地址前缀），清单与默认值见 §11.4，写入 `V1.0.10__portal_media_dict_config.sql`。

## 8. 初始化顺序与幂等（`docs/06` §8）

| 序 | 脚本（建议名） | 内容 | 幂等要求 |
|---|---|---|---|
| 1 | 基线 `code/ruoyi-ai/docs/script/sql/ruoyi-ai.sql` | 85 张基线表与基线种子（主库段实测：62 张业务/系统/追踪表 + 23 张 `sj_*` 调度表；`snail_job` 独立库段 23 张不计入） | 基线自带；以实际导入为准（114 实测 `waimao789` 85 张，一致） |
| 2 | `V1.0.0__portal_schema.sql` | §3 + §4 共 13 张 `portal_*` 表 | `CREATE TABLE IF NOT EXISTS` |
| 3 | `V1.0.1__baseline_ext.sql` | §5 E1 `sys_user.login_email` + UK、E2 `chat_model.status`/`max_output`、E3 门户 `sys_client` 行 | 先查 `information_schema` 再 DDL；`INSERT ... ON DUPLICATE KEY UPDATE` |
| 4 | `V1.0.2__portal_dict_config.sql` | §6 字典 13 类型 + §7 参数 11 键 | `INSERT ... ON DUPLICATE KEY UPDATE` |
| 5 | `V1.0.3__portal_seed_content.sql` | 内容种子（数量见 §9） | `ON DUPLICATE KEY UPDATE`（按业务唯一键：`category_code` / `item_code` / `slug` / `channel_code` / 标题+日期） |
| 6 | `V1.0.4__portal_menu_perm.sql` | 后台 5 分组 20 页菜单与按钮权限 + 3 类角色授权 | 先按 `path`/`perms` 查重再插入 |
| 7 | `V1.0.5__portal_seed_demo.sql` | 演示账号（1 门户用户 + 4 后台账号，口令占位不入文档）、账户 90 积分、4 条调用记录、7 条登录日志、5 条审计日志 | `ON DUPLICATE KEY UPDATE`；口令用 BCrypt 占位串，不写明文 |

变更纪律：只加列 / 加索引，不删列、不改名、不缩短字段；新列可空或有默认值，保证旧 jar 可回退（`05` §11、`06` §8 第 4–5 条）。
回滚：`V1.0.x` 脚本配套 `R1.0.x__rollback.sql`（仅用于脚本首次上线失败时反向清理新建表；基线扩展列保留，不执行 DROP）。

## 9. 种子数量口径（对齐 `docs/03` §5.2 末条 / `05` §12）

| 对象 | 数量 | 来源 |
|---|---|---|
| 导航分类 `portal_nav_category` | 8（全部启用） | `catalog.js` `CATEGORIES` |
| 资源导航站点 `portal_nav_site` | 44（全部上架） | `catalog.js` `NAVS` |
| 智能体 `agent_info` + `portal_agent_ext` + 字段 `portal_agent_field` | 26（24 在线 / 1 草稿 / 1 下架，由 `portal_agent_ext.publish_status` 区分：`0/1/2`；`agent_info.status` 全部 `0 正常`）；种子与会话口径见 `03-api-admin.md` §5 | `catalog.js` `ITEMS` |
| 资讯频道 `portal_news_channel` | 3（`news` / `policy` / `global`） | `06` §3.3 |
| 资讯文章 `portal_news_article` | 12（已发布） | `catalog.js` `CONTENTS` |
| 公开课程 `portal_course` + 大纲 `portal_course_outline` | 6 门（大纲逐章） | `catalog.js` `COURSES` |
| 工具箱 `portal_toolbox_item` | 128（16 环节 × 5 形态，优先级 P0/P1/P2） | `catalog.js` `TOOLBOX`，实测 128 条、16 环节、5 形态 |
| 供应商 `chat_provider` | 3（一期仅百炼 `qianwen` 启用） | 基线种子 |
| 模型 `chat_model` | 8 + 新增百炼对话模型 | `03` §5.2；`05` §1 |
| MCP 工具 `mcp_tool_info` | 4 | 基线种子 |
| 演示账号 | 5（1 门户用户 90 积分 + 4 后台账号） | `03` §5.2；`01` §6.6 第 2 条 |
| 调用记录 `portal_invocation` | 4 条演示 | `03` §5.2 |
| 字典 / 参数 | 7 字典类型（字典数据见 §6）+ §7 的 11 个参数 | `03` §5.2；`06` §7 |

> 口径说明：`docs/03` §5.2 末条的「7 字典类型 + 8 系统参数」指基线种子演示数据的重置数量（`sys_dict_type` / `sys_config` 基线演示行）；§6 的 13 个 `portal_*` 字典类型与 §7 的 11 个 `portal.*` 参数为 `docs/06` §7 额外新增，两者并存。重置演示数据（`03-api-admin.md` §9）只恢复 `03` §5.2 口径的计数，不删除新增字典/参数。
> 免费额度口径：`portal_agent_ext.quota_type` 为 `0`（每日）时 `period='yyyyMMdd'` 读取时惰性重置；为 `1`（总量）时 `period='ALL'`；为 `2`（不限）时不计额度上限、不因额度拦截（`portal_free_quota` 仅记录次数用于统计，`remaining` 视为无限）。`remaining = GREATEST(total_count - used_count, 0)`；消耗 `used_count+1`，退回 `used_count-1` 且 `refund_count+1`。
> 字符型标记字段（`official` / `hot` / `top_flag` / `home_flag`）在 API 层出参统一转 `boolean`；状态类枚举（`status` / `publish_status` / `output_format` / `quota_type`）保持字符串码值原样输出（见 `02-api-portal.md` §1.1）。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：§9 的种子数量为 v1.0 基线口径；v1.1 新增种子增量（课程课时 `portal_course_lesson`、资讯媒体封面/图文/视频引用）通过 `V1.0.11__portal_seed_media.sql` 幂等追加，**不改变 §9 的 26 个智能体 / 12 条资讯 / 6 门课程等计数口径**（26 个种子智能体保持 A 模式不变；「客户背调」B 模式示例由验收期后台配置，不新增种子行）。详见 §11.5。

## 10. Redis 键（摘要，权威定义在 `docs/06` §6）

门户新增 Redis 键（`docs/06` §6，键名模式共 15 个：`portal:home:aggregate`、`portal:nav:tree`、`portal:news:list:{channel}:{page}`、`portal:news:detail:{id}`、`portal:course:list`、`portal:course:detail:{id}`、`portal:toolbox:list:{stage}:{form}`、`portal:agent:list:{category}`、`portal:agent:detail:{id}`、`portal:recommend:user:{userId}`、`portal:search:kw:{hash}`、`portal:quota:user:{userId}:agent:{agentId}:{period}`、`portal:lock:credit:{userId}`、`portal:idem:req:{requestNo}`、`portal:counter:visit:site:{siteId}`）的 TTL 与失效时机以 `06` §6 表格为准，契约不改写；写操作后主动失效顺序：分类/站点写 → 删 `portal:nav:tree` + `portal:home:aggregate`；文章发布/下架 → 删对应频道列表 + `portal:news:detail:{id}` + `portal:home:aggregate`；课程上/下架 → 删 `portal:course:list` + `portal:course:detail:{id}`；智能体上/下架 → 删 `portal:agent:list:*` + `portal:agent:detail:{id}` + `portal:home:aggregate`。

> **v1.1 旁注（V3.152 口径以 v1.1 为准）**：v1.1 新增缓存 `portal:media:policy`（媒体策略白名单，TTL 300s）；课时写操作、课程封面/资讯封面与正文媒体保存后需额外失效 `portal:course:detail:{id}` / `portal:news:detail:{id}` / `portal:course:list` / `portal:home:aggregate`（见 §11.6）。

## 11. v1.1 增量（RO-C01，2027-01-02；RO-20270102-01/02/03 冻结口径）

> 本节为**追加式增量**：§1–§10 的 v1.0 条款逐项保留不改写；被替代条目已在对应位置旁注「V3.152 口径以 v1.1 为准」。
> 依据：`docs/prd/需求优化/RO-20270102-01-v1.0.md`、`RO-20270102-02-v1.0.md`、`RO-20270102-03-v1.0.md`、`docs/05` §4/§6/§7（V3.152 回写）、`docs/prd/00-需求基线.md` §7.2；台账 `docs/07` §7 V3.151–V3.153。
> 安全约定：本节只出现**配置键名、环境变量名与占位符**，不出现任何 OSS AccessKey/Secret、百炼 API Key 真实值。

### 11.1 增量总览（表 / 字典 / 参数 / 脚本）

| 类别 | 增量 | 脚本（`code/ruoyi-ai/docs/script/sql/portal/`，V1.0.x 递增） |
|---|---|---|
| 基线 OSS 配置 | `sys_oss_config` 默认行与访问策略（DML，幂等；无新表、无新列） | `V1.0.7__portal_oss_config.sql` |
| 内容域表 | 新建第 14 张 `portal_*` 表 `portal_course_lesson`；`portal_course.cover`、`portal_news_article.cover` 扩宽为 `varchar(500)` 并更新注释 | `V1.0.8__portal_media_schema.sql`（回滚 `R1.0.8__portal_media_schema_rollback.sql`） |
| 智能体域列 | `portal_agent_ext` 加 `access_mode`、`timeout_seconds`；`platform_app_code` 注释更新（预留 → B 模式调用依据） | `V1.0.9__portal_agent_mode_b.sql`（回滚 `R1.0.9__portal_agent_mode_b_rollback.sql`） |
| 字典 / 参数 | 新增 2 个字典类型（`portal_lesson_type`、`portal_agent_access_mode`）+ 6 个 `portal.*` 参数 | `V1.0.10__portal_media_dict_config.sql` |
| 种子增量 | 课程课时种子（≥1 文档课时课程 + ≥1 视频课时课程）、资讯媒体种子（≥2 条带图/带视频引用） | `V1.0.11__portal_seed_media.sql` |

> 执行顺序：`V1.0.0`–`V1.0.6`（v1.0/v1.1 既有，见 §8）→ `V1.0.7` → `V1.0.8` → `V1.0.9` → `V1.0.10` → `V1.0.11`。全部脚本保持幂等（`information_schema` 判存、`INSERT ... ON DUPLICATE KEY UPDATE`、`UPDATE ... WHERE`）；`V1.0.3`/`V1.0.4`/`V1.0.5` 不改写，增量内容一律走新脚本。

### 11.2 内容域 DDL 增量（`V1.0.8__portal_media_schema.sql`）

```sql
-- 11.2.1 新建课程课时表（第 14 张 portal_* 表；一门课程 N 个有序课时）
CREATE TABLE IF NOT EXISTS portal_course_lesson (
  id               bigint       NOT NULL AUTO_INCREMENT COMMENT '主键',
  course_id        bigint       NOT NULL COMMENT '课程ID → portal_course.id',
  lesson_title     varchar(200) NOT NULL COMMENT '课时标题',
  content_type     char(1)      NOT NULL DEFAULT '0' COMMENT '内容形态：0 文档 1 视频，字典 portal_lesson_type',
  content_md       longtext     COMMENT '文档正文（Markdown，content_type=0 时必填；白名单渲染，05 §6）',
  video_url        varchar(500) DEFAULT NULL COMMENT '视频可访问地址（content_type=1 时必填；仅 OSS 上传 mp4/webm 的 https URL）',
  video_oss_id     bigint       DEFAULT NULL COMMENT '视频文件 sys_oss.oss_id（可空，仅追溯引用，不建外键）',
  cover            varchar(500) DEFAULT NULL COMMENT '课时封面图片 URL（可空；OSS 上传）',
  duration_seconds int          DEFAULT NULL COMMENT '视频时长（秒，可空，>0）',
  sort_order       int          NOT NULL DEFAULT 0 COMMENT '排序（升序）',
  tenant_id        varchar(20)  NOT NULL DEFAULT '000000' COMMENT '租户编号',
  create_dept      bigint       DEFAULT NULL COMMENT '创建部门',
  create_by        bigint       DEFAULT NULL COMMENT '创建者',
  create_time      datetime     DEFAULT NULL COMMENT '创建时间',
  update_by        bigint       DEFAULT NULL COMMENT '更新者',
  update_time      datetime     DEFAULT NULL COMMENT '更新时间',
  remark           varchar(500) DEFAULT NULL COMMENT '备注',
  del_flag         char(1)      NOT NULL DEFAULT '0' COMMENT '删除标志：0 存在 2 删除',
  PRIMARY KEY (id),
  KEY idx_course_sort (course_id, sort_order),
  KEY idx_course_del (course_id, del_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 ROW_FORMAT=DYNAMIC COMMENT='门户课程课时';

-- 11.2.2 封面列语义升级为 OSS 图片 URL：varchar(255) → varchar(500)（只扩宽、不缩短；幂等：先查 information_schema.COLUMNS）
ALTER TABLE portal_course
  MODIFY COLUMN cover varchar(500) DEFAULT NULL COMMENT '封面图片 URL（OSS 上传，可空；为空或非 https URL 时前台回退原图标样式）';
ALTER TABLE portal_news_article
  MODIFY COLUMN cover varchar(500) DEFAULT NULL COMMENT '封面图片 URL（OSS 上传，可空；旧种子图标标识兼容保留，前台非 https 值时回退占位）';
```

| 项 | 口径 |
|---|---|
| `portal_course_outline` | **保留不改**（章节大纲，`outline[]` 兼容展示）；课时为新增能力，与大纲并存 |
| `lesson_count` 关系 | v1.1 起 `portal_course.lesson_count` 语义 = 有效课时数，由服务端在课时写操作成功后自动回写 `= COUNT(portal_course_lesson WHERE course_id=? AND del_flag='0')`；课程**从未创建过课时**（含历史无课时课程与旧种子）时保留原 `lesson_count` 提交值；一旦创建过课时，删除全部课时后回写 `0`。课程保存入参 `lessonCount` 在该课程已有课时行时被忽略（后端以自动回写为准）。**v1.1 补充（DEF-RO-COURSE-01，V3.175 裁定）**：该列是**库侧冗余值**，前台卡片/详情与后台列表/详情的 `lessonCount` 出参一律按 `COUNT(portal_course_lesson WHERE course_id=? AND del_flag='0')` 实时派生，不直读本列（详见 `03-api-admin.md` §13.4、`02-api-portal.md` §9.2） |
| 旧数据兼容 | 存量 6 门课程 `cover` 旧值为图标标识文本（非 https）→ 原样保留、接口原样返回，前台按「非 `https://` 开头」回退原图标样式，不报错；存量资讯 `cover` 同理走占位；已有课程无课时行 → 公开详情 `lessons=[]`，前台仅展示 `outline`（与 v1.0 行为一致） |
| 删除口径 | 逻辑删除 `del_flag='2'`；删除课程时同事务逻辑删除其下全部课时；**不物理删除 OSS 对象与 `sys_oss` 行**（见 §11.7 清理策略） |
| 索引说明 | `idx_course_sort(course_id, sort_order)` 支撑前台/后台按序读取；`idx_course_del(course_id, del_flag)` 支撑有效课时计数回写；不建唯一键（同课程同名课时允许） |

### 11.3 智能体域 DDL 增量（`V1.0.9__portal_agent_mode_b.sql`）

```sql
-- 11.3.1 portal_agent_ext 加 2 列（幂等：先查 information_schema.COLUMNS 再 ADD COLUMN）
ALTER TABLE portal_agent_ext
  ADD COLUMN access_mode char(1) NOT NULL DEFAULT '0' COMMENT '接入模式：0 基线编排(A，默认) 1 百炼应用(B)，字典 portal_agent_access_mode' AFTER platform_app_code,
  ADD COLUMN timeout_seconds int NOT NULL DEFAULT 120 COMMENT '单智能体超时秒数（30–600，默认 120；超时转超时已退并退回）' AFTER access_mode;

-- 11.3.2 platform_app_code 注释更新（列类型与可空性不变；预留 → B 模式调用依据）
ALTER TABLE portal_agent_ext
  MODIFY COLUMN platform_app_code varchar(100) DEFAULT NULL COMMENT '平台应用编码：B 模式必填=百炼应用 App ID；A 模式可空';
```

| 项 | 口径 |
|---|---|
| 旧数据兼容 | 全部存量行（26 个种子智能体）自动取 `access_mode='0'`（A 模式）、`timeout_seconds=120`，行为与 v1.0 完全一致；`platform_app_code` 存量值为空不影响 A 模式 |
| 取值约束 | `access_mode ∈ {'0','1'}`（`0` A 基线编排 / `1` B 百炼应用）；`timeout_seconds` 整数 `30–600`（越界保存拒绝，见 `03-api-admin.md` §13.6）；默认值来源 = `portal.invoke.timeout`（120），契约常量 `AGENT_TIMEOUT_MIN_SECONDS=30` / `AGENT_TIMEOUT_MAX_SECONDS=600` / `AGENT_TIMEOUT_DEFAULT_SECONDS=120` |
| 生效口径 | 单次调用有效超时 = `portal_agent_ext.timeout_seconds`（合法 30–600 时）；该列为 NULL 或越界（脏数据）时回退 `portal.invoke.timeout`。`portal.invoke.timeout` 保留为全局缺省与回退值；补偿扫描、幂等锁 TTL 均按「有效超时」计算（`02-api-portal.md` §9.5） |
| 不新增列 | 供应商归属沿用既有 `agent_info.model_id → chat_model.provider_code` + 保存入参 `providerCode`（可选/B 必填）校验；B 模式不新增第三方平台表；500 次真调台账为验收动作，不改表 |

### 11.4 字典与参数增量（`V1.0.10__portal_media_dict_config.sql`）

**新增字典类型（13 → 15 个 `portal_*` 字典）**

| 字典类型 | 字典值（`dict_label` / `dict_value`） |
|---|---|
| `portal_lesson_type` | 文档 / `0`；视频 / `1` |
| `portal_agent_access_mode` | 基线编排（A） / `0`；百炼应用（B） / `1` |

**新增系统参数（11 → 17 个 `portal.*` 参数）**

| 键 | 含义 | 建议初值 | 依据 |
|---|---|---|---|
| `portal.media.image.maxSizeMb` | 图片上传大小上限（MB） | `5` | RO-01/02 C13（可调） |
| `portal.media.video.maxSizeMb` | 视频上传大小上限（MB） | `200` | RO-01/02 C13（可调） |
| `portal.media.image.extensions` | 允许图片扩展名（逗号分隔，小写，不含点） | `jpg,jpeg,png,webp,gif` | RO-01/02 C13 |
| `portal.media.video.extensions` | 允许视频扩展名（逗号分隔，小写，不含点） | `mp4,webm` | RO-01/02 B5/C10 |
| `portal.media.allowedDomains` | 正文/文档图片允许的 https 外链域名白名单（逗号分隔 host，不含 scheme；空 = 仅本站 OSS 域名） | 空串 `` | `docs/05` §6（V3.152）；RO-02 C11 |
| `portal.bailian.app.endpoint` | 百炼应用调用地址前缀（拼接 `/{platformAppCode}/completion`） | `https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/api/v1/apps` | RO-03 §2.2 / §5 E（公开非密钥） |

> 契约常量（不入 `sys_config`）：图片/视频形态判定（按上传文件扩展名命中图片/视频列表）、单智能体超时时长上下限 `30/600`；`portal.invoke.timeout`（120）保留为默认/回退超时（§11.3）。新增参数由 `V1.0.10` 幂等写入 `sys_config`，内置不可删；`portal.bailian.app.endpoint` 与 `portal.media.*` 在「参数设置」页维护，保存后刷新缓存即时生效。
> 媒体域名口径：「本站 OSS 域名」= 默认 `sys_oss_config` 行的可访问 host（`domain` 非空取 `domain`，否则取 `endpoint` 去协议/端口部分）；**视频**仅允许本站 OSS 域名；**图片**允许本站 OSS 域名 + `portal.media.allowedDomains` 白名单。白名单/限额汇总对前台由 `GET /portal/public/media/policy` 暴露（`02-api-portal.md` §9.4）。

### 11.5 种子增量（`V1.0.11__portal_seed_media.sql`，幂等）

| 对象 | 增量口径 |
|---|---|
| 课程课时 `portal_course_lesson` | 至少 2 门课程补齐课时：① ≥1 门**文档课时**课程（`content_type='0'`，Markdown 正文文字内容，可含图片）；② ≥1 门**视频课时**课程（`content_type='1'`，`video_url` 为测试桶素材 `12_发起询价与跟进报价操作教程（英语）.mp4` 上传后的 OSS 可访问 URL，`duration_seconds` 按实际时长）。有课时的课程回写 `lesson_count = 有效课时数`；其余课程保持原 `lesson_count` 与 `outline`。幂等键：`(course_id, lesson_title, del_flag='0')` 已存在则跳过 |
| 资讯媒体 `portal_news_article` | ≥2 条改造为带媒体示例：① 1 条图文资讯（`cover` = OSS 图片 URL 且正文含图片 `![…](https://<oss-host>/…)` 或 `<img src="https://<oss-host>/…">`）；② 1 条含视频资讯（正文含 `<video controls playsinline preload="metadata" src="https://<oss-host>/….mp4">`，无 `autoplay`）；其余 10 条保持文字（旧 `cover` 图标标识兼容） |
| 智能体 | **不新增种子行**：26 个种子智能体保持 `access_mode='0'`（A）；B 模式示例「客户背调」（appid `2f443439df1c4c4ca07d2ae322b13a2a`、单字段 `fieldKey=prompt` 标签「公司名称」必填）由验收期后台配置创建，`agents=26` 计数不变 |
| 媒体对象与 URL | 种子 SQL **不写死环境 URL、不含任何凭据**：种子引用的 OSS 对象在联调期上传至测试桶并写入 `sys_oss` 后，取其 `url` 写回 `V1.0.11`（或等价幂等更新）作为种子常量；`sys_oss` 行与 OSS 对象随环境预置并长期保留（演示重置不删除） |
| 演示重置 | `POST /portal/admin/demo/reset` 语义增量：重建课程/资讯种子时同时恢复上述课时与媒体引用为种子常量；**保留全部 `sys_oss` 行与 OSS 对象、不删任何 OSS 文件**；出参计数结构不变（仍为 v1.0 的 20 个计数键） |

### 11.6 缓存失效增量（补充 §10）

| 写操作 | 主动失效键 |
|---|---|
| 课时新增/编辑/删除/排序（及课程保存引起 `lesson_count` 变化） | 删 `portal:course:detail:{courseId}` + `portal:course:list` + `portal:home:aggregate` |
| 课程新增/编辑/上下架/删除（含 `cover` 变更） | 沿用 §10（`portal:course:list` + `portal:course:detail:{id}`；另删 `portal:home:aggregate`） |
| 资讯新增/编辑/发布/下架/删除（含 `cover` 与正文媒体变更） | 沿用 §10（频道列表 + `portal:news:detail:{id}` + `portal:home:aggregate`） |
| 媒体策略参数（`portal.media.*`）或 OSS 默认配置变更 | 删 `portal:media:policy`（TTL 300s 兜底） |
| 智能体保存（含 `access_mode`/`timeout_seconds`/`platform_app_code` 变更） | 删 `portal:agent:list:*` + `portal:agent:detail:{id}` + `portal:home:aggregate`（沿用 §10） |

### 11.7 OSS 配置接入、注入与媒体访问/清理口径（零密钥）

| 项 | 口径 |
|---|---|
| 复用基线 | `ruoyi-common-oss`（`OssFactory` / `OssClient` / `OssProperties` / `AccessPolicyType`）+ 基线表 `sys_oss`、`sys_oss_config` + 基线后台「OSS 配置」接口 `/resource/oss/config/**`（`system:ossConfig:*`）与文件管理 `/resource/oss/**`（`system:oss:*`）；**不新建 OSS 表**。门户媒体上传底层调用 `ISysOssService.upload(file)`（写 `sys_oss` 行，返回 `SysOssVo`），再包一层门户校验与出参（`03-api-admin.md` §13.2） |
| 默认配置行 | `V1.0.7` 幂等将 `sys_oss_config` 中 `config_key='aliyun'`（内置 id=3）设为**默认**（`status='0'`，其余行 `status='1'`）、`access_policy='1'`（public）、`is_https='Y'`、`prefix='portal'`；`endpoint`/`bucket_name`/`region`/`domain` 按环境由注入或后台填写；`access_key`/`secret_key` **保持占位或空，由运行时注入**（脚本不写真实值） |
| 配置键名（`sys_oss_config` 列） | `config_key`（`aliyun`）、`endpoint`、`domain`（自定义域名，空则用 endpoint 生成 URL）、`prefix`（对象键前缀 `portal`）、`bucket_name`、`region`（可空）、`is_https`（`Y`/`N`）、`access_policy`、`status`（`0` 默认 / `1` 否）、`access_key`、`secret_key` |
| `enablePublicAccess` 语义 | 测试桶密钥文件字段 `enablePublicAccess=true` ↔ 基线 `access_policy='1'`（`AccessPolicyType.PUBLIC`：桶/对象 `PUBLIC_READ_WRITE`，对象可匿名公开读）；`false` ↔ `'0'`（`PRIVATE`，需私有读/签名）；`'2'`（`CUSTOM`：桶 `PUBLIC_READ`、对象 `PUBLIC_READ`）。一期媒体访问口径要求**公开可读 URL**，故本地/测试/联调环境固定 `access_policy='1'`；对象 URL 形态 = `https://{bucket}.{endpoint-host}/{prefix}/{yyyy/MM/dd}/{uuid}.{ext}`（配 `domain` 时以自定义域名为前缀） |
| 注入方式（只写键名/变量名，不写值） | ① **本地/测试（`local`/`dev` profile）**：环境变量 `PORTAL_OSS_ACCESS_KEY`、`PORTAL_OSS_SECRET_KEY`、`PORTAL_OSS_ENDPOINT`、`PORTAL_OSS_BUCKET`、`PORTAL_OSS_REGION`、`PORTAL_OSS_PREFIX`、`PORTAL_OSS_DOMAIN`、`PORTAL_OSS_IS_HTTPS`、`PORTAL_OSS_ACCESS_POLICY`；`application-local.yml` 与本地 `.env` **不入库**（`.gitignore` + `.git/info/exclude`），仅引用 `${PORTAL_OSS_*:}` 占位；启动初始化器在 `aliyun` 行凭据为空/占位时写入，或由本地未跟踪密钥文件（`waimao789\aliyun-oss配置\链接密钥.txt`）读取注入。② **联调/生产**：管理员在后台「OSS 配置」页（`/resource/oss/config`）录入并设为默认。③ 百炼 Key（B 模式）复用现有百炼对话模型 `chat_model.api_key`（运行时解密读取）；缺失时可回退环境变量 `PORTAL_BAILIAN_API_KEY`（仅注入，不入库/不进仓库） |
| 凭据红线 | 任何文档、仓库文件、种子 SQL、接口出参、日志、`@Log` 参数、调用记录与结果快照不得出现 OSS AK/SK、百炼 API Key 真实值；`@Log` 对含 `accessKey`/`secretKey`/`apiKey` 的参数 `excludeParamNames`；门户新接口（`/portal/admin/media/**`、`/portal/public/**`、`/portal/tool/**`、`/portal/admin/agent/**` 等）出参一律不含凭据。基线 `/resource/oss/config` 出参实测会回显 `SysOssConfigVo.accessKey`/`secretKey`（基线既有行为）→ 建议在门面补丁将 `secretKey` 掩码/置空、`accessKey` 部分掩码（保存时遇掩码/空保留原值），登记 `03-api-admin.md` §13.8 最小扩展 |
| 媒体访问口径 | 媒体 URL 公开可读（`https`）；前台渲染仅允许 `https://` 且 host ∈ {本站 OSS 域名} ∪ `portal.media.allowedDomains`（图片）；视频仅本站 OSS 域名；拦截 `javascript:`/`data:`/`vbscript:`/`http:` 等非法来源（`docs/05` §6 媒体行；`02-api-portal.md` §9.3） |
| 删除 / 清理策略 | 后台删除课时/文章、替换封面、删除课程/资讯仅解除或置空数据库引用（逻辑删除 `del_flag='2'`），**不物理删除 OSS 对象、不删 `sys_oss` 行**；确需清理时仅由系统管理员在基线「OSS 管理」（`DELETE /resource/oss/{ossIds}`，`system:oss:remove`）手工执行；`POST /portal/admin/demo/reset` 保留全部 OSS 文件与 `sys_oss` 行，仅把引用重置为种子态 |

### 11.8 对 RO v1.0 的映射（本文件相关，全量映射见 `CHANGELOG-v1.1.md`）

| RO 条目 | 本文件落点 |
|---|---|
| RO-20270102-01 §2.1/§2.3/§2.4（课时模型、封面 OSS、种子、重置保留） | §11.2（`portal_course_lesson`、`cover` 扩宽、`lesson_count` 回写）、§11.5、§11.7 |
| RO-20270102-01 §4.1–4.7（验收：课时 CRUD/上传校验/渲染/封面/失败态/重置） | §11.2–§11.5、§11.7（接口见 `03` §13.2/§13.4、`02` §9.2） |
| RO-20270102-02 §2.1–§2.5（封面/正文图片/正文视频/种子/重置） | §11.2（`cover varchar(500)`）、§11.4（媒体参数/白名单）、§11.5、§11.7 |
| RO-20270102-02 §4.1–4.7（验收：封面 URL、img/video 渲染、白名单、限额、审计） | §11.2、§11.4、§11.5（接口与校验见 `03` §13.5、`02` §9.3/§9.4） |
| RO-20270102-03 §2.1/§2.3（接入模式、B 应用编码、超时 30–600 默认 120、真调台账不改表） | §11.3（`access_mode`、`timeout_seconds`、`platform_app_code` 注释）、§11.4（`portal.bailian.app.endpoint`） |
| RO-20270102-03 §4.1/§4.4/§4.5/§4.6/§4.8（验收：模式保存校验/超时生效/幂等/安全） | §11.3、§11.6（接口与调用见 `03` §13.6、`02` §9.5） |
| RO-20270102-03 §2.2 | 字段仍由 `portal_agent_field` 承载（`fieldKey` 与百炼入参同名），DDL 无增量；见 `02` §9.5 |
