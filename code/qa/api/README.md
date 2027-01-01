# WP-11a 接口自动化脚本（QA-1 赵飞燕 · 192.168.31.183）

Node 18+ 原生 fetch，零第三方依赖。契约依据：`docs/contracts/02-api-portal.md`、`docs/contracts/03-api-admin.md`（v1.0 冻结，develop `4fe4919`）。
用例文档与验收映射：`../cases/11a-api-cases.md`。

## 运行

```bash
node run.js                 # 全量（后端未实现的接口自动记 BLOCKED，不算失败）
node run.js --only=ENV      # 只跑基线探测（现在就能跑）
node run.js --only="ENV|PUB"
node run.js --json          # 另存报告到 report/*.json（自动脱敏，不含口令）
```

## 凭据与环境变量（一律不入库、不写死）

复制 `.env.example` 为 `.env.local`（被本目录 `.gitignore` 忽略）后 source，或直接在会话中 `export`：

```bash
export QA1_PORTAL_EMAIL='qa1_main@qa.example.com' QA1_PORTAL_PASSWORD='<线下注入>'
export QA1_ADMIN_USER='admin' QA1_ADMIN_PASSWORD='<线下注入>'
```

| 变量 | 说明 |
|---|---|
| QA_BASE_URL | 被测后端，默认 `http://192.168.31.183:6039` |
| QA1_PORTAL_EMAIL / _PASSWORD | 门户主测试账号（可选；缺省时脚本自注册 qa1_ 账号） |
| QA1_PORTAL_EMAIL_B / _PASSWORD_B | 第二门户账号（越权 403 用例） |
| QA1_ADMIN_USER / _PASSWORD / _CLIENT | 后台账号（默认 clientId=pc） |
| QA1_RUN_LIVE_INVOKE=1 | 放行真实/SSE 调用与幂等组（会扣费/写记录） |
| QA1_RUN_CONCURRENCY=1 | 放行 20 并发与限流组 |
| QA1_RUN_LOCK_TEST=1 | 放行登录锁定与注册 IP 限流（用专用 qa1_lock 账号） |
| QA1_RUN_DEMO_RESET=1 | 放行重置演示数据（整库级，仅 PM 指定窗口） |
| QA1_RUN_PERF=1 | 放行 P95 采样 |
| QA1_TIMEOUT_MS / QA1_SSE_TIMEOUT_MS / QA1_PERF_SAMPLES / QA1_PERF_P95_MS | 阈值 |

## 环境口径（与派单一致）

- 验证码端点是 `GET /auth/code`（`captchaEnabled=false`）；**不存在 `/captchaImage`**。
- `/actuator/health` 被 Sa-Token 拦截（401），**不得**用作健康检查；基线探活使用 `/auth/code`。
- 除 SSE 外业务失败 HTTP 仍为 200（断言看 `R.code`）；鉴权拒绝可能表现为 HTTP 401，两种都接受（首轮回归记录实际口径为缺陷单依据）。
- 基线对未实现路由返回 HTTP 200 + `{"code":404,"msg":"请求地址不存在"}`，脚本已把该形态识别为 BLOCKED（接口未落地），不计缺陷。
- 测试数据前缀统一 `qa1_`；`register_gift` 幂等、流水配对等断言按 `docs/06` §4.4 口径。

## 目录

```
api/
  run.js              入口
  lib/config.js       环境变量与脱敏
  lib/http.js         fetch + SSE 解析
  lib/testkit.js      注册器/断言/四种状态
  lib/domain.js       门户域动作（注册/登录/quote/流水聚合…）
  suites/00-baseline.js   ENV-*  基线探测（可立即执行）
  suites/10-auth.js       AUTH-* 注册/登录/令牌隔离
  suites/20-public.js     PUB-*  公开只读
  suites/30-quote-invoke.js  QUO-*/INV-* 报价与调用
  suites/40-idem-billing.js  IDEM-*/BILL-* 幂等并发账本
  suites/50-admin.js      ADM-* 后台接口面
```

状态语义：`PASS` 通过；`FAIL` 缺陷候选（进缺陷单）；`SKIP` 按开关/口径主动跳过；`BLOCKED` 依赖接口未实现（回归窗口转 SKIP→执行）。
