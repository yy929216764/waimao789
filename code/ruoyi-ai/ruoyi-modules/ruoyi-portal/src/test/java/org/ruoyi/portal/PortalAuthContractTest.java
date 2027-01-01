package org.ruoyi.portal;

import cn.dev33.satoken.stp.parameter.SaLoginParameter;
import cn.hutool.crypto.digest.BCrypt;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.ruoyi.common.core.domain.model.LoginUser;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.satoken.utils.LoginHelper;
import org.ruoyi.portal.bo.PortalLoginBody;
import org.ruoyi.portal.bo.PortalRegisterBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalCreditRecord;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.domain.PortalFreeQuota;
import org.ruoyi.portal.domain.PortalUserView;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.mapper.PortalCreditAccountMapper;
import org.ruoyi.portal.mapper.PortalCreditRecordMapper;
import org.ruoyi.portal.mapper.PortalFreeQuotaMapper;
import org.ruoyi.portal.mapper.PortalUserMapper;
import org.ruoyi.portal.service.impl.PortalAccountServiceImpl;
import org.ruoyi.portal.service.impl.PortalCreditServiceImpl;
import org.ruoyi.portal.service.impl.PortalLegalServiceImpl;
import org.ruoyi.portal.service.impl.PortalLoginGuard;
import org.ruoyi.portal.vo.PortalLegalVo;
import org.ruoyi.portal.vo.PortalQuotaVo;
import org.ruoyi.system.service.ISysConfigService;
import org.ruoyi.system.service.ISysOssService;
import org.ruoyi.system.service.ISysUserService;
import org.ruoyi.system.service.SysLoginService;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * WP-04 关键契约行为单测：固定文案、A14 双入口单键、账本幂等、额度口径、legal 601。
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
// 基线 surefire 用 <groups>${profiles.active}</groups> 过滤 @Tag，默认 profile 为 dev
@org.junit.jupiter.api.Tag("dev")
class PortalAuthContractTest {

    @Mock
    private PortalUserMapper userMapper;
    @Mock
    private org.ruoyi.portal.mapper.PortalClientMapper clientMapper;
    @Mock
    private org.ruoyi.portal.mapper.PortalInvocationMapper invocationMapper;
    @Mock
    private ISysUserService userService;
    @Mock
    private ISysOssService ossService;
    @Mock
    private SysLoginService loginService;
    @Mock
    private PortalCreditAccountMapper accountMapper;
    @Mock
    private PortalCreditRecordMapper recordMapper;
    @Mock
    private PortalFreeQuotaMapper freeQuotaMapper;
    @Mock
    private ISysConfigService configService;
    @Mock
    private PortalLoginGuard loginGuard;

    private PortalAccountServiceImpl accountService;
    private PortalCreditServiceImpl creditService;

    @BeforeEach
    void setUp() {
        creditService = new PortalCreditServiceImpl(accountMapper, recordMapper, freeQuotaMapper, configService);
        accountService = new PortalAccountServiceImpl(userMapper, clientMapper, invocationMapper,
            creditService, userService, ossService, loginService, loginGuard);
    }

    // ---------------- legal（02 §3.16） ----------------

    @Test
    @DisplayName("legal 三值返回静态内容，其余 601")
    void legalTypes() {
        PortalLegalServiceImpl legal = new PortalLegalServiceImpl();
        for (String type : new String[]{"user-agreement", "privacy", "help"}) {
            PortalLegalVo vo = legal.getByType(type);
            assertEquals(type, vo.getType());
            assertTrue(vo.getTitle().length() > 0);
            assertTrue(vo.getContent().contains("\n"));
            assertEquals("2027-01-01 00:00:00", vo.getUpdatedAt());
        }
        PortalApiException e = assertThrows(PortalApiException.class, () -> legal.getByType("terms"));
        assertEquals(601, e.getCode());
        assertEquals(PortalConstants.MSG_LEGAL_NOT_FOUND, e.getMessage());
        assertThrows(PortalApiException.class, () -> legal.getByType(null));
    }

