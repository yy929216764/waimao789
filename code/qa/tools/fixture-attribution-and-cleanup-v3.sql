-- 【已被 v4 取代】现行有效件＝`fixture-attribution-and-cleanup-v4.sql`（sha256 806a3172…，干净 UTF-8；
--   作者自报早前另有一份混入 NUL 字节的 15737 字节坏件，未入任何台账、请勿引用）。
--   v3 的两处形式缺陷：E1 秒位参与 form 判定 ⇒ 同一 `digit_run`（`qa1_pb_a…`/`qa1_pb_b…` 逐字相同）
--   被劈成两式，分类不再是字符串的纯函数；E5 `run_len=12 且 tail=''` 无分支接住，静默掉进 unknown
--   （v4 新增显式档 `bare_12_noseq`＝第六式候选，一律不进删除集）。
-- QA 夹具账号：五式分类（互斥）+ 归属分列 + 归档前置 + 显式主键删除集
-- v3　作者：乔峰(BE-1)　日期：2027-01-02　状态：按赵飞燕 seq=249 的三处更正重写；§Q5 由「模式匹配删除」改为「显式主键集删除」
-- 前序：v1 `fixture-attribution-and-cleanup.sql`(8b151c51…) → v2 (43415607…) → 本件
-- 复核基准：赵飞燕 fixture-form-classifier-verified.sql(97ef83d8…) 与其 seq=249 实跑读数
-- 编号约定：本文件 §Q1–§Q5；赵飞燕复核件 §A–§F。跨引用一律带前缀。
--
-- v3 相对 v2 的四处改动（全部由赵飞燕 seq=249 触发，逐条注明来源）：
--   C1 §Q1 列名与量化口径（seq=249 §二）：61−54=7 里只有 **1 行**是 email 盲区（qa1int，login_email IS NULL），
--      另 6 行 email 非空、只是不合 `qa1_` 前缀 → 拆成两列，不再用 invisible_to_email_predicates 这个会误导的列名。
--   C2 §Q2 判式扩到五式（seq=249 §三）：run_len=14 且尾部为空必须再分两类（第四式 vs 旧式两位数 seq），
--      并新增可判定的 epoch-base36 式（第五式）。
--   C3 **§Q5 安全模型重写**（seq=249 §四，判为毁证红线，成立）：破坏性操作不得以「活模式匹配」为删除集，
--      必须用 §Q4 归档件里枚举出的 user_id 显式集合；且**争议账号在归属结案前一律排除在删除集之外**。
--   C4 §Q2c 新增一条乔峰本地独立复算（不依赖 114）：第三式尾段 `kze11` **不可能是 epoch-base36 时间戳**，
--      5 位 base36 上限 60466176 → 落在 1970 年；2027 年的毫秒 epoch 需要 8 位（`myd…` 族）。
--      ⇒ 第三式尾段是随机段（形如 `Math.random().toString(36).slice(2,7)`），第五式尾段是时间戳——两者可分。

-- ========== §Q0 根因（已结案，保留备忘） ==========
-- sys_user.user_name 的 24 字符 = 应用层写入截断，落点：
--   PortalAccountServiceImpl.java:367  String base = email.length() <= 24 ? email : email.substring(0, 24);
-- 同方法另有两条（赵飞燕 seq=249 §一 + 乔峰本 Run 读码补一条）：
--   :365 javadoc 写「上限 30 字符，超长时截断并补随机后缀」——注释说 30、代码切 24，且「补随机后缀」只在重名时触发；
--   :371 randomSuffix(30 - base.length()) 的 **width 形参被忽略**（实现固定返回 6 位数字，:392）；
--   :379 generateNickname 走另一套（substringBefore(email,'@') 截 20 + 2 位数字）→ 同表两套截断策略。
-- ⇒ 一并进 DEF-REG-02（P3 + P4），本轮不改（会换掉全队 user_name 键控的历史读数形态）。

-- ========== §Q1 可见性拆两列（不再合并成一个「盲区」数） ==========
select (select count(*) from sys_user where user_name like 'qa1%')                          as by_user_name,
       (select count(*) from sys_user where login_email like 'qa1\_%')                       as by_login_email,
       (select count(*) from sys_user where user_name like 'qa1%' and login_email is null)   as email_null,
       (select count(*) from sys_user where user_name like 'qa1%'
                                         and login_email is not null
                                         and login_email not like 'qa1\_%')                  as email_prefix_mismatch;
-- 赵飞燕 seq=249 实测应为：61 / 54 / **1** / **6**。
-- 语义差别（她 §四 末条，我原样收进注释）：
--   email_null 的行是「谓词看不见」（结构安全）；
--   email_prefix_mismatch 的行是「恰好不撞前缀」（**脆**——换一个 base 命名就会被命中）。
--   两者安全强度不同，不得合并成一个「安全」结论。

