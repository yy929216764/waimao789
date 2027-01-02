# DEF-INV-SSEACCEPT｜invoke 前置校验在 `Accept: text/event-stream` 下丢响应体（P1 候选）

- 立案人：赵飞燕（QA-1）｜时刻：2027-01-02 08:12 +08（UTC 2027-01-02 00:12）
- 被测：`192.168.31.183:6039`，PID 10568，构建源 `15093e3`，jar sha256 `fbfd7dbf…1d258`（虚竹 ②′ 件，本轮未换包）
- 归口建议：**BE-1（乔峰）**｜级别建议 **P1**（不是 P2：它把 §5.2 全部前置校验对用户变成不可读，且前端已有对应处理分支却被绕过）
- 真调消耗：**0**（全部命中 pre-charge 分支，不建单、不打上游）；报告内无口令/连接串（红线 C6）

## 一、现象（一手，一条命令可复跑）

同一个请求**只换 `Accept` 头**，三种结果：

```
Accept: application/json   -> HTTP 200 ct=application/json; charset=UTF-8  body={"code":500,"msg":"请填写展会名称"}
Accept: */*                -> HTTP 200 ct=application/json; charset=UTF-8  body={"code":500,"msg":"请填写展会名称"}
Accept: text/event-stream  -> HTTP 500 ct=null                              body 长度 0
```

四条前置分支逐一实测（均在扣费之前，`portal_invocation` 无新增行）：

| 分支 | 代码位置 | 抛出形态 | SSE Accept 下实测 | 契约期望（§1.1/§1.3） |
|---|---|---|---|---|
| 必填缺失 | `PortalInvokeServiceImpl.java:525` | `PortalApiException.fail` | **HTTP 500 · ct=null · body 0** | 200 + `code:500` + msg |
| 缺 requestNo | `:124` | `PortalApiException.fail` | **HTTP 500 · ct=null · body 0** | 同上 |
| agent 不存在/下架 | `:119 → notFound` | `PortalApiException.notFound` | **HTTP 500 · ct=null · body 0** | 200 + `code:601` + msg |
| 请求号已被使用 | `:275 → usedRequestNo()` | **返回值 `R.fail`（非异常）** | **HTTP 406 · ct=null · body 0** | 200 + `code:500` + msg + `data.invocationId` |
| 用户限流（附带） | `:138` | `PortalApiException.fail` | HTTP 500 空体（见 INV-11 第 21 发） | 200 + `code:500` + msg |

⇒ 两种失败形态：**抛异常 → 500 空体；返回 `R` → 406 空体**。406 这一支尤其说明问题：控制器返回类型是 `Object`（SSE 或 `R`），Spring 的内容协商在 `Accept: text/event-stream` 下找不到能产出 `text/event-stream` 的 `HttpMessageConverter` 来写 `R<Map>`，于是直接 `Not Acceptable`，异常路径同理落 500。

## 二、为什么是产品级而不是测试级——前端已有正确分支，只是拿不到 body

`code/portal-web/src/api/sse.ts`：
- `:83` `headers.set('Accept', 'text/event-stream')` —— **生产前端就是这么发的**；
- `:4` 注释写明设计：「按响应 Content-Type 分流：text/event-stream → SSE 解析；application/json → R 分支（**前置校验 / 幂等**）」；
- `:102-104` `if (!response.ok) throw new ApiError('http', '服务暂时不可用，请稍后重试', { status })`。

⇒ 实际用户看到的是**「服务暂时不可用，请稍后重试」**，而契约要求且前端准备好渲染的是「请填写展会名称 / 积分不足，还差 N 积分 / 该请求正在处理中，请稍候 / 该工具已下架或不存在」。**设计意图（`:4`）与实现结果（`:102`）互相打脸**：分流代码永远走不到，因为 `!ok` 先抛。

用户可见影响（按分支）：
1. 表单必填漏填 → 得不到字段级提示，误以为服务挂了（`#/result` 报价流程首屏即触发）；
2. 积分不足 → 看不到「还差 N 积分」，无法引导充值；
3. 幂等重入 → 看不到「该请求正在处理中」，用户会重复点击，反而放大并发；
4. 工具下架 → 看不到「该工具已下架或不存在」。

## 三、复现步骤（最小）

```bash
TOK=<门户令牌>
curl -i -X POST http://192.168.31.183:6039/portal/tool/invoke \
  -H "Authorization: Bearer $TOK" -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{"agentId":20012,"requestNo":"qa1-repro-0001","inputs":{}}'
# => HTTP/1.1 500，无 Content-Type，无 body
# 把最后一行换成 -H 'Accept: application/json' 即得 200 + {"code":500,"msg":"请填写展会名称"}
```

## 四、修复取向（只提建议，不改码）

按契约 §1.1「门户一律 HTTP 200 + 业务 code/msg」，两条都成立即可：
1. **首选**：给该接口显式声明可产 JSON —— 在控制器方法上把 `produces` 设为 `{MediaType.TEXT_EVENT_STREAM_VALUE, MediaType.APPLICATION_JSON_VALUE}`，让异常解析器与 `R` 返回值都能落到 JSON 视图；
2. 或在服务层把前置校验的拒绝**统一改成返回 `R.fail`**（与 `insufficient/processing/usedRequestNo` 同构），并同样依赖 1 的 `produces` 声明；
3. **不要**用「前端改判 `!ok` 时读 body」来修——body 是空的，前端无从解析，且那是把契约违约转嫁给调用方。

验收判据（我已写成回归锁）：`code/qa/api/suites/30-quote-invoke.js` 的 **`INV-12`** 由 FAIL 转 PASS，且 `INV-11` 的限流发在同批拿到 200+业务码。

## 五、与既有案的关系（避免重复立案）

- 与 **Q5 文案偏差**（契约「{字段名}不能为空」vs 实现/原型「请填写「…」」）**不是同一案**：那条是文案内容，这条是**文案能否送达**。两条我都用 `INV-04` / `INV-12` 分别承载，判据不互相顶包。
- 与 `DEF-PGB-01 / DEF-ITEMS-01` 无交集。
- 附带产出（同批零成本一手，可入 M4 报告）：限流**第 21 发命中**（默认 20/min，`:136`）；额度用尽转积分（20012 `cq1→cp3`、20004 `cq1→cp8`）；`points=7 / totalUsed=93 / Σ流水` 与 31 笔混合扣费逐格自洽；超时→退回在桩上一手（1020–1026，`status=3 / refundFlag=true / used_count 回落 0`）。