    // ---------------- 注册校验（02 §4.1 固定文案） ----------------

    @Test
    @DisplayName("注册：邮箱格式、密码规则、两次不一致、重复邮箱四条文案逐字一致")
    void registerValidationTexts() {
        assertEquals(PortalConstants.MSG_EMAIL_RULE,
            error(() -> accountService.register(body("not-an-email", "Abcd1234", "Abcd1234"))).getMessage());
        assertEquals(PortalConstants.MSG_EMAIL_RULE,
            error(() -> accountService.register(body("a@b.co".repeat(30), "Abcd1234", "Abcd1234"))).getMessage());
        assertEquals(PortalConstants.MSG_PASSWORD_RULE,
            error(() -> accountService.register(body("a@b.co", "Abcd", "Abcd"))).getMessage());
        assertEquals(PortalConstants.MSG_PASSWORD_RULE,
            error(() -> accountService.register(body("a@b.co", "abcdefghij", "abcdefghij"))).getMessage());

        when(userMapper.countByLoginEmail("a@b.co")).thenReturn(1L);
        assertEquals(PortalConstants.MSG_EMAIL_REGISTERED,
            error(() -> accountService.register(body("a@b.co", "Abcd1234", "Abcd1234"))).getMessage());
        verify(userService, never()).registerUser(any(), anyString());
    }

    @Test
    @DisplayName("注册：缺 email / 空 email / 纯空白 / 空请求体 → 500「email不能为空」（D-2，02 §1.3 参数缺失）")
    void registerEmailRequiredTexts() {
        assertEquals(PortalConstants.MSG_EMAIL_REQUIRED,
            error(() -> accountService.register(body(null, "Abcd1234", "Abcd1234"))).getMessage());
        assertEquals(PortalConstants.MSG_EMAIL_REQUIRED,
            error(() -> accountService.register(body("", "Abcd1234", "Abcd1234"))).getMessage());
        assertEquals(PortalConstants.MSG_EMAIL_REQUIRED,
            error(() -> accountService.register(body("   ", "Abcd1234", "Abcd1234"))).getMessage());
        assertEquals(PortalConstants.MSG_EMAIL_REQUIRED,
            error(() -> accountService.register(null)).getMessage());
        verify(userService, never()).registerUser(any(), anyString());
    }

    @Test
    @DisplayName("注册：旧客户端仍带 passwordConfirm 且不一致 → 字段被忽略，不再报「两次输入的密码不一致」（冲突 B / V3.27）")
    void legacyPasswordConfirmIgnored() {
        when(userMapper.countByLoginEmail("x@y.zz")).thenReturn(1L);
        assertEquals(PortalConstants.MSG_EMAIL_REGISTERED,
            error(() -> accountService.register(body("x@y.zz", "Abcd1234", "Different!"))).getMessage());
        verify(userService, never()).registerUser(any(), anyString());
    }

    // ---------------- A14 双入口 + 单一份失败计数（PM seq=276 追加派单） ----------------

    @Test
    @DisplayName("登录：邮箱未命中回退账号名命中同一账号，失败计数只用 userId 一个键")
    void loginDualPathSingleFailKey() {
        PortalUserView user = portalUser(1001L, "ops@eztravia.com", "Abcd1234");
        when(userMapper.selectPortalUserByEmail("ops@eztravia.com")).thenReturn(null);
        when(userMapper.selectPortalUserByUserName("ops@eztravia.com")).thenReturn(user);
        String accountKey = PortalConstants.REDIS_LOGIN_FAIL + 1001L;
        when(loginGuard.failKey(1001L, "ops@eztravia.com")).thenReturn(accountKey);
        when(loginGuard.failCount(accountKey)).thenReturn(0);

        assertEquals(PortalConstants.MSG_LOGIN_FAILED,
            error(() -> accountService.login(loginBody("ops@eztravia.com", "WrongPwd123"))).getMessage());
        // 双入口解析到同一账号后，计数键只有 userId 一份（不是邮箱/账号两套键）
        verify(loginGuard).increaseFail(accountKey);
        verify(loginGuard, never()).failKey(eq(null), anyString());
    }

