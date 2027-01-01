-- QA 夹具账号：生成器签名分类 + 命名空间普查 + 归档=输入 + 显式主键删除集 + 删除前断言 + 活库冻结前置
-- v6  作者：乔峰(BE-1)  日期：2027-01-02
-- 状态：**设计定稿，本轮不执行**（活库 + 归属未结 + §Q7 判「阻塞-并发写者」）
-- 前序链：v1 8b151c51… → v2 43415607… → v3 20855e28… → v4 806a3172… → v5 40f09fec… → 本件（v5 内容就地升版为 v6）
--
-- v6 相对 v5 的四处改动（G1–G4 全部来自赵飞燕 seq=315 的实测否证）：
--   G1 **§Q2c 的 WHERE 复发 D2**：v5 写 `'^qa1_[a-z0-9]+[0-9]{14}$'`，base 段不容下划线 →
--      `qa1_pb_a…` / `qa1_pb_b…` 根本进不了 §Q2c，而 `pb_*` 正是 R-a 的唯一实例——
--      我在 §Q2 认下的纪律只落在写它的那一段，没落在同一文件的其余段落。已统一为 `[a-z0-9_]+`，
--      并新增 §Q0-D 一条可跑的 grep 一致性自检（她提议把「同一文件内同一字符集必须逐字一致」升成硬检查，采纳）。
--   G2 **§Q2c 的 verdict 顺序让 R-b 再次不可达**：`mixed` 抢在 R-b 之前，而旧 harness 的 `seq` 是**进程全局**
--      （同一次进程跨 base 共享递增计数器，库证：同一分钟内 `reg=1/dup=2/main=6/lo=7`），
--      所以「同 stamp 跨 base + 末两位递增」是 R-b 的**常态**、不是歧义态。
--      判别键从 `bases_` 换成**整串 digit_run 是否重复**（她的写法，我本地回测两对样本均对上，见 §Q2c 注）：
--      `count(distinct digit_run) < count(*)` → shared_stamp(R-a)；否则 `count(distinct 末两位) > 1` → inproc_seq(R-b)；
--      **`mixed` 整档删除**。
--   G3 **§Q7 窗长与条件都不够**：实测 cadence ≈ 20 分 09 秒，而 07:03:30 → 07:23:19 之间有 **19 分 49 秒静默**，
--      「≥10 分钟两次读数相等」若落在那段静默里会**假通过**、随后被 07:23 那轮推翻。
--      ⇒ 窗长加到 ≥25 分钟（seq=330 §二 已证「用观测间隔推窗长」不成立，故这只是必要条件，开窗依据＝参与方自证），并且加第二条并列条件：窗口内 `sys_logininfor` 对在册夹具账号**无新增行**
--      （本轮已出现「老账号被反复登录而不再建号」形态：`…kze11` 在 07:23:23 / 07:24:02 又各登录一次）。
--   G4 **所有枚数必须带读数时刻**：`rnd4_family` v5 报 5、seq=315 实测 **9**（07:23:19–07:23:39 又跑一轮，每轮 +4）；
--      基线 61→65→69 三漂。⇒ §Q4 归档件表头必须写 `readmark=<UTC>`；§Q1b 必须写明它自己的口径（见 §Q1b 注），
--      否则 PM 会拿 `ns:qa1_=62` 去「修订」§Q1/§Q2 的 65/69——那是分母不同源，不是矛盾。
--   G5（seq=330 §〇，赵飞燕实测否证我 v6 §六.6，**这条是乔峰账上的**）：
--      我写的「rnd4 九枚全部 `portal_invocation=0` → 百炼额度零消耗」在我自己的 readmark 之后 3 分钟就失效——
--      `1019 = qa1_fx202701012224kze11`，status=1 / duration_ms=7973 / total_tokens=687 / cost_quota=1 / refund_flag=0，
--      源 IP 192.168.31.183，是一次**真实上游调用**。全队起账因此由 9 改记 **10**（1008 + 1011–1019）。
--      错类与赵飞燕 seq=330 §〇.2 自记的那条同一条：**把「某一刻数过一次」当成「持续可证」**。
--      ⇒ 本件的 readmark 纪律自此不只覆盖「枚数」，也覆盖**否定式断言**：
--         凡「无 / 零 / 未触及 / 不含」类结论，必须写成 `<readmark=<UTC>>` + `<有效期=该读数窗口>`，
--         且不得在无新读数时跨窗引用。活库上的「0」是时点值，不是属性。
--
-- v5 相对 v4 的改动（F1–F5 = 她 §八 五条；F6–F8 = 我据她 §四/§六 补的结构性改动）：
--   F1 §Q2 `run_len=13` 必须带 tail 条件（v4 没带 → 07:03 新建的 4 行被静默吸进旧式桶）。
--   F2 §Q2c R-b 原写法不可达（`group by digit_run` 而两位 seq 长在 digit_run 内部 → 每组必然 rows_=1）。
--      改为 `group by substring(digit_run,1,12)` + `count(distinct substring(digit_run,13,2)) > 1`。
--   F3 **停用「第 N 式」计数生成器**：`form` 的分桶边界由「某个字符恰好是不是数字」决定，不是生成器边界（见 F6）。
--   F4 §Q7 活库前置：两次 `max(create_time)` 读数（跨一个观察窗）相等才允许执行删除；不等即判「阻塞-并发写者」。
--   F5 §Q4 明写归档粒度＝§Q2 **行级输出（含 user_id）**，禁止用聚合视图当归档件；并解释两个静默丢行机制
--      （E3 `group_concat` 跳 NULL；E7 `@@session.group_concat_max_len=1024` 拦腰截断）。本件另在首行显式抬升该上限。
--   F6 **rnd4 统一式**（她 §四，我本地确定性复现）：`qa1_ + base + ISO12 + rnd4 + seq1`。
--      同一枚生成器、同一批 stamp、同一个 rnd4 token，只因 token 首字符是字母还是数字，v4 把产物分到两个桶：
--        qa1_fx202701012224**kze1**1 → run_len=12 → third_12_alpha（v4 唯一被保护的那行）
--        qa1_reg202701012303**4cog**1..7 → run_len=13 → old_12_seq1（v4 的可删候选）
--      ⇒ 桶边界正是删除权限的边界，而边界落在字符类别上。**这是比 E1 更硬的一击**：分类法不能充当授权依据。
--   F7 两条不对称规则写进本件（v5 的授权模型基座）：
--      R-A **form/模式只可用于「排除」，绝不可用于「纳入」**；纳入删除集的唯一合法来源是 owner 签署的显式 user_id 集。
--      R-B 任何「本轮不得执行」的判定优先于任何「口径已谈拢」——口径正确不等于窗口安全。
--   F8 §Q1b 命名空间普查：`qa1_*` 只是夹具污染的一个子集（她 §六 实测另有 qa-e2e-* 81 / qa2_* 22 / fe1-* 4 / seed 15），
--      本件的 65 行不得被读成「夹具总数」。

