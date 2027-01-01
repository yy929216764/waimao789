-- R1.0.6__sys_config_key_unique_rollback.sql
-- 撤销 V1.0.6：① 删唯一索引 uk_config_key_tenant → ② 从备份表恢复被去重删除的行 → ③ 删除备份表。
-- 顺序不可颠倒：先删索引再恢复行，否则恢复动作会被唯一键拦下。
-- 幂等：索引存在才 DROP；恢复用 INSERT IGNORE 防重复；备份表不存在也不报错。
-- 注意：一旦业务运行期已按「唯一」语义写过参数（例如后台调账改了 config_value），
--       恢复出来的旧行只是留档参考，不会覆盖现值（INSERT IGNORE 遇同主键直接跳过）。

-- ----- 1. 删唯一索引（存在才删）-----
SET @has_idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = \'sys_config\' AND INDEX_NAME = \'uk_config_key_tenant\');
SET @ddl := IF(@has_idx > 0,
               \'ALTER TABLE sys_config DROP INDEX uk_config_key_tenant\',
               \'SELECT 1\');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 2. 恢复被去重删除的行（仅当备份表存在）-----
SET @has_bak := (SELECT COUNT(*) FROM information_schema.TABLES
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = \'sys_config_dupbak_v106\');
SET @dml := IF(@has_bak > 0,
               \'INSERT IGNORE INTO sys_config SELECT * FROM sys_config_dupbak_v106\',
               \'SELECT 1\');
PREPARE stmt FROM @dml;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----- 3. 清理备份表 -----
DROP TABLE IF EXISTS sys_config_dupbak_v106;

-- ----- 4. 回滚校验 -----
SELECT IF(@has_idx > 0, \'uk_config_key_tenant 已删除\', \'uk_config_key_tenant 原本不存在，无需删除\') AS r106_result;

SELECT COUNT(*) AS sys_config_rows FROM sys_config;
