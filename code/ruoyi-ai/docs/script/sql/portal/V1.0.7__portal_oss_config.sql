-- V1.0.7__portal_oss_config.sql
-- 基线 OSS 配置默认行（01-db-schema §11.7 / 03-api-admin §13.3）：把 config_key='aliyun'（内置 oss_config_id=3）
-- 设为默认（status='0'，其余行 status='1'）、公开读（access_policy='1'，等价 enablePublicAccess=true）、
-- is_https='Y'、prefix='portal'。
-- 幂等：INSERT ... WHERE NOT EXISTS + 条件 UPDATE（值已一致时 0 行受影响）；重复执行不报错、不改语义。
-- 安全红线（零密钥）：本脚本绝不写入 access_key / secret_key 真实值；两列保持基线占位或空，由运行时注入
--   （本地环境变量 PORTAL_OSS_ACCESS_KEY / PORTAL_OSS_SECRET_KEY，或后台「OSS 配置」页录入）。
-- endpoint / bucket_name / region / domain 按环境由注入或后台填写，本脚本不覆盖已有值。

-- ----- 1. 若 aliyun 行缺失则补齐占位行（凭据留空，不写任何真实值）-----
INSERT INTO sys_oss_config (oss_config_id, tenant_id, config_key, access_key, secret_key, bucket_name, prefix, endpoint, domain, is_https, region, access_policy, status, ext1, create_dept, create_by, create_time, update_by, update_time, remark)
SELECT 3, '000000', 'aliyun', '', '', '', 'portal', 'oss-cn-beijing.aliyuncs.com', '', 'Y', '', '1', '0', '', 103, 1, '2027-01-02 09:00:00', 1, '2027-01-02 09:00:00', '门户媒体默认 OSS 配置（凭据运行时注入）'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sys_oss_config WHERE tenant_id = '000000' AND config_key = 'aliyun');

-- ----- 2. 其余配置行取消默认（仅默认租户；已为 '1' 的行不动）-----
UPDATE sys_oss_config
SET status = '1', update_by = 1, update_time = '2027-01-02 09:00:00'
WHERE tenant_id = '000000' AND config_key <> 'aliyun' AND status <> '1';

-- ----- 3. aliyun 设为默认 + 公开读 + https + prefix=portal（access_key/secret_key/bucket/endpoint/region/domain 原样保留）-----
UPDATE sys_oss_config
SET status = '0', access_policy = '1', is_https = 'Y', prefix = 'portal', update_by = 1, update_time = '2027-01-02 09:00:00'
WHERE tenant_id = '000000' AND config_key = 'aliyun'
  AND (NOT (status <=> '0') OR NOT (access_policy <=> '1') OR NOT (is_https <=> 'Y') OR NOT (prefix <=> 'portal'));

-- ----- 4. 执行后校验（只读，输出到执行日志留档）-----
SELECT oss_config_id, tenant_id, config_key, status, access_policy, is_https, prefix,
       CASE WHEN access_key IS NULL OR access_key = '' THEN '空/占位' ELSE '已注入(值不输出)' END AS access_key_state,
       CASE WHEN secret_key IS NULL OR secret_key = '' THEN '空/占位' ELSE '已注入(值不输出)' END AS secret_key_state
FROM sys_oss_config
WHERE tenant_id = '000000'
ORDER BY oss_config_id;
