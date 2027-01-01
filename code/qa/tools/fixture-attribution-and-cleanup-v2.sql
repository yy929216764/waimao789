-- 【已被 v3 取代】现行有效件＝`fixture-attribution-and-cleanup-v3.sql`（sha256 20855e28…）：
--   §Q1 已把 email 盲区与不合前缀拆成两列（v2 把 7 行全标盲区，实测盲区只有 1 行）；
--   §Q5 删除集由「模式匹配」改为「§Q4 归档件枚举出的显式 user_id 主键集」，
--   且 `form='third_12_alpha'（未结案第三式账号）在归属结案前一律排除并在归档件单独标注`。
-- QA 夹具账号：变体分类（互斥）+ 归属分列 + 归档前置 + 可选清理
-- v2　作者：乔峰(BE-1)　日期：2027-01-02　状态：已按赵飞燕 seq=235 的两处缺陷修正，仍为 DRAFT
-- 复核件基准：赵飞燕 fixture-form-classifier-verified.sql（sha256 97ef83d8…，我已本地 sha256sum 复核一致）
-- 编号约定：本文件段落用 **§Q1–§Q5**；赵飞燕复核件用 §A–§F。跨引用请写「乔峰v2 §Q4」/「复核件 §C」，不要裸写 §C。
--
-- v1 的两处真问题（赵飞燕 seq=235 §二，成立）：
--   D1 判式不互斥：尾段写成 [a-z0-9]+ 会把纯数字 seq 也吃进去 → 每枚旧式账号同时命中 old 与 third。
--   D2 base 假定纯字母：现网真实存在 c1a / pb_a / poor2 / _live / typ 等 base，[a-z]+ 不容它们 → 三段全 0，
--      被误读成「第四式」，实际只是第一/二式。
-- §Q0 的最终答案（赵飞燕实跑，非我推测）：
--   user_name varchar(30) 与仓库 DDL 一致、无基线漂移；max(char_length(user_name))=24 是**应用层写入截断**。
--   落点（本条由乔峰认领，是我这侧代码）：
--     ruoyi-modules/ruoyi-portal/src/main/java/org/ruoyi/portal/service/impl/PortalAccountServiceImpl.java:367-368
--       private String generateUserName(String email) {
--           String base = email.length() <= 24 ? email : email.substring(0, 24);   // ← 24 的来源
--   ⇒ 任何邮箱长度 > 24 的注册，其 sys_user.user_name 都是「从邮箱中段切断」的有损值（例 `…22142@qa.e`）。
--   ⇒ 取证纪律：账号身份一律取 login_email（varchar(100)，未截断），user_name 只作显示。
-- 纪律：§Q1–§Q4 全为 SELECT，可只读直跑；§Q5 是唯一写路径，且必须先完成 §Q4 归档才允许解注释。

-- ========== §Q1 邮箱列可见性差（email 谓词的天然盲区，量化用） ==========
select (select count(*) from sys_user where user_name like 'qa1%')                                 as by_user_name,
       (select count(*) from sys_user where login_email like 'qa1\_%')                             as by_login_email,
       (select count(*) from sys_user where user_name like 'qa1%' and login_email is null)         as invisible_to_email_predicates;
-- 说明：by_user_name > by_login_email 的差额 = email 为空或不合前缀的行。
-- 赵飞燕 seq=235 实测 61 与 54，差 7；其中含取证账号 qa1int（login_email IS NULL）。
-- 反面事实（必须写进清理说明）：**任何「按 email 谓词」的清理与审计看不见 login_email IS NULL 的行**；
-- 这次它是保护，今后不能当作「email 谓词一定能挡住不该删的行」。

-- ========== §Q2 变体分类：互斥判式（数字游程长度 + 游程后是否紧跟字母） ==========
select substring_index(login_email, '@', 1)                          as local_part,
       char_length(substring_index(login_email, '@', 1))             as lp_len,
       char_length(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')) as run_len,
       regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')              as digit_run,
       substring_index(substring_index(login_email, '@', 1),
                       regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}'), -1) as tail_after_run,
       case
         when regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}') is null then 'unknown'
         when char_length(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')) >= 15 then 'new_14'   -- slice(0,14)+seq+rnd
         when char_length(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')) = 13 then 'old_12'    -- slice(0,12)+数字 seq
         when char_length(regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}')) = 12
              and regexp_like(substring_index(substring_index(login_email, '@', 1),
                          regexp_substr(substring_index(login_email, '@', 1), '[0-9]{12,16}'), -1), '^[a-z]')
           then 'third_12_alpha'                                                                                    -- 12 位后紧跟字母、无数字 seq
         else 'unknown'
       end                                                          as form,
       count(*)                                                     as rows_,
       min(create_time)                                             as first_seen,
       max(create_time)                                             as last_seen
from sys_user
where login_email like 'qa1\_%'
group by local_part, lp_len, run_len, digit_run, tail_after_run, form
order by first_seen;
-- 与 v1 的关键差别：判式按游程长度**分档互斥**，不再用 [a-z0-9]+ 尾巴；base 不参与正则（不假定纯字母）。
-- unknown 行不等于「新式」，只等于「本判式覆盖不到」——须逐行看，不得默认归入任一式。
-- 已知分布（赵飞燕 seq=235 §三，12 枚 fx）：old_12 = 8｜new_14 = 3｜third_12_alpha = 1（06:24:36 …2224kze11）。

-- ========== §Q2b 一条由 §Q0 根因推出的独立佐证（乔峰补，免得再靠人眼数位） ==========
-- 截断作用在「整串邮箱」上，所以 user_name 里出现 '@' 且位置 = 24，
-- 只可能是源邮箱局部部分**恰好 23 字符**（否则 24 位窗口切不到 '@'，或 '@' 更靠前）。
-- old 式局部部分 = 6+12+len(seq) = 19–21；new 式 = 6+14+len(seq)+6 = 27–28；两者都不是 23。
-- ⇒ 第三式确为独立生成器产出，不是截断假象。此条与 §Q2 在 login_email 上的读数互为独立验证。

-- ========== §Q3 归属与计数分列（PM 落册：计数列 ≠ 归属列） ==========
-- 口径修正（赵飞燕 seq=235 §五 对我 v1 的否证，成立）：
--   v1 的 duration_ms >= 1000 会把 1018（666ms / status=2 已取消）判成 0 → 系统性漏掉取消与快速终态。
--   采用下界只排桩形态：duration_ms >= 100。
-- 诚实标注：表内**没有任何一列**能结构性表达「上游是否真被触达」，桩与真调目前只能靠响应时长分离。
--   故本查询把判据用到的原始列一并输出，使阈值本身可被复核，而不是留成一个魔法数。
select i.id                                                          as invocation_id,
       i.user_id,
       substring_index(u.login_email, '@', 1)                        as account,
       u.login_email                                                 is null                    as email_missing,
       i.status,
       i.duration_ms,
       i.cost_points,
       i.cost_quota,
       i.refund_flag,
       i.total_tokens,
       i.create_time,
       (i.duration_ms >= 100 and i.status in ('1', '2', '3'))        as counts_as_live_v2,
       (i.duration_ms >= 1000 and i.status in ('1', '2', '3'))       as counted_by_rejected_v1
from portal_invocation i
         left join sys_user u on u.user_id = i.user_id
where i.id >= 1001
order by i.id;
-- v2 起账（赵飞燕实测）：1008 + 1011–1018 = **9 次**；v1 口径为 8 次，差的就是 1018。
-- 二期若要根治，需一个「派发通道」标记列（docs/01 变更 + 迁移），不与本批捆绑。

-- ========== §Q4 归档前置（跑 §Q5 的硬门槛，不可跳） ==========
-- 理由（赵飞燕 seq=235 §四）：§Q5 删 sys_user 行但不删 portal_invocation → 事后 join sys_user 的**归属腿断裂**，
-- 门禁① 的 1016（幂等重放基元）/1018（取消退款样本）会从「可复核」退化成「只有 QA 一份报告在说」。
-- 动作：把 §Q2 与 §Q3 的完整输出**落盘为带 sha256 的文件**（含表头），归档进 shared/ 后再允许 §Q5。
-- 建议形态：mysql --batch --raw < 本文件 §Q2/§Q3 > qa1-fixture-archive-<UTC>.tsv && sha256sum 该文件
-- 未落盘即跑 §Q5 = 毁证，按红线处理。

-- ========== §Q5 写路径（默认注释；先子后主；不动台账表） ==========
-- 设计取舍（赵飞燕 seq=235 §四 已裁：窄口径胜出，user_id 白名单方案撤回）：
--   a) 谓词 login_email like 'qa1\_fx%'（fx 子族）。实测命中 12 行；
--      qa1int(login_email=NULL) / qa1low@local.test / qa1ops@local.test 与种子 5 个 @eztravia.com 结构上不落谓词
--      → 不需要白名单（抄错即「该清的没清、不该清的清了」）。
--   b) **不删 portal_invocation / sys_logininfor / sys_oper_log**：台账与审计是唯一权威口径。
--      代价（预期，非回归）：清理后 invocations_on_fixtures 仍为 6（复核件 §E 实测数）。
--   c) 不进 PortalDemoAdminServiceImpl.reset()：reset 随 ruoyi-portal 打进生产包，
--      把 email 启发式删除塞进已上线接口等于新增破坏性路径，且级联碰 4 表超出 DEF-RST-01 授权面。
-- start transaction;
-- delete from portal_credit_account where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from portal_free_quota     where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user_role         where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user_post         where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user              where login_email like 'qa1\_fx%';
-- commit;   -- 先只跑到第 1 条并核对 §Q1/§Q3 行数变化，再决定是否续跑
