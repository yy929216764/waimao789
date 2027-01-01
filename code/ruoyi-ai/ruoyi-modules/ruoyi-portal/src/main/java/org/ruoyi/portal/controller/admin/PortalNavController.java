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
import org.ruoyi.portal.service.IPortalNavAdminService;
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

/**
 * 门户后台 · 资源导航（03-api-admin §4.2）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/nav")
public class PortalNavController extends BaseController {

    private final IPortalNavAdminService navService;

    @SaCheckPermission("portal:nav:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminVo.NavRow> list(@RequestParam(required = false) String siteName,
                                                   @RequestParam(required = false) Long categoryId,
                                                   @RequestParam(required = false) String status,
                                                   @RequestParam(required = false) Boolean official,
                                                   @RequestParam(required = false) Boolean hot,
                                                   PageQuery pageQuery) {
        return navService.list(siteName, categoryId, status, official, hot, pageQuery);
    }

    @SaCheckPermission("portal:nav:query")
    @GetMapping("/{id}")
    public R<PortalAdminVo.NavRow> getInfo(@PathVariable Long id) {
        return R.ok(navService.detail(id));
    }

    @SaCheckPermission("portal:nav:add")
    @Log(title = "门户导航站点", businessType = BusinessType.INSERT)
    @RepeatSubmit()
    @PostMapping
    public R<Void> add(@Validated @RequestBody PortalAdminBo.NavSave bo) {
        navService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:nav:edit")
    @Log(title = "门户导航站点", businessType = BusinessType.UPDATE)
    @RepeatSubmit()
    @PutMapping
    public R<Void> edit(@Validated @RequestBody PortalAdminBo.NavSave bo) {
        navService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:nav:edit")
    @Log(title = "门户导航站点状态", businessType = BusinessType.UPDATE)
    @PutMapping("/changeStatus")
    public R<Void> changeStatus(@Validated @RequestBody PortalAdminBo.ChangeStatus bo) {
        navService.changeStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:nav:remove")
    @Log(title = "门户导航站点", businessType = BusinessType.DELETE)
    @DeleteMapping("/{ids}")
    public R<Void> remove(@PathVariable String ids) {
        navService.remove(PortalAdminSupport.parseIds(ids));
        return R.ok();
    }
}
