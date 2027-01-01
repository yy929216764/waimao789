package org.ruoyi.portal.service.impl;

import org.redisson.api.RateType;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.exception.PortalApiException;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Objects;

/**
 * 门户登录风控：失败计数（同一账号只维护一份键）与注册接口 IP 限流。
 *
 * <p>抽成组件是为了可单测——基线 {@code RedisUtils} 的静态初始化依赖 Spring 容器。</p>
 */
@Component
public class PortalLoginGuard {

    /**
     * @param userId 已解析出的账号 id；账号不存在时传 null，退化到入参归一化键
     */
    public String failKey(Long userId, String normalizedInput) {
        return userId == null
            ? PortalConstants.REDIS_LOGIN_FAIL_UNKNOWN + StringUtils.defaultString(normalizedInput)
            : PortalConstants.REDIS_LOGIN_FAIL + userId;
    }

    public int failCount(String failKey) {
        Integer count = RedisUtils.getCacheObject(failKey);
        return count == null ? 0 : count;
    }

    /**
     * 剩余锁定时长（分钟），键已过期时返回常量兜底
     */
    public int lockRemainMinutes(String failKey) {
        long ttl = RedisUtils.getTimeToLive(failKey);
        return ttl <= 0 ? PortalConstants.LOGIN_LOCK_MINUTES
            : (int) Math.max(1, Math.ceil(ttl / 60000.0));
    }

    public void increaseFail(String failKey) {
        RedisUtils.setCacheObject(failKey, failCount(failKey) + 1,
            Duration.ofMinutes(PortalConstants.LOGIN_LOCK_MINUTES));
    }

    public void clearFail(String failKey) {
        RedisUtils.deleteObject(failKey);
    }

    /**
     * 注册接口 IP 限流（契约 02 §4.1：10 次/分钟），超限返回固定文案
     */
    public void checkRegisterRate(String clientIp) {
        long left = RedisUtils.rateLimiter(PortalConstants.REDIS_RATE_REGISTER + clientIp, RateType.OVERALL, 10, 60);
        if (left == -1) {
            throw PortalApiException.fail(PortalConstants.MSG_RATE_LIMITED);
        }
    }

    /**
     * 每日赠送标记：占位成功返回 true，表示当日首次
     */
    public boolean markDailyGift(Long userId, String yyyyMMdd) {
        return RedisUtils.setObjectIfAbsent(PortalConstants.REDIS_DAILY_GIFT_MARK + userId + ":" + yyyyMMdd,
            "1", Duration.ofHours(26));
    }

    public boolean dailyGiftMarked(Long userId, String yyyyMMdd) {
        return Boolean.TRUE.equals(RedisUtils.hasKey(PortalConstants.REDIS_DAILY_GIFT_MARK + userId + ":" + yyyyMMdd))
            || Objects.isNull(userId);
    }

}
