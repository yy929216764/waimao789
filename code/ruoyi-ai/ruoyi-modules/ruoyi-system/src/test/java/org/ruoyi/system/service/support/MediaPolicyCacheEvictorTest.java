package org.ruoyi.system.service.support;

import com.baomidou.mybatisplus.core.plugins.InterceptorIgnoreHelper;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.redisson.api.RBucket;
import org.redisson.api.RedissonClient;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;

import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@Tag("dev")
class MediaPolicyCacheEvictorTest {

    @SuppressWarnings("unchecked")
    private final RedissonClient redisson = mock(RedissonClient.class);
    private final RBucket<Object> bucket = mock(RBucket.class);
    private final MediaPolicyCacheEvictor evictor = new MediaPolicyCacheEvictor(redisson);

    @Test
    void cacheKeyMatchesPortalMediaPolicyContract() {
        assertEquals("portal:media:policy", MediaPolicyCacheEvictor.CACHE_KEY);
    }

    @Test
    void evictDeletesPortalMediaPolicyKey() {
        when(redisson.getBucket(MediaPolicyCacheEvictor.CACHE_KEY)).thenReturn(bucket);
        evictor.evict();
        verify(redisson).getBucket("portal:media:policy");
        verify(bucket).delete();
    }

    @Test
    void evictOnConfigChangeTriggersForPortalMediaParams() {
        when(redisson.getBucket(MediaPolicyCacheEvictor.CACHE_KEY)).thenReturn(bucket);
        evictor.evictOnConfigChange("portal.media.image.maxSizeMb");
        verify(bucket).delete();
    }

    @Test
    void evictOnConfigChangeIgnoresOtherParams() {
        evictor.evictOnConfigChange("portal.invoke.timeout");
        evictor.evictOnConfigChange("portal.bailian.app.endpoint");
        evictor.evictOnConfigChange(null);
        verify(redisson, never()).getBucket(MediaPolicyCacheEvictor.CACHE_KEY);
    }

