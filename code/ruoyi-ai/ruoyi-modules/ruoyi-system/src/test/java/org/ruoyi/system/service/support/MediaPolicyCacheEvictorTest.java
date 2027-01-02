package org.ruoyi.system.service.support;

import com.baomidou.mybatisplus.core.plugins.InterceptorIgnoreHelper;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.redisson.api.RBucket;
import org.redisson.api.RedissonClient;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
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
}
