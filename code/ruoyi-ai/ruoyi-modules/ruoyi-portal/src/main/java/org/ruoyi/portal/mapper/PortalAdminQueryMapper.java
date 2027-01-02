package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台只读聚合与守卫计数（03-api-admin §3.1 / §4 / §5 / §6.1 / §9）
 * <p>
 * 口径：本 Mapper 只做跨表聚合与门户用户（sys_user + portal_credit_*）读侧装配，
 * 内容域单表增删改走各自的 BaseMapper（逻辑删除由 @TableLogic 写 del_flag='2'）。
 * 所有时间列在 SQL 侧格式化为字符串，避免 Date/Long 序列化歧义。
 */
@Mapper
public interface PortalAdminQueryMapper {

    // ------------------------------------------------------------ §4 引用计数与名称映射

    /** 各分类下未删除站点数（§4.1 siteCount、§7 分类删除守卫同源） */
    @Select("""
        select category_id as id, count(1) as total
        from portal_nav_site
        where del_flag = '0'
        group by category_id
        """)
    List<PortalAdminVo.CountItem> selectSiteCountByCategory();

    /** 各频道已发布资讯数（§4.3 articleCount） */
    @Select("""
        select channel_id as id, count(1) as total
        from portal_news_article
        where del_flag = '0' and status = '0' and is_draft = '0'
        group by channel_id
        """)
    List<PortalAdminVo.CountItem> selectArticleCountByChannel();

    /** 各课程大纲条数（§4.4 outlineCount） */
    @Select("""
        select course_id as id, count(1) as total
        from portal_course_outline
        where del_flag = '0'
        group by course_id
        """)
    List<PortalAdminVo.CountItem> selectOutlineCountByCourse();

    /**
     * 各课程有效课时数（§4.4 lessonCount、02 §9.2 lessons 同源：仅 `del_flag='0'`）
     * <p>
     * DEF-RO-COURSE-01：出参「N 节」一律以真实有效课时行数为准，不直读 {@code portal_course.lesson_count}
     * 冗余列（该列在课程从未有过课时行时仍是种子/入参的计划值，会与 {@code lessons=[]} 自相矛盾）。
     * 单次聚合查询，逐行计数不打 N+1。
     */
    @Select("""
        select course_id as id, count(1) as total
        from portal_course_lesson
        where del_flag = '0'
        group by course_id
        """)
    List<PortalAdminVo.CountItem> selectActiveLessonCountByCourse();

    /** 各智能体调用记录条数（§5 invocationCount、删除守卫「已有 {n} 条调用记录」同源，不减退） */
    @Select("""
        select agent_id as id, count(1) as total
        from portal_invocation
        where del_flag = '0'
        group by agent_id
        """)
    List<PortalAdminVo.CountItem> selectInvocationCountByAgent();

    /** 分类 code → name 映射（站点行、智能体行复用） */
    @Select("""
        select id, category_code as code, category_name as name
        from portal_nav_category
        where del_flag = '0'
        """)
    List<PortalAdminVo.CodeName> selectCategoryNames();

    /** 频道 id → code/name 映射（文章行复用） */
    @Select("""
        select id, channel_code as code, channel_name as name
        from portal_news_channel
        where del_flag = '0'
        """)
    List<PortalAdminVo.CodeName> selectChannelNames();

    // ------------------------------------------------------------ §3.1 运营概览

    /** 概览卡片（单次聚合查询，空库返回全 0） */
    @Select("""
        select
          (select count(1) from portal_agent_ext where del_flag = '0') as agent_total,
          (select count(1) from portal_agent_ext where del_flag = '0' and publish_status = '0') as agent_online,
          (select count(1) from portal_agent_ext where del_flag = '0' and publish_status = '1') as agent_draft,
          (select count(1) from portal_agent_ext where del_flag = '0' and publish_status = '2') as agent_offline,
          (select count(1) from sys_user where del_flag = '0') as user_total,
          (select count(1) from sys_user where del_flag = '0' and user_type = 'app_user') as portal_user_total,
          (select count(1) from portal_nav_site where del_flag = '0') as site_total,
          (select count(1) from portal_news_article where del_flag = '0') as article_total,
          (select count(1) from portal_course where del_flag = '0') as course_total,
          (select count(1) from portal_invocation where del_flag = '0') as invocation_total,
          (select count(1) from portal_invocation where del_flag = '0' and status = '1') as invocation_success,
          (select count(1) from portal_invocation where del_flag = '0' and status = '2') as invocation_failed,
          (select count(1) from portal_invocation where del_flag = '0' and status = '3') as invocation_timeout,
          (select coalesce(sum(points), 0) from portal_credit_record where points > 0) as points_issued,
          (select coalesce(-sum(points), 0) from portal_credit_record where points < 0) as points_consumed,
          (select coalesce(sum(points), 0) from portal_credit_account) as points_balance_total
        """)
    PortalAdminVo.Cards selectDashboardCards();

