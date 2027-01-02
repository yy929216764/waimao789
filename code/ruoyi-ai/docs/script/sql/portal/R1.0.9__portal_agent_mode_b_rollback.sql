-- R1.0.9__portal_agent_mode_b_rollback.sql
-- 撤销 V1.0.9（01-db-schema §11.3 回滚）：删除 portal_agent_ext.access_mode / timeout_seconds，恢复 platform_app_code 原注释。
-- 注意：回滚会丢失已配置的接入模式（access_mode）与单智能体超时（timeout_seconds）取值，回滚前请确认已备份。
-- 幂等：列存在才 DROP；注释已回退则跳过。

-- ----- 1. 删列 timeout_seconds（存在才删）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_agent_ext DROP COLUMN timeout_seconds',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'timeout_seconds');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 2. 删列 access_mode（存在才删）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_agent_ext DROP COLUMN access_mode',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'access_mode');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 3. platform_app_code 注释恢复原值（预留，不作调用依据）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_agent_ext MODIFY COLUMN platform_app_code varchar(100) DEFAULT NULL COMMENT \'平台调用编码（预留，不作调用依据）\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'platform_app_code'
    AND NOT (COLUMN_COMMENT <=> '平台调用编码（预留，不作调用依据）'));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 4. 回滚校验（只读，输出到执行日志留档）-----
SELECT COLUMN_NAME, COLUMN_TYPE, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext'
  AND COLUMN_NAME IN ('platform_app_code', 'access_mode', 'timeout_seconds')
ORDER BY ORDINAL_POSITION;
