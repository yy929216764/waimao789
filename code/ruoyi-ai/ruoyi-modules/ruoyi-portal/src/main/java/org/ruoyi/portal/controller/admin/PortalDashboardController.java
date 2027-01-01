package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.service.IPortalDashboardAdminService;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 门户后台 · 运营概览（03-api-admin §3.1）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/dashboard")
public class PortalDashboardController extends BaseController {

    private final IPortalDashboardAdminService dashboardService;

    @SaCheckPermission("portal:dashboard:view")
    @GetMapping("/overview")
    public R<PortalAdminVo.Dashboard> overview(@RequestParam(required = false) Integer days) {
        return R.ok(dashboardService.overview(days));
    }
}
