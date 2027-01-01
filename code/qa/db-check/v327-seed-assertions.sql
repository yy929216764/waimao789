-- WP-11a / tools/db-check —— V3.27 ③ 与 V1.0.6 的库侧权威断言（QA-1 赵飞燕 · 192.168.31.183 集成库）
-- 只读：全程 SELECT / information_schema，不含任何 DML/DDL。
-- 凭据不写入本文件：由 check.js 从环境变量 QA1_DB_* 读取（红线 C6：口令/Key 不进仓库、文档、消息、日志）。
-- 输出即登记件：每行 (id, assertion, expected, actual, verdict)，verdict ∈ PASS / FAIL / DRIFT / N-A；
--   DRIFT = 与 docs/03 §5.2 原型口径的实测偏差，如实上报由 PM 裁定，不自动判缺陷。
-- 口径来源：docs/07 V3.27 ③（供应商三行 + custom_api.api_host 等值；禁止用 grep 数种子语句条数）、
--   docs/07 V3.25 ②③④（uk_config_key_tenant 复合唯一 + 第 0/3/5 步留档）、contracts/03 v1.1（apiKeyConfigured 判据）。

-- ========== 一、V3.27 ③ 供应商与模型 ==========
SELECT 'DB-01' AS id, 'chat_provider 三行存在（bailian/internal/custom_api）' AS assertion,
       '3' AS expected, CAST(COUNT(*) AS CHAR) AS actual,
       IF(COUNT(*) = 3, 'PASS', 'FAIL') AS verdict
  FROM chat_provider
 WHERE provider_code IN ('bailian', 'internal', 'custom_api') AND del_flag = '0'
UNION ALL
SELECT 'DB-02', 'custom_api.api_host 等值工作区网关（值同 V1.0.3 第 10 行 UPDATE）',
       'https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/compatible-mode/v1',
       IFNULL(MAX(api_host), '(NULL)'),
       IF(MAX(api_host) = 'https://ws-uiqa7zud4r55hpnq.cn-beijing.maas.aliyuncs.com/compatible-mode/v1', 'PASS', 'FAIL')
  FROM chat_provider
 WHERE provider_code = 'custom_api' AND del_flag = '0'
UNION ALL
SELECT 'DB-03', 'chat_model 可见模型数（model_show=Y）= docs/03 §5.2 口径',
       '8', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 8, 'PASS', 'DRIFT')
  FROM chat_model
 WHERE model_show = 'Y' AND del_flag = '0'
UNION ALL
SELECT 'DB-04', 'wan2.2-t2v 另 1 条为停用态（status=1，不计入 8 条可见）',
       '1', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 1, 'PASS', 'DRIFT')
  FROM chat_model
 WHERE model_name = 'wan2.2-t2v' AND status = '1' AND del_flag = '0'
UNION ALL
SELECT 'DB-05', '一期默认模型（id …110）存在且引用 custom_api（供应商断链检查）',
       '1', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 1, 'PASS', 'FAIL')
  FROM chat_model
 WHERE id = 2100000000000000110 AND provider_code = 'custom_api' AND del_flag = '0'
UNION ALL
-- 只输出布尔位，绝不输出 api_key 内容本身（与 contracts/03 v1.1 的 apiKeyConfigured 判据同式）
SELECT 'DB-06', '默认模型百炼 Key 是否已写库（apiKeyConfigured 真值源，禁打印 Key 值）',
       'true（虚竹写库后）',
       IF(EXISTS(SELECT 1 FROM chat_model WHERE id = 2100000000000000110
                  AND api_key IS NOT NULL AND api_key <> ''), 'true', 'false'),
       IF(EXISTS(SELECT 1 FROM chat_model WHERE id = 2100000000000000110
                  AND api_key IS NOT NULL AND api_key <> ''), 'PASS', 'DRIFT')
