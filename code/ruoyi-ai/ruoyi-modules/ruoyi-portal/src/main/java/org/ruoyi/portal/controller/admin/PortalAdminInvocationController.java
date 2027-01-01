package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.excel.utils.ExcelUtil;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAdminBillingService;
import org.ruoyi.portal.vo.PortalAdminInvocationDetailVo;
import org.ruoyi.portal.vo.PortalAdminInvocationVo;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 后台调用记录（契约 03 §6.4）
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/admin/invocation")
public class PortalAdminInvocationController {

    private final IPortalAdminBillingService billingService;

    @SaCheckPermission("portal:invocation:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminInvocationVo> list(@RequestParam(required = false) Long userId,
                                                       @RequestParam(required = false) String email,
                                                       @RequestParam(required = false) Long agentId,
                                                       @RequestParam(required = false) String agentName,
                                                       @RequestParam(required = false) String status,
                                                       @RequestParam(required = false) String outputFormat,
                                                       @RequestParam(required = false) String requestNo,
                                                       @RequestParam(required = false) String keyword,
                                                       @RequestParam(required = false) String beginTime,
                                                       @RequestParam(required = false) String endTime,
                                                       @RequestParam(defaultValue = "1") Integer pageNum,
                                                       @RequestParam(defaultValue = "10") Integer pageSize) {
        return billingService.invocationPage(userId, email, agentId, agentName, status, outputFormat, requestNo,
            keyword, beginTime, endTime, pageNum, pageSize);
    }

    @SaCheckPermission("portal:invocation:query")
    @GetMapping("/{id}")
    public R<PortalAdminInvocationDetailVo> detail(@PathVariable Long id) {
        return R.ok(billingService.invocationDetail(id));
    }

    @SaCheckPermission("portal:invocation:export")
    @Log(title = "调用记录", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(@RequestParam(required = false) Long userId, @RequestParam(required = false) String email,
                       @RequestParam(required = false) Long agentId, @RequestParam(required = false) String agentName,
                       @RequestParam(required = false) String status,
                       @RequestParam(required = false) String outputFormat,
                       @RequestParam(required = false) String requestNo, @RequestParam(required = false) String keyword,
                       @RequestParam(required = false) String beginTime,
                       @RequestParam(required = false) String endTime, HttpServletResponse response) {
        List<PortalAdminInvocationVo> rows = billingService.invocationExportList(userId, email, agentId, agentName,
            status, outputFormat, requestNo, keyword, beginTime, endTime);
        // 导出不含 resultContent（03 §6.4）
        ExcelUtil.exportExcel(rows, "调用记录", PortalAdminInvocationVo.class, response);
    }

    @SaCheckPermission("portal:invocation:reconcile")
    @Log(title = "调用超时补偿", businessType = BusinessType.OTHER)
    @PostMapping("/reconcile/timeout")
    public R<Map<String, Object>> reconcileTimeout() {
        return R.ok(billingService.reconcileTimeout());
    }

    @ExceptionHandler(PortalApiException.class)
    public R<Void> handlePortalApiException(PortalApiException e) {
        return R.fail(e.getCode(), e.getMessage());
    }
}
