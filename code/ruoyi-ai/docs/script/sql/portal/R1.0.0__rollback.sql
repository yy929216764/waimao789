-- R1.0.0__rollback.sql
-- 仅用于 V1.0.0 首次上线失败时的反向清理：DROP 本模块新建的 13 张 portal_* 表。
-- 注意：
--   1. 基线扩展（sys_user.login_email / uk_login_email、chat_model.status / max_output、sys_client portal 行）保留，不执行 DROP / 删列；
--   2. 一旦 V1.0.5 演示数据或业务数据已写入，禁止执行本脚本；
--   3. V1.0.2–V1.0.5 的种子/字典/菜单数据清理见 README.md「回滚」一节（按主键段删除即可）。

DROP TABLE IF EXISTS portal_invocation;
DROP TABLE IF EXISTS portal_free_quota;
DROP TABLE IF EXISTS portal_credit_record;
DROP TABLE IF EXISTS portal_credit_account;
DROP TABLE IF EXISTS portal_agent_field;
DROP TABLE IF EXISTS portal_agent_ext;
DROP TABLE IF EXISTS portal_toolbox_item;
DROP TABLE IF EXISTS portal_course_outline;
DROP TABLE IF EXISTS portal_course;
DROP TABLE IF EXISTS portal_news_article;
DROP TABLE IF EXISTS portal_news_channel;
DROP TABLE IF EXISTS portal_nav_site;
DROP TABLE IF EXISTS portal_nav_category;