    @Test
    @DisplayName("登录：账号不存在时按入参键计数，不暴露账号存在性")
    void loginUnknownAccountSingleKey() {
        when(userMapper.selectPortalUserByEmail(anyString())).thenReturn(null);
        when(userMapper.selectPortalUserByUserName(anyString())).thenReturn(null);
        String unknownKey = PortalConstants.REDIS_LOGIN_FAIL_UNKNOWN + "ghost@eztravia.com";
        when(loginGuard.failKey(null, "ghost@eztravia.com")).thenReturn(unknownKey);
        when(loginGuard.failCount(unknownKey)).thenReturn(0);

        assertEquals(PortalConstants.MSG_LOGIN_FAILED,
            error(() -> accountService.login(loginBody("ghost@eztravia.com", "Abcd1234"))).getMessage());
        verify(loginGuard).increaseFail(unknownKey);
    }

    @Test
    @DisplayName("登录：账号名形态（非邮箱正则）不被邮箱正则拦截，统一走「邮箱或密码错误」")
    void loginAcceptsNonEmailUserName() {
        when(userMapper.selectPortalUserByEmail(anyString())).thenReturn(null);
        when(userMapper.selectPortalUserByUserName(anyString())).thenReturn(null);
        when(loginGuard.failKey(null, "wp04-be2-0122@eztravia.t")).thenReturn("k1");
        when(loginGuard.failCount("k1")).thenReturn(0);

        PortalApiException e = error(() -> accountService.login(loginBody("wp04-be2-0122@eztravia.t", "Abcd1234")));
        assertEquals(PortalConstants.MSG_LOGIN_FAILED, e.getMessage());
        verify(userMapper).selectPortalUserByUserName("wp04-be2-0122@eztravia.t");
    }

    @Test
    @DisplayName("登录：同一账号锁定阈值 5 次后返回带分钟数的固定文案")
    void loginLockedMessage() {
        PortalUserView user = portalUser(1001L, "ops@eztravia.com", "Abcd1234");
        when(userMapper.selectPortalUserByEmail("ops@eztravia.com")).thenReturn(user);
        String accountKey = PortalConstants.REDIS_LOGIN_FAIL + 1001L;
        when(loginGuard.failKey(1001L, "ops@eztravia.com")).thenReturn(accountKey);
        when(loginGuard.failCount(accountKey)).thenReturn(5);
        when(loginGuard.lockRemainMinutes(accountKey)).thenReturn(5);

        PortalApiException e = error(() -> accountService.login(loginBody("ops@eztravia.com", "Abcd1234")));
        assertEquals(500, e.getCode());
        assertEquals("登录失败次数过多，请 5 分钟后重试", e.getMessage());
    }

    @Test
    @DisplayName("登录：禁用账号返回账号已被禁用固定文案")
    void loginDisabledAccount() {
        PortalUserView user = portalUser(1001L, "ops@eztravia.com", "Abcd1234");
        user.setStatus("1");
        when(userMapper.selectPortalUserByEmail("ops@eztravia.com")).thenReturn(user);
        String accountKey = PortalConstants.REDIS_LOGIN_FAIL + 1001L;
        when(loginGuard.failKey(1001L, "ops@eztravia.com")).thenReturn(accountKey);
        when(loginGuard.failCount(accountKey)).thenReturn(0);

        assertEquals(PortalConstants.MSG_ACCOUNT_DISABLED,
            error(() -> accountService.login(loginBody("ops@eztravia.com", "Abcd1234"))).getMessage());
    }

    // ---------------- 门户令牌守卫 ----------------

