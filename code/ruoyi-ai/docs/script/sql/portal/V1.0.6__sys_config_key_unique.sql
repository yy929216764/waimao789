-- V1.0.6__sys_config_key_unique.sql
-- 群主 2027-01-02 批准「方案 B」：为基线 sys_config 增加唯一索引，物理杜绝同租户同 config_key 双行。
-- 根因：基线 SysConfigServiceImpl.selectConfigByKey 用 baseMapper.selectOne(eq(configKey))（租户拦截器按 tenant_id 过滤），
--       同租户同键出现两行即抛 TooManyResultsException → /home 聚合与公告读写 500 且不自愈。
-- 口径修正（重要，勿改回单列唯一）：唯一键必须是 (config_key, tenant_id)，不是单列 config_key。
--   证据：基线种子 ruoyi-ai.sql 中 sys.index.skinName / sys.user.initPassword / sys.account.registerUser 等键
--   在 tenant_id='000000' 与 '154726' 各有一行；单列唯一索引在基线数据上直接 duplicate entry 失败，
--   且破坏基线多租户语义（docs/06 §1 公共字段、契约 01 §1 第 2 条）。运行时两租户的行不会互相命中，故不构成缺陷。
-- 幂等：动态 DDL 先查 information_schema.STATISTICS；备份步骤按 config_id NOT EXISTS 防重复；复跑不报错。
-- 安全红线：只删「同 (config_key, tenant_id) 内 config_id 非最小」的多余行，且先整行备份到 sys_config_dupbak_v106；
--   config_key 为 NULL 或空串的行**不自动删**（属基线数据，交人工裁决），此时索引不创建并打印诊断，不静默放过。
-- 依赖：无。可在 V1.0.0–V1.0.5 之后任意时点执行；全新库建议紧随 V1.0.5。
-- 执行前必读：先跑本脚本第 0 步看重复清单；若清单里出现非 portal.* 的基线键，先向 PM 回报再决定是否去重。

-- ----- 0. 执行前体检（只读，输出到执行日志留档）-----
SELECT 'V1.0.6 执行前重复键清单' AS step, tenant_id, config_key, COUNT(*) AS rows_cnt,
       GROUP_CONCAT(config_id ORDER BY config_id) AS config_ids
FROM sys_config
GROUP BY tenant_id, config_key
HAVING rows_cnt > 1;

-- ----- 1. 整行备份将被删除的多余行（回滚脚本据此恢复）-----
CREATE TABLE IF NOT EXISTS sys_config_dupbak_v106 LIKE sys_config;

INSERT INTO sys_config_dupbak_v106
SELECT s.*
FROM sys_config s
JOIN sys_config d
  ON d.config_key = s.config_key AND d.tenant_id = s.tenant_id AND d.config_id < s.config_id
LEFT JOIN sys_config_dupbak_v106 b ON b.config_id = s.config_id
WHERE b.config_id IS NULL
  AND s.config_key IS NOT NULL AND s.config_key <> \'\';

-- ----- 2. 去重：同 (config_key, tenant_id) 只保留 config_id 最小的一行 -----
-- 口径：portal.* 种子主键为 2200000000000003001–3011，小于任何后续新增行，因此保留的必然是种子行。
DELETE s FROM sys_config s
JOIN sys_config d
  ON d.config_key = s.config_key AND d.tenant_id = s.tenant_id AND d.config_id < s.config_id
WHERE s.config_key IS NOT NULL AND s.config_key <> \'\';

-- ----- 3. 残余重复（预期为 0 行；若非 0，必为空键行，需人工裁决）-----
SELECT 'V1.0.6 残余重复（非 0 即索引不创建）' AS step, tenant_id, config_key, COUNT(*) AS rows_cnt
FROM sys_config
GROUP BY tenant_id, config_key
HAVING rows_cnt > 1;

-- ----- 4. 幂等加唯一索引（仅在该索引不存在且无残余重复时执行）-----
SET @dup := (SELECT COUNT(*) FROM (SELECT 1 AS k FROM sys_config GROUP BY tenant_id, config_key HAVING COUNT(*) > 1) t);
SET @has_idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = \'sys_config\' AND INDEX_NAME = \'uk_config_key_tenant\');
SET @ddl := IF(@has_idx > 0,
               \'SELECT 1\',
               IF(@dup > 0,
                  \'SELECT 1 AS msg\',
                  \'ALTER TABLE sys_config ADD UNIQUE KEY uk_config_key_tenant (config_key, tenant_id)\'));
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 若因残余重复而未建索引，此处显式打印告警（不中断脚本，供执行者登记）
SELECT IF(@has_idx > 0, \'uk_config_key_tenant 已存在，本次跳过\',
          IF(@dup > 0, \'WARN: 仍存在同租户同键重复行（空 config_key），索引未创建，请人工裁决后重跑本脚本\',
             \'uk_config_key_tenant 已创建\')) AS v106_result;

-- ----- 5. 执行后校验（两条输出都必须贴进回报）-----
SELECT COUNT(*) AS residual_dup_groups
FROM (SELECT 1 AS k FROM sys_config GROUP BY tenant_id, config_key HAVING COUNT(*) > 1) t;

SELECT INDEX_NAME, SEQ_IN_INDEX, COLUMN_NAME, NON_UNIQUE
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = \'sys_config\' AND INDEX_NAME = \'uk_config_key_tenant\'
ORDER BY SEQ_IN_INDEX;
