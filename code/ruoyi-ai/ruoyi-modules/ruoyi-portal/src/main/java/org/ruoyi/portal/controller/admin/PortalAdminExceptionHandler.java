package org.ruoyi.portal.controller.admin;

import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.core.exception.ServiceException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * 门户后台接口异常兜底（与 WP-03 公开接口同口径）
 * <p>
 * 基线 GlobalExceptionHandler 会把 ServiceException 文案替换为安全文案，
 * 而 03-api-admin §1/§7 要求守卫拦截必须把具体原因（含 {n}）原样回传给前端 Toast，
 * 故仅对 /portal/admin/** 生效的本 Advice 以最高优先级保住文案。
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(basePackages = "org.ruoyi.portal.controller.admin")
public class PortalAdminExceptionHandler {

    @ExceptionHandler(ServiceException.class)
    public R<Void> handleServiceException(ServiceException e) {
        Integer code = e.getCode();
        return R.fail(code == null ? 500 : code, e.getMessage());
    }
}
