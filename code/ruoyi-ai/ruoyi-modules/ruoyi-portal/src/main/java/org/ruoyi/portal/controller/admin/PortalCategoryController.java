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
import org.ruoyi.portal.service.IPortalCategoryAdminService;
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
 * 门户后台 · 分类管理（03-api-admin §4.1）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/category")
public class PortalCategoryController extends BaseController {

    private final IPortalCategoryAdminService categoryService;

    @SaCheckPermission("portal:category:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminVo.CategoryRow> list(@RequestParam(required = false) String categoryName,
                                                        @RequestParam(required = false) String status,
                                                        PageQuery pageQuery) {
        return categoryService.list(categoryName, status, pageQuery);
    }

    @SaCheckPermission("portal:category:query")
    @GetMapping("/{id}")
    public R<PortalAdminVo.CategoryRow> getInfo(@PathVariable Long id) {
        return R.ok(categoryService.detail(id));
    }

    @SaCheckPermission("portal:category:add")
    @Log(title = "门户分类", businessType = BusinessType.INSERT)
    @RepeatSubmit()
    @PostMapping
    public R<Void> add(@Validated @RequestBody PortalAdminBo.CategorySave bo) {
        categoryService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:category:edit")
    @Log(title = "门户分类", businessType = BusinessType.UPDATE)
    @RepeatSubmit()
    @PutMapping
    public R<Void> edit(@Validated @RequestBody PortalAdminBo.CategorySave bo) {
        categoryService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:category:edit")
    @Log(title = "门户分类状态", businessType = BusinessType.UPDATE)
    @PutMapping("/changeStatus")
    public R<Void> changeStatus(@Validated @RequestBody PortalAdminBo.ChangeStatus bo) {
        categoryService.changeStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:category:remove")
    @Log(title = "门户分类", businessType = BusinessType.DELETE)
    @DeleteMapping("/{ids}")
    public R<Void> remove(@PathVariable String ids) {
        categoryService.remove(PortalAdminSupport.parseIds(ids));
        return R.ok();
    }
}
