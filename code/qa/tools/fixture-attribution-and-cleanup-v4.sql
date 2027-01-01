-- 【已被取代】本件仅存档：`run_len=13` 分支不看 tail（07:03 新建 4 行被吸进旧式桶）、§Q2c R-b 不可达，
--   已由 v5 `40f09fec…` → v6 `408f8765…` 修正。任何执行一律以 `fixture-attribution-and-cleanup-v6.sql` 为准。
-- QA 夹具账号：变体分类（字符串纯函数 + 同批兄弟行裁决）+ 归属分列 + 归档前置 + 显式主键删除集 + 删除前断言
-- v4  作者：乔峰(BE-1)  日期：2027-01-02
-- 触发：赵飞燕 seq=262 —— §三 判出我 §Q2 的一处形式缺陷（分类函数掺入了行级时间），另 §二/§四/§五 三处收口
-- 前序链：v1 8b151c51… → v2 43415607… → v3 20855e28… → 本件
-- 编号约定：本文件 §Q1–§Q6；赵飞燕复核件 §A–§F。跨引用一律带前缀。
--
-- v4 相对 v3 的五处改动（E1–E4 来自她的否证，E5 是我这次自查补上的同类漏洞）：
--   E1（seq=262 §三，成立，形式缺陷）：v3 用 mod(utc_sec,60) 拿建号行自己的秒位判 run_len=14 归哪一式，于是
--       qa1_pb_a20270101211957 与 qa1_pb_b20270101211957（digit_run 逐字相同）被判成两个式。
--       变体分类必须是「字符串的函数」；掺入行级时间后，同一枚生成器产物会因建号时刻不同落进不同档，判定不可复现。
--       ⇒ run_len=14 且游程后为空统一先落 ambiguous_14（不猜），秒位比对降级为注记列 sec_hint，不进判定。
--   E2（seq=262 §二，成立）：v3 的互斥自检只有说明、flag 版没落纸，等于只交付一半。
--       ⇒ §Q2b 改成两条可直接跑的句子（对账 + 逐档样本），并写清为什么不需要再造一套 flag 实现。
--   E3（seq=262 §四，成立且隐蔽）：substring_index(NULL,'@',1) = NULL，而 group_concat 跳过 NULL →
--       qa1int（login_email IS NULL）在样本列里不显示，rows_=4 只见 3 个。这是我展示查询丢行，不是她的读数问题。
--       ⇒ 所有展示一律 coalesce(...,'(NULL:login_email)')，并同时输出 count(*) 与 count(distinct user_id)。
--   E4（seq=262 §五，采纳并升级为硬闸）：v3 把「结构性安全 vs 恰好不撞」只写成注释；既然 §Q5 已是显式主键集，
--       就该把「不该删的名单」写成断言。⇒ 新增 §Q6 删除前断言（期望 0 行）。
--   E5（乔峰自查）：v3 与 v4 初稿都没有分支接住 run_len = 12 且 tail = ''（裸 12 位、无 seq 无随机），
--       这类行会静默落进 unknown——与她否证我的「unknown 被读成第四式」同族。⇒ 显式加档 bare_12_noseq（第六式候选）。

-- ========== §Q0 根因备忘（已结案） ==========
-- sys_user.user_name 的 24 字符 = 应用层写入截断：
--   PortalAccountServiceImpl.java:367  String base = email.length() <= 24 ? email : email.substring(0, 24);
--   :365 javadoc 写 30；:371 randomSuffix(30 - base.length()) 的 width 形参被忽略(:392)；:379 generateNickname 另套规则
-- ⇒ DEF-REG-02（P3 + P4）一并收，本轮不改（会换掉全队 user_name 键控的历史读数形态）。
-- 取证纪律：账号身份一律取 login_email（varchar(100)，未截断）；user_name 只作显示。

-- ========== §Q1 可见性拆两列（复现值已入注） ==========
select (select count(*) from sys_user where user_name like 'qa1%')                          as by_user_name,
       (select count(*) from sys_user where login_email like 'qa1\_%')                       as by_login_email,
       (select count(*) from sys_user where user_name like 'qa1%' and login_email is null)   as email_null,
       (select count(*) from sys_user where user_name like 'qa1%'
                                         and login_email is not null
                                         and login_email not like 'qa1\_%')                  as email_prefix_mismatch;
-- 赵飞燕 seq=262 §一 逐值复现：61 / 54 / 1 / 6 ✓
-- email_null 是「谓词看不见」（结构性安全）；email_prefix_mismatch 是「恰好不撞」（换个 base 即破）。
-- 两者强度不同，后者自 v4 起由 §Q6 断言兜住，不再靠命名巧合。

