package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import org.ruoyi.portal.vo.PortalPublicVo;

import java.util.List;

/**
 * 门户公开只读查询（02-api-portal §3.1–§3.15）
 * <p>
 * 数据量口径：分类 8 / 站点 44 / 频道 3 / 资讯 12 / 课程 6 / 大纲 29 / 工具箱 128 / 智能体 26 / 字段 88，
 * 因此本 Mapper 只做「取全量有效行」，筛选、排序、分页、搜索在服务层内存完成，并整体走 Redis 缓存。
 */
@Mapper
public interface PortalPublicQueryMapper extends BaseMapper<PortalPublicVo.NavCategory> {

    /** 启用分类（含上架站点数） */
    @Select("""
        select c.id, c.category_name, c.category_code, c.icon, c.sort_order,
               (select count(1) from portal_nav_site s
                 where s.category_id = c.id and s.status = '0' and s.del_flag = '0') as site_count
        from portal_nav_category c
        where c.status = '0' and c.del_flag = '0'
        order by c.sort_order asc, c.id asc
        """)
    List<PortalPublicVo.NavCategory> selectNavCategories();

    /** 启用分类下的上架站点（§3.3 默认排序 hot desc, sort_order asc, visit_count desc） */
    @Select("""
        select s.id, s.category_id, c.category_code, c.category_name,
               s.site_name, s.site_url, s.logo, s.summary, s.tags as tags_raw,
               (s.official = '1') as official, (s.hot = '1') as hot, s.visit_count
        from portal_nav_site s
        join portal_nav_category c on c.id = s.category_id and c.status = '0' and c.del_flag = '0'
        where s.status = '0' and s.del_flag = '0'
        order by s.hot desc, s.sort_order asc, s.visit_count desc
        """)
    List<PortalPublicVo.SiteCard> selectNavSites();

    /** 站点点击回写（§3.4，读时以 DB 为准） */
    @Update("update portal_nav_site set visit_count = visit_count + 1 where id = #{siteId} and status = '0' and del_flag = '0'")
    int incrSiteVisit(@Param("siteId") Long siteId);

    /** 启用资讯频道（含已发布文章数） */
    @Select("""
        select ch.id, ch.channel_name, ch.channel_code, ch.sort_order,
               (select count(1) from portal_news_article a
                 where a.channel_id = ch.id and a.status = '0' and a.is_draft = '0' and a.del_flag = '0') as article_count
        from portal_news_channel ch
        where ch.status = '0' and ch.del_flag = '0'
        order by ch.sort_order asc, ch.id asc
        """)
    List<PortalPublicVo.NewsChannel> selectNewsChannels();

    /** 已发布资讯（频道启用），默认 publish_date desc, id desc */
    @Select("""
        select a.id, a.channel_id, ch.channel_code, ch.channel_name,
               a.title, a.summary, a.cover, a.source_name, a.source_url,
               date_format(a.publish_date, '%Y-%m-%d') as publish_date,
               date_format(a.snapshot_date, '%Y-%m-%d') as snapshot_date,
               a.region, a.industry, a.tags as tags_raw, (a.top_flag = '1') as top, a.view_count
        from portal_news_article a
        join portal_news_channel ch on ch.id = a.channel_id and ch.status = '0' and ch.del_flag = '0'
        where a.status = '0' and a.is_draft = '0' and a.del_flag = '0'
        order by a.publish_date desc, a.id desc
        """)
    List<PortalPublicVo.ArticleCard> selectArticles();

    /** 资讯详情（含正文） */
    @Select("""
        select a.id, a.channel_id, ch.channel_code, ch.channel_name,
               a.title, a.summary, a.cover, a.source_name, a.source_url,
               date_format(a.publish_date, '%Y-%m-%d') as publish_date,
               date_format(a.snapshot_date, '%Y-%m-%d') as snapshot_date,
               a.region, a.industry, a.tags as tags_raw, (a.top_flag = '1') as top, a.view_count,
               a.content
        from portal_news_article a
        join portal_news_channel ch on ch.id = a.channel_id and ch.status = '0' and ch.del_flag = '0'
        where a.id = #{id} and a.status = '0' and a.is_draft = '0' and a.del_flag = '0'
        """)
    PortalPublicVo.ArticleDetail selectArticleById(@Param("id") Long id);

    /**
     * 已上架课程，默认 sort_order asc, id asc
     * <p>
     * DEF-RO-COURSE-01：此处 {@code lesson_count} 只是库侧冗余列（课程从未有过课时行时仍是计划值），
     * 服务层装配卡片时一律按真实有效课时行数覆写，出参不再采信该列。
     */
    @Select("""
        select id, course_name, sub_title, lecturer, org_name, cover, level,
               lesson_count, duration_minutes, tags as tags_raw
        from portal_course
        where status = '0' and del_flag = '0'
        order by sort_order asc, id asc
        """)
    List<PortalPublicVo.CourseCard> selectCourses();

