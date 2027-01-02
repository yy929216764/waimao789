package org.ruoyi.portal.controller.portal;

import cn.dev33.satoken.annotation.SaIgnore;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.service.support.PortalMediaPolicyProvider;
import org.ruoyi.portal.vo.PortalMediaVo;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 门户公开 · 媒体白名单与限额（02-api-portal §9.4；独立控制器，不改 PortalPublicController）
 * <p>
 * 匿名可访问（{@code @SaIgnore}，无需 clientid）；只暴露域名/扩展名/大小上限，零凭据。
 * 异常在本控制器本地处理，保证固定文案不被基线全局处理器替换。
 */
@SaIgnore
@RestController
@RequiredArgsConstructor
@RequestMapping("/portal/public/media")
public class PortalMediaPublicController {

    private final PortalMediaPolicyProvider policyProvider;

    /** §9.4 上传策略（缓存 portal:media:policy，TTL 300s） */
    @GetMapping("/policy")
    public R<PortalMediaVo.Policy> policy() {
        return R.ok(policyProvider.current().toVo());
    }

    /** 门户公开接口保文案：ServiceException 原样回传 code/msg */
    @ExceptionHandler(ServiceException.class)
    public R<Void> handleServiceException(ServiceException e) {
        Integer code = e.getCode();
        return R.fail(code == null ? 500 : code, e.getMessage());
    }
}
