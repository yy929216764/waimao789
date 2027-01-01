package org.ruoyi.portal.controller.admin;

import org.ruoyi.chat.controller.chat.ChatModelController;
import org.ruoyi.chat.controller.chat.ChatProviderController;
import org.ruoyi.chat.controller.mcp.McpToolController;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.system.controller.system.SysUserController;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * 基线门面补丁的守卫文案兜底（03-api-admin §7 / §12.1）
 * <p>
 * 基线 GlobalExceptionHandler 会把 ServiceException 文案替换成安全文案，而 §7 要求模型 / 供应商 /
 * MCP / 门户用户删除拦截必须把含 {n} 的具体原因回传给前端。这里只锁定这四个基线控制器，
 * 不改其它端点行为、也不改任何成功路径。
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = {
    SysUserController.class, ChatModelController.class, ChatProviderController.class, McpToolController.class})
public class PortalFacadeGuardExceptionHandler {

    @ExceptionHandler(ServiceException.class)
    public R<Void> handleServiceException(ServiceException e) {
        Integer code = e.getCode();
        return R.fail(code == null ? 500 : code, e.getMessage());
    }
}
