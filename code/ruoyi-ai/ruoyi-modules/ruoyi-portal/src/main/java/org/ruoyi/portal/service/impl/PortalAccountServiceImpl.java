package org.ruoyi.portal.service.impl;

import cn.dev33.satoken.exception.NotLoginException;
import cn.dev33.satoken.stp.StpUtil;
import cn.dev33.satoken.stp.parameter.SaLoginParameter;
import cn.hutool.crypto.digest.BCrypt;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RateType;
import org.ruoyi.common.core.constant.Constants;
import org.ruoyi.common.core.domain.model.LoginUser;
import org.ruoyi.common.core.utils.ServletUtils;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.satoken.utils.LoginHelper;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.ruoyi.portal.bo.PortalLoginBody;
import org.ruoyi.portal.bo.PortalNicknameBody;
import org.ruoyi.portal.bo.PortalRegisterBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalClientRow;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.domain.PortalUserView;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.mapper.PortalClientMapper;
import org.ruoyi.portal.mapper.PortalInvocationMapper;
import org.ruoyi.portal.mapper.PortalUserMapper;
import org.ruoyi.portal.service.IPortalAccountService;
import org.ruoyi.portal.service.IPortalCreditService;
import org.ruoyi.portal.vo.PortalInvocationVo;
import org.ruoyi.portal.vo.PortalLoginVo;
import org.ruoyi.portal.vo.PortalMeVo;
import org.ruoyi.portal.vo.PortalQuotaVo;
import org.ruoyi.system.domain.bo.SysUserBo;
import org.ruoyi.system.domain.vo.SysOssVo;
import org.ruoyi.system.domain.vo.SysUserVo;
import org.ruoyi.system.service.ISysOssService;
import org.ruoyi.system.service.ISysUserService;
import org.ruoyi.system.service.SysLoginService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