SET SESSION group_concat_max_len = 1048576;   -- F5：聚合列默认 1024 会静默拦腰截断样本

-- ========== §Q0-D 文件内一致性自检（G1 的硬检查，发件前先跑这一条） ==========
-- 规则：**同一文件内同一字符集必须逐字一致**；本轮 §Q2 与 §Q2c 的分歧正是没人检查这条造成的。
-- 做法（在归档目录下执行，期望只列出正则本体出现处、且 base 段一律为 [a-z0-9_]+）：
--   grep -n 'qa1_\[' fixture-attribution-and-cleanup-v6.sql
-- 判读：任何一行出现 '^qa1_[a-z0-9]+' （缺下划线）即为不一致 —— v5 的 §Q2c 正是这样漏掉 pb_a/pb_b 的。
-- 另一条同样便宜的自检：正则里的 {12}/{14}/{4} 位数必须与注释描述一致，改一处就全文对一遍，不要只改触发讨论的那段。

-- ========== §Q0 根因备忘（已结案） ==========
-- sys_user.user_name 的 24 字符 = 应用层写入截断：PortalAccountServiceImpl.java:367
--   （:365 javadoc 写 30；:371 randomSuffix(30-base.length()) 的 width 形参被忽略 :392；:379 generateNickname 另套规则）
-- ⇒ DEF-REG-02（P3 + P4）一并收；本轮不改（会换掉全队按 user_name 键控的历史读数形态）。
-- 她 §五 又给了一条活证：`qa1_fx202701012224kze11@` 作为 user_name 在 07:01/07:03 被反复登录——
--   24 字符截断值正在当显示身份用，这就是 DEF-REG-02 的现实代价，不是纯洁性问题。

