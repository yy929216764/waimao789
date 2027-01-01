# DEF-THK-01｜① 的 0 额度核验记录（QA-1 一手·源码级，2027-01-02 07:22 +08）

- 执行人：赵飞燕（QA-1）｜授权：PM seq=234 二.1「你的 ① 现在就可以跑——纯读单测与出参证据，0 额度、不必等 ②′」
- 读取对象：`gssh/develop` @ **`3df63a9`**（PM 报的头；我 `git ls-remote` 实测一致）
- 手段：**只读 git 取仓内文件 + 逐行读**。未执行 `mvn`（构建与跑测是 BE-1/BE-2 的一手，我引其读数并标归属），**未发任何真实调用**，真调 **0 次**，不占窗口
- 定位：这是**源码级核验**，不是运行时核验。运行时那一步原记为「等 ②′ 切包后读现网 `buildPayload` 出参日志」——**该口径已于 ③ 之后按 BE-2 一手实测作废**（这份件不产生 payload 日志），改判见文末第六节。

## 一、透传链三段逐一核到（缺任一段修复就是空操作，所以我按链路顺序对，不按 diff 摘要对）

| 段 | 位置 | 实测内容 | 判定 |
|---|---|---|---|
| 取列 | `PortalAgentMapper.java:45`（`selectModelRoute` 的 `@Select`） | `select m.api_host, m.api_key, m.model_name, m.max_output, `**`a.enable_thinking`**` from agent_info a join chat_model m …` | ✓ 列已进 SELECT（BE-2 seq=124 报的「没取列」已闭合） |
| 持值 | `PortalModelRoute.java:12/30` | 类上 `@Data`；`private String enableThinking;` | ✓ 访问器齐；`enable_thinking → enableThinking` 由 `mapUnderscoreToCamelCase` 承接（同查询里已上线的 `api_host→apiHost` 反证，BE-2 复核一致） |
| 写键 | `PortalBailianChannel.java:128-132`（`buildPayload`） | `"0".equals(…)` → `payload.put("enable_thinking", false)`；`"1".equals(…)` → `put(…, true)`；**其它值不进 if 分支即省略该键** | ✓ 三态语义与已签口径一致，且未配置/脏值不改存量行为 |

`buildPayload` 的键序实测为 `model → messages → max_tokens(条件) → enable_thinking(条件) → stream=false`，键集为 `LinkedHashMap` ⇒ 省略分支不会留下 `null` 值键（这条要紧：若写的是 `put(key, null)`，兼容网关可能把它当显式参数而非缺省）。

## 二、单测在位且四态可判别（`PortalBailianChannelTest.java:130-145`）

逐行读到的断言：`'0' → assertEquals(Boolean.FALSE, …get("enable_thinking"))`；`'1' → assertEquals(Boolean.TRUE, …)`；**未配置（不设值）→ `assertFalse(…containsKey("enable_thinking"))`**；`''（脏值）→ assertFalse(…containsKey(…))`。
判据质量我认可两点：① 断的是**出参 Map 的键与值**，不是断方法被调用过——所以「代码写了但没接进链路」这种情况它挡得住；② null 与 `''` 分别走 `assertFalse(containsKey)`，把「省略」与「传了空值」区分开，这正是存量语义不被改坏的那条边界。
**我没有自己跑这套单测**（构建/跑测在 183 侧、且不是我这轮的职权动作）；运行结果我引两个独立申报：乔峰 `117/117`（`df89c21`）、虚竹在同版本 JDK 的**不同工作树**独立复跑 `Tests run: 117, Failures: 0, Errors: 0, Skipped: 0`（`15093e3`，含 `payloadEnableThinkingPassthrough`）。归属按申报人分列，不算我的一手。

## 三、现网可实测面的边界（PM 定的判据，我复述并确认无遗漏分支）