/**
 * 门户注册 / 登录 / 个人中心。
 *
 * <p>令牌走门户专用 {@code sys_client}（client_key=portal）行读取 TTL，不改基线 yml；
 * 登录入口同时支持 {@code login_email} 与 {@code user_name}（PM A14），失败计数按账号只维护一份键。</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PortalAccountServiceImpl implements IPortalAccountService {

    private static final Pattern EMAIL = Pattern.compile(PortalConstants.EMAIL_PATTERN);
    private static final int MAX_QUOTA_ROWS = 10;

    private final PortalUserMapper userMapper;
    private final PortalClientMapper clientMapper;
    private final PortalInvocationMapper invocationMapper;
    private final IPortalCreditService creditService;
    private final ISysUserService userService;
    private final ISysOssService ossService;
    private final SysLoginService loginService;
    private final PortalLoginGuard loginGuard;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PortalLoginVo register(PortalRegisterBody body) {
        rateLimitRegister();
        String email = normalizeEmail(body == null ? null : body.getEmail());
        String password = body == null ? null : body.getPassword();
        validateEmail(email);
        validatePassword(password);
        String confirm = body.getPasswordConfirm();
        if (confirm == null || !confirm.equals(password)) {
            throw PortalApiException.fail(PortalConstants.MSG_PASSWORD_MISMATCH);
        }
        if (userMapper.countByLoginEmail(email) > 0) {
            throw PortalApiException.fail(PortalConstants.MSG_EMAIL_REGISTERED);
        }

        SysUserBo bo = new SysUserBo();
        bo.setUserName(generateUserName(email));
        bo.setNickName(generateNickname(email));
        bo.setUserType(PortalConstants.USER_TYPE_PORTAL);
        bo.setStatus("0");
        bo.setPassword(BCrypt.hashpw(password));
        bo.setRemark("门户自助注册");

        int[] gift = new int[1];
        Long userId = TenantHelper.dynamic(PortalConstants.DEFAULT_TENANT_ID, () -> {
            if (!userService.registerUser(bo, PortalConstants.DEFAULT_TENANT_ID)) {
                throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
            }
            Long id = bo.getUserId();
            if (Objects.isNull(id)) {
                throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
            }
            if (userMapper.updateLoginEmail(id, email) != 1) {
                // login_email 未落库会导致后续登录入口不可用，整体回滚不签发令牌
                throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
            }
            gift[0] = creditService.grantRegisterGift(id, bo.getDeptId());
            return id;
        });

        PortalUserView user = userMapper.selectPortalUserById(userId);
        return issueLogin(user, gift[0]);
    }

    @Override
    public PortalLoginVo login(PortalLoginBody body) {
        String input = normalizeEmail(body == null ? null : body.getEmail());
        String password = body == null ? null : body.getPassword();
        // A14：该字段既可能是 login_email 也可能是后台账号 user_name，因此只校验非空与长度，
        // 格式判定交给双路径解析；非法邮箱形态由「账号不存在」统一文案兜底（02 §4.2）
        if (StringUtils.isBlank(input) || input.length() > PortalConstants.EMAIL_MAX_LENGTH) {
            throw PortalApiException.fail(PortalConstants.MSG_EMAIL_RULE);
        }
        if (StringUtils.isBlank(password)) {
            throw PortalApiException.fail(PortalConstants.MSG_LOGIN_FAILED);
        }

        // A14 双入口：先按 login_email，未命中再按 user_name；两条路径解析到同一账号
        PortalUserView user = userMapper.selectPortalUserByEmail(input);
        if (Objects.isNull(user)) {
            user = userMapper.selectPortalUserByUserName(input);
        }
        String failKey = failKey(user, input);
        checkLoginLock(failKey);
        if (Objects.isNull(user) || !PortalConstants.USER_TYPE_PORTAL.equals(user.getUserType())) {
            increaseLoginFail(failKey);
            recordLogininfor(input, Constants.LOGIN_FAIL, "门户登录账号不存在");
            throw PortalApiException.fail(PortalConstants.MSG_LOGIN_FAILED);
        }
        if (!BCrypt.checkpw(password, StringUtils.defaultString(user.getPassword()))) {
            increaseLoginFail(failKey);
            recordLogininfor(user.getUserName(), Constants.LOGIN_FAIL, "门户登录密码错误");
            throw PortalApiException.fail(PortalConstants.MSG_LOGIN_FAILED);
        }
        if (Objects.equals("1", user.getStatus())) {
            recordLogininfor(user.getUserName(), Constants.LOGIN_FAIL, "门户账号已禁用");
            throw PortalApiException.fail(PortalConstants.MSG_ACCOUNT_DISABLED);
        }

        loginGuard.clearFail(failKey);
        loginGuard.clearFail(loginGuard.failKey(null, input));
        int gift = creditService.grantDailyGift(user.getUserId());
        recordLogininfor(user.getUserName(), Constants.LOGIN_SUCCESS, "门户登录成功");
        loginService.recordLoginInfo(user.getUserId(), ServletUtils.getClientIP());
        return issueLogin(user, gift);
    }

    @Override
    public void logout() {
        Long userId = currentUserId();
        loginService.logout();
        recordLogininfor(String.valueOf(userId), Constants.LOGOUT, "门户退出登录");
    }

    @Override
    public Long currentUserId() {
        LoginUser loginUser;
        try {
            loginUser = LoginHelper.getLoginUser();
        } catch (NotLoginException e) {
            throw PortalApiException.unauthorized(PortalConstants.MSG_UNAUTHORIZED);
        }
        if (Objects.isNull(loginUser) || Objects.isNull(loginUser.getUserId())) {
            throw PortalApiException.unauthorized(PortalConstants.MSG_UNAUTHORIZED);
        }
        if (!PortalConstants.PORTAL_CLIENT_KEY.equals(loginUser.getClientKey())
            || !PortalConstants.USER_TYPE_PORTAL.equals(loginUser.getUserType())) {
            // 后台令牌或非同体系账号：可见但无权使用门户账户接口
            throw PortalApiException.forbidden(PortalConstants.MSG_FORBIDDEN);
        }
        return loginUser.getUserId();
    }

    @Override
    public PortalMeVo me(Long userId) {
        PortalUserView user = requirePortalUser(userId);
        PortalMeVo vo = new PortalMeVo();
        vo.setUserId(user.getUserId());
        vo.setEmail(user.getLoginEmail());
        vo.setNickname(user.getNickName());
        vo.setAvatar(avatarUrl(user.getAvatar()));
        vo.setRegisterTime(user.getCreateTime());
        vo.setInvocationCount(invocationMapper.countByUser(userId));
        PortalCreditAccount account = creditService.getAccount(userId);
        vo.setPoints(account == null ? 0 : account.getPoints());
        vo.setTotalEarned(account == null ? 0 : account.getTotalEarned());
        vo.setTotalUsed(account == null ? 0 : account.getTotalUsed());
        List<PortalQuotaVo> quotas = creditService.listCurrentQuotas(userId);
        vo.setQuotas(quotas.size() > MAX_QUOTA_ROWS ? quotas.subList(0, MAX_QUOTA_ROWS) : quotas);
        return vo;
    }

    @Override
    public void updateNickname(Long userId, PortalNicknameBody body) {
        String nickname = body == null ? null : body.getNickname();
        if (StringUtils.isBlank(nickname)) {
            throw PortalApiException.fail(PortalConstants.MSG_NICKNAME_RULE);
        }
        String value = nickname.trim();
        if (value.isEmpty() || value.length() > PortalConstants.NICKNAME_MAX_LENGTH) {
            throw PortalApiException.fail(PortalConstants.MSG_NICKNAME_RULE);
        }
        requirePortalUser(userId);
        if (userMapper.updateNickName(userId, value) != 1) {
            throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
        }
    }

    @Override
    public TableDataInfo<PortalInvocationVo> invocationPage(Long userId, String status, Integer pageNum, Integer pageSize) {
        Page<PortalInvocationVo> page = new Page<>(normalizePageNum(pageNum), normalizePageSize(pageSize));
        IPage<PortalInvocationVo> result = invocationMapper.selectInvocationPage(page, userId, StringUtils.trimToNull(status));
        result.getRecords().forEach(row -> {
            row.setStatusLabel(PortalConstants.INVOCATION_STATUS_LABELS.getOrDefault(row.getStatus(), row.getStatus()));
            row.setRefundFlag("1".equals(row.getRefundFlagCode()));
        });
        return TableDataInfo.build(result);
    }

    @Override
    public List<PortalQuotaVo> quotas(Long userId) {
        requirePortalUser(userId);
        return creditService.listCurrentQuotas(userId);
    }

    private PortalUserView requirePortalUser(Long userId) {
        PortalUserView user = userMapper.selectPortalUserById(userId);
        if (Objects.isNull(user) || !PortalConstants.USER_TYPE_PORTAL.equals(user.getUserType())) {
            throw PortalApiException.forbidden(PortalConstants.MSG_FORBIDDEN);
        }
        return user;
    }

    /**
     * 签发门户令牌并组装出参（契约 02 §4.2 PortalLoginVo）
     */
    private PortalLoginVo issueLogin(PortalUserView user, int giftPoints) {
        if (Objects.isNull(user)) {
            throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
        }
        String tenantId = StringUtils.defaultIfBlank(user.getTenantId(), PortalConstants.DEFAULT_TENANT_ID);
        PortalClientRow client = clientMapper.selectByClientKey(PortalConstants.PORTAL_CLIENT_KEY);
        if (Objects.isNull(client) || !"0".equals(client.getStatus())) {
            log.warn("门户 sys_client 行缺失或已停用，client_key={}", PortalConstants.PORTAL_CLIENT_KEY);
            throw PortalApiException.fail(PortalConstants.MSG_LOGIN_FAILED);
        }
        long activeTimeout = client.getActiveTimeout() == null || client.getActiveTimeout() <= 0
            ? PortalConstants.PORTAL_TOKEN_ACTIVE_TIMEOUT : client.getActiveTimeout();
        long timeout = client.getTimeout() == null || client.getTimeout() <= 0
            ? PortalConstants.PORTAL_TOKEN_TIMEOUT : client.getTimeout();

        LoginUser loginUser = TenantHelper.dynamic(tenantId, () -> loginService.buildLoginUser(toUserVo(user, tenantId)));
        loginUser.setClientKey(client.getClientKey());
        loginUser.setDeviceType(client.getDeviceType());
        SaLoginParameter parameter = new SaLoginParameter();
        parameter.setDeviceType(client.getDeviceType());
        parameter.setTimeout(timeout);
        parameter.setActiveTimeout(activeTimeout);
        parameter.setExtra(LoginHelper.CLIENT_KEY, client.getClientId());
        LoginHelper.login(loginUser, parameter);

        PortalLoginVo vo = new PortalLoginVo();
        vo.setAccessToken(StpUtil.getTokenValue());
        vo.setExpireIn(StpUtil.getTokenTimeout());
        vo.setClientId(client.getClientId());
        vo.setUserId(user.getUserId());
        vo.setEmail(user.getLoginEmail());
        vo.setNickname(user.getNickName());
        vo.setAvatar(avatarUrl(user.getAvatar()));
        PortalCreditAccount account = creditService.getAccount(user.getUserId());
        vo.setPoints(account == null || account.getPoints() == null ? 0L : account.getPoints().longValue());
        vo.setGiftPoints((long) giftPoints);
        return vo;
    }

    private SysUserVo toUserVo(PortalUserView user, String tenantId) {
        SysUserVo vo = new SysUserVo();
        vo.setUserId(user.getUserId());
        vo.setDeptId(user.getDeptId());
        vo.setUserName(user.getUserName());
        vo.setNickName(user.getNickName());
        vo.setUserType(user.getUserType());
        vo.setStatus(user.getStatus());
        vo.setTenantId(tenantId);
        return vo;
    }

    private String failKey(PortalUserView user, String input) {
        return loginGuard.failKey(user == null ? null : user.getUserId(), input);
    }

    private void checkLoginLock(String failKey) {
        if (loginGuard.failCount(failKey) >= PortalConstants.LOGIN_MAX_RETRY) {
            throw PortalApiException.fail(String.format(PortalConstants.MSG_LOGIN_LOCKED,
                loginGuard.lockRemainMinutes(failKey)));
        }
    }

    private void increaseLoginFail(String failKey) {
        loginGuard.increaseFail(failKey);
    }

    private void rateLimitRegister() {
        String ip;
        try {
            ip = ServletUtils.getClientIP();
        } catch (Exception e) {
            // 无请求上下文（如内部调用/测试）时限流退化为单一桶，不影响业务校验
            ip = "unknown";
        }
        loginGuard.checkRegisterRate(ip);
    }

    private void recordLogininfor(String username, String status, String message) {
        try {
            loginService.recordLogininfor(PortalConstants.DEFAULT_TENANT_ID, username, status, message);
        } catch (Exception e) {
            log.warn("门户登录审计写入失败 username={} status={}", username, status, e);
        }
    }

    private void validateEmail(String email) {
        // D-2（02 §4.1 必填 + §1.3）：缺失/空白按「参数缺失」口径回 email不能为空，与「格式不符」文案区分
        if (StringUtils.isBlank(email)) {
            throw PortalApiException.fail(PortalConstants.MSG_EMAIL_REQUIRED);
        }
        if (email.length() > PortalConstants.EMAIL_MAX_LENGTH || !EMAIL.matcher(email).matches()) {
            throw PortalApiException.fail(PortalConstants.MSG_EMAIL_RULE);
        }
    }

    private void validatePassword(String password) {
        if (StringUtils.isBlank(password)) {
            throw PortalApiException.fail(PortalConstants.MSG_PASSWORD_RULE);
        }
        int length = password.length();
        boolean letter = false;
        boolean digit = false;
        for (char c : password.toCharArray()) {
            letter = letter || Character.isLetter(c);
            digit = digit || Character.isDigit(c);
        }
        if (length < PortalConstants.PASSWORD_MIN_LENGTH || length > PortalConstants.PASSWORD_MAX_LENGTH
            || !letter || !digit) {
            throw PortalApiException.fail(PortalConstants.MSG_PASSWORD_RULE);
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    /**
     * user_name 取邮箱（sys_user.user_name 上限 30 字符，超长时截断并补随机后缀）
     */
    private String generateUserName(String email) {
        String base = email.length() <= 24 ? email : email.substring(0, 24);
        String candidate = base;
        for (int i = 0; i < 5 && userMapper.countByUserName(candidate) > 0; i++) {
            candidate = base + randomSuffix(30 - base.length());
        }
        return candidate;
    }

    /**
     * nick_name 取邮箱前缀，截断 20 位，重名追加 2 位数字
     */
    private String generateNickname(String email) {
        String prefix = StringUtils.substringBefore(email, "@");
        String base = prefix.length() > PortalConstants.NICKNAME_MAX_LENGTH - 2
            ? prefix.substring(0, PortalConstants.NICKNAME_MAX_LENGTH - 2) : prefix;
        String candidate = prefix.length() > PortalConstants.NICKNAME_MAX_LENGTH
            ? prefix.substring(0, PortalConstants.NICKNAME_MAX_LENGTH) : prefix;
        for (int i = 0; i < 5 && userMapper.countByNickName(candidate) > 0; i++) {
            candidate = base + randomDigits(2);
        }
        return candidate;
    }

    private static String randomSuffix(int width) {
        return Integer.toString(ThreadLocalRandom.current().nextInt(100000, 1000000));
    }

    private static String randomDigits(int count) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < count; i++) {
            sb.append(ThreadLocalRandom.current().nextInt(10));
        }
        return sb.toString();
    }

    private String avatarUrl(Long ossId) {
        if (Objects.isNull(ossId)) {
            return null;
        }
        SysOssVo oss = ossService.getById(ossId);
        return oss == null ? null : oss.getUrl();
    }

    private static int normalizePageNum(Integer pageNum) {
        return pageNum == null || pageNum < 1 ? 1 : pageNum;
    }

    private static int normalizePageSize(Integer pageSize) {
        return pageSize == null || pageSize < 1 ? 10 : Math.min(pageSize, 100);
    }

}
