package org.ruoyi.portal.controller.portal;

import cn.dev33.satoken.annotation.SaIgnore;
import cn.dev33.satoken.exception.NotLoginException;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalLoginBody;
import org.ruoyi.portal.bo.PortalNicknameBody;
import org.ruoyi.portal.bo.PortalRegisterBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.service.IPortalAccountService;
import org.ruoyi.portal.service.IPortalCreditService;
import org.ruoyi.portal.vo.PortalInvocationVo;
import org.ruoyi.portal.vo.PortalLedgerVo;
import org.ruoyi.portal.vo.PortalLoginVo;
import org.ruoyi.portal.vo.PortalMeVo;
import org.ruoyi.portal.vo.PortalQuotaVo;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 门户账户接口（契约 02 §4.1–§4.8）
 *
 * <p>类级 {@code @SaIgnore}：门户令牌由 {@link IPortalAccountService#currentUserId()} 自行校验，
 * 避免基线 SaInterceptor 的 clientid 头强校验把门户请求判成后台请求（02 §1.2 只要求令牌体系隔离）。</p>
 */
@SaIgnore
@RestController
@RequiredArgsConstructor
@RequestMapping("/auth/portal")
public class PortalAuthController {

    private final IPortalAccountService accountService;
    private final IPortalCreditService creditService;

    @PostMapping("/register")
    public R<PortalLoginVo> register(@RequestBody(required = false) PortalRegisterBody body) {
        return R.ok(accountService.register(body));
    }

    @PostMapping("/login")
    public R<PortalLoginVo> login(@RequestBody(required = false) PortalLoginBody body) {
        return R.ok(accountService.login(body));
    }

    @PostMapping("/logout")
    public R<Void> logout() {
        accountService.logout();
        return R.ok();
    }

    @GetMapping("/me")
    public R<PortalMeVo> me() {
        return R.ok(accountService.me(accountService.currentUserId()));
    }

    @PutMapping("/me")
    public R<Void> updateMe(@RequestBody(required = false) PortalNicknameBody body) {
        accountService.updateNickname(accountService.currentUserId(), body);
        return R.ok();
    }

    @GetMapping("/me/ledger")
    public TableDataInfo<PortalLedgerVo> ledger(@RequestParam(required = false) String changeType,
                                                @RequestParam(required = false) Integer pageNum,
                                                @RequestParam(required = false) Integer pageSize) {
        return creditService.ledgerPage(accountService.currentUserId(), changeType, pageNum, pageSize);
    }

    @GetMapping("/me/invocations")
    public TableDataInfo<PortalInvocationVo> invocations(@RequestParam(required = false) String status,
                                                        @RequestParam(required = false) Integer pageNum,
                                                        @RequestParam(required = false) Integer pageSize) {
        return accountService.invocationPage(accountService.currentUserId(), status, pageNum, pageSize);
    }

    @GetMapping("/me/quotas")
    public R<List<PortalQuotaVo>> quotas() {
        return R.ok(accountService.quotas(accountService.currentUserId()));
    }

    /**
     * 本地异常处理优先于基线 GlobalExceptionHandler，保证 02 §1.3 固定文案原样回传。
     */
    @org.springframework.web.bind.annotation.ExceptionHandler(PortalApiException.class)
    public R<Void> handlePortalApiException(PortalApiException e) {
        return R.fail(e.getCode(), e.getMessage());
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(NotLoginException.class)
    public R<Void> handleNotLogin(NotLoginException e) {
        return R.fail(401, PortalConstants.MSG_UNAUTHORIZED);
    }

}
