package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.hutool.core.util.ObjectUtil;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.excel.utils.ExcelUtil;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.satoken.utils.LoginHelper;
import org.ruoyi.portal.bo.PortalAdminAdjustBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAdminBillingService;
import org.ruoyi.portal.vo.PortalAdminAccountVo;
import org.ruoyi.portal.vo.PortalAdminRecordVo;
import org.ruoyi.portal.vo.PortalReconcileVo;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 后台积分账户、流水、调账与对账（契约 03 §6.3）
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/admin/credit")
public class PortalAdminCreditController {

    private final IPortalAdminBillingService billingService;

    @SaCheckPermission("portal:credit:list")
    @GetMapping("/account/list")
    public TableDataInfo<PortalAdminAccountVo> accountList(@RequestParam(required = false) String email,
                                                          @RequestParam(required = false) String nickname,
                                                          @RequestParam(defaultValue = "1") Integer pageNum,
                                                          @RequestParam(defaultValue = "10") Integer pageSize) {
        return billingService.accountPage(email, nickname, pageNum, pageSize);
    }

    @SaCheckPermission("portal:credit:adjust")
    @Log(title = "积分调账", businessType = BusinessType.UPDATE)
    @PostMapping("/adjust")
    public R<Map<String, Object>> adjust(@RequestBody PortalAdminAdjustBody body) {
        Long operatorId = ObjectUtil.defaultIfNull(LoginHelper.getUserId(), 0L);
        return R.ok(billingService.adjust(body, operatorId));
    }

    @SaCheckPermission("portal:credit:record:list")
    @GetMapping("/record/list")
    public TableDataInfo<PortalAdminRecordVo> recordList(@RequestParam(required = false) Long userId,
                                                        @RequestParam(required = false) String email,
                                                        @RequestParam(required = false) String changeType,
                                                        @RequestParam(required = false) Long invocationId,
                                                        @RequestParam(required = false) String beginTime,
                                                        @RequestParam(required = false) String endTime,
                                                        @RequestParam(defaultValue = "1") Integer pageNum,
                                                        @RequestParam(defaultValue = "10") Integer pageSize) {
        return billingService.recordPage(userId, email, changeType, invocationId, beginTime, endTime, pageNum,
            pageSize);
    }

    @SaCheckPermission("portal:credit:export")
    @Log(title = "积分流水", businessType = BusinessType.EXPORT)
    @PostMapping("/record/export")
    public void recordExport(@RequestParam(required = false) Long userId, @RequestParam(required = false) String email,
                             @RequestParam(required = false) String changeType,
                             @RequestParam(required = false) Long invocationId,
                             @RequestParam(required = false) String beginTime,
                             @RequestParam(required = false) String endTime, HttpServletResponse response) {
        List<PortalAdminRecordVo> rows = billingService.recordExportList(userId, email, changeType, invocationId,
            beginTime, endTime);
        ExcelUtil.exportExcel(rows, "积分流水", PortalAdminRecordVo.class, response);
    }

    @SaCheckPermission("portal:credit:reconcile")
    @GetMapping("/reconcile")
    public R<PortalReconcileVo> reconcile() {
        return R.ok(billingService.reconcile());
    }

    @SaCheckPermission("portal:credit:reconcile")
    @Log(title = "积分对账", businessType = BusinessType.EXPORT)
    @PostMapping("/reconcile/export")
    public void reconcileExport(HttpServletResponse response) {
        ExcelUtil.exportExcel(billingService.reconcileAnomaliesForExport(), "积分对账异常",
            PortalReconcileVo.Anomaly.class, response);
    }

    @ExceptionHandler(PortalApiException.class)
    public R<Void> handlePortalApiException(PortalApiException e) {
        return R.fail(e.getCode(), e.getMessage());
    }
}