-- ========== §Q0-B develop 已入库的 harness 默认值把全队吸进同一个命名空间（本 Run 新取证） ==========
-- git show github/develop:code/qa/api/lib/config.js:51  →  prefix: process.env.QA1_PREFIX || 'qa1_',
-- git show github/develop:code/qa/api/lib/domain.js:9-10 →  slice(0, 12) + 进程内 seq（分钟精度，即「旧式」本体）
-- 同值实测也在别棵树：wt-be1-m4key/code/qa/api/lib/config.js:51、wt-be2-wp04/code/qa/api/lib/config.js:21
-- ⇒ 任何人从 develop 新检出并跑这套 harness，都会 (1) 用分钟精度 stamp 造歧义，(2) 把号建进 `qa1_` 命名空间。
-- ⇒ 「前缀 = 归属」在源码层面就不成立；环境变量名本身（QA1_PREFIX）也是 QA-1 专名被别角色复用。
-- ⇒ 这就是 `QA_NS` 第二笔必须改 **domain.js/config.js 本体**（而不是加旁路文件）的取证依据。

-- ========== §Q0-C 为什么 §Q5 本轮不执行（事实级，不是口径级） ==========
-- 1) 活库：同一份查询两次读数从 61 涨到 65（复核与执行之间还会继续漂）→ 主键集在生成后即失效。
-- 2) 争议账号正在被登录（她 §五：06:24:37 / 06:25×3 / 06:27:15 / 07:01:23-24 / 07:03:06-13，源 IP = 183 本机）。
--    删它 = 改掉一条仍在被使用的物证状态，且会打断别人正在跑的读数。
-- 3) 生成器边界与删除边界不重合（F6）：v4 的 R2 只挡住了 5 行里的 1 行。
-- ⇒ 执行前置改为 §Q7；未过 §Q7 不得碰 §Q5。

-- ========== §Q1 可见性拆两列（沿用 v4） ==========
select (select count(*) from sys_user where user_name like 'qa1%')                          as by_user_name,
       (select count(*) from sys_user where login_email like 'qa1\_%')                       as by_login_email,
       (select count(*) from sys_user where user_name like 'qa1%' and login_email is null)   as email_null,
       (select count(*) from sys_user where user_name like 'qa1%'
                                         and login_email is not null
                                         and login_email not like 'qa1\_%')                  as email_prefix_mismatch;
-- v4 实测（seq=295 §一）：基线已由 61/54/1/6 变为 **65**/…/1/…，等式仍成立；差值是新建行，不是判定变化。

-- ========== §Q1b 命名空间普查（F8；PM 落 V3.67 用这一张，别用 §Q1） ==========
select case when login_email like 'qa1\_%'      then 'ns:qa1_'
            when login_email like 'qa-e2e-%'    then 'ns:qa-e2e-'
            when login_email like 'qa2%'        then 'ns:qa2_'
            when login_email like 'fe1%'        then 'ns:fe1-'
            when login_email like '%@eztravia.com' then 'ns:seed-demo'
            when login_email is null            then 'ns:(email_null)'
            else 'ns:other' end                       as ns,
       count(*)                                       as rows_,
       min(create_time)                               as first_seen,
       max(create_time)                               as last_seen,
       (max(create_time) > now() - interval 10 minute) as still_creating
from sys_user
group by ns
order by rows_ desc;
-- 参照（她 §六 今日实测）：qa1_ 64｜qa-e2e- 81（@qa.example.com 52 + @qa2.example 29）｜qa2_ 22（本 Run 期间仍在建）｜
--   fe1- 4｜seed/其他 15。**结论：前缀隔离 ≠ 命名空间隔离**——`uk_login_email` 是全表唯一索引，
--   多套生成器共享同一个键空间；`qa-e2e-*@qa2.example` 与 `qa2_*` 已经在互相占位。
--   定版建议（给 PM）：命名空间 = **前缀 + 域名 + 时间戳格式** 三者一起声明，每套各自一条互斥 `like` 判式。
-- ⚠ 口径声明（G4，防被「修订」）：本查询**只看 login_email**；而 §Q1/§Q2 是 `user_name OR login_email`。
--   所以 `ns:qa1_` 的 62 与 §Q1/§Q2 的 65/69 **不是矛盾、是分母不同源**（差异来自 login_email IS NULL / 不合前缀的行）。
--   请把本条读数当成独立口径记录，**不要用 62 去修订 65**；两条都必须带各自 readmark。
-- ⚠ 另：`qa2_` 十分钟 +32（seq=315 实测 54，07:14 时是 22），且 `qa2-tqzi5*` 仍压在 `qa2.example` 域名——
--   与 `qa-e2e-*@qa2.example`（29 行）共享同一个 `uk_login_email` 键空间。**前缀隔离 ≠ 命名空间隔离**在这两组上同时成立。