    @Test
    void evictRunsWithTenantLineIgnoredSoAdminAndAnonymousShareSameKey() {
        RedissonClient localRedisson = mock(RedissonClient.class);
        @SuppressWarnings("unchecked")
        RBucket<Object> localBucket = mock(RBucket.class);
        AtomicBoolean ignoredAtLookup = new AtomicBoolean(false);
        doAnswer(invocation -> {
            ignoredAtLookup.set(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
            return localBucket;
        }).when(localRedisson).getBucket(anyString());

        new MediaPolicyCacheEvictor(localRedisson).evict();

        assertTrue(ignoredAtLookup.get(), "删除 portal:media:policy 必须在租户忽略上下文中执行");
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""), "调用结束后租户忽略上下文必须恢复");
        verify(localRedisson).getBucket("portal:media:policy");
        verify(localBucket).delete();
    }

    @Test
    void evictClearsPortalMediaSysConfigKeysAcrossTenantNamespaces() {
        // DEF-RO-EVICT-01：portal.media.* 的 sys_config @Cacheable 副本按租户命名空间隔离，必须全部驱逐
        RedissonClient localRedisson = mock(RedissonClient.class);
        @SuppressWarnings("unchecked")
        RBucket<Object> localBucket = mock(RBucket.class);
        when(localRedisson.getBucket(MediaPolicyCacheEvictor.CACHE_KEY)).thenReturn(localBucket);
        CacheManager cacheManager = mock(CacheManager.class);
        Cache anonymous = mock(Cache.class);
        Cache tenant = mock(Cache.class);
        Cache unprefixed = mock(Cache.class);
        Cache other = mock(Cache.class);
        when(cacheManager.getCacheNames()).thenReturn(List.of(
            "null:sys_config", "000000:sys_config", "sys_config", "000000:portal_config"));
        when(cacheManager.getCache("null:sys_config")).thenReturn(anonymous);
        when(cacheManager.getCache("000000:sys_config")).thenReturn(tenant);
        when(cacheManager.getCache("sys_config")).thenReturn(unprefixed);
        when(cacheManager.getCache("000000:portal_config")).thenReturn(other);

        new MediaPolicyCacheEvictor(localRedisson, cacheManager).evict();

        verify(localBucket).delete();
        for (Cache target : List.of(anonymous, tenant, unprefixed)) {
            for (String key : MediaPolicyCacheEvictor.MEDIA_CONFIG_KEYS) {
                verify(target).evict(key);
            }
        }
        verify(cacheManager, never()).getCache("000000:portal_config");
        verify(other, never()).evict(anyString());
    }

    @Test
    void evictExplicitlyClearsAnonymousSysConfigNamespaceEvenIfNotInstantiated() {
        // 重启后 Redis 残留的匿名策略副本对应 null:sys_config，即使本机尚未实例化也必须清理
        RedissonClient localRedisson = mock(RedissonClient.class);
        @SuppressWarnings("unchecked")
        RBucket<Object> localBucket = mock(RBucket.class);
        when(localRedisson.getBucket(MediaPolicyCacheEvictor.CACHE_KEY)).thenReturn(localBucket);
        CacheManager cacheManager = mock(CacheManager.class);
        Cache anonymous = mock(Cache.class);
        when(cacheManager.getCache("null:sys_config")).thenReturn(anonymous);

        new MediaPolicyCacheEvictor(localRedisson, cacheManager).evict();

        verify(localBucket).delete();
        for (String key : MediaPolicyCacheEvictor.MEDIA_CONFIG_KEYS) {
            verify(anonymous).evict(key);
        }
    }

    @Test
    void evictDeduplicatesSysConfigNamespacesAndSkipsNullCache() {
        RedissonClient localRedisson = mock(RedissonClient.class);
        @SuppressWarnings("unchecked")
        RBucket<Object> localBucket = mock(RBucket.class);
        when(localRedisson.getBucket(MediaPolicyCacheEvictor.CACHE_KEY)).thenReturn(localBucket);
        CacheManager cacheManager = mock(CacheManager.class);
        Cache anonymous = mock(Cache.class);
        when(cacheManager.getCacheNames()).thenReturn(List.of("null:sys_config", "null:sys_config", "sys_config"));
        when(cacheManager.getCache("null:sys_config")).thenReturn(anonymous);
        when(cacheManager.getCache("sys_config")).thenReturn(null);

        new MediaPolicyCacheEvictor(localRedisson, cacheManager).evict();

        verify(cacheManager, times(1)).getCache("null:sys_config");
        verify(cacheManager, times(1)).getCache("sys_config");
        for (String key : MediaPolicyCacheEvictor.MEDIA_CONFIG_KEYS) {
            verify(anonymous, times(1)).evict(key);
        }
    }

    @Test
    void evictRunsSysConfigEvictionInsideTenantIgnoredContext() {
        RedissonClient localRedisson = mock(RedissonClient.class);
        @SuppressWarnings("unchecked")
        RBucket<Object> localBucket = mock(RBucket.class);
        when(localRedisson.getBucket(anyString())).thenReturn(localBucket);
        CacheManager cacheManager = mock(CacheManager.class);
        Cache anonymous = mock(Cache.class);
        AtomicBoolean ignoredAtCacheLookup = new AtomicBoolean(false);
        doAnswer(invocation -> {
            ignoredAtCacheLookup.set(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
            return anonymous;
        }).when(cacheManager).getCache("null:sys_config");

        new MediaPolicyCacheEvictor(localRedisson, cacheManager).evict();

        assertTrue(ignoredAtCacheLookup.get(), "驱逐 sys_config 租户副本必须在租户忽略上下文中执行");
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""), "调用结束后租户忽略上下文必须恢复");
    }

    @Test
    void evictOnConfigChangeIgnoresOtherParamsWithoutTouchingSysConfigCacheManager() {
        CacheManager cacheManager = mock(CacheManager.class);
        MediaPolicyCacheEvictor local = new MediaPolicyCacheEvictor(mock(RedissonClient.class), cacheManager);
        local.evictOnConfigChange("portal.invoke.timeout");
        local.evictOnConfigChange(null);
        verify(cacheManager, never()).getCacheNames();
        verify(cacheManager, never()).getCache(anyString());
    }
}
