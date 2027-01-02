package org.ruoyi.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.system.domain.SysConfig;
import org.ruoyi.system.domain.bo.SysConfigBo;
import org.ruoyi.system.mapper.SysConfigMapper;
import org.ruoyi.system.service.support.MediaPolicyCacheEvictor;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@Tag("dev")
class SysConfigMediaPolicyEvictTest {

    private static final String MEDIA_KEY = "portal.media.image.maxSizeMb";

    private SysConfigMapper mapper;
    private SysConfigServiceImpl service;

    @BeforeAll
    static void startBridge() {
        TestSpringBridge.start();
    }

    @BeforeEach
    void setUp() {
        TestSpringBridge.resetInteractions();
        mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = new MediaPolicyCacheEvictor(TestSpringBridge.REDISSON);
        service = spy(new SysConfigServiceImpl(mapper, null, evictor));
    }

    @Test
    void updatingMediaParamEvictsMediaPolicyCache() {
        SysConfig stored = new SysConfig();
        stored.setConfigId(3012L);
        stored.setConfigKey(MEDIA_KEY);
        stored.setConfigValue("5");
        SysConfig submitted = new SysConfig();
        submitted.setConfigId(3012L);
        submitted.setConfigKey(MEDIA_KEY);
        submitted.setConfigValue("8");
        when(mapper.selectById(3012L)).thenReturn(stored);
        when(mapper.updateById(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("8", service.updateConfig(new SysConfigBo()));

        verify(TestSpringBridge.BUCKET).delete();
    }

    @Test
    void updatingMediaParamEvictsAnonymousAndTenantSysConfigCopies() {
        // DEF-RO-EVICT-01：改 maxSizeMb=8 时匿名 null:sys_config 与当前租户副本中的 5 个 media 键同步驱逐
        CacheManager cacheManager = mock(CacheManager.class);
        Cache anonymous = mock(Cache.class);
        Cache tenant = mock(Cache.class);
        when(cacheManager.getCacheNames()).thenReturn(List.of("000000:sys_config", "null:sys_config"));
        when(cacheManager.getCache("null:sys_config")).thenReturn(anonymous);
        when(cacheManager.getCache("000000:sys_config")).thenReturn(tenant);
        MediaPolicyCacheEvictor evictor = new MediaPolicyCacheEvictor(TestSpringBridge.REDISSON, cacheManager);
        service = spy(new SysConfigServiceImpl(mapper, null, evictor));

        SysConfig stored = new SysConfig();
        stored.setConfigId(3012L);
        stored.setConfigKey(MEDIA_KEY);
        stored.setConfigValue("5");
        SysConfig submitted = new SysConfig();
        submitted.setConfigId(3012L);
        submitted.setConfigKey(MEDIA_KEY);
        submitted.setConfigValue("8");
        when(mapper.selectById(3012L)).thenReturn(stored);
        when(mapper.updateById(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("8", service.updateConfig(new SysConfigBo()));

        verify(TestSpringBridge.BUCKET).delete();
        for (String key : MediaPolicyCacheEvictor.MEDIA_CONFIG_KEYS) {
            verify(anonymous).evict(key);
            verify(tenant).evict(key);
        }
    }

    @Test
    void updatingNonMediaParamDoesNotEvictMediaPolicyCache() {
        SysConfig stored = new SysConfig();
        stored.setConfigId(3001L);
        stored.setConfigKey("portal.invoke.timeout");
        stored.setConfigValue("60");
        SysConfig submitted = new SysConfig();
        submitted.setConfigId(3001L);
        submitted.setConfigKey("portal.invoke.timeout");
        submitted.setConfigValue("90");
        when(mapper.selectById(3001L)).thenReturn(stored);
        when(mapper.updateById(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("90", service.updateConfig(new SysConfigBo()));

        verify(TestSpringBridge.BUCKET, never()).delete();
    }

    @Test
    void insertingMediaParamEvictsMediaPolicyCache() {
        SysConfig submitted = new SysConfig();
        submitted.setConfigKey("portal.media.video.extensions");
        submitted.setConfigValue("mp4,webm");
        when(mapper.insert(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("mp4,webm", service.insertConfig(new SysConfigBo()));

        verify(TestSpringBridge.BUCKET).delete();
    }

    @Test
    void upsertingMediaParamEvictsMediaPolicyCache() {
        when(mapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null);
        when(mapper.insert(any(SysConfig.class))).thenReturn(1);

        assertEquals("cdn.example.com",
            service.upsertConfigValue("portal.media.allowedDomains", "媒体白名单", "cdn.example.com"));

        verify(TestSpringBridge.BUCKET).delete();
    }
}
