package org.ruoyi.portal.controller.portal;

import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.portal.bo.PortalInvokeBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAccountService;
import org.ruoyi.portal.service.IPortalInvokeService;
import org.ruoyi.portal.vo.PortalInvocationDetailVo;
import org.ruoyi.portal.vo.PortalQuoteVo;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 门户工具调用接口（契约 02 §5）
 */
@SaIgnore
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/tool")
public class PortalToolController {

    private final IPortalAccountService accountService;
    private final IPortalInvokeService invokeService;

    @GetMapping("/agents/{agentId}/quote")
    public R<PortalQuoteVo> quote(@PathVariable Long agentId) {
        return R.ok(invokeService.quote(accountService.currentUserId(), agentId));
    }

    /**
     * SSE 调用。前置校验不通过时按契约返回普通 JSON R（HTTP 200，不开流），因此不固定 produces。
     */
    @PostMapping("/invoke")
    public Object invoke(@RequestBody(required = false) PortalInvokeBody body, HttpServletResponse response) {
        Long userId = accountService.currentUserId();
        Object result = invokeService.invoke(userId, body);
        if (result instanceof SseEmitter) {
            response.setContentType(MediaType.TEXT_EVENT_STREAM_VALUE + ";charset=UTF-8");
            response.setHeader("Cache-Control", "no-cache");
            response.setHeader("X-Accel-Buffering", "no");
            response.setHeader("Connection", "keep-alive");
        }
        return result;
    }

    @GetMapping("/invocations/{id}")
    public R<PortalInvocationDetailVo> detail(@PathVariable Long id) {
        return R.ok(invokeService.detail(accountService.currentUserId(), id));
    }

    @PostMapping("/invocations/{id}/cancel")
    public R<Void> cancel(@PathVariable Long id) {
        invokeService.cancel(accountService.currentUserId(), id);
        return R.ok();
    }

    /**
     * DEF-SSE-01：前置校验错误必须带统一 R 信封回到门户（02 §1.1 / V3.27 冲突 A）。
     * 返回裸 {@code R} 时，Spring 会按请求的 {@code Accept: text/event-stream} 做内容协商，
     * 找不到能把对象写成 text/event-stream 的转换器 → 抛 HttpMediaTypeNotAcceptableException，
     * 客户端只拿到 406/500 与 0 字节，「积分不足，还差 N 积分」这类必展示文案永远出不来。
     * 这里用 ResponseEntity 显式钉住 application/json，让出参不再受调用方 Accept 影响。
     */
    @ExceptionHandler(PortalApiException.class)
    public ResponseEntity<R<Void>> handlePortalApiException(PortalApiException e) {
        return jsonEnvelope(R.fail(e.getCode(), e.getMessage()));
    }

    @ExceptionHandler(cn.dev33.satoken.exception.NotLoginException.class)
    public ResponseEntity<R<Void>> handleNotLogin(cn.dev33.satoken.exception.NotLoginException e) {
        return jsonEnvelope(R.fail(401, PortalConstants.MSG_UNAUTHORIZED));
    }

    private static ResponseEntity<R<Void>> jsonEnvelope(R<Void> body) {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body(body);
    }

}