-- ========== §Q2 生成器签名分类（纯字符串函数；F1 已修；**结论只作调查线索，不作授权**） ==========
select s.user_id,
       coalesce(s.local_part, '(NULL:login_email)') as local_part,
       coalesce(s.base, '-')                        as base,
       s.lp_len, s.run_len,
       coalesce(s.digit_run, '-')                   as digit_run,
       coalesce(s.tail, '-')                        as tail,
       case
         when s.local_part is null                                        then 'email_null_row'
         -- F6 统一式优先：rnd4 族（ISO12 + 4 位 token + 1 位 seq），不依赖 token 首字符类别
         when s.local_part regexp '^qa1_[a-z0-9_]+[0-9]{12}[a-z0-9]{4}[0-9]$' then 'rnd4_family'
         when s.run_len = 12 and s.tail regexp '^[a-z]'                    then 'legacy_third_like'   -- 归并进 rnd4_family，保留仅作对账
         when s.run_len = 12 and s.tail = ''                              then 'bare_12_noseq'
         when s.run_len = 13 and s.tail = ''                              then 'old_12_seq1'          -- F1：加了 tail 条件
         when s.run_len = 13                                              then 'unknown_13_tailed'    -- F1：以前会静默进旧式
         when s.run_len = 14 and s.tail = ''                              then 'ambiguous_14'
         when s.run_len = 14                                              then 'ambiguous_14_tailed'
         when s.run_len >= 15 and s.tail <> ''                            then 'new_14_seq_rnd'
         when s.run_len >= 15                                             then 'new_14_seq_only'
         when s.run_len is null
              and s.tail8 regexp '^[0-9a-z]{8}$'
              and conv(s.tail8, 36, 10) between 1767225600000 and 1830297600000 then 'epoch36_base36'
         else 'unknown'
       end                                          as sig,
       case when s.run_len = 14 and s.tail = ''
            then (cast(substring(s.digit_run, 13, 2) as unsigned) = mod(s.utc_sec, 60)) end as sec_hint   -- 仅注记
from (select u.user_id,
             substring_index(u.login_email, '@', 1)                                 as local_part,
             char_length(substring_index(u.login_email, '@', 1))                    as lp_len,
             regexp_substr(substring_index(u.login_email, '@', 1), '[0-9]{12,16}')  as digit_run,
             char_length(regexp_substr(substring_index(u.login_email, '@', 1), '[0-9]{12,16}')) as run_len,
             substring_index(substring_index(u.login_email, '@', 1),
                     coalesce(regexp_substr(substring_index(u.login_email, '@', 1), '[0-9]{12,16}'), ''), -1) as tail,
             substring_index(substring(substring_index(u.login_email, '@', 1), 5),
                     coalesce(regexp_substr(substring_index(u.login_email, '@', 1), '[0-9]{12,16}'), ' '), 1) as base,
             right(substring_index(u.login_email, '@', 1), 8)                       as tail8,
             unix_timestamp(u.create_time)                                          as utc_sec,
             u.create_time
      from sys_user u
      where u.user_name like 'qa1%' or u.login_email like 'qa1\_%') s
