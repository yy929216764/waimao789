package org.ruoyi.portal.controller.portal;

import cn.dev33.satoken.annotation.SaIgnore;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalLegalService;
import org.ruoyi.portal.vo.PortalLegalVo;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 协议 / 隐私 / 帮助只读接口（契约 02 §3.16，匿名可调）
 */
@SaIgnore
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/public")
public class PortalLegalController {

    private final IPortalLegalService legalService;

    @GetMapping("/legal/{type}")
    public R<PortalLegalVo> legal(@PathVariable String type) {
        return R.ok(legalService.getByType(type));
    }

    @ExceptionHandler(PortalApiException.class)
    public R<Void> handlePortalApiException(PortalApiException e) {
        return R.fail(e.getCode(), e.getMessage());
    }

}