-- ========== §Q2 分类（纯函数：只看 local_part 自身，不掺行级时间） ==========
select s.user_id,
       coalesce(s.local_part, '(NULL:login_email)') as local_part,
       coalesce(s.base, '-')                        as base,
       s.lp_len,
       s.run_len,
       coalesce(s.digit_run, '-')                   as digit_run,
       coalesce(s.tail, '-')                        as tail,
       case
         when s.local_part is null                          then 'email_null_row'      -- qa1int 族，不参与变体判定
         when s.run_len = 12 and s.tail regexp '^[a-z]'     then 'third_12_alpha'      -- 12 位后紧跟字母、无数字 seq
         when s.run_len = 12 and s.tail = ''                then 'bare_12_noseq'       -- E5：裸 12 位，第六式候选
         when s.run_len = 13                                then 'old_12_seq1'         -- slice(0,12) + 1 位 seq
         when s.run_len = 14 and s.tail = ''                then 'ambiguous_14'        -- E1：不猜，交 §Q2c 裁决
         when s.run_len = 14                                then 'ambiguous_14_tailed'
         when s.run_len >= 15 and s.tail <> ''              then 'new_14_seq_rnd'      -- slice(0,14) + seq + 随机段
         when s.run_len >= 15                               then 'new_14_seq_only'     -- 无随机段，逐行看
         when s.run_len is null
              and s.tail8 regexp '^[0-9a-z]{8}$'
              and conv(s.tail8, 36, 10) between 1767225600000 and 1830297600000
                                                            then 'epoch36_5th'         -- Date.now().toString(36)
         else 'unknown'
       end                                          as form,
       -- 辅助注记（E1 的核心：只注记，不参与判定）
       case when s.run_len = 14 and s.tail = ''
            then (cast(substring(s.digit_run, 13, 2) as unsigned) = mod(s.utc_sec, 60)) end as sec_hint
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
-- 判式为什么不需要再造一套「flag 相加」实现（E2 的正解）：
--   各档主键是 run_len 的不相交区间（=12 / 13 / 14 / >=15 / null），同区间内再按 tail 是否为空二分；
--   run_len 是单值函数、区间两两不交 ⇒ 结构上不可能一行两式，CASE 又是单值函数 ⇒ 不可能重复命中。
--   真正会出错的是「某档没人接住」而静默落进 unknown —— 这正是 E5 抓到的那条。所以自检要做对账，不是重算 flag。

-- ========== §Q2b 对账自检（两条，可直接跑） ==========
-- 自检 1：源行数 == 去重主键数 == 分类行数（任一不等即有丢行或重复）
select (select count(*) from sys_user
         where user_name like 'qa1%' or login_email like 'qa1\_%')                          as source_rows,
       (select count(distinct user_id) from sys_user
         where user_name like 'qa1%' or login_email like 'qa1\_%')                          as source_ids,
       (select count(*) from sys_user u
         where (u.user_name like 'qa1%' or u.login_email like 'qa1\_%')
           and substring_index(u.login_email,'@',1) is null)                                as email_null_rows,
       'expect source_rows = source_ids'                                                    as expectation;
-- 自检 2：逐档计数 + 样本（样本列一律 coalesce，杜绝 E3 那种静默丢行）
--   select form, count(*) as rows_, count(distinct user_id) as ids_,
--          group_concat(local_part order by user_id separator ' | ') as samples
--   from ( <§Q2 整条，去掉末尾 order by> ) t
--   group by form order by rows_ desc;
--   判读：Σrows_ 必须等于自检 1 的 source_rows；unknown / ambiguous_14 / ambiguous_14_tailed / new_14_seq_only
--   任何非零行都要逐行落表，不得默认归入任一式，且一律不进 §Q5 删除集。
-- v3 参照分布（赵飞燕 seq=262 §二，61 行无落空）：
--   old_12_seq1=41｜new_14_seq_rnd=7｜epoch36_5th=4｜unknown=4｜old_12_seq2=3｜fourth_14_noseq=1｜third_12_alpha=1
--   41+7+4+4+3+1+1 = 61 ✓（我本地复算此加总成立）
-- v4 预期变化：v3 判进 old_12_seq2 / unknown 的部分行会改判 ambiguous_14（E1）或 bare_12_noseq（E5），
--   所以 v4 的分档数不应与 v3 完全相同——若一字不差，说明两处改动没生效，请回我。

-- ========== §Q2c ambiguous_14 的同批兄弟行裁决（仍只依赖字符串集合） ==========
-- R-a 同一 digit_run 出现在不同 base 上 ⇒ 不可能是同进程 seq 取到同一值，而是「一次算出 14 位 stamp、连建多号」
--     → fourth_14_noseq。（pb_a/pb_b 共用 20270101211957 正是此形。）
--     残留风险：两个进程同分钟各自恰好把 seq 累到同一个数——概率低但非零 ⇒ 本档结论一律标「推断」，不进台账确证列。
-- R-b 同 base 族内存在「前 12 位相同、末 2 位递增」的兄弟行 ⇒ 进程内 seq → old_12_seq2。（c1a…2211/2212/2215 + dup…2216。）
-- R-c 两条都不成立 → 保持 ambiguous_14，不进 §Q5 删除集。
select x.digit_run,
       count(*)                                                  as rows_,
       count(distinct x.base)                                    as bases_,
       group_concat(distinct coalesce(x.base,'(null)') order by x.base separator ',')             as base_set,
       group_concat(distinct coalesce(x.local_part,'(NULL)') order by x.local_part separator ' | ') as members,
       case when count(distinct x.base) > 1 then 'fourth_14_noseq (R-a 推断)'
            when count(*) > 1               then 'old_12_seq2 (R-b)'
            else 'ambiguous_14 (R-c 不删)' end                  as verdict