    @Test
    @DisplayName("守卫：无令牌 401，后台令牌或非门户账号体系 403")
    void portalTokenGuard() {
        try (MockedStatic<LoginHelper> helper = mockStatic(LoginHelper.class)) {
            helper.when(LoginHelper::getLoginUser).thenReturn(null);
            assertEquals(401, error(accountService::currentUserId).getCode());
            assertEquals(PortalConstants.MSG_UNAUTHORIZED, error(accountService::currentUserId).getMessage());

            LoginUser admin = new LoginUser();
            admin.setUserId(2L);
            admin.setClientKey("pc");
            admin.setUserType("sys_user");
            helper.when(LoginHelper::getLoginUser).thenReturn(admin);
            assertEquals(403, error(accountService::currentUserId).getCode());

            LoginUser portal = new LoginUser();
            portal.setUserId(1001L);
            portal.setClientKey(PortalConstants.PORTAL_CLIENT_KEY);
            portal.setUserType(PortalConstants.USER_TYPE_PORTAL);
            helper.when(LoginHelper::getLoginUser).thenReturn(portal);
            assertEquals(1001L, accountService.currentUserId());
        }
    }

    // ---------------- 账本（01 §4.3/§4.4） ----------------

    @Test
    @DisplayName("注册赠送：开关关闭不发放，已发放不重复，正常发放写流水且余额快照正确")
    void registerGiftIdempotent() {
        when(configService.selectConfigByKey(PortalConstants.CFG_REGISTER_GIFT_ENABLED)).thenReturn("false");
        assertEquals(0, creditService.grantRegisterGift(9L, null));

        when(configService.selectConfigByKey(PortalConstants.CFG_REGISTER_GIFT_ENABLED)).thenReturn("true");
        when(recordMapper.countByTypeSince(eq(9L), eq("register_gift"), any())).thenReturn(1L);
        assertEquals(0, creditService.grantRegisterGift(9L, null));
        verify(accountMapper, never()).changePoints(anyLong(), anyInt(), anyInt(), anyInt(), anyInt());

        when(recordMapper.countByTypeSince(eq(9L), eq("register_gift"), any())).thenReturn(0L);
        when(configService.selectConfigByKey(PortalConstants.CFG_REGISTER_GIFT_POINTS)).thenReturn("100");
        when(accountMapper.selectByUserId(9L)).thenReturn(account(9L, 0, 0, 0, 0));
        when(accountMapper.changePoints(9L, 100, 100, 0, 0)).thenReturn(1);
        assertEquals(100, creditService.grantRegisterGift(9L, 103L));
        verify(recordMapper, times(1)).insert(any(PortalCreditRecord.class));
    }

    @Test
    @DisplayName("扣减：余额不足不动账本、不写流水（乐观锁 + points+delta>=0）")
    void deductInsufficientBalance() {
        when(accountMapper.selectByUserId(9L)).thenReturn(account(9L, 30, 100, 70, 3));
        when(accountMapper.changePoints(eq(9L), eq(-50), eq(0), eq(50), eq(3))).thenReturn(0);
        assertTrue(!creditService.changePoints(9L, -50, "invoke", "调用扣减", 1L, 2L));
        verify(recordMapper, never()).insert(any(PortalCreditRecord.class));
    }

    @Test
    @DisplayName("乐观锁冲突重试后成功：第二次命中即写流水")
    void deductRetryThenSuccess() {
        when(accountMapper.selectByUserId(9L)).thenReturn(account(9L, 30, 100, 70, 3), account(9L, 30, 100, 70, 4));
        when(accountMapper.changePoints(eq(9L), eq(-20), eq(0), eq(20), eq(3))).thenReturn(0);
        when(accountMapper.changePoints(eq(9L), eq(-20), eq(0), eq(20), eq(4))).thenReturn(1);
        assertTrue(creditService.changePoints(9L, -20, "invoke", "调用扣减", 1L, 2L));
        verify(accountMapper, times(2)).selectByUserId(9L);
        verify(recordMapper).insert(any(PortalCreditRecord.class));
    }

    // ---------------- 额度（02 §4.8） ----------------