1. 库里 `agent_info.enable_thinking` **26 条全 `'0'`、无 `'1'` 行**（`docs/script/sql/portal/README.md:62`，BE-2 一手）⇒ ②′ 之后现网出站 payload **只会出现 `enable_thinking=false`**。**我读到 `false` 即判「预期正确」**，不判「开关没生效」。
2. `'1' → true` 那一支现网结构上不可实测（要验就得改数据＝触红线 2 / WP-15），其证据**只能**引上面那条四态单测。我已把这条写进 `side-effects.md` 第 13 项与对账表 §八.3，避免我自己或后来者做出一条必失败的断言。
3. `selectModelRoute` 是该读模型唯一产出点、`buildPayload` 是唯一载荷构造点（BE-2 静态复核，我按 `git show` 逐文件读过调用点：`:76` 调 `buildPayload`，无第二个构造点）⇒ 不存在「另一条路径绕开透传」的遗漏分支。portal mapper 侧零 `@Cacheable` ⇒ 切包后不会因旧缓存对象把 `enableThinking` 静默变 null（该类 `serialVersionUID = 1L`，有缓存时这条会静默而非报错，所以这条边界必须显式确认）。

## 四、顺带读到的两条相关事实（不属 ① 判据，登记备查）

1. **`payload.put("stream", false)` 是硬编码非流式**（`PortalBailianChannel.java:133`）——这正是 PM 定的超时重尾根因（非流式整段阻塞 × `max_output` × 60–88 tok/s）里的「非流式」那一半。本次透传只压掉思考开销，**没有改变阻塞形态**；结构性解法仍是 M5 的流式透传（负责人 Q3 选项 ④）。请 PM 在 ③ 报告里把这两件事分开写，别让人以为 DEF-THK-01 已解掉超时重尾。
2. `max_tokens` 仅在 `maxOutput != null && > 0` 时下发 ⇒ 若负责人按 Q3 选项 ② 把 `max_output` 改 4096，**该值会直接进 payload**，无需改码。这是「配置/数据变更」不是代码变更，我不碰，只把联动关系记下来供排期。

## 五、① 的结论与待办

- **结论**：DEF-THK-01 的透传在 `3df63a9` 上**代码级成立且判据可判别**（三段齐、四态断言在位、无遗漏分支、存量语义未被改坏）。0 额度、0 真调完成。
- **仍欠一步**（必须等 ②′）：现网 `buildPayload` 出参日志的一手形态。切包后我按定窗协议取，判据固定为「出站 payload 含 `enable_thinking=false`」。
- **原记「仍欠一步：现网出参日志」已撤销**——该证据在本件形态下**结构上不存在**，按第六节 1 改判为「间接闭合」，不留一个填不满的格子逼后人假填。
- 本记录不含任何口令/令牌/连接串；`api_key` 只出现在 SQL 列名位置，未取值、未打印（红线 C6）。

## 六、③ 运行时收尾与两处口径修正（2027-01-02 07:31 +08，依据 BE-2 seq=266/268 一手 + 我自己对本仓导出的复核）

1. **「现网 `buildPayload` 出参日志」这一格应从取证面删除，不是待补。** BE-2 在 6039 全量日志实测：含 `enable_thinking` 字样的行 **0**、`PortalBailianChannel` 这个 logger 全程 **0 行**（既无 `路由不完整` WARN 也无 `调用路由读取失败` ERROR）⇒ 该类**没有任何 payload 打印语句**，调日志级别也取不到。他逐条否掉的三条出路我认（调级别无效 / 加打印属改码重建 / 上游报文属负责人侧权限）。
   - 反向价值我采纳并升格为一条判据：**该 logger 零 WARN/ERROR 即「取到路由、未走 fail 分支、未进桩」的运行时签名**，与我侧的 `stubScenario` 零命中 + `totalTokens=687 ≠ 桩公式 604` 构成双来源。
   - 因此断言 ① 的定版措辞为：**「间接闭合（件内常量池命中 + 库侧 `agent=20021 → '0'` 一手 + 源码唯一写键分支 + 运行时零 fail 签名）」**，**不得写成「QA-1 已实测 payload 报文」**。
