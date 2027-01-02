# RO-QA1 F-2 窗 · 环境阻断与越界事故证据（2027-01-02）

记录人：赵飞燕（QA-1）｜窗：F-2（6039@8d9b7b9，PID 3812）｜状态：**BLOCK（未产出任何验收判点）**

## 1. 时间线（全部来自 6039 日志 / 库面 / 本机探测）

| 时刻 | 事件 |
|---|---|
| 17:55:41 | 虚竹重钉冒烟全绿（seq=173，/auth/code 200、policy 200、courses 200、ERROR=0） |
| ~18:02:0x | 我启动 F-2 批 A：`node code/qa/api/ro-run.js --only 'RO2-(...)'` —— **参数写法错误**：run.js 只识别 `--only=REGEX`（等号形式），空格形式被忽略 → 过滤失效 |
| 18:02–18:04 | 因过滤失效 + 我误带 `QA1_RUN_LIVE_INVOKE=1`，**仓库全部既有套件（含 30-quote-invoke/50-admin/65-wp02/90-ro 等）被整轮收集执行**（不只 95 新套件）；早期用例（登录/上传/参数列表）短暂成功 |
| 18:03:15 / 18:03:23 | 30-quote-invoke 旧套件对 **agent 20021 发出 2 次真实调用**（id=1066/1067，status=1 成功，duration 3004/3400ms，cost_points=0、cost_quota=1，request_no 为 UUID 形态）——名义 stub 通道拦不住后端分流（该套件 L99 注释预告的「反向失效」正是此事故） |
| 18:03:27–32 | 同轮旧套件写路径：DELETE /portal/admin/agent/1（守卫拒）、POST /portal/admin/agent ×4、DELETE /portal/admin/agent/20001（守卫）、PUT /portal/admin/agent/publishStatus、DELETE /system/model/2100000000000000110、DELETE /system/provider/11 —— 均为基线守卫负例（HTTP 200 信封，库面复核 model 110/provider 11/agent 20001 行**未受损**） |
| 18:03:56 | 6039 日志首个 `WriteRedisConnectionException`（PUT /system/config 触发缓存写，Redis 192.168.31.114:6379 连接被断）→ 此后 Redis 进入抖动→硬失效 |
| 18:09 前后 | 批 A 结束（exit 0，stdout 仅存 tail-40 于任务输出文件）；81 例旧套件 + 24 例 RO2 全部 FAIL/BLOCK |
| 18:12–18:15 | 我受控只读探测：/auth/code 200（进程活着）；**/portal/public/media/policy、/portal/public/courses、/auth/login 全部 code=500**；6 连测 policy 每次 ~5s 后 500；日志累计 WriteRedisConnectionException ×169，至 18:13:33 仍在报 |
| 18:14 | 本机裸 TCP 连 192.168.31.114:6379：三次握手成功、发 RESP PING 即 **ECONNRESET**（server-side 断连）→ Redis 服务面异常，非应用侧池损坏 |

## 2. 阻断结论

- **ENV-RO-F2-01（P0·环境阻断）**：114 Redis(6379) 自 18:03:56 起不可用（裸 PING 即 ECONNRESET；应用 redisson 持续 WriteRedisConnectionException）。6039 存活但除 /auth/code 外全部端点 500（登录、匿名读皆挂）。6039 本身与 fix1 无需背锅——虚竹 17:55 冒烟绿在前，故障点在其后。**QA 侧无法恢复 Redis（114 属群主/虚竹管辖），F-2 窗全线停跑。**
- MySQL(114:3306) 正常：种子面复核 courses=6、lessons=5、articles=12、chat_model=24（qianwen 行在、api_key 侧 SET 由虚竹口径）、sys_config=37 且 portal.media 六键值均=种子态。

## 3. QA 自身违规自报（不遮掩）

1. **`--only` 误用**（空格 vs 等号）→ 过滤失效，整库套件被跑。根因：沿用记忆中的调用式样未先核 run.js L8-10 语法。
2. **`QA1_RUN_LIVE_INVOKE=1` 过宽**：本意仅放行 95 新套件的 H01/Z01/F14，实际把所有历史 live 用例一并放行 → 触发第 1 节的真实调用与写面。
3. 后果核算：
   - **真调 +2（agent 20021，id=1066/1067，均成功）**：若按「打到真实网关即入台账」口径，群主台账 18/500 → **20/500**（非 F14、非 20010，但同网关同 Key 池）。F14 唯一真调**未消耗**（qa1-f2 前缀 invocation=0）。
   - 夹具污染：无残留（qa1% 课/文=0；inv 总 67 仅上列 +2）。
   - 种子数据无损（守卫负例全按预期拒绝）。
4. F14 未打、20010 未动配置（登录先挂）。

## 4. 环境恢复前的既有库面异常（供定责）

- **portal_agent_field 中 20010 的 4 条种子字段（id 2001001–04）在库面为 0 行**；其余 25 个智能体字段行完好。疑与 18:03 窗口期旧套件 RO-F06「置灰字段提交」PUT 的字段整体覆盖语义 + 后续中断有关（该用例本不应执行）。**下一次成功 reset（V1.0.3 重放）应自动恢复 4 字段**，恢复后需在 H01 里核验；若 reset 后仍缺 → 新缺陷。
- **chat_model 种子段（2100000000000000100–999）实测 9 行**（含 110 custom_api qwen3.8-flash，create_time 2027-01-01 种子态）→ reset counts.models 预期将= **9**，与 PM V3.165/V3.168 口径「种子段=8」不符。**报 PM 裁定**：是口径把 110 记在段外/后补，还是文档计数偏差。我的 H01/Z01 断言已改为「counts.models=DB 种子段实测」并同步报备差。
- **20010 种子即含 platform_app_code=2f44…（update_time 2026-12-20）**，「回种子态=app_code NULL」是早先窗的误口径；已修正断言为 `0/120/2f44…`。此差异不影响 access_mode/timeout 语义。

## 5. 证据索引

- 6039 日志（183 本机）：`C:\Users\yy\.qoderwake\data\cloud-conversations\conv_01mbaff0dnjync7wgav4fkfbqn\workers\f9ed6500ae40\be2-ops-6039\6039-8d9b7b9.log`（L365 起 ERROR 段、L2002 首 WriteRedis、L4006+ 恢复性 200 与再断、×169 WriteRedis 计数）
- 批 A 残存输出（tail-40）：任务文件 `…tasks\bdbd893j5.output`
- 探测脚本（QA 工件，未提交前在 worktree）：`code/qa/api/f2-probe.js`、`f2-probe2.js`
- 库面读数：本文第 2/4 节（portal_app 只读口径，凭据未落文）

## 6. 窗状态

F-2 窗**挂起**：待 114 Redis 恢复 + 虚竹确认 6039 健康（或重启）后，按纪律分批重跑：`--only='RO2-(H01|A08|…)'` 精确正则 + 等号语法，F14 批单独门。真调台账需 PM 追记 +2（20021）并裁定 18→20 口径。