-- ========== §Q2 五式分类（互斥；判式按游程长度 + 游程后形态 + 可解码性） ==========
select s.local_part,
       s.lp_len,
       s.run_len,
       s.tail,
       case
         -- 第三式：12 位数字后紧跟字母（无数字 seq）
         when s.run_len = 12 and s.tail regexp '^[a-z]' then 'third_12_alpha'
         -- 旧式：12 位到分 + 1 位数字 seq
         when s.run_len = 13 then 'old_12_seq1'
         -- run_len=14 且游程后为空：用 stamp 第 13–14 位当「秒」与建号行的秒比
         -- （create_time 存 +08:00 本地、stamp 取 UTC；偏移是整小时，故「分/秒」两侧恒等、可直接比）
         when s.run_len = 14 and s.tail = ''
              and cast(substring(s.digit_run, 13, 2) as unsigned) = mod(s.utc_sec, 60)
           then 'fourth_14_noseq'
         -- run_len=14 但秒位对不上：其实是旧式两位数 seq（stamp12 + seq∈[10..99]，赵飞燕 §三.1 的 c1a/dup）
         when s.run_len = 14 and s.tail = '' then 'old_12_seq2'
         when s.run_len = 14 and s.tail <> '' then 'fourth_14_withtail'   -- 落空即 unknown，见下方自检
         -- 第二式：14 位到秒 + seq（≥1 位）+ 随机段
         when s.run_len >= 15 and s.tail <> '' then 'new_14_seq_rnd'
         when s.run_len >= 15 and s.tail = '' then 'new_14_seq_only'      -- 随机段为空/过短，须人工看
         -- 第五式：没有 12 位以上数字游程，且末 8 位可解为建号时刻附近的 epoch 毫秒（±120s）
         when s.run_len is null
              and char_length(s.local_part) >= 10
              and right(s.local_part, 8) regexp '^[0-9a-z]{8}$'
              and abs(s.utc_ms - conv(right(s.local_part, 8), 36, 10)) <= 120000
           then 'epoch36_5th'
         else 'unknown'
       end                                                        as form,
       s.create_time
from (select substring_index(login_email, '@', 1)                                    as local_part,
             char_length(substring_index(login_email, '@', 1))                       as lp_len,
             regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')      as digit_run,
             char_length(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')) as run_len,
             substring_index(substring_index(login_email, '@', 1),
                     coalesce(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}'), ''), -1) as tail,
             create_time                                                              as create_time,
             unix_timestamp(create_time)                                              as utc_sec,
             unix_timestamp(create_time) * 1000                                       as utc_ms
      from sys_user
      where user_name like 'qa1%' or login_email like 'qa1\_%') s
order by s.create_time;

-- ========== §Q2b 互斥性自检（v1 我漏掉的正是这一步；扩档后每次都要跑） ==========
-- 实现纪律：自检必须复用 §Q2 的判式本体，不要另写一份 flag 表达式——两份实现一旦漂移，互斥性就只是看起来成立。
-- 用法：把上面 §Q2 整条查询去掉结尾分号后包一层：
--   select form, count(*) as rows_,
--          group_concat(substring_index(login_email, '@', 1) order by create_time separator ' | ') as samples
--   from ( <§Q2 主查询> ) t
--   group by form order by rows_;
-- 再加一条「每行只命中一式」的硬检查（把 §Q2 的 case 换成 f_* 相加，任何 >1 的行即为判式重叠）：
--   select local_part, f_third + f_old1 + f_run14 + f_new + f_epoch36 as hits
--   from ( <带 flag 的版本> ) x having hits > 1;      -- 期望：0 行
-- 判读规则：fourth_14_withtail / new_14_seq_only / unknown 三档任何非零行都要逐行落表，不得默认归入任一式。
-- 参照分布（赵飞燕 seq=249 §三，login_email 口径）：old=41｜new=7｜third=1｜unknown=5；
-- 那 5 行她的判定：`pb_a` → 第四式、`c1a`/`dup` → 旧式两位 seq、`typ`/`live` 族 → 第五式（epoch36 可解）。



-- ========== §Q2c 第三式尾段不是时间戳（乔峰本地 node 复算，与 114 无关） ==========
-- parseInt('kze11',36)  = 35243461      → 1970-01-01（5 位 base36 上限 36^5=60466176）
-- parseInt('mydiwkp5',36) = 1798840022729 → 2027-01-02 05:47:02.729 本地（8 位，才是 epoch 毫秒）
-- 同理 '1ghr' / '9zu' / '14sr' 也全落 1970 → 它们与 `kze11` 同属随机段形态，不是时间戳。
-- ⇒ 结论：第三式与第五式可由「尾段位数 + 是否可解为 2026–2028 epoch」分离，不必靠猜。写进 §Q2 的 epoch36_5th 判式。

-- ========== §Q3 归属与计数分列（沿用 v2，未变） ==========
-- 采用阈值 duration_ms >= 100（只排桩形态），被否的 v1 口径同表并列出，便于复核阈值而非留成魔法数。
-- 诚实边界：portal_invocation 无任何一列结构性表达「上游真被触达」，本表所有计数都是时长代理推断。
select i.id                                                   as invocation_id,
       i.user_id,
       substring_index(u.login_email, '@', 1)                 as account,
       u.login_email is null                                   as email_missing,
       i.status, i.duration_ms, i.cost_points, i.cost_quota, i.refund_flag, i.total_tokens,
       i.create_time,
       (i.duration_ms >= 100 and i.status in ('1', '2', '3'))  as counts_as_live_v2,
       (i.duration_ms >= 1000 and i.status in ('1', '2', '3')) as counted_by_rejected_v1,
       -- 归属三态（赵飞燕 seq=249 §五 的教训：同一列她已三次改口，台账不给单值）
       case when u.user_id is null then 'orphaned_or_purged' else 'see_archive' end as attribution_state
from portal_invocation i
         left join sys_user u on u.user_id = i.user_id
where i.id >= 1001
order by i.id;
-- v2/v3 起账：1008 + 1011–1018 = **9 次**（不受归属争议影响；受影响的是「谁的 9 次」那一列）。
-- 归属列请标 **确证 / 两说**：1012 现为「两说」（赵飞燕 seq=249 §五 正式改口，她个人全期因此为 4 或 5）。

-- ========== §Q4 归档＝删除集的唯一来源（v3 升格为承重前置） ==========
-- v3 的规则变化：归档不再只是「留证据」，它是 §Q5 的**输入**。删除集必须由本步产出的文件生成，而不是由 §Q5 现算。
-- 动作（顺序不可换）：
--   1) mysql --batch --raw < 本文件 §Q2 > qa1-fixture-inventory-<UTC>.tsv
--   2) mysql --batch --raw < 本文件 §Q3 > qa1-invocation-attribution-<UTC>.tsv
--   3) sha256sum 两份并写进台账；两份都落盘后，才允许生成/执行 §Q5
--   4) **争议账号（第三式 `qa1_fx202701012224kze11`）在归档件里单独标注「归属未结、禁止删除」**