    /** 窗口内每日调用数 */
    @Select("""
        select date_format(create_time, '%Y-%m-%d') as day, count(1) as total
        from portal_invocation
        where del_flag = '0' and create_time >= #{begin}
        group by day
        """)
    List<PortalAdminVo.DayCount> selectInvocationTrend(@Param("begin") String begin);

    /** 窗口内每日新增门户用户数 */
    @Select("""
        select date_format(create_time, '%Y-%m-%d') as day, count(1) as total
        from sys_user
        where del_flag = '0' and user_type = 'app_user' and create_time >= #{begin}
        group by day
        """)
    List<PortalAdminVo.DayCount> selectNewUserTrend(@Param("begin") String begin);

    /** 窗口内每日消耗积分（流水负数取正） */
    @Select("""
        select date_format(create_time, '%Y-%m-%d') as day, coalesce(-sum(points), 0) as total
        from portal_credit_record
        where points < 0 and create_time >= #{begin}
        group by day
        """)
    List<PortalAdminVo.DayCount> selectPointsTrend(@Param("begin") String begin);

    /** 最近 5 条调用记录 */
    @Select("""
        select i.id, i.agent_name, u.nick_name as user_nickname, i.status, i.cost_points,
               date_format(i.create_time, '%Y-%m-%d %H:%i:%s') as create_time
        from portal_invocation i
        left join sys_user u on u.user_id = i.user_id
        where i.del_flag = '0'
        order by i.create_time desc, i.id desc
        limit 5
        """)
    List<PortalAdminVo.RecentInvocation> selectRecentInvocations();

    /** 窗口内调用次数前 5 的智能体 */
    @Select("""
        select i.agent_id, max(i.agent_name) as agent_name, count(1) as invocation_count,
               coalesce(sum(i.cost_points), 0) as points_consumed
        from portal_invocation i
        where i.del_flag = '0' and i.create_time >= #{begin}
        group by i.agent_id
        order by invocation_count desc, i.agent_id asc
        limit 5
        """)
    List<PortalAdminVo.TopAgent> selectTopAgents(@Param("begin") String begin);

    // ------------------------------------------------------------ §6.1 门户用户

    String PORTAL_USER_SELECT = """
        select u.user_id,
               coalesce(nullif(u.login_email, ''), u.user_name) as email,
               u.nick_name as nickname, u.avatar, u.status,
               coalesce(a.points, 0) as points,
               coalesce(a.total_earned, 0) as total_earned,
               coalesce(a.total_used, 0) as total_used,
               (select count(1) from portal_invocation i
                 where i.del_flag = '0' and i.user_id = u.user_id) as invocation_count,
               date_format(u.create_time, '%Y-%m-%d %H:%i:%s') as register_time,
               date_format(u.login_date, '%Y-%m-%d %H:%i:%s') as last_login_time,
               u.login_ip as last_login_ip
        from sys_user u
        left join portal_credit_account a on a.user_id = u.user_id
        where u.del_flag = '0' and u.user_type = 'app_user'
        """;

    /** 门户用户分页列表（email / nickname / status 可选过滤） */
    @Select("""
        <script>
        """ + PORTAL_USER_SELECT + """
        <if test="email != null and email != ''">
          and coalesce(nullif(u.login_email, ''), u.user_name) like concat('%', #{email}, '%')
        </if>
        <if test="nickname != null and nickname != ''">and u.nick_name like concat('%', #{nickname}, '%')</if>
        <if test="status != null and status != ''">and u.status = #{status}</if>
        order by u.create_time desc, u.user_id desc
        </script>
        """)
    List<PortalAdminVo.PortalUserRow> selectPortalUserList(IPage<PortalAdminVo.PortalUserRow> page,
                                                          @Param("email") String email,
                                                          @Param("nickname") String nickname,
                                                          @Param("status") String status);

