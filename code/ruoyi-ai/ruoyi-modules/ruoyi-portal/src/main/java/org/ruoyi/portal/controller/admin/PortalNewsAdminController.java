package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.idempotent.annotation.RepeatSubmit;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.service.IPortalNewsAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 门户后台 · 资讯内容（03-api-admin §4.3：频道只启停，文章全量维护）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/news")
public class PortalNewsAdminController extends BaseController {

    private final IPortalNewsAdminService newsService;

    @SaCheckPermission("portal:channel:list")
    @GetMapping("/channel/list")
    public R<List<PortalAdminVo.ChannelRow>> channelList() {
        return R.ok(newsService.channelList());
    }

    @SaCheckPermission("portal:channel:edit")
    @Log(title = "门户资讯频道状态", businessType = BusinessType.UPDATE)
    @PutMapping("/channel/changeStatus")
    public R<Void> changeChannelStatus(@Validated @RequestBody PortalAdminBo.ChangeStatus bo) {
        newsService.changeChannelStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:article:list")
    @GetMapping("/article/list")
    public TableDataInfo<PortalAdminVo.ArticleRow> articleList(@RequestParam(required = false) String title,
                                                              @RequestParam(required = false) Long channelId,
                                                              @RequestParam(required = false) String channelCode,
                                                              @RequestParam(required = false) String status,
                                                              @RequestParam(required = false) String isDraft,
                                                              @RequestParam(required = false) Boolean top,
                                                              @RequestParam(required = false) String beginTime,
                                                              @RequestParam(required = false) String endTime,
                                                              PageQuery pageQuery) {
        return newsService.articleList(title, channelId, channelCode, status, isDraft, top, beginTime, endTime, pageQuery);
    }

    @SaCheckPermission("portal:article:query")
    @GetMapping("/{id}")
    public R<PortalAdminVo.ArticleDetail> getInfo(@PathVariable Long id) {
        return R.ok(newsService.articleDetail(id));
    }

    @SaCheckPermission("portal:article:add")
    @Log(title = "门户资讯", businessType = BusinessType.INSERT)
    @RepeatSubmit()
    @PostMapping
    public R<Void> add(@Validated @RequestBody PortalAdminBo.ArticleSave bo) {
        newsService.saveArticle(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:article:edit")
    @Log(title = "门户资讯", businessType = BusinessType.UPDATE)
    @RepeatSubmit()
    @PutMapping
    public R<Void> edit(@Validated @RequestBody PortalAdminBo.ArticleSave bo) {
        newsService.saveArticle(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:article:edit")
    @Log(title = "门户资讯状态", businessType = BusinessType.UPDATE)
    @PutMapping("/article/changeStatus")
    public R<Void> changeArticleStatus(@Validated @RequestBody PortalAdminBo.ChangeStatus bo) {
        newsService.changeArticleStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:article:remove")
    @Log(title = "门户资讯", businessType = BusinessType.DELETE)
    @DeleteMapping("/article/{ids}")
    public R<Void> remove(@PathVariable String ids) {
        newsService.removeArticles(PortalAdminSupport.parseIds(ids));
        return R.ok();
    }
}