    /** 课程详情（含简介）；{@code lesson_count} 同上，由服务层按真实课时行数覆写 */
    @Select("""
        select id, course_name, sub_title, lecturer, org_name, cover, level,
               lesson_count, duration_minutes, tags as tags_raw, intro
        from portal_course
        where id = #{id} and status = '0' and del_flag = '0'
        """)
    PortalPublicVo.CourseDetail selectCourseById(@Param("id") Long id);

    /** 全部课程大纲小节（服务层按课程分组） */
    @Select("""
        select o.course_id as course_id, o.sort_order, o.section_title, o.content
        from portal_course_outline o
        join portal_course c on c.id = o.course_id and c.status = '0' and c.del_flag = '0'
        where o.del_flag = '0'
        order by o.sort_order asc, o.id asc
        """)
    List<PortalPublicVo.OutlineRow> selectCourseOutlines();

    /** 上架课程的课时（02 §9.2：仅有效课时，按 sort_order asc, id asc；服务层按课程分组） */
    @Select("""
        select l.id, l.course_id, l.lesson_title, l.content_type, l.content_md, l.video_url,
               l.cover, l.duration_seconds, l.sort_order
        from portal_course_lesson l
        join portal_course c on c.id = l.course_id and c.status = '0' and c.del_flag = '0'
        where l.del_flag = '0'
        order by l.course_id asc, l.sort_order asc, l.id asc
        """)
    List<PortalPublicVo.LessonRow> selectCourseLessons();

    /** 上架工具箱项，默认 item_code asc */
    @Select("""
        select id, item_code, item_name, stage_code, form_code, priority, summary,
               (online_flag = '1') as online_flag, usage_desc, agent_id, source_name, source_url
        from portal_toolbox_item
        where status = '0' and del_flag = '0'
        order by item_code asc, id asc
        """)
    List<PortalPublicVo.ToolboxRow> selectToolboxItems();

    /** 在线智能体（§3.13 过滤条件全在 SQL：status / publish_status / del_flag / 分类启用） */
    @Select("""
        select a.id, e.slug, a.agent_name, e.subtitle, e.summary, e.icon,
               e.category_code, c.category_name, e.output_format, e.points_per_call,
               e.quota_type, e.quota_count,
               (e.points_per_call = 0 or e.quota_count > 0) as is_free,
               (e.home_flag = '1') as home_flag, e.heat_score, e.rating, e.tags as tags_raw, e.home_sort
        from portal_agent_ext e
        join agent_info a on a.id = e.agent_id and a.status = '0'
        join portal_nav_category c on c.category_code = e.category_code and c.status = '0' and c.del_flag = '0'
        where e.del_flag = '0' and e.publish_status = '0'
        order by e.heat_score desc, e.sort_order asc, e.id asc
        """)
    List<PortalPublicVo.AgentCard> selectAgents();

    /** 智能体详情（按 slug） */
    @Select("""
        select a.id, e.slug, a.agent_name, e.subtitle, e.summary, e.icon,
               e.category_code, c.category_name, e.output_format, e.points_per_call,
               e.quota_type, e.quota_count,
               (e.points_per_call = 0 or e.quota_count > 0) as is_free,
               (e.home_flag = '1') as home_flag, e.heat_score, e.rating, e.tags as tags_raw,
               a.agent_describe as description, e.highlights_json
        from portal_agent_ext e
        join agent_info a on a.id = e.agent_id and a.status = '0'
        join portal_nav_category c on c.category_code = e.category_code and c.status = '0' and c.del_flag = '0'
        where e.slug = #{slug} and e.del_flag = '0' and e.publish_status = '0'
        """)
    PortalPublicVo.AgentDetail selectAgentBySlug(@Param("slug") String slug);

    /** 智能体动态表单字段（按 agent_id 分组） */
    @Select("""
        select f.agent_id, f.field_key, f.field_label, f.field_type, f.required,
               f.placeholder, f.default_value, f.options_json, f.min_value, f.max_value, f.sort_order
        from portal_agent_field f
        join portal_agent_ext e on e.agent_id = f.agent_id and e.del_flag = '0' and e.publish_status = '0'
        where f.del_flag = '0'
        order by f.sort_order asc, f.id asc
        """)
    List<PortalPublicVo.FieldRow> selectAgentFields();

    /** 近 30 天调用命中的分类（§3.1 推荐位偏好） */
    @Select("""
        select distinct e.category_code
        from portal_invocation i
        join portal_agent_ext e on e.agent_id = i.agent_id and e.del_flag = '0'
        where i.user_id = #{userId} and i.del_flag = '0'
          and i.create_time >= date_sub(now(), interval 30 day)
        limit 5
        """)
    List<String> selectRecentCategoryCodes(@Param("userId") Long userId);

    /** 字典项（含顺序），用于 §3.10 筛选面与名称翻译 */
    @Select("select dict_value as code, dict_label as name from sys_dict_data where dict_type = #{dictType} order by dict_sort asc, dict_code asc")
    List<PortalPublicVo.DictItem> selectDictItems(@Param("dictType") String dictType);
}
