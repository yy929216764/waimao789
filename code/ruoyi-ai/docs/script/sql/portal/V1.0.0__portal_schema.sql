-- V1.0.0__portal_schema.sql
-- 门户模块 13 张新建表（内容域 7 张 + AI 工具与计费域 6 张），DDL 逐字对齐 docs/contracts/01-db-schema.md §3 / §4
-- 幂等：全部 CREATE TABLE IF NOT EXISTS；回滚见 R1.0.0__rollback.sql

-- ----------------------------------------------------------------------------
-- 内容域（7 张）
-- ----------------------------------------------------------------------------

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

-- ----------------------------------------------------------------------------
-- AI 工具与计费域（6 张）
-- ----------------------------------------------------------------------------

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