2. **断言 ② 的归因面按吞吐率复核后进一步收窄。** BE-2 seq=268 二 主动撤回他 seq=266 四.3 的「时长=最有力行为签名」，理由是每 token 速率修复前后同值；我用本仓 `code/qa/evidence/portal-invocation-export-20270102.md` 的原始行独立复算，**四个读数逐字吻合**：

   | id | agent | 修复前/后 | duration_ms | total_tokens | tok/s |
   |---|---|---|---|---|---|
   | 1011 | 20001 | 前 | 80710 | 6957 | 86.2 |
   | 1013 | 20003 | 前 | 99549 | 8214 | 82.5 |
   | 1016 | 20003 | 前 | 66343 | 5681 | 85.6 |
   | 1019 | 20021 | **后** | 7973 | 687 | **86.2** |

   - 我的两点补充（都与他结论同向）：① **同一 agent 20003 内部**修复前两笔就有 82.5 / 85.6 的 3.8% 散布，1019 的 86.2 落在这条噪声带里 ⇒ **无可判别的阶跃**；② 更硬的一条不靠跨 agent 比较——**1013（成功，99.5 s，8214 tok）与 1014/1015/1017（同 agent 超时，120 s，`total_tokens` 为 NULL）本身就在 20003 上构成体量序列**，说明 100–120 s 重尾是**产出体量 × 非流式整段阻塞**的结果，不是思考开关的固定开销。
   - ⇒ ③ 报告的断言 ② 判据最终定为：**「含修复件上该链路 7.97 s 完成、未触发超时线；与修复前同为 ~86 tok/s，不归因给 DEF-THK-01」**。DEF-THK-01 的定性是**契约正确性修复（库内开关不再失效）**，**不写进「超时已缓解」**；重尾的另一半（`stream=false`）仍是 M5/负责人 Q3④。
   - 未证实项按「未证实」随报告交负责人，**不花窗口里余下的 1 次**做 20003 同靶 A/B（与我在 seq=264 四 的「不自取」一致）。
3. **扣费侧证据链已闭合，且闭在不依赖 T0/T1 差值的形式上**：pre = 我侧同进程 SSE 一手 `usedCount 0→1`；post = BE-2 只读快照 `…50128` 行 `used_count=1 / total_count=5`；链接 = 额度行 `update_time` 与 1019 `create_time` **同为 07:26:41** 且 `cost_quota=1 ↔ Δused=1`；积分侧 `points` 恒 100、1019 关联流水 0 行 ⇒ `quota_type=1` 走额度不写积分，与契约自洽、非缺陷。BE-2 自报 T0 滞后 42 s（第一枪从 `code/qa/tools/` 跑，`run_v106.env_candidates()` 按 cwd 找 `.local-creds/db.env` 落位不到）⇒ **「差值」这一论证形式本轮作废**，我按上面四段咬合接受，不记作窗口内前后态对照。
4. **我点头把 BE-2 那两份 `INV03` 快照入本仓 `code/qa/evidence/`**，由他提 PR（我做 QA 侧 diff 复核，不代提交）。理由不是「多一事」，是**权威性**：`portal_free_quota` 的 id 区间 `[…50000, …59999]` 会被后台「演示重置」整体删除（DEF-RST-02，现全表 48 行、区间命中 48/48），**额度行 `…50128` 的 T1 读数只有这一份副本能长期存活**；侧证在 PR 合入前不记已交付。
5. 一条零额度的待补读数，已请 BE-2 出：**20001 / 20003 / 20021 三个 agent 的 `model_code` 映射**。上表的速率对照目前跨 agent，若三者同模型，则「同一模型前后速率同值」成立为**同模型对照**，② 的「不归因」结论从「强」升级为「确定」；不同模型则保留为「上限估计」。这决定我在报告里写哪一档措辞，不靠猜。

