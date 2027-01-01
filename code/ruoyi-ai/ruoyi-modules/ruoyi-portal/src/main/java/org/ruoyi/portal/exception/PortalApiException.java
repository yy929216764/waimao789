package org.ruoyi.portal.exception;

import java.io.Serial;

/**
 * 门户业务异常：携带契约 02 §1.3 的 code 与固定文案。
 *
 * <p>基线 {@code GlobalExceptionHandler} 会把 {@code ServiceException}/{@code BaseException} 的 message
 * 统一替换为「请求处理失败」，无法满足 02 §1.3 的固定文案契约；门户控制器用控制器内本地
 * {@code @ExceptionHandler} 原样回传 code/msg，不改基线共享文件。</p>
 */
public class PortalApiException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    private final int code;

    public PortalApiException(int code, String message) {
        super(message);
        this.code = code;
    }

    public int getCode() {
        return code;
    }

    public static PortalApiException fail(String message) {
        return new PortalApiException(500, message);
    }

    public static PortalApiException notFound(String message) {
        return new PortalApiException(601, message);
    }

    public static PortalApiException unauthorized(String message) {
        return new PortalApiException(401, message);
    }

    public static PortalApiException forbidden(String message) {
        return new PortalApiException(403, message);
    }

}
