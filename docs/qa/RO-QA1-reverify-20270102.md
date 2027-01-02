# RO-QA1 · 复验小窗报告（fix2＋OSS 注入，2027-01-02）

R-QA1-REVERIFY｜14/14 PASS｜PR（test/R-QA1-reverify）＋本文＋evidence/RO-QA1-reverify-merged.json｜交 PM 合入定案

- 被测：6039@develop 559ca32（代码头 0c59358，jar sha256 2b3bd5e2…，PID 23416）｜OSS：sys_oss_config id=3 启用行 domain=super-trade-fat.oss-cn-beijing.aliyuncs.com（R-08 域形，PM 19:04 注入确认）
- 纪律：`--only=^RO3-…$` 精确分批（1 门禁+EVICT / 2 FIELDSWIPE / 3 OSS / 4 窗末）；本窗**零真调**（22/500 封账未动，portal_invocation 无新增，末核=窗初 73 行）。

## 一、EVICT-01 关闭判定 → **关闭**

- RO3-V01：`portal.media.image.maxSizeMb` 5→8 保存 → 公开 GET policy **即时=8**；**同刻**上传 6MB png 过限成功入 OSS（上传层与公开端点一致）→ 复位 5 → 即时=5 → 再传 6MB 拒「文件大小超过图片上限 5MB」（收紧亦即时）。
- RO3-V02：allowedDomains 加白两域 → 即时拆分回显；空串复位 → 即时 `[]`。
- RO3-V03：video.maxSizeMb 200→1 即时生效（拒 2MB，文案随新值）→ 复位 200 即时。
- 对照上窗 FAIL 签名（>350s 不收敛、双源不同值）：乔峰跨 `*:sys_config` 命名空间驱逐修复在运行态成立。

## 二、FIELDSWIPE-01 关闭判定 → **关闭**

- RO3-W01：20010 A 绑 qianwen→切 B→单字段 prompt 后，B 态 `PUT /portal/admin/agent`（body 不含 fields）→ 200＋prompt 字段仍 del_flag='0'（不再软删）、置灰 model_id 保原值（F06 同源复绿）。
- RO3-W02：显式 `fields:[]` → 清空生效；显式两字段 → 整体覆盖；`PUT /{id}/fields` 语义不变。
- RO3-W03：A 态 PUT 不含 fields → 保留（回归护栏）。
- RO3-W04：列表 accessMode 筛选＋公开出参零泄（F08/F09 同源回归）。
- 过程记录：首轮 W01/W02 FAIL 均为我套件断言伪影（活/软删行未分滤＋@RepeatSubmit 3s 窗内连发 fields PUT 500），修过滤＋pacing 后全绿；产品面无一复现。

## 三、OSS 探针（解 BLOCK 名单全绿）

| 用例 | 结果 | 关键读数 |
|---|---|---|
| RO3-O01（A01 面） | PASS | png 上传 200；url host=`super-trade-fat.oss-cn-beijing.aliyuncs.com`＝policy.ossHosts[0]＝sys_oss_config.domain（R-08 精确匹配）；prefix 路径 `/portal/...`；匿名 GET 200＋字节一致；mediaType/ext/ossId 出参合规 |
| RO3-O02（A02 面） | PASS | article 域 200 |
| RO3-O03 | PASS | mp4 6MB（限额内）200 video；公开可读 |
| RO3-O04（A10/I04 面） | PASS | sys_oss qa1rv 行≥3；`@Log(title=门户媒体上传)` ≥3；oper_param 零密钥字段名/值形态；链响应零凭据扫描 CLEAN |
| RO3-O05（拒案族） | PASS | 空文件/缺省/越域 bizType/`.exe` 文案含参数现值/顺序①先于②/lowpriv 403/ops article 403/门户令牌 401/大写 .JPG 不误拒 ext 归一——9 项全复确认 |
| RO3-H04（解 BLOCK） | PASS | reset 前后 sys_oss 行数与 qa1rv 清单 diff **零删除**（对象与行保留，符合 §11.7） |
| RO3-Z01（窗末清理） | PASS | 产品路径 `DELETE /resource/oss/{ids}` 清行后对象仍公开可读（不物理删 OSS 对象 ✓）；qa1rv 活行=0 |

## 四、G2 参数双值台账

| 键 | 窗初 | 窗内 | 窗末（Z01 库面复验） |
|---|---|---|---|
| portal.media.image.maxSizeMb | 5 | →8→5→（V01 内再 8→5） | **5 ✓** |
| portal.media.allowedDomains | '' | →两域→'' | **''（空）✓** |
| portal.media.video.maxSizeMb | 200 | →1→200 | **200 ✓** |

## 五、缺陷板

- 关闭：DEF-RO-EVICT-01（P1）、DEF-RO-AGENTSAVE-FIELDSWIPE-01（P1）。
- 定案：DEF-INV-SSEACCEPT 归属=67dac22(DEF-SSE-01) 修复（乔峰核证），PortalToolErrorEnvelopeTest 已固化；406 裸 R.fail 分支残留不阻塞（维持 PM 口径）。
- 无新开缺陷。OBS：fields PUT 与 agent PUT 连续操作撞 @RepeatSubmit（3s 窗）——建议前端/文档侧知会，非缺陷（防重放设计本意）。

## 六、BLOCK / 残留（窗闭仍开）

- F15/F17（取消/长超时观测）：真调预算纪律 BLOCK，待二次签发或 stub 窗。
- F16：本窗零真调，无新判别样本（维持 BLOCK）。
- 多节点 Caffeine 副本不在单机驱逐范围（乔峰报备，单节点 6039 无影响）。
- V1.0.11 占位 URL 回写：待 PM 排（虚竹上传＋乔峰改 SQL，B9 授权）。
- 外部真人面 inv 1072 已按 PM 口径计 22/500，归属未定案继续观察。

## 七、证据

- 套件：`code/qa/api/suites/96-ro-reverify.js`（本分支）
- 执行日志（私目录）：rv-batch1b/2b/3/4.log（含首轮 1/2 伪影记录 rv-batch1.log/rv-batch2.log）
- 6039 日志：be2-ops-6039/6039-559ca32.log（本窗请求面）
- 库面终态：inv=73 无新增、sys_oss qa1rv=0 行、20010=0/120/NULL＋4 种子字段、portal.media 六键=种子、chat_model qianwen 行在