    /** 门户用户详情单行（不存在返回 null） */
    @Select("""
        """ + PORTAL_USER_SELECT + """
        and u.user_id = #{userId}
        """)
    PortalAdminVo.PortalUserRow selectPortalUserById(@Param("userId") Long userId);

    /** 批量免费额度汇总（quota_type 分组，旧周期行按惰性重置口径不计） */
    @Select("""
        <script>
        select q.user_id,
               coalesce(sum(case when q.quota_type = '0' and q.period = #{today}
                                 then greatest(q.total_count - q.used_count, 0) else 0 end), 0) as daily_remaining,
               coalesce(sum(case when q.quota_type = '1'
                                 then greatest(q.total_count - q.used_count, 0) else 0 end), 0) as total_remaining,
               coalesce(sum(case when q.quota_type = '2' then 1 else 0 end), 0) as unlimited_count
        from portal_free_quota q
        where q.user_id in
        <foreach collection="userIds" item="uid" open="(" separator="," close=")">#{uid}</foreach>
        group by q.user_id
        </script>
        """)
    List<PortalAdminVo.UserQuotaSummary> selectQuotaSummary(@Param("userIds") List<Long> userIds,
                                                           @Param("today") String today);

    /** 额度明细（详情 quotas，含智能体名快照） */
    @Select("""
        select q.id, q.agent_id, g.agent_name, q.quota_type, q.period,
               q.total_count, q.used_count, q.refund_count,
               greatest(q.total_count - q.used_count, 0) as remaining
        from portal_free_quota q
        left join agent_info g on g.id = q.agent_id
        where q.user_id = #{userId}
        order by q.quota_type asc, q.agent_id asc
        """)
    List<PortalAdminVo.QuotaRow> selectQuotaRows(@Param("userId") Long userId);

    /** 最近积分流水（详情 recentRecords，≤5 条） */
    @Select("""
        select r.id, r.change_type, r.points, r.balance_after, r.reason, r.agent_id, r.invocation_id,
               date_format(r.create_time, '%Y-%m-%d %H:%i:%s') as create_time
        from portal_credit_record r
        where r.user_id = #{userId}
        order by r.create_time desc, r.id desc
        limit 5
        """)
    List<PortalAdminVo.LedgerRow> selectRecentRecords(@Param("userId") Long userId);

    /** 门户用户存在性校验（启停前置，仅 app_user 可见） */
    @Select("""
        select count(1) from sys_user
        where user_id = #{userId} and del_flag = '0' and user_type = 'app_user'
        """)
    long countPortalUser(@Param("userId") Long userId);

    // ------------------------------------------------------------ §5 基线能力引用（模型 / 供应商 / MCP）

    /** 批量取模型引用行（绑定校验 + 列表 modelName） */
    @Select("""
        <script>
        select id, model_name as name, provider_code, category, status, max_output
        from chat_model
        where id in
        <foreach collection="ids" item="mid" open="(" separator="," close=")">#{mid}</foreach>
        </script>
        """)
    List<PortalAdminVo.ModelRef> selectModelRefs(@Param("ids") List<Long> ids);

    /** 供应商引用行（按 id 或 providerCode 取，绑定校验用） */
    @Select("""
        <script>
        select id, provider_name as name, provider_code as code, status
        from chat_provider
        where 1 = 1
        <if test="id != null">and id = #{id}</if>
        <if test="code != null and code != ''">and provider_code = #{code}</if>
        limit 1
        </script>
        """)
    PortalAdminVo.ProviderRef selectProviderRef(@Param("id") Long id, @Param("code") String code);

    /** 批量取 MCP 工具引用行（存在性与 ENABLED 校验） */
    @Select("""
        <script>
        select id, name, status
        from mcp_tool_info
        where id in
        <foreach collection="ids" item="tid" open="(" separator="," close=")">#{tid}</foreach>
        </script>
        """)
    List<PortalAdminVo.ToolRef> selectToolRefs(@Param("ids") List<Long> ids);

    /** sys_oss 行存在性（课时 videoOssId 校验，03 §13.4） */
    @Select("select count(1) from sys_oss where oss_id = #{ossId}")
    long countOssById(@Param("ossId") Long ossId);