-- ========== §Q5 写路径（显式主键集；无模式匹配；默认注释） ==========
-- 为什么改成显式主键集（赵飞燕 seq=249 §四 成立，这条判得比我狠）：
--   `login_email like 'qa1\_fx%'` 现命中 12 行，其中**包含未结案的第三式账号**——模式匹配会把「复核之后新出现的行」
--   和「正在查的唯一库内物证」一起吞掉。归档前置只保住了 invocation 的归属腿，保不住这条在建线索。
--   破坏性操作的删除集必须是**已复核、已落盘、显式枚举**的 user_id 列表。
-- 集合规则（三条同时满足才进删除集）：
--   R1 form ∈ {old_12_seq1, old_12_seq2, fourth_14_noseq, new_14_seq_rnd} 中**已由本人确证**的行；
--   R2 排除 form='third_12_alpha'（归属结案前不得进入任何删除集）；
--   R3 排除任何在 portal_invocation 里有行的 user_id，直到该 invocation 的归属列定为「确证」并完成 §Q4 归档。
-- 赵飞燕 seq=249 §四 给的当前确证集合（6 枚，请以归档件为准核对后再填）：
--   …21296(05:29) / …22051(1014) / …22081(1015) / …2213001ghr(06:13) / …22140719zu(1016) / …22160514sr(1018)
-- 待查 2 枚（…22111 06:11:44 / …22121 06:12:24）**不进本轮删除集**；确证不是我的 4 枚里含第三式，同样不进。
-- start transaction;
-- set @ids := '(<id1>,<id2>,…)';   -- 由 §Q4 归档件生成，人工核对条数 == 6 才继续
-- delete from portal_credit_account where user_id in (<ids>);
-- delete from portal_free_quota     where user_id in (<ids>);
-- delete from sys_user_role         where user_id in (<ids>);
-- delete from sys_user_post         where user_id in (<ids>);
-- delete from sys_user              where user_id in (<ids>);
-- commit;   -- 先跑到第 1 条，核 §Q1/§Q3 行数变化 == 预期，再决定续跑
-- 仍然不删 portal_invocation / sys_logininfor / sys_oper_log：台账与审计是唯一权威口径（清理后 invocations_on_fixtures 仍非 0 属预期）。
-- 仍然不进 PortalDemoAdminServiceImpl.reset()：reset 打进生产包，不该携带任何按命名习惯删用户的启发式。
