package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.idempotent.annotation.RepeatSubmit;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.service.IPortalDemoAdminService;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 门户后台 · 重置演示数据（03-api-admin §9，全群单一入口；仅 dev/test 生效）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/demo")
public class PortalDemoController extends BaseController {

    private final IPortalDemoAdminService demoService;

    @SaCheckPermission("portal:demo:reset")
    @Log(title = "重置演示数据", businessType = BusinessType.CLEAN)
    @RepeatSubmit()
    @PostMapping("/reset")
    public R<PortalAdminVo.ResetResult> reset() {
        return R.ok(demoService.reset());
    }
}
