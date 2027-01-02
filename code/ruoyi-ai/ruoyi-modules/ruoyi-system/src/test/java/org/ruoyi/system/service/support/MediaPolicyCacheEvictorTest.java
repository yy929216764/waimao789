package org.ruoyi.system.service.support;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.redisson.api.RBucket;
import org.redisson.api.RedissonClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
}