    /** 批量取 agent_info 原样字段（后台列表/详情装配；分页与过滤由 portal_agent_ext 侧完成） */    @Select("""
        <script>
        select id, agent_name, agent_describe, agent_show, model_id,
               enable_thinking, system_prompt, mcp_tool_ids, status, remark,
               create_time, update_time
        from agent_info
        where id in
        <foreach collection="ids" item="aid" open="(" separator="," close=")">#{aid}</foreach>
        </script>
        """)
    List<PortalAdminVo.AgentRef> selectAgentRefs(@Param("ids") List<Long> ids);

    // ------------------------------------------------------------ §5 AI 工具管理列表/详情

    String AGENT_BASE = """
        select a.id, e.slug, a.agent_name, e.subtitle, e.summary, e.icon,
               e.category_code, c.category_name,
               e.output_format, e.points_per_call, e.quota_type, e.quota_count,
               (e.home_flag = '1') as home_flag, e.home_sort, e.publish_status,
               e.access_mode, e.timeout_seconds,
               a.model_id, m.model_name, m.provider_code, p.provider_name,
               (a.enable_thinking = '1') as enable_thinking,
               a.mcp_tool_ids as mcp_tool_ids_raw,
               e.heat_score, e.rating, e.sort_order, e.platform_app_code,
               a.agent_describe as description, a.system_prompt,
               e.highlights_json as highlights_raw, e.tags as tags_raw, e.remark,
               date_format(a.create_time, '%Y-%m-%d %H:%i:%s') as create_time,
               date_format(a.update_time, '%Y-%m-%d %H:%i:%s') as update_time
        from portal_agent_ext e
        join agent_info a on a.id = e.agent_id
        left join chat_model m on m.id = a.model_id
        left join chat_provider p on p.provider_code = m.provider_code
        left join portal_nav_category c on c.category_code = e.category_code and c.del_flag = '0'
        where e.del_flag = '0'
        """;

    /** 智能体后台分页列表（agentName / categoryCode / providerCode / publishStatus 可选） */
    @Select("""
        <script>
        """ + AGENT_BASE + """
        <if test="agentName != null and agentName != ''">and a.agent_name like concat('%', #{agentName}, '%')</if>
        <if test="categoryCode != null and categoryCode != ''">and e.category_code = #{categoryCode}</if>
        <if test="providerCode != null and providerCode != ''">and m.provider_code = #{providerCode}</if>
        <if test="publishStatus != null and publishStatus != ''">and e.publish_status = #{publishStatus}</if>
        <if test="accessMode != null and accessMode != ''">and e.access_mode = #{accessMode}</if>
        order by e.sort_order asc, a.id asc
        </script>
        """)
    List<PortalAdminVo.AgentRow> selectAgentList(IPage<PortalAdminVo.AgentRow> page,
                                                @Param("agentName") String agentName,
                                                @Param("categoryCode") String categoryCode,
                                                @Param("providerCode") String providerCode,
                                                @Param("publishStatus") String publishStatus,
                                                @Param("accessMode") String accessMode);

    /** 智能体后台详情（未删除 ext 行为准；无行返回 null → 601） */
    @Select("""
        """ + AGENT_BASE + """
        and a.id = #{id}
        """)
    PortalAdminVo.AgentDetail selectAgentDetail(@Param("id") Long id);

    /**
     * 字典值集合（写侧校验用，直连 DB 不走缓存，避免字典刚改完即校验失效）。
     * 基线 sys_dict_data 无 status 列，按 dict_sort 升序即可。
     */
    @Select("""
        select dict_value
        from sys_dict_data
        where dict_type = #{dictType}
        order by dict_sort asc, dict_code asc
        """)
    List<String> selectDictValues(@Param("dictType") String dictType);

    /** 字典 code/value → label（后台列表 statusLabel 翻译，直连 DB 不走缓存） */
    @Select("""
        select dict_code as id, dict_value as code, dict_label as name
        from sys_dict_data
        where dict_type = #{dictType}
        order by dict_sort asc, dict_code asc
        """)
    List<PortalAdminVo.CodeName> selectDictItems(@Param("dictType") String dictType);

    /**
     * B 模式新增占位绑定（agent_info.model_id NOT NULL）：优先启用百炼对话模型，
     * 其次任一启用对话模型；B 模式以百炼应用为调用依据，该绑定仅作非空占位。
     */
    @Select("""
        select m.id from chat_model m
        where m.category = 'chat' and m.status = '0'
        order by (case when m.provider_code = 'qianwen' then 0 else 1 end), m.id asc
        limit 1
        """)
    Long selectBindableChatModelId();
}
