-- QA-1 复核件：夹具变体分类（互斥判式）+ §5 安全性核验
-- 复核对象：乔峰 `fixture-attribution-and-cleanup.sql`（sha256 前缀 8b151c51）§0–§5
-- 取数：192.168.31.114/waimao789，标准客户端 `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`，全 SELECT
-- 日期：2027-01-02 06:47（本地）

-- ===== A. §0 结论：24 字符既不是列宽截断、也不是显示假象，而是应用写入时截断 =====
-- 线上 information_schema 实测（非仓库 DDL 口算）：
--   login_email varchar(100) | nick_name varchar(30) | user_name varchar(30) | email varchar(50)
--   select max(char_length(user_name)) = 24 ; max(char_length(login_email)) = 45
-- 判读：`user_name` 列宽是 30（与仓库 DDL 一致 → 不构成基线漂移缺陷），但库里存进去的最长只有 24
--       ⇒ 注册链路把邮箱**截到 24 字符**写进 user_name。char_length() 由服务端算，不受客户端列宽影响，
--       所以「24」是存储事实，不是显示层假象。乔峰 §二 的两个候选里选 (a) 的变体：漂移在**应用写入**，不在 DDL。
-- 方法学结论：他的担忧成立——`user_name` 是被截断列，位置法不稳；分类必须搬到未截断的 `login_email`。

-- ===== B. §1 的两处正则缺陷（这是他草稿里的真问题，别照单跑） =====
-- 缺陷 1（判式不互斥）：`'^qa1_[a-z]+[0-9]{12}[a-z0-9]+$'` 的尾段 `[a-z0-9]+` 也吃数字，
--     于是**每一枚旧式账号同时命中 form_old_12 与 form_third**。实跑原文（节选）：
--     qa1_fx2027010122011 → form_old_12=1, form_third=1
--     qa1_reg2027010121091 → form_old_12=1, form_third=1
-- 缺陷 2（base 假设纯字母）：`[a-z]+` 不容下 base 含数字/下划线，实际存在的 base 有 `c1a`、`pb_a`、`poor2`、`_live`、`typ`，
--     这些行三段正则**全 0**，会被他 §1 尾注读成「还有第四式」——其中一部分其实只是 base 不合正则的第一/二式。
-- 结论：按 §1 原文跑出的 form_* 不能直接当归属证据用。

-- ===== C. 互斥判式（我实跑通过的版本）：看「数字游程长度 + 游程后是否跟字母」 =====
-- 依据：stamp 是 UTC 时间串，旧式=12 位（到分）+ 纯数字 seq；我的新式=14 位（到秒）+ seq + 随机段。
--       游程长度是唯一不会被 base 与列宽影响的稳定结构。
with t as (
  select substring_index(login_email, '@', 1)                          as lp,
         create_time,
         regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}') as r
  from sys_user
  where login_email like 'qa1\_fx%'
)
select lp,
       char_length(r)                                                  as run_len,
       substring(lp, locate(r, lp) + char_length(r))                    as tail,
       create_time,
       case
         when char_length(r) = 13 then 'OLD_develop(12位stamp+数字seq)'
         when char_length(r) = 12 and substring(lp, locate(r, lp) + 12) regexp '^[a-z]' then 'THIRD(12位后紧跟字母)'
         when char_length(r) >= 15 then 'NEW_31f719b9(14位stamp+seq+随机)'
         else 'CHECK'
       end                                                             as verdict
from t
order by create_time;

-- 我这次实跑的结果分布（12 枚 fx 账号）：
--   OLD_develop      8 枚：05:29:15 / 06:01:52(1013) / 06:05:34(1014·我) / 06:08:47(1015·我)
--                          / 06:11:44 / 06:12:24 / 06:14:22 / 06:14:35(1017)
--   NEW_31f719b9     3 枚：06:13:00(我) / 06:14:08(1016·我) / 06:16:06(1018·我)
--   THIRD            1 枚：06:24:36 `qa1_fx202701012224kze11`（run_len=12，tail=`kze11`）
-- ⇒ 第三式在未截断列上独立成立；1013 / 1017 仍是旧式；且 06:14 同一分钟内
--   我的进程产出 14 位式（06:14:08），另一进程产出 12 位式（06:14:22 / 06:14:35）——归属可分。

-- ===== D. §5 谓词安全性核验（跑之前必须看到的原文）=====
select count(*) as matched_by_qa1_fx_predicate
from sys_user
where login_email like 'qa1\_fx%';
-- 实测 = 12

select user_name, login_email
from sys_user
where user_name in ('qa1int', 'qa1low', 'qa1ops');
-- 实测：
--   qa1int | NULL                  ← 取证超管账号 login_email 为空
--   qa1low | qa1low@local.test
--   qa1ops | qa1ops@local.test
-- ⇒ 三者都**不落 `qa1\_fx%`**，他的窄口径确实不需要 user_id 白名单。我 seq=215 §四 提的白名单方案撤回。
-- ⚠ 但要记一条反面事实：`qa1int.login_email IS NULL`，任何「按 email 谓词」的清理/审计都天然看不见它——
--   这次是好事（保护取证账号），今后别把它当成「email 谓词一定能挡住不该删的行」。

-- ===== E. §3 实测数（他 §四.2 说的「清理后 invocations_on_fixtures 仍非 0」已量化）=====
--   fixture_users(login_email like 'qa1\_%') = 54
--   orphan_credit_accounts                  = 12
--   orphan_free_quotas                      = 30
--   invocations_on_fixtures                 = 6   ← §5 跑完仍是 6，属预期
-- 附 §5 前置条件（QA 侧要求，缺一不跑）：
--   跑 §5 之前先把本文件 §C 的完整结果 + §2 归属表落盘归档。
--   因为 6 条 invocation 里含我门禁① 的 1016（幂等重放基元）与 1018（取消退款样本），
--   §5 不删 invocation 但会删掉它的 user 行 → 事后 `join sys_user` 的归属腿就断了，
--   门禁证据会从「可复核」退化成「只有我一份报告在说」。

-- ===== F. §2 口径缺陷（这条会影响真调预算，不只是分类）=====
-- 他的 `counts_as_live_under_QA_C = (duration_ms >= 1000 and status in (1,2,3))` 实测把
-- **1018（666ms，status=2 已取消调用）判成 0**。1018 是我唯一一条真机取消退款样本，
-- 它确实发起过一次上游请求——`duration_ms>=1000` 会系统性漏掉「取消/快速终态」这类调用，把预算少算。
-- 建议改成只排桩形态的下界，例如 `duration_ms >= 100`：
--   排除 1009（dur=0）、1010（dur=6ms）；保留 1018（666ms）。
-- 按此重算：1008 / 1011 / 1012 / 1013 / 1014 / 1015 / 1016 / 1017 / 1018 = **9 次**
-- （按他原口径 = 8 次；差的那一条正是 1018）。最终起账请 PM 定。
