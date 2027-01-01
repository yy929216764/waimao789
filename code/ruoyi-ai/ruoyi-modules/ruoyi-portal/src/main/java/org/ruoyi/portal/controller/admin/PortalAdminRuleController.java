package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.portal.bo.PortalAdminRuleBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAdminBillingService;
import org.ruoyi.portal.vo.PortalAdminRuleVo;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 后台积分规则（契约 03 §6.2）
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/admin/rule")
public class PortalAdminRuleController {

    private final IPortalAdminBillingService billingService;

    @SaCheckPermission("portal:rule:list")
    @GetMapping("/detail")
    public R<PortalAdminRuleVo> detail() {
        return R.ok(billingService.ruleDetail());
    }

    @SaCheckPermission("portal:rule:edit")
    @Log(title = "积分规则", businessType = BusinessType.UPDATE)
    @PutMapping
    public R<Void> update(@RequestBody PortalAdminRuleBody body) {
        billingService.ruleUpdate(body);
        return R.ok();
    }

    @ExceptionHandler(PortalApiException.class)
    public R<Void> handlePortalApiException(PortalApiException e) {
        return R.fail(e.getCode(), e.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public R<Void> handleIllegalArgument(IllegalArgumentException e) {
        return R.fail(500, PortalConstants.MSG_INTERNAL);
    }
}
