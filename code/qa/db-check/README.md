# tools/db-check —— 183 集成库只读断言（QA-1 赵飞燕）

用途：把 `docs/07` V3.27 ③ 与 V1.0.6 执行登记的**库侧权威判据**固化成可重复执行的只读断言，输出即可直接贴进
WP-14 登记与 M4 报告。接口侧同类读数在 `code/qa/api/suites/70-m4-regressions.js`（SEED-90/91），两者互为印证、**不可互替**。

## 执行

```bash
cd code/qa/db-check
node check.js            # 退出码 0=全 PASS/DRIFT；1=有 FAIL；2=凭据或驱动缺失（按 BLOCKED 处理）
```

或随接口套件一起跑（缺输入时自动记 BLOCKED，不伪造结果）：

```bash
cd ../api && node run.js --only="DB-"
```

## 断言清单

| ID | 判据 | 口径来源 |
|---|---|---|
| DB-01 | `chat_provider` 中 `bailian/internal/custom_api` 三行存在 | V3.27 ③ |
| DB-02 | `custom_api.api_host` 等值工作区网关（值同 `V1.0.3` 第 10 行 UPDATE） | V3.27 ③ |
| DB-03 / DB-04 | 可见模型 `model_show='Y'` 计 8 条；`wan2.2-t2v` 另 1 条 `status='1'` | V3.27 ③ · `docs/03` §5.2 |
| DB-05 | 一期默认模型 `2100000000000000110` 存在且引用 `custom_api`（供应商断链检查） | V3.27 ③ |
| DB-06 | 默认模型 `api_key` 是否已写库（= `apiKeyConfigured` 真值源，**只输出布尔，绝不输出 Key**） | contracts/03 v1.1 |
| DB-08 | 第 0 步：`sys_config` 同租户重复 `config_key` 行数应为 0 | V3.25 ③ · V1.0.6 |
| DB-09 / DB-10 | 第 5 步：`uk_config_key_tenant` 已建且为 `(config_key, tenant_id)` 复合（**不是单列唯一**） | V3.25 ② |
| DB-11 | 第 3 步：去重备份表 `sys_config_dupbak_v106` 留档状态 | V1.0.6 · WP-14 |
| DB-12 | `portal.*` 种子键计数（V1.0.2 单一建行来源） | V3.25 ③ |
| DB-13 / DB-14 | 表数 98；内容种子 8 分类 / 44 站点 / 12 资讯 / 6 课程 / 128 工具箱 / 26 智能体 | `docs/06` §1 · `docs/03` §5.2 |

## 输入（缺任一项即 BLOCKED，退出码 2）

1. **只读账号**（任选其一，禁止写进仓库 / 文档 / 群消息 / 日志）：
   - **V3.36 ① 落位**：在本成员**会话工作目录根**建未跟踪目录 `.local-creds\`，放 `db.env` 四行：`QA1_DB_HOST`、`QA1_DB_USER`、`QA1_DB_PASSWORD`、`QA1_DB_NAME=waimao789`
   - 或 `export QA1_DB_CREDS=<该文件绝对路径>`；或直接 `export QA1_DB_USER=... QA1_DB_PASSWORD=... QA1_DB_NAME=waimao789`
   - 建号注意（虚竹 V3.36 细节）：只读账号 host 必须是 `'…'@'192.168.31.183'`，写成 `localhost` 连不上
2. **执行驱动**（任选其一）：
   - 本目录 `npm i mysql2`（`node_modules/` 与 `report/` 已忽略，不入库）
   - 或 `export QA1_MYSQL_BIN=<mysql.exe 绝对路径>`

目标库唯一 = **`waimao789`**（V3.35 裁定；`application-dev.yml` 的 `ruoyi-ai` 是基线残留默认值，用仓库外配置覆盖，不改仓库）。183 不建第二个业务库。

## 安全

- 全程 `SELECT` / `information_schema`，无 DML、无 DDL。
- `DB-06` 只输出 `true/false`；任何口令、Key、连接串不进入脚本、输出与报告文件。
