package org.ruoyi.portal.billing;

import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.portal.constant.PortalConstants;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * requestNo 幂等锁（02 §5.4 第 1 点：uk_request_no + Redis 锁，TTL = timeout + 30s）。
 * 抽成组件便于单测（基线 RedisUtils 静态初始化依赖 Spring 容器）。
 */
@Component
public class PortalIdemGuard {

    public void mark(String requestNo, Long invocationId, int timeoutSeconds) {
        RedisUtils.setObjectIfAbsent(PortalConstants.REDIS_IDEM_REQ + requestNo, invocationId,
            Duration.ofSeconds(timeoutSeconds + 30L));
    }

    public boolean held(String requestNo) {
        return Boolean.TRUE.equals(RedisUtils.hasKey(PortalConstants.REDIS_IDEM_REQ + requestNo));
    }

    public Long owner(String requestNo) {
        return RedisUtils.getCacheObject(PortalConstants.REDIS_IDEM_REQ + requestNo);
    }

    public void release(String requestNo) {
        RedisUtils.deleteObject(PortalConstants.REDIS_IDEM_REQ + requestNo);
    }

}
