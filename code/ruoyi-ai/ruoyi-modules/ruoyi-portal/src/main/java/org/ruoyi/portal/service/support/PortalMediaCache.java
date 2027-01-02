package org.ruoyi.portal.service.support;

import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.json.utils.JsonUtils;
import org.ruoyi.common.redis.utils.RedisUtils;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * 媒体策略缓存读写（02-api-portal §9.4：Redis 键 {@code portal:media:policy}，TTL 300s）
 * <p>
 * 独立封装静态 RedisUtils/JsonUtils 调用，便于服务层单测替换；缓存内容为空或不可解析时按未命中处理。
 */
@Component
public class PortalMediaCache {

    /** 缓存有效期（秒）：300s 兜底（01-db-schema §11.6） */
    public static final Duration POLICY_TTL = Duration.ofSeconds(PortalMediaConstants.MEDIA_POLICY_TTL_SECONDS);

    public PortalMediaPolicy getPolicy() {
        String raw = TenantHelper.ignore(() -> RedisUtils.getCacheObject(PortalMediaConstants.REDIS_MEDIA_POLICY));
        if (StringUtils.isBlank(raw)) {
            return null;
        }
        try {
            return JsonUtils.parseObject(raw, PortalMediaPolicy.class);
        } catch (Exception e) {
            return null;
        }
    }

    public void putPolicy(PortalMediaPolicy policy) {
        TenantHelper.ignore(() -> RedisUtils.setCacheObject(
            PortalMediaConstants.REDIS_MEDIA_POLICY, JsonUtils.toJsonString(policy), POLICY_TTL));
    }

    public void evictPolicy() {
        TenantHelper.ignore(() -> {
            RedisUtils.deleteObject(PortalMediaConstants.REDIS_MEDIA_POLICY);
        });
    }
}