order by s.create_time, s.user_id;
-- 判式为什么不再需要「另算 flag」自检：sig 是单值 CASE，且各档按 run_len 不相交区间 + tail 二分为结构互斥。
-- 本轮真实风险不是重叠而是**落空**（v4 的 F1/F6 都是落空），所以自检重点是对账 + 逐 sig 抽样人工看。
-- ⚠ base 段一律写 `[a-z0-9_]+`（含下划线）：现网实测 base 有 `pb_a` / `_live` / `poor2` / `c1a` 等形态。
--   我 v5 初稿写的是 `[a-z0-9]+`，本地复算即漏掉 `qa1_pb_a2027…kze11` 与 `qa1__live2027…cog3` 两形——
--   **这正是赵飞燕 v1 拦我的 D2（base 假定纯字母）在同一件里的复发**，改法与原因都记在她 seq=235 §二.2。
--   凡新增结构式，请先拿现网真实 base 跑一遍再发，别拿手挑的样本自证。
-- v5 预期变化（可判定的验收点，若一字不差说明改动没生效）：
--   v4 的 `third_12_alpha` 1 行 + `old_12_seq1` 里 07:03 那 4 行 → 合并为 **`rnd4_family`**（v5 预期 5 行；seq=315 实测 9、seq=330 实测 10，**枚数随轮增长，一律带 readmark**）；
--   `old_12_seq1` 应回落到 41 量级；`unknown` 不应再含带字母尾的 13 位行。

-- ========== §Q2b 对账自检（可直接跑） ==========
select (select count(*) from sys_user
         where user_name like 'qa1%' or login_email like 'qa1\_%')             as source_rows,
       (select count(distinct user_id) from sys_user
         where user_name like 'qa1%' or login_email like 'qa1\_%')             as source_ids,
       (select count(*) from sys_user
         where (user_name like 'qa1%' or login_email like 'qa1\_%')
           and substring_index(login_email,'@',1) is null)                     as email_null_rows,
       'expect source_rows = source_ids'                                       as expectation;
-- 可证与不可证要说清：§Q2 的派生表与 §Q1 用同一条 WHERE，所以「分类不掉行」是构造性质，不值得为此再写一遍计数；
-- 真正会错的是**分错档（落空）**，而那只能靠下面的逐 sig 计数 + Σ == source_rows + 人工抽样发现。
-- 自检 2（逐 sig 计数 + 行级样本）：把 §Q2 去掉 order by 原样包一层后
--   select sig, count(*) rows_, count(distinct user_id) ids_,
--          group_concat(local_part order by user_id separator ' | ') samples
--   from ( <§Q2 主体> ) t group by sig order by rows_ desc;
--   Σrows_ 必须等于本条 source_rows；任何 sig 非零的「落空档」逐行落表。**归档请用 §Q2 行级输出，不要拿这条聚合视图（F5）。**

-- ========== §Q2c ambiguous_14 的同批兄弟行裁决（F2 已修可达性） ==========
select substring(x.digit_run, 1, 12)                          as stamp12,
       count(*)                                               as rows_,
       count(distinct substring(x.digit_run, 13, 2))          as seq_candidates_,
       count(distinct x.base)                                 as bases_,
       group_concat(distinct coalesce(x.base,'(null)') order by x.base separator ',')                 as base_set,
       group_concat(distinct coalesce(x.local_part,'(NULL)') order by x.local_part separator ' | ')    as members,
       case when count(distinct x.digit_run) < count(*)
                 then 'shared_stamp (R-a 推断，非确证)'
            when count(distinct substring(x.digit_run, 13, 2)) > 1 then 'inproc_seq (R-b)'
            else 'ambiguous_14 (R-c 不删)' end                as verdict
-- G2：判别键从 bases_ 换成「整串 digit_run 是否重复」。旧 harness 的 seq 是**进程全局**（库证：同一分钟内
--   reg=1 / dup=2 / main=6 / lo=7 —— 一次进程跨 4 个 base 共享一个递增计数器），所以「跨 base + 末两位递增」
--   是 R-b 常态，用 bases_>1 判 R-a 会把 R-b 挤成 mixed（v5 实测唯一存活组就落错了）。
--   本地回测：pb 对（整串 20270101211957 相同 → distinct_runs 1 < rows 2）→ R-a ✓；
--             c1a/dup 对（整串不同、末两位 15/16）→ R-b ✓；mixed 档已整条删除。
from (select u.user_id,
             substring_index(u.login_email,'@',1) as local_part,
             regexp_substr(substring_index(u.login_email,'@',1), '[0-9]{12,16}') as digit_run,
             substring_index(substring(substring_index(u.login_email,'@',1),5),
                     coalesce(regexp_substr(substring_index(u.login_email,'@',1), '[0-9]{12,16}'),' '), 1) as base
      from sys_user u
      where (u.user_name like 'qa1%' or u.login_email like 'qa1\_%')
        and substring_index(u.login_email,'@',1) regexp '^qa1_[a-z0-9_]+[0-9]{14}$') x
