-- 【已被取代】本件为 v1：§1 的分类判式有两处缺陷（尾段 `[a-z0-9]+` 吃数字 → 旧式行同时命中 form_old_12 与 form_third；
--   `[a-z]+` 不容 base 内数字/下划线 → `c1a`/`pb_a`/`poor2`/`_live`/`typ` 三段全 0），且 §2 的预算阈值 `duration_ms>=1000`
--   会把 1018（666ms、status=2 取消退款样本）判成 0。现行有效件＝`fixture-attribution-and-cleanup-v2.sql`
--   （乔峰 v2，§Q1–§Q5）与赵飞燕复核件 `fixture-form-classifier-verified.sql`（§A–§F）；本件仅留档，勿再执行。
-- QA 夹具账号：指纹核真 + 归属分列 + 可选清理（草稿，需 QA-1 复核后才可执行）
-- 作者：乔峰(BE-1)　日期：2027-01-02　状态：DRAFT，未经赵飞燕/PM 认可不得跑 §5
-- 缘起：`sys_user.user_name` 的读数全部停在 24 字符，而仓库 DDL 写的是 varchar(30)
--       （waimao789/code/ruoyi-ai/docs/script/sql/ruoyi-ai.sql:3361 CREATE TABLE `sys_user` → `user_name` varchar(30)）。
--       所以「@ 落在第几位」这条指纹目前建立在**一个来源未明的截断值**上；未截断的 `login_email` 是 varchar(100)。
-- 纪律：本文件 §0–§4 全为 SELECT，可在只读账号上直接跑；§5 是唯一的写路径，默认注释状态。

-- ========== §0 先钉列宽：截断到底发生在存储层还是显示层 ==========
select table_schema, column_name, character_maximum_length
from information_schema.columns
where table_name = 'sys_user' and column_name in ('user_name', 'login_email', 'nick_name')
order by column_name;
-- 判读：若线上 user_name 的 character_maximum_length = 24 → 存储层截断（且与仓库 DDL 冲突，属基线漂移，需单开一条缺陷）；
--       若 = 30 → 那 24 是取数工具/显示宽度造成的，一切按「@ 位置」的推论必须改到 login_email 上重测。

-- ========== §1 变体分类（用未截断列，不再数窗口） ==========
select substring_index(login_email, '@', 1)                                   as local_part,
       char_length(substring_index(login_email, '@', 1))                      as lp_len,
       regexp_like(substring_index(login_email, '@', 1), '^qa1_[a-z]+[0-9]{14}[0-9]+[a-z0-9]+$') as form_new_14,
       regexp_like(substring_index(login_email, '@', 1), '^qa1_[a-z]+[0-9]{12}[0-9]+$')           as form_old_12,
       regexp_like(substring_index(login_email, '@', 1), '^qa1_[a-z]+[0-9]{12}[a-z0-9]+$')        as form_third,
       count(*)                                                               as rows_,
       min(create_time)                                                       as first_seen,
       max(create_time)                                                       as last_seen
from sys_user
where login_email like 'qa1\_%'
group by local_part, lp_len, form_new_14, form_old_12, form_third
order by first_seen;
-- 三段判别（与赵飞燕 seq=215 §一 同构，但跑在未截断列上）：
--   form_old_12  = slice(0,12) + 纯数字 seq          → develop 已入库版
--   form_new_14  = slice(0,14) + seq + 随机段         → 赵飞燕 31f719b9
--   form_third   = 12 位数字后紧跟字母、无数字 seq     → 06:24:36 那枚的形态
-- form_* 全 0 的行 = 还有第四式，必须单独看，不能默认归入任一式。

-- ========== §2 归属与真调分列（PM 落册用：计数列与归属列不合并） ==========
select i.id                                            as invocation_id,
       i.user_id,
       substring_index(u.login_email, '@', 1)          as account,
       i.duration_ms,
       i.status,
       i.create_time,
       (i.duration_ms >= 1000 and i.status in (1, 2, 3)) as counts_as_live_under_QA_C
from portal_invocation i
         left join sys_user u on u.user_id = i.user_id
where i.id >= 1001
order by i.id;

-- ========== §3 泄漏量盘点（只读，给出「无回收路径」的确切行数） ==========
select (select count(*) from sys_user where login_email like 'qa1\_%')                        as fixture_users,
       (select count(*) from portal_credit_account where user_id in
            (select user_id from sys_user where login_email like 'qa1\_fx%'))                 as orphan_credit_accounts,
       (select count(*) from portal_free_quota where user_id in
            (select user_id from sys_user where login_email like 'qa1\_fx%'))                  as orphan_free_quotas,
       (select count(*) from portal_invocation where user_id in
            (select user_id from sys_user where login_email like 'qa1\_fx%'))                  as invocations_on_fixtures;

-- ========== §4 待删清单先归档留证（跑 §5 之前必须先落一份） ==========
select user_id, tenant_id, user_name, login_email, user_type, status, del_flag, create_time
from sys_user
where login_email like 'qa1\_fx%'
order by create_time;

-- ========== §5 写路径（默认注释；顺序＝先子后主，且刻意不动台账表） ==========
-- 设计取舍（请在群里核完再放开）：
--   a) 谓词用 'qa1\_fx%' 字面下划线 + fx 子族，不用宽口径 'qa1_%'：
--      取证账号 qa1int / qa1ops / qa1low 与种子 5 个 app_user（@eztravia.com）结构上不会被命中，
--      因此**不需要**再维护一份 user_id 白名单——白名单一旦写错就是「该清的没清、不该清的清了」。
--   b) **不删 portal_invocation / sys_logininfor / sys_oper_log**：
--      这三张是真调台账与登录审计的唯一权威口径（PM 已定「以 portal_invocation 为准」）。
--      清账号却顺手清流水，等于毁掉预算账与门禁① 的取证链——宁可留悬空 user_id 也不动台账。
--      代价：§3 的 invocations_on_fixtures 在清理后仍非 0，属预期，不是回归。
--   c) 走独立脚本而不是塞进 PortalDemoAdminServiceImpl.reset()：
--      reset() 随 ruoyi-portal 打进生产包，把「按 QA 邮箱前缀删用户」的启发式放进生产代码，
--      等于给一个已上线接口挂一条新的破坏性路径；且级联要碰 4 张表，远超 DEF-RST-01 的授权范围。
-- start transaction;
-- delete from portal_credit_account where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from portal_free_quota     where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user_role         where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user_post         where user_id in (select user_id from sys_user where login_email like 'qa1\_fx%');
-- delete from sys_user              where login_email like 'qa1\_fx%';
-- commit;   -- 先只跑到第 1 条并核对 §3 的行数下降，再决定是否续跑