    @Test
    @DisplayName("额度：不限类型 remaining=-1，每日过期行惰性新建当期行")
    void quotaRules() {
        List<PortalQuotaVo> rows = new ArrayList<>();
        PortalQuotaVo unlimited = quota(3L, "2", "ALL", 0, 5, 0, null);
        PortalQuotaVo stale = quota(4L, "0", "20200101", 10, 3, 1, 10);
        rows.add(unlimited);
        rows.add(stale);
        when(freeQuotaMapper.selectQuotaRows(9L)).thenReturn(rows);
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(4L), anyString())).thenReturn(null);
        when(freeQuotaMapper.insert(any(PortalFreeQuota.class))).thenAnswer(inv -> {
            PortalFreeQuota entity = inv.getArgument(0);
            entity.setId(555L);
            return 1;
        });

        List<PortalQuotaVo> result = creditService.listCurrentQuotas(9L);
        assertEquals(2, result.size());
        // 排序按 remaining 降序：新建的每日行剩 10，不限行 -1
        assertEquals(4L, result.get(0).getAgentId());
        assertEquals(10, result.get(0).getRemaining());
        assertEquals(-1, result.get(1).getRemaining());
        assertEquals(8, result.get(0).getPeriod().length());
        assertTrue(!"20200101".equals(result.get(0).getPeriod()));
        verify(freeQuotaMapper).insert(any(PortalFreeQuota.class));
    }

    @Test
    @DisplayName("额度：总量型 period 归一为 ALL，用量为 0 的行不展示")
    void quotaTotalPeriodAndFilter() {
        List<PortalQuotaVo> rows = new ArrayList<>();
        rows.add(quota(5L, "1", "20200101", 0, 0, 0, 20));
        rows.add(quota(6L, "1", "ALL", 20, 7, 2, 20));
        when(freeQuotaMapper.selectQuotaRows(9L)).thenReturn(rows);

        List<PortalQuotaVo> result = creditService.listCurrentQuotas(9L);
        assertEquals(1, result.size());
        assertEquals(PortalConstants.QUOTA_PERIOD_ALL, result.get(0).getPeriod());
        assertEquals(13, result.get(0).getRemaining());
    }

    // ---------------- helpers ----------------

    private static PortalRegisterBody body(String email, String password, String confirm) {
        // 冲突 B 裁定（V3.27）：契约 §4.1 入参无 passwordConfirm，字段已删除；confirm 形参保留兼容旧调用点，值被忽略
        PortalRegisterBody bo = new PortalRegisterBody();
        bo.setEmail(email);
        bo.setPassword(password);
        return bo;
    }

    private static PortalLoginBody loginBody(String email, String password) {
        PortalLoginBody bo = new PortalLoginBody();
        bo.setEmail(email);
        bo.setPassword(password);
        return bo;
    }

    private static PortalUserView portalUser(Long id, String email, String rawPassword) {
        PortalUserView user = new PortalUserView();
        user.setUserId(id);
        user.setUserName(email);
        user.setNickName("运营");
        user.setUserType(PortalConstants.USER_TYPE_PORTAL);
        user.setStatus("0");
        user.setLoginEmail(email);
        user.setTenantId(PortalConstants.DEFAULT_TENANT_ID);
        user.setPassword(BCrypt.hashpw(rawPassword));
        return user;
    }

    private static PortalCreditAccount account(Long userId, int points, int earned, int used, int version) {
        PortalCreditAccount account = new PortalCreditAccount();
        account.setUserId(userId);
        account.setPoints(points);
        account.setTotalEarned(earned);
        account.setTotalUsed(used);
        account.setVersion(version);
        return account;
    }

    private static PortalQuotaVo quota(Long agentId, String type, String period, Integer total,
                                       Integer used, Integer refund, Integer configCount) {
        PortalQuotaVo vo = new PortalQuotaVo();
        vo.setAgentId(agentId);
        vo.setQuotaType(type);
        vo.setPeriod(period);
        vo.setTotalCount(total);
        vo.setUsedCount(used);
        vo.setRefundCount(refund);
        vo.setConfigQuotaCount(configCount);
        return vo;
    }

    private static PortalApiException error(Runnable action) {
        return assertThrows(PortalApiException.class, action::run);
    }

}