group by stamp12
order by rows_ desc, stamp12;

-- ========== §Q3 归属与计数分列（阈值 100；三态归属） ==========
select i.id                                                   as invocation_id,
       i.user_id,
       coalesce(substring_index(u.login_email,'@',1), '(NULL:login_email)') as account,
       u.user_id is null                                       as user_row_missing,
       u.login_email is null                                   as email_missing,
       i.status, i.duration_ms, i.cost_points, i.cost_quota, i.refund_flag, i.total_tokens,
       i.create_time,
       (i.duration_ms >= 100 and i.status in ('1','2','3'))    as counts_as_live_v2,
       (i.duration_ms >= 1000 and i.status in ('1','2','3'))   as counted_by_rejected_v1
from portal_invocation i
         left join sys_user u on u.user_id = i.user_id
where i.id >= 1001
order by i.id;
-- 起账 9（1008 + 1011–1018）不受归属争议影响；受影响的是「谁的 9 次」。
-- 三态归属：确证是 QA-1 = 1014/1015/1016/1018｜已排除 QA-1、未指向任何人 = 1013/1017 与 rnd4 族建号｜两说 = 1012。
-- 门禁台账未受本批新号影响（她 §十 实测：portal_invocation 仍 18 行、max(id)=1018、max(create_time)=06:16:07 ✓）。

-- ========== §Q4 归档＝§Q5 的输入（粒度已锁死为行级） ==========
-- 1) §Q2 **行级输出**落 tsv（含 user_id, local_part, base, sig）→ qa1-fixture-inventory-<UTC>.tsv
-- 2) §Q3 落 tsv → qa1-invocation-attribution-<UTC>.tsv
-- 3) 两份 sha256sum 进台账
-- 4) inventory 里对 rnd4 族逐行标注「归属/识别未结，禁止删除」
--    枚数不是静态事实：v5 报 5、seq=315 实测 **9**（07:23:19–07:23:39 又跑一轮，每轮 +4）
--    ⇒ 归档件**表头第一行必须写 `readmark=<UTC>`**；台账里任何枚数/行数都必须带读数时刻，否则下一位读者会当它是静态事实
--    ⇒ 本轮实测基线已三次漂移：61 → 65 → 69
-- **禁止用 §Q2b 自检 2 的聚合视图当归档件**：两个静默丢行机制都会让它残缺——
--   E3 `group_concat` 跳过 NULL（唯一 email_null 行会整条消失）；
--   E7 `@@session.group_concat_max_len` 默认 1024（她实测样本在 1024 字节处被拦腰截断，45 行只出 44 个）。
--   残缺的「主键级冻结」文件比没有文件更危险，因为 §Q5 的删除集正是从它生成。

-- ========== §Q5 写路径（本轮不执行；纳入必须 owner 签署的显式主键集，R-A） ==========
-- 唯一合法输入：§Q4 行级归档件里、由账号归属人**逐枚签署**的 user_id 列表。
-- 三条进集规则（不变）：R1 owner 确证；R2 未结案线索一律排除；R3 有 invocation 行的 user_id 必须先完成主键级冻结。
-- 本轮**明确不进**（她 §八.3 已扩到 5 行）：
--   rnd4_family 全族 = qa1_fx202701012224kze11 / qa1_reg…cog1 / qa1_dup…cog2 / qa1_lo…cog6 / qa1_c1a…cog7
--   待查 2 枚（…22111 / …22121）、ambiguous_14 的 R-c 行、bare_12_noseq、unknown（qa1int/qa1low/qa1ops/qa1py06049500）
-- 排除侧可以用模式（R-A 的不对称性），纳入侧不可以：
--   and substring_index(login_email,'@',1) not regexp '^qa1_[a-z0-9_]+[0-9]{12}[a-z0-9]{4}[0-9]$'
-- start transaction;
--   -- 前置：§Q7 通过 + §Q6 返回 0 行
--   delete from portal_credit_account where user_id in (<ids>);
--   delete from portal_free_quota     where user_id in (<ids>);
--   delete from sys_user_role         where user_id in (<ids>);
--   delete from sys_user_post         where user_id in (<ids>);
--   delete from sys_user              where user_id in (<ids>);
-- commit;   -- 跑完第 1 条先核行数变化 == 预期
-- 不删 portal_invocation / sys_logininfor / sys_oper_log（台账与审计是唯一权威口径）。
-- 不进 PortalDemoAdminServiceImpl.reset()（生产包不得携带按命名习惯删用户的启发式）。

