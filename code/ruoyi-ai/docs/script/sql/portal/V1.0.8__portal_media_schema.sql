-- V1.0.8__portal_media_schema.sql
-- 内容域媒体 DDL 增量（01-db-schema §11.2 / 03-api-admin §13.9）
-- 幂等：CREATE TABLE IF NOT EXISTS；封面列扩宽先查 information_schema.COLUMNS 再 PREPARE/EXECUTE，已达标则 SELECT 1 跳过。
-- 依赖：V1.0.0（portal_course / portal_news_article 已建）。

-- ----- 11.2.1 新建第 14 张 portal_* 表：portal_course_lesson（逐字对齐契约 §11.2.1）-----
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

-- ----- 11.2.2 portal_course.cover：varchar(255) → varchar(500)（只扩宽、不缩短；注释同步更新）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_course MODIFY COLUMN cover varchar(500) DEFAULT NULL COMMENT \'封面图片 URL（OSS 上传，可空；为空或非 https URL 时前台回退原图标样式）\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_course' AND COLUMN_NAME = 'cover'
    AND (CHARACTER_MAXIMUM_LENGTH < 500 OR NOT (COLUMN_COMMENT <=> '封面图片 URL（OSS 上传，可空；为空或非 https URL 时前台回退原图标样式）')));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 11.2.3 portal_news_article.cover：varchar(255) → varchar(500)（只扩宽、不缩短；注释同步更新）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_news_article MODIFY COLUMN cover varchar(500) DEFAULT NULL COMMENT \'封面图片 URL（OSS 上传，可空；旧种子图标标识兼容保留，前台非 https 值时回退占位）\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_news_article' AND COLUMN_NAME = 'cover'
    AND (CHARACTER_MAXIMUM_LENGTH < 500 OR NOT (COLUMN_COMMENT <=> '封面图片 URL（OSS 上传，可空；旧种子图标标识兼容保留，前台非 https 值时回退占位）')));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 执行后校验（只读，输出到执行日志留档）-----
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND ((TABLE_NAME = 'portal_course' AND COLUMN_NAME = 'cover')
    OR (TABLE_NAME = 'portal_news_article' AND COLUMN_NAME = 'cover'))
ORDER BY TABLE_NAME;

SELECT COUNT(*) AS portal_course_lesson_exists
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_course_lesson';
