package org.ruoyi.system.service.support;

import lombok.RequiredArgsConstructor;
import org.redisson.api.RedissonClient;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.springframework.stereotype.Component;

/**
 * 门户媒体策略缓存失效（01-db-schema §11.6；03-api-admin §13.3）
 * <p>
 * 基线「参数设置」保存 {@code portal.media.*} 或默认 OSS 配置保存/启停/删除后，主动删除
 * Redis 键 {@code portal:media:policy}（与门户侧 {@code PortalMediaPolicyProvider.evict()} 同一键，
 * 未命中时由门户服务重建；TTL 300s 兜底）。基线模块不依赖 ruoyi-portal，故直接操作同一键名。
 */
@Component
@RequiredArgsConstructor
public class MediaPolicyCacheEvictor {

    /** 门户媒体策略缓存键（02-api-portal §9.4） */
    public static final String CACHE_KEY = "portal:media:policy";

    /** 媒体策略参数键前缀 */
    public static final String MEDIA_CONFIG_PREFIX = "portal.media.";

    private final RedissonClient redissonClient;

    /** 删除媒体策略缓存键（忽略租户上下文，与匿名公开接口共用无租户前缀键） */
    public void evict() {
        TenantHelper.ignore(() -> {
            redissonClient.getBucket(CACHE_KEY).delete();
        });
    }

    /** 仅当参数键属于 portal.media.* 时失效 */
    public void evictOnConfigChange(String configKey) {
        if (configKey != null && configKey.startsWith(MEDIA_CONFIG_PREFIX)) {
            evict();
        }
    }
}
