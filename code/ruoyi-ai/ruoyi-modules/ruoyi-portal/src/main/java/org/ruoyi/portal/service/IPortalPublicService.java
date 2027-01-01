package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.vo.PortalPublicVo;

import java.util.List;

/**
 * 门户公开只读服务（02-api-portal §3.1–§3.15，§3.16 legal 归 WP-04）
 */
public interface IPortalPublicService {

    /** §3.1 首页聚合；userId 为空按游客 */
    PortalPublicVo.Home home(Long userId);

    /** §3.2 导航分类 */
    List<PortalPublicVo.NavCategory> navCategories();

    /** §3.3 导航站点列表（不分页） */
    PortalPublicVo.SiteListResult navSites(Long categoryId, String categoryCode, String q);

    /** §3.4 站点访问计数 */
    void navSiteVisit(Long siteId);

    /** §3.5 资讯频道 */
    List<PortalPublicVo.NewsChannel> newsChannels();

    /** §3.6 资讯分页列表 */
    TableDataInfo<PortalPublicVo.ArticleCard> newsArticles(String channelCode, String q, int pageNum, int pageSize);

    /** §3.7 资讯详情 */
    PortalPublicVo.ArticleDetail articleDetail(Long id);

    /** §3.8 课程分页列表 */
    TableDataInfo<PortalPublicVo.CourseCard> courses(String q, String level, int pageNum, int pageSize);

    /** §3.9 课程详情 */
    PortalPublicVo.CourseDetail courseDetail(Long id);

    /** §3.10 工具箱筛选面 */
    PortalPublicVo.ToolboxFacets toolboxFacets();

    /** §3.11 工具箱分页列表 */
    TableDataInfo<PortalPublicVo.ToolboxCard> toolbox(String stage, String form, String priority, String q,
                                                     int pageNum, int pageSize);

    /** §3.12 工具箱详情（按 item_code） */
    PortalPublicVo.ToolboxDetail toolboxDetail(String code);

    /** §3.13 智能体分页列表 */
    TableDataInfo<PortalPublicVo.AgentCard> agents(String categoryCode, String cost, String outputFormat, String q,
                                                   String sort, int pageNum, int pageSize);

    /** §3.14 智能体详情（按 slug） */
    PortalPublicVo.AgentDetail agentDetail(String slug);

    /** §3.15 全局搜索 */
    PortalPublicVo.SearchResult search(String q, String type);
}
