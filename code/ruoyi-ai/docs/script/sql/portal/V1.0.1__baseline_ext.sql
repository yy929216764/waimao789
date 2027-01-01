-- V1.0.1__baseline_ext.sql
-- 基线表最小扩展（只加列/索引/一行客户端，不改基线语义；全部幂等，可重复执行）
-- 对齐 docs/contracts/01-db-schema.md §5：E1 sys_user.login_email + uk_login_email；E2 chat_model.status / max_output；E3 sys_client 门户客户端
-- 约定：动态 DDL 先查 information_schema 再 PREPARE/EXECUTE；已存在则执行 SELECT 1 跳过
-- 约定：基线扩展列在回滚脚本中保留，不执行 DROP

-- ----- E1 sys_user.login_email -----
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sys_user ADD COLUMN login_email varchar(100) DEFAULT NULL COMMENT \'门户登录邮箱（仅门户账号使用，唯一）\'', 'SELECT 1') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_user' AND COLUMN_NAME = 'login_email');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE sys_user ADD UNIQUE KEY uk_login_email (login_email, tenant_id, del_flag)', 'SELECT 1') FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_user' AND INDEX_NAME = 'uk_login_email');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- E2 chat_model.status / chat_model.max_output -----
SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE chat_model ADD COLUMN status char(1) NOT NULL DEFAULT \'0\' COMMENT \'状态：0 正常 1 停用\'', 'SELECT 1') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chat_model' AND COLUMN_NAME = 'status');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl := (SELECT IF(COUNT(*) = 0, 'ALTER TABLE chat_model ADD COLUMN max_output int DEFAULT NULL COMMENT \'最大输出（调用上下文上限口径）\'', 'SELECT 1') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chat_model' AND COLUMN_NAME = 'max_output');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- E3 sys_client 门户客户端行（client_key = portal；非机密占位值） -----
INSERT INTO sys_client (id, client_id, client_key, client_secret, grant_type, device_type, active_timeout, timeout, status, del_flag, create_dept, create_by, create_time, update_by, update_time)
SELECT 2100000000000000001, 'portal_client_id_placeholder', 'portal', 'portal_client_secret_placeholder', 'password', 'pc', 43200, 604800, '0', '0', 103, 1, '2026-10-12 09:00:00', 1, '2026-10-12 09:00:00'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sys_client WHERE client_key = 'portal' AND del_flag = '0');
