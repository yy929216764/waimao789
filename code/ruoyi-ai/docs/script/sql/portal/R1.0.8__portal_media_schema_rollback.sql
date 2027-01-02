-- R1.0.8__portal_media_schema_rollback.sql
-- 撤销 V1.0.8（01-db-schema §11.2 回滚）：① 恢复封面列 varchar(255) + 原注释；② DROP portal_course_lesson。
-- 顺序：先缩列再删表；缩列前先确认无超过 255 字符的数据，有则跳过并打印告警（不截断业务数据）。
-- 幂等：列宽/注释已回退则跳过；DROP TABLE IF EXISTS 不报错。

-- ----- 0. 检查是否存在超过 255 字符的封面数据（>0 则跳过缩列）-----
SET @over_course := (SELECT COUNT(*) FROM portal_course WHERE CHAR_LENGTH(cover) > 255);
SET @over_article := (SELECT COUNT(*) FROM portal_news_article WHERE CHAR_LENGTH(cover) > 255);

-- ----- 1. portal_course.cover 回退 varchar(255)（当前宽于 255 且无超长数据才执行）-----
SET @ddl := (SELECT IF(COUNT(*) > 0 AND @over_course = 0,
  'ALTER TABLE portal_course MODIFY COLUMN cover varchar(255) DEFAULT NULL COMMENT \'封面/图标标识\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_course' AND COLUMN_NAME = 'cover'
    AND (CHARACTER_MAXIMUM_LENGTH > 255 OR NOT (COLUMN_COMMENT <=> '封面/图标标识')));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 2. portal_news_article.cover 回退 varchar(255)（当前宽于 255 且无超长数据才执行）-----
SET @ddl := (SELECT IF(COUNT(*) > 0 AND @over_article = 0,
  'ALTER TABLE portal_news_article MODIFY COLUMN cover varchar(255) DEFAULT NULL COMMENT \'封面/图标标识\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_news_article' AND COLUMN_NAME = 'cover'
    AND (CHARACTER_MAXIMUM_LENGTH > 255 OR NOT (COLUMN_COMMENT <=> '封面/图标标识')));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 3. 删除课时表（数据不保留，回滚前请确认已备份）-----
DROP TABLE IF EXISTS portal_course_lesson;

-- ----- 4. 回滚校验（只读，输出到执行日志留档）-----
SELECT IF(@over_course > 0, 'WARN: portal_course.cover 存在超过 255 字符的数据，已跳过缩列', 'portal_course.cover 已回退或无需回退') AS r108_course_cover;
SELECT IF(@over_article > 0, 'WARN: portal_news_article.cover 存在超过 255 字符的数据，已跳过缩列', 'portal_news_article.cover 已回退或无需回退') AS r108_article_cover;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND ((TABLE_NAME = 'portal_course' AND COLUMN_NAME = 'cover')
    OR (TABLE_NAME = 'portal_news_article' AND COLUMN_NAME = 'cover'))
ORDER BY TABLE_NAME;

SELECT COUNT(*) AS portal_course_lesson_exists
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_course_lesson';
