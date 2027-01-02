-- V1.0.9__portal_agent_mode_b.sql
-- 智能体域 DDL 增量（01-db-schema §11.3 / 03-api-admin §13.6）：portal_agent_ext 加 access_mode、timeout_seconds；
-- platform_app_code 注释更新为 B 模式调用依据（列类型与可空性不变）。
-- 幂等：逐列查 information_schema.COLUMNS 再 PREPARE/EXECUTE；已存在则 SELECT 1 跳过。
-- 旧数据兼容：存量行自动取 access_mode='0'、timeout_seconds=120，A 模式行为不变。

-- ----- 11.3.1a 加列 access_mode（默认 '0' = A 基线编排）-----
SET @ddl := (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE portal_agent_ext ADD COLUMN access_mode char(1) NOT NULL DEFAULT \'0\' COMMENT \'接入模式：0 基线编排(A，默认) 1 百炼应用(B)，字典 portal_agent_access_mode\' AFTER platform_app_code',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'access_mode');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 11.3.1b 加列 timeout_seconds（默认 120）-----
SET @ddl := (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE portal_agent_ext ADD COLUMN timeout_seconds int NOT NULL DEFAULT 120 COMMENT \'单智能体超时秒数（30–600，默认 120；超时转超时已退并退回）\' AFTER access_mode',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'timeout_seconds');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 11.3.2 platform_app_code 注释更新（预留 → B 模式调用依据；已是新注释则跳过）-----
SET @ddl := (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE portal_agent_ext MODIFY COLUMN platform_app_code varchar(100) DEFAULT NULL COMMENT \'平台应用编码：B 模式必填=百炼应用 App ID；A 模式可空\'',
  'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext' AND COLUMN_NAME = 'platform_app_code'
    AND NOT (COLUMN_COMMENT <=> '平台应用编码：B 模式必填=百炼应用 App ID；A 模式可空'));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 执行后校验（只读，输出到执行日志留档）-----
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'portal_agent_ext'
  AND COLUMN_NAME IN ('platform_app_code', 'access_mode', 'timeout_seconds')
ORDER BY ORDINAL_POSITION;

SELECT access_mode, timeout_seconds, COUNT(*) AS ext_rows
FROM portal_agent_ext
GROUP BY access_mode, timeout_seconds
ORDER BY access_mode, timeout_seconds;
