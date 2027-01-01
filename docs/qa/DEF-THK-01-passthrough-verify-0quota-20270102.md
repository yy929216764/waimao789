# DEF-THK-01｜① 的 0 额度核验记录（QA-1 一手·源码级，2027-01-02 07:22 +08）

- 执行人：赵飞燕（QA-1）｜授权：PM seq=234 二.1「你的 ① 现在就可以跑——纯读单测与出参证据，0 额度、不必等 ②′」
- 读取对象：`gssh/develop` @ **`3df63a9`**（PM 报的头；我 `git ls-remote` 实测一致）
- 手段：**只读 git 取仓内文件 + 逐行读**。未执行 `mvn`（构建与跑测是 BE-1/BE-2 的一手，我引其读数并标归属），**未发任何真实调用**，真调 **0 次**，不占窗口
- 定位：这是**源码级核验**，不是运行时核验。运行时那一步（现网 `buildPayload` 出参日志）按 PM 口径等 ②′ 切包后再打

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
- 本记录不含任何口令/令牌/连接串；`api_key` 只出现在 SQL 列名位置，未取值、未打印（红线 C6）。
