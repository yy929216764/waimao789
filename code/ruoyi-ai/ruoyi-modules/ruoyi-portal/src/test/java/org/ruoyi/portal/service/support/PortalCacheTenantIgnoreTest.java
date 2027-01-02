package org.ruoyi.portal.service.support;

import com.baomidou.mybatisplus.core.plugins.InterceptorIgnoreHelper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.redisson.api.RKeys;
import org.ruoyi.portal.PortalSpringBridge;
import org.ruoyi.portal.mapper.PortalPublicQueryMapper;
import org.ruoyi.portal.service.impl.PortalPublicServiceImpl;
import org.ruoyi.system.service.ISysConfigService;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * EVICT-01/02：门户公开内容、媒体策略缓存的 Redis 读写/删除统一忽略租户上下文，
 * 避免管理端带租户前缀与匿名公开接口无前缀键空间不一致。
 */
@Tag("dev")
class PortalCacheTenantIgnoreTest {

    private static final RKeys KEYS = mock(RKeys.class);

    @BeforeAll
    static void startBridge() {
        PortalSpringBridge.start();
    }

    @BeforeEach
    void setUp() {
        clearInvocations(PortalSpringBridge.REDISSON, PortalSpringBridge.BUCKET, KEYS);
        doReturn(PortalSpringBridge.BUCKET).when(PortalSpringBridge.REDISSON).getBucket(anyString());
        when(PortalSpringBridge.REDISSON.getKeys()).thenReturn(KEYS);
    }

    @Test
    void mediaPolicyCacheAccessRunsOutsideTenantPrefix() {
        List<Boolean> ignored = captureTenantIgnoreOnBucketLookup();

        PortalMediaCache cache = new PortalMediaCache();
        cache.getPolicy();
        cache.putPolicy(new PortalMediaPolicy());
        cache.evictPolicy();

        assertEquals(List.of(true, true, true), ignored);
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
        verify(PortalSpringBridge.REDISSON, org.mockito.Mockito.times(3)).getBucket("portal:media:policy");
    }

    @Test
    void courseDetailInvalidationDeletesContractKeysOutsideTenantPrefix() {
        List<Boolean> ignored = captureTenantIgnoreOnBucketLookup();

        new PortalCacheEvictor().courseDetail(6L);

        assertEquals(4, ignored.size());
        assertTrue(ignored.stream().allMatch(Boolean::booleanValue));
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
        verify(PortalSpringBridge.REDISSON).getBucket("portal:course:detail:6");
        verify(PortalSpringBridge.REDISSON).getBucket("portal:course:list");
        verify(PortalSpringBridge.REDISSON).getBucket("portal:course:lesson:data");
        verify(PortalSpringBridge.REDISSON).getBucket("portal:home:aggregate");
        verify(KEYS).deleteByPattern("portal:search:kw:*");
    }

    @Test
    void demoResetInvalidatesMediaPolicyAndQuotaKeysOutsideTenantPrefix() {
        List<Boolean> ignored = captureTenantIgnoreOnBucketLookup();

        new PortalCacheEvictor().demoReset();

        assertTrue(ignored.stream().allMatch(Boolean::booleanValue));
        assertEquals(3, ignored.size());
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
        verify(PortalSpringBridge.REDISSON).getBucket("portal:media:policy");
        verify(KEYS).deleteByPattern("portal:gift:daily:*");
        verify(KEYS).deleteByPattern("portal:idem:req:*");
        verify(KEYS).deleteByPattern("portal:quota:user:*");
        verify(KEYS).deleteByPattern("portal:login:fail:*");
    }

    @Test
    void publicCachedListReadsAndWritesOutsideTenantPrefix() {
        List<Boolean> ignored = captureTenantIgnoreOnBucketLookup();
        PortalPublicQueryMapper queryMapper = mock(PortalPublicQueryMapper.class);
        when(queryMapper.selectNewsChannels()).thenReturn(List.of());
        PortalPublicServiceImpl service = new PortalPublicServiceImpl(queryMapper, mock(ISysConfigService.class));

        service.newsChannels();

        assertEquals(List.of(true, true), ignored);
        assertFalse(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
        verify(PortalSpringBridge.REDISSON, org.mockito.Mockito.times(2)).getBucket("portal:news:channels");
        verify(queryMapper, atLeastOnce()).selectNewsChannels();
    }

    private List<Boolean> captureTenantIgnoreOnBucketLookup() {
        List<Boolean> ignored = new ArrayList<>();
        doAnswer(invocation -> {
            ignored.add(InterceptorIgnoreHelper.willIgnoreTenantLine(""));
            return PortalSpringBridge.BUCKET;
        }).when(PortalSpringBridge.REDISSON).getBucket(anyString());
        return ignored;
    }
}
