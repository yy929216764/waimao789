package org.ruoyi.portal.controller.portal;

import cn.dev33.satoken.annotation.SaIgnore;
import cn.dev33.satoken.stp.StpUtil;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor
;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.service.IPortalPublicService;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.List;

/**
 * 门户公开只读接口（02-api-portal §3.1–§3.15，共 15 个）
 * <p>
 * §3.16 {@code /portal/public/legal/{type}} 归 WP-04（虚竹），本控制器不建同路径映射。
 * 异常在本控制器本地处理，保证 02 §1.3 固定文案不被基线全局处理器替换为安全文案。
 */
@SaIgnore
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/public")
public class PortalPublicController {

    private final IPortalPublicService publicService;

    /** §3.1 首页聚合（游客版 / 登录推荐版） */
    @GetMapping("/home")
    public R<PortalPublicVo.Home> home() {
        return R.ok(publicService.home(currentUserId()));
    }

    /** §3.2 资源导航分类 */
    @GetMapping("/nav/categories")
    public R<List<PortalPublicVo.NavCategory>> navCategories() {
        return R.ok(publicService.navCategories());
    }

    /** §3.3 资源导航站点列表（不分页） */
    @GetMapping("/nav/sites")
    public R<PortalPublicVo.SiteListResult> navSites(@RequestParam(required = false) Long categoryId,
                                                    @RequestParam(required = false) String categoryCode,
                                                    @RequestParam(required = false) String q) {
        return R.ok(publicService.navSites(categoryId, categoryCode, q));
    }

    /** §3.4 站点访问计数（匿名可调，前端异步、失败不阻断跳转） */
    @PostMapping("/nav/sites/{id}/visit")
    public R<Void> navSiteVisit(@PathVariable Long id) {
        publicService.navSiteVisit(id);
        return R.ok();
    }

    /** §3.5 资讯频道 */
    @GetMapping("/news/channels")
    public R<List<PortalPublicVo.NewsChannel>> newsChannels() {
        return R.ok(publicService.newsChannels());
    }

    /** §3.6 资讯列表 */
    @GetMapping("/news/articles")
    public TableDataInfo<PortalPublicVo.ArticleCard> newsArticles(@RequestParam(required = false) Long channelId,
                                                                 @RequestParam(required = false) String channelCode,
                                                                 @RequestParam(required = false) String q,
                                                                 @RequestParam(defaultValue = "1") @Min(1) @Max(1000) int pageNum,
                                                                 @RequestParam(defaultValue = "10") @Min(1) @Max(100) int pageSize) {
        String channel = channelId != null ? String.valueOf(channelId) : channelCode;
        return publicService.newsArticles(channel, q, pageNum, pageSize);
    }

    /** §3.7 资讯详情 */
    @GetMapping("/news/articles/{id}")
    public R<PortalPublicVo.ArticleDetail> articleDetail(@PathVariable Long id) {
        return R.ok(publicService.articleDetail(id));
    }

    /** §3.8 公开课程列表 */
    @GetMapping("/courses")
    public TableDataInfo<PortalPublicVo.CourseCard> courses(@RequestParam(required = false) String q,
                                                           @RequestParam(required = false) String level,
                                                           @RequestParam(defaultValue = "1") @Min(1) @Max(1000) int pageNum,
                                                           @RequestParam(defaultValue = "12") @Min(1) @Max(100) int pageSize) {
        return publicService.courses(q, level, pageNum, pageSize);
    }

    /** §3.9 课程详情 */
    @GetMapping("/courses/{id}")
    public R<PortalPublicVo.CourseDetail> courseDetail(@PathVariable Long id) {
        return R.ok(publicService.courseDetail(id));
    }

    /** §3.10 工具箱筛选面 */
    @GetMapping("/toolbox/facets")
    public R<PortalPublicVo.ToolboxFacets> toolboxFacets() {
        return R.ok(publicService.toolboxFacets());
    }

    /** §3.11 工具箱列表 */
    @GetMapping("/toolbox")
    public TableDataInfo<PortalPublicVo.ToolboxCard> toolbox(@RequestParam(required = false) String stage,
                                                            @RequestParam(required = false) String form,
                                                            @RequestParam(required = false) String priority,
                                                            @RequestParam(required = false) String q,
                                                            @RequestParam(defaultValue = "1") @Min(1) @Max(1000) int pageNum,
                                                            @RequestParam(defaultValue = "12") @Min(1) @Max(100) int pageSize) {
        return publicService.toolbox(stage, form, priority, q, pageNum, pageSize);
    }

    /** §3.12 工具箱详情（code = item_code） */
    @GetMapping("/toolbox/{code}")
    public R<PortalPublicVo.ToolboxDetail> toolboxDetail(@PathVariable String code) {
        return R.ok(publicService.toolboxDetail(code));
    }

    /** §3.13 智能体列表 */
    @GetMapping("/agents")
    public TableDataInfo<PortalPublicVo.AgentCard> agents(@RequestParam(required = false) String categoryCode,
                                                          @RequestParam(required = false) String cost,
                                                          @RequestParam(required = false) String outputFormat,
                                                          @RequestParam(required = false) String q,
                                                          @RequestParam(required = false) String sort,
                                                          @RequestParam(defaultValue = "1") @Min(1) @Max(1000) int pageNum,
                                                          @RequestParam(defaultValue = "12") @Min(1) @Max(100) int pageSize) {
        return publicService.agents(categoryCode, cost, outputFormat, q, sort, pageNum, pageSize);
    }

    /** §3.14 智能体详情（slug） */
    @GetMapping("/agents/{slug}")
    public R<PortalPublicVo.AgentDetail> agentDetail(@PathVariable String slug) {
        return R.ok(publicService.agentDetail(slug));
    }

    /** §3.15 全局搜索 */
    @GetMapping("/search")
    public R<PortalPublicVo.SearchResult> search(@RequestParam(required = false) String q,
                                                 @RequestParam(required = false) String type) {
        return R.ok(publicService.search(q, type));
    }

    /**
     * 门户公开接口保文案：ServiceException 原样回传 code/msg（含 601 固定文案）。
     * 基线 GlobalExceptionHandler 会把文案替换为「请求处理失败」，故在本控制器内拦截。
     */
    @ExceptionHandler(ServiceException.class)
    public R<Void> handleServiceException(ServiceException e) {
        Integer code = e.getCode();
        return R.fail(code == null ? 500 : code, e.getMessage());
    }

    /** 可选门户令牌 → userId；游客或令牌无效一律按游客（不得 401 阻断浏览） */
    private Long currentUserId() {
        try {
            Object loginId = StpUtil.getLoginIdDefaultNull();
            if (loginId == null) {
                return null;
            }
            String value = String.valueOf(loginId);
            int idx = value.lastIndexOf(':');
            String idPart = idx >= 0 ? value.substring(idx + 1) : value;
            return Long.parseLong(idPart.trim());
        } catch (Exception e) {
            return null;
        }
    }
}