from (select u.user_id,
             substring_index(u.login_email,'@',1) as local_part,
             regexp_substr(substring_index(u.login_email,'@',1), '[0-9]{12,16}') as digit_run,
             substring_index(substring(substring_index(u.login_email,'@',1),5),
                     coalesce(regexp_substr(substring_index(u.login_email,'@',1), '[0-9]{12,16}'),' '), 1) as base
      from sys_user u
      where (u.user_name like 'qa1%' or u.login_email like 'qa1\_%')
        and char_length(regexp_substr(substring_index(u.login_email,'@',1), '[0-9]{12,16}')) = 14) x
group by x.digit_run
order by rows_ desc, x.digit_run;

-- ========== §Q3 归属与计数分列（阈值 100；三态归属；NULL 邮箱不再隐形） ==========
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
-- 起账 9（1008 + 1011–1018）不受归属争议影响；受影响的是「谁的 9 次」这一列。
-- 三态归属（赵飞燕 seq=262 §六 已给实际取值）：确证是 QA-1 = 1014/1015/1016/1018；
--   已排除 QA-1、未指向任何人 = 1013/1017 与第三式建号；两说 = 1012。
-- 诚实边界：portal_invocation 无任何一列能结构性表达「上游真被触达」，本表计数皆为时长代理推断。

-- ========== §Q4 归档＝§Q5 的输入（不是留痕，是前置） ==========
-- 顺序不可换：
--   1) §Q2 结果落 tsv → qa1-fixture-inventory-<UTC>.tsv
--   2) §Q3 结果落 tsv → qa1-invocation-attribution-<UTC>.tsv
--   3) 两份 sha256sum 写进台账
--   4) 在 inventory 里对第三式（…2224kze11）与第六式候选（qa1py…）标注「归属/识别未结，禁止删除」
-- 四步未走完，§Q6/§Q5 一律不得执行。

-- ========== §Q5 写路径（显式主键集；条数人工核对） ==========
-- 删除集来源：§Q4 归档件里已由本人确证的行（赵飞燕 seq=249 §四 的 6 枚，seq=262 §六 口径不变）：
--   …21296(05:29) / …22051(1014) / …22081(1015) / …2213001ghr(06:13) / …22140719zu(1016) / …22160514sr(1018)
-- 进集规则：R1 本人确证；R2 third_12_alpha 归属结案前一律排除；
--   R3 有 invocation 行的 user_id 必须先完成 §Q4 主键级冻结（1016/1018 正属门禁① 的归属腿——
--      除 shared/qa1-m4/20270102-0620/ 的 JSON 外，还要一份 §Q3 主键级 tsv 才算可删）。
-- 明确不进：待查 2 枚（…22111 / …22121）、ambiguous_14 的 R-c 行、bare_12_noseq、unknown 4 行
--   （qa1int / qa1low / qa1ops / qa1py06049500，最后一枚是第六式候选物证）。
-- start transaction;
--   -- 先跑 §Q6，返回 0 行才允许下面任何一条
--   delete from portal_credit_account where user_id in (<ids>);
--   delete from portal_free_quota     where user_id in (<ids>);
--   delete from sys_user_role         where user_id in (<ids>);
--   delete from sys_user_post         where user_id in (<ids>);
--   delete from sys_user              where user_id in (<ids>);
-- commit;   -- 跑完第 1 条先核行数变化 == 预期，再决定续跑
-- 不删 portal_invocation / sys_logininfor / sys_oper_log（台账与审计是唯一权威口径）。
-- 不进 PortalDemoAdminServiceImpl.reset()（生产包不得携带按命名习惯删用户的启发式）。

-- ========== §Q6 删除前断言（v4 新增：把「恰好不撞」升级成「断言挡住」） ==========
-- 期望 0 行；非 0 一律中止，不得执行 §Q5 的任何 delete。
select user_id, user_name, coalesce(login_email,'(NULL)') as login_email
from sys_user
where user_id in (<ids>)
  and ( user_name in ('qa1int','qa1low','qa1ops')
        or login_email in ('qa1low@local.test','qa1ops@local.test')
        or login_email like 'qa1\_fx202701012224%'      -- 第三式：归属未结
        or login_email like 'qa1py%'                    -- 第六式候选：未识别生成器物证
        or login_email like 'qa1\_fx202701012211%'      -- 待查（06:11:44）
        or login_email like 'qa1\_fx202701012212%' );   -- 待查（06:12:24）
-- 这条断言的价值不在名单本身（名单会变），而在于：删除集的正确性不再依赖「命名恰好不撞」这一脆弱前提。
