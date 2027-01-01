package org.ruoyi.portal;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.controller.portal.PortalToolController;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAccountService;
import org.ruoyi.portal.service.IPortalInvokeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;

/**
 * DEF-SSE-01：SSE 端点的前置校验错误仍须带统一 R 信封（02 §1.1 / V3.27 冲突 A）。
 * 回归点是出参声明本身——返回裸 R 时 Spring 会按调用方的 Accept: text/event-stream
 * 做内容协商并失败，门户因此永远拿不到「积分不足，还差 N 积分」这类必展示文案。
 */
@Tag("dev")
class PortalToolErrorEnvelopeTest {

    private final PortalToolController controller =
        new PortalToolController(mock(IPortalAccountService.class), mock(IPortalInvokeService.class));

    @Test
    void preconditionErrorCarriesAnExplicitJsonEnvelope() {
        PortalApiException error = PortalApiException.fail("积分不足，还差 9 积分");
        ResponseEntity<R<Void>> entity = controller.handlePortalApiException(error);

        assertEquals(HttpStatus.OK, entity.getStatusCode(), "HTTP 仍走统一信封，不得改判 4xx");
        assertEquals(MediaType.APPLICATION_JSON, entity.getHeaders().getContentType(),
            "内容类型必须钉死，否则调用方 Accept: text/event-stream 会让出参退化成 0 字节");
        R<Void> body = entity.getBody();
        assertNotNull(body);
        assertEquals(error.getCode(), body.getCode());
        assertEquals("积分不足，还差 9 积分", body.getMsg());
    }

    @Test
    void missingRequiredFieldKeepsTheSameContractShape() {
        ResponseEntity<R<Void>> entity =
            controller.handlePortalApiException(PortalApiException.fail("请填写目的国"));
        R<Void> body = entity.getBody();
        assertNotNull(body);
        assertEquals(MediaType.APPLICATION_JSON, entity.getHeaders().getContentType());
        assertEquals("请填写目的国", body.getMsg(),
            "必填缺失与积分不足必须同形返回，前端才能共用一套文案渲染");
    }

    @Test
    void unauthorizedKeepsEnvelopeAndPortalMessage() {
        ResponseEntity<R<Void>> entity = controller.handleNotLogin(
            new cn.dev33.satoken.exception.NotLoginException(
                "login",
                cn.dev33.satoken.exception.NotLoginException.INVALID_TOKEN,
                "token 已失效"));
        R<Void> body = entity.getBody();
        assertNotNull(body);
        assertEquals(401, body.getCode());
        assertEquals(PortalConstants.MSG_UNAUTHORIZED, body.getMsg());
        assertEquals(MediaType.APPLICATION_JSON, entity.getHeaders().getContentType());
    }
}
