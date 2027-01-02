package org.ruoyi.system.service.support;

import org.redisson.api.RedissonClient;
import org.ruoyi.common.tenant.helper.TenantHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 门户媒体策略缓存失效（01-db-schema §11.6；03-api-admin §13.3）
 * <p>
 * 基线「参数设置」保存 {@code portal.media.*} 或默认 OSS 配置保存/启停/删除后，主动删除
 * Redis 键 {@code portal:media:policy}（与门户侧 {@code PortalMediaPolicyProvider.evict()} 同一键，
 * 未命中时由门户服务重建；TTL 300s 兜底）。基线模块不依赖 ruoyi-portal，故直接操作同一键名。
 */
@Component
public class MediaPolicyCacheEvictor {

    /** 门户媒体策略缓存键（02-api-portal §9.4） */
    public static final String CACHE_KEY = "portal:media:policy";

    /** 媒体策略参数键前缀 */
    public static final String MEDIA_CONFIG_PREFIX = "portal.media.";

    /** 门户媒体策略构建读取的 5 个 sys_config 键（与 ruoyi-portal PortalMediaConstants 保持一致） */
    public static final List<String> MEDIA_CONFIG_KEYS = List.of(
        "portal.media.image.maxSizeMb",
        "portal.media.video.maxSizeMb",
        "portal.media.image.extensions",
        "portal.media.video.extensions",
        "portal.media.allowedDomains");

    private final RedissonClient redissonClient;
    private final CacheManager cacheManager;

    public MediaPolicyCacheEvictor(RedissonClient redissonClient) {
        this(redissonClient, null);
    }

    @Autowired
    public MediaPolicyCacheEvictor(RedissonClient redissonClient, CacheManager cacheManager) {
        this.redissonClient = redissonClient;
        this.cacheManager = cacheManager;
    }

    /** 删除媒体策略缓存键并驱逐 sys_config 各租户命名空间下的 portal.media.* 副本（忽略租户上下文） */
    public void evict() {
        TenantHelper.ignore(() -> {
            redissonClient.getBucket(CACHE_KEY).delete();
            evictSysConfigMediaKeys();
        });
    }

    /**
     * 驱逐 sys_config 缓存中 portal.media.* 的副本（DEF-RO-EVICT-01）。
     * <p>
     * {@code SysConfigServiceImpl.selectConfigByKey} 的 @Cacheable 由租户缓存管理器按
     * {@code <tenantId>:sys_config} 隔离；后台保存只写当前租户命名空间，匿名公开请求读取的是
     * {@code null:sys_config}。policy 重建若命中这些陈旧副本会把旧值重新写入 portal:media:policy，
     * 故必须清掉所有 sys_config 命名空间下的 5 个媒体参数键。
     */
    private void evictSysConfigMediaKeys() {
        if (cacheManager == null) {
            return;
        }
        Set<String> namespaces = new LinkedHashSet<>();
        namespaces.add("sys_config");
        // 匿名公开请求上下文（tenantId 为 null）对应的命名空间，重启后本机未实例化也要清 Redis 残留
        namespaces.add("null:sys_config");
        Collection<String> names = cacheManager.getCacheNames();
        if (names != null) {
            for (String name : names) {
                if (name != null && (name.equals("sys_config") || name.endsWith(":sys_config"))) {
                    namespaces.add(name);
                }
            }
        }
        for (String namespace : namespaces) {
            Cache cache = cacheManager.getCache(namespace);
            if (cache == null) {
                continue;
            }
            for (String key : MEDIA_CONFIG_KEYS) {
                cache.evict(key);
            }
        }
    }

    /** 仅当参数键属于 portal.media.* 时失效 */
    public void evictOnConfigChange(String configKey) {
        if (configKey != null && configKey.startsWith(MEDIA_CONFIG_PREFIX)) {
            evict();
        }
    }
}