-- ========== §Q6 删除前断言（名单已按 F6 扩到 rnd4 全族；期望 0 行） ==========
select user_id, user_name, coalesce(login_email,'(NULL)') as login_email
from sys_user
where user_id in (<ids>)
  and ( user_name in ('qa1int','qa1low','qa1ops')
        or login_email in ('qa1low@local.test','qa1ops@local.test')
        or substring_index(login_email,'@',1) regexp '^qa1_[a-z0-9_]+[0-9]{12}[a-z0-9]{4}[0-9]$'  -- rnd4 全族
        or login_email like 'qa1py%'                                                              -- 未识别生成器物证
        or login_email like 'qa1\_fx202701012211%' or login_email like 'qa1\_fx202701012212%' );  -- 待查 2 枚
-- 断言的价值不在名单本身（名单会变），而在于删除集的正确性不依赖「命名恰好不撞」。
-- 注意：本条用的是 §Q2 的 rnd4 结构式，所以**它跟着签名走**，不会再出现「v4 只挡住 5 行里的 1 行」。

-- ========== §Q7 活库冻结前置（G3 + seq=330 §二 撤窗长；本轮不通过） ==========
-- ⚠ 窗长不是充分条件（赵飞燕 seq=330 §二 撤回她自己的 40 分钟推法，我 v6 的写法一并降格）：
--   实测三轮间隔 38m34s / 20m09s / **3m31s**，不收敛 ⇒ 「用观测间隔推窗长」这个方法本身不成立。
--   下面 `≥25 分钟` 只是**必要条件**（防极短窗），**开窗依据只能是参与方自证停跑**（双证），不是窗长。
-- 条件 1（建号静默）：两次 max(create_time) 相等，观察窗 ≥ 25 分钟（必要而非充分）。
select (select max(create_time) from sys_user
         where user_name like 'qa1%' or login_email like 'qa1\_%')   as t_readmark_1;
-- 窗后再读一次：
--   select (select max(create_time) from sys_user
--            where user_name like 'qa1%' or login_email like 'qa1\_%') as t_readmark_2;
-- 为什么 10 分钟不够（她的实测）：cadence ≈ 20 分 09 秒，而 07:03:30 → 07:23:19 之间有 **19 分 49 秒静默**——
--   落在静默段里的短窗会判「通过」，随后被下一轮推翻。**假通过的窗比没有窗更危险**，因为它会被写进台账当放行依据。
-- 条件 2（登录静默，与条件 1 并列、缺一不可）：窗口内 `sys_logininfor` 对在册夹具账号**无新增行**——
--   本轮已出现「不再建号、但反复登录老账号」的形态（`…kze11` 于 07:23:23 / 07:24:02 各登录一次，含一次密码错误），
--   只查 max(create_time) 抓不到它。
select count(*) as login_rows_in_window
from sys_logininfor l
where l.login_time between <window_start> and <window_end>
  and ( l.user_name like 'qa1%'
        or l.user_name in (select user_name from sys_user
                            where substring_index(login_email,'@',1) regexp
                                '^qa1_[a-z0-9_]+[0-9]{12}[a-z0-9]{4}[0-9]$') );
-- 条件 3（命名空间静默）：§Q1b 的 still_creating 对**每个** ns 都为 0（实测 qa-e2e-/qa1_/qa2_ 三个都是 1）。
-- 三条同时满足才允许进 §Q6/§Q5；任一不满足 → 本轮判「阻塞-并发写者」并**顺延不重开窗**，台账不得记「通过」。
-- 另给 PM 的机制性建议（我这条比观察窗更根本）：观察只能证「这段时间没写」，不能证「没人会写」——
--   已实测的静默间隔就有 19 分 49 秒。所以窗口应当**双证**：观察窗（≥25 分钟，必要非充分）+ 参与方自证停跑（唯一开窗依据）（QA-1/QA-2/FE 各一句）。
--   否则我们永远在赌「静默」与「两轮之间」的区别。
-- 本轮实测（seq=315）：t_readmark_1=07:23:39、db_now=07:24:29（距建号仅 50 秒）；still_creating 三 ns 均为 1
--   ⇒ **§Q7 不通过 → §Q5 本轮不执行**。
