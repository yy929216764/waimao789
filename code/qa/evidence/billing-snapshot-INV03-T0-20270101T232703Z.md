# 计费侧取证快照 · INV03-T0

- 生成时刻（UTC）：20270101T232703Z ｜ 库侧 now()：2027-01-02 07:27:04
- 覆盖 user_id：2139125662232367106 ｜ agent_id 过滤：20021
- 工具：`code/qa/tools/snapshot_billing.py`（只读；SELECT + rollback；schema 守卫 `waimao789`；不含连接串与任何口令）
- 依据：PM V3.55 六.2 ——「扣费成功」的账面必须带窗口内快照。

## 清理区间自证（DEF-RST-02）

演示重置会删除 `portal_free_quota` 中 id ∈ [2300000000000050000, 2300000000000059999] 的行。本次快照落盘后，任何人再跑重置都不会影响**本文件已记录的行值**，但会抹掉库内原行，因此下表即窗口内唯一凭据。

| 指标 | 值 |
|---|---|
| 清理区间内行数 | 48 |
| 清理区间 min(id) / max(id) | 2300000000000050001 / 2300000000000050145 |
| 全表行数 / max(id) | 48 / 2300000000000050145 |

## portal_free_quota（额度抵扣侧）

| id | user_id | agent_id | period | quota_type | total_count | used_count | refund_count | create_time | update_time |
|---|---|---|---|---|---|---|---|---|---|
| 2300000000000050128 | 2139125662232367106 | 20021 | ALL | 1 | 5 | 1 | 0 | 2027-01-02 06:25:47 | 2027-01-02 07:26:41 |

## portal_credit_record（积分流水侧）

_(0 rows)_

## portal_credit_account（账户余额）

| user_id | points | total_earned | total_used | version | last_change_time |
|---|---|---|---|---|---|
| 2139125662232367106 | 100 | 100 | 0 | 1 | 2027-01-02 06:24:36 |

## portal_invocation（调用终态）

| id | user_id | agent_id | status | fail_reason | cost_points | cost_quota | refund_flag | duration_ms | create_time | update_time |
|---|---|---|---|---|---|---|---|---|---|---|
| 1019 | 2139125662232367106 | 20021 | 1 |  | 0 | 1 | 0 | 7973 | 2027-01-02 07:26:41 | 2027-01-02 07:26:49 |

## 判读要点

- `used_count` 增量应等于本次 `done.costQuota`；`points` 负值增量应等于 `costPoints`。
- 若 `quota_type=2` 或 `points_per_call=0`，该样本**结构上无法证明扣费**，不得记 PASS。
- 若本节行数为 0 而 `portal_invocation` 有 `cost_quota=1` 的行，先怀疑「额度行落在清理区间被删」，再怀疑计费缺陷。
