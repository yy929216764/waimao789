package org.ruoyi.portal.billing;

import org.redisson.api.RateType;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.springframework.stereotype.Component;

/**
 * 调用限流（02 §5.2 ⑤：用户维度 + 全局维度，阈值读 sys_config，运行时可调）
 */
@Component
public class PortalRateLimiter {

    private static final String USER_KEY = "portal:rate:invoke:user:";
    private static final String GLOBAL_KEY = "portal:rate:invoke:global:";

    public boolean allowUser(Long userId, int perMinute) {
        return RedisUtils.rateLimiter(USER_KEY + userId, RateType.OVERALL, perMinute, 60) != -1;
    }

    public boolean allowGlobal(int perMinute) {
        return RedisUtils.rateLimiter(GLOBAL_KEY + "all", RateType.OVERALL, perMinute, 60) != -1;
    }

}