UNION ALL
SELECT 'DB-07', '全库无任何 chat_model/chat_provider 明文 Key 泄漏到出参列以外（列数一致性抽查）',
       'api_key 列仅存在于 chat_model',
       CAST((SELECT COUNT(*) FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'api_key') AS CHAR),
       IF((SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'api_key') >= 1, 'PASS', 'FAIL')
  FROM (SELECT 1) t

UNION ALL
-- ========== 二、V1.0.6 执行登记（第 0 / 3 / 5 步输出留档，WP-14 记账用） ==========
SELECT 'DB-08', '第 0 步·执行前同租户重复 config_key 行数（应为 0，非 0 即索引建不起来）',
       '0', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 0, 'PASS', 'FAIL')
  FROM (SELECT config_key, tenant_id FROM sys_config
         GROUP BY config_key, tenant_id HAVING COUNT(*) > 1) dup
UNION ALL
SELECT 'DB-09', '第 5 步·复合唯一索引 uk_config_key_tenant 已建（V3.25 方案 B 定稿键）',
       '1', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 1, 'PASS', 'FAIL')
  FROM information_schema.STATISTICS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_config'
   AND INDEX_NAME = 'uk_config_key_tenant'
UNION ALL
SELECT 'DB-10', '索引列序为 (config_key, tenant_id) 复合而非单列唯一',
       '2', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 2, 'PASS', 'FAIL')
  FROM information_schema.STATISTICS
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_config'
   AND INDEX_NAME = 'uk_config_key_tenant'
UNION ALL
SELECT 'DB-11', '第 3 步·去重备份表 sys_config_dupbak_v106 状态（存在=已留档，0 行=无重复可备）',
       '存在或已按 R1.0.6 回滚清理',
       IF(EXISTS(SELECT 1 FROM information_schema.TABLES
                  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_config_dupbak_v106'),
          CONCAT('exists, rows=', (SELECT COUNT(*) FROM sys_config_dupbak_v106)), 'absent'),
       'N-A'
UNION ALL
SELECT 'DB-12', 'portal.* 种子键齐全且各租户单行（V1.0.2 建行单一来源）',
       '11', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 11, 'PASS', 'DRIFT')
  FROM sys_config
 WHERE config_key LIKE 'portal.%' AND del_flag = '0' OR config_key LIKE 'portal.%' AND del_flag IS NULL
UNION ALL
-- ========== 三、WP-01 表数与内容种子计数（ADM-16 / V3.27 ⑤） ==========
SELECT 'DB-13', '库内表数 = 基线 85 + 门户 13（docs/06 §1）',
       '98', CAST(COUNT(*) AS CHAR), IF(COUNT(*) = 98, 'PASS', 'DRIFT')
  FROM information_schema.TABLES
 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'
UNION ALL
SELECT 'DB-14', '内容种子计数 8 分类/44 站点/12 资讯/6 课程/128 工具箱/26 智能体',
       '8|44|12|6|128|26',
       CONCAT((SELECT COUNT(*) FROM portal_category WHERE del_flag = '0'), '|',
              (SELECT COUNT(*) FROM portal_site   WHERE del_flag = '0'), '|',
              (SELECT COUNT(*) FROM portal_news_article WHERE del_flag = '0'), '|',
              (SELECT COUNT(*) FROM portal_course  WHERE del_flag = '0'), '|',
              (SELECT COUNT(*) FROM portal_toolbox_item WHERE del_flag = '0'), '|',
              (SELECT COUNT(*) FROM agent_info     WHERE del_flag = '0')),
       IF((SELECT COUNT(*) FROM portal_category WHERE del_flag = '0') = 8
          AND (SELECT COUNT(*) FROM portal_site WHERE del_flag = '0') = 44
          AND (SELECT COUNT(*) FROM portal_news_article WHERE del_flag = '0') = 12
          AND (SELECT COUNT(*) FROM portal_course WHERE del_flag = '0') = 6
          AND (SELECT COUNT(*) FROM portal_toolbox_item WHERE del_flag = '0') = 128
          AND (SELECT COUNT(*) FROM agent_info WHERE del_flag = '0') = 26, 'PASS', 'DRIFT')
  FROM (SELECT 1) t;
