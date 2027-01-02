package org.ruoyi.portal.service.support;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.ruoyi.portal.domain.PortalMediaOssRow;
import org.ruoyi.portal.mapper.PortalMediaConfigMapper;
import org.ruoyi.portal.vo.PortalMediaVo;
import org.ruoyi.system.service.ISysConfigService;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * 媒体策略装配/缓存单测（02-api-portal §9.4；01-db-schema §11.4/§11.6/§11.7）
 */
@Tag("dev")
class PortalMediaPolicyProviderTest {

    private final ISysConfigService configService = mock(ISysConfigService.class);
    private final PortalMediaConfigMapper configMapper = mock(PortalMediaConfigMapper.class);
    private final PortalMediaCache cache = mock(PortalMediaCache.class);
    private PortalMediaPolicyProvider provider;

    @BeforeEach
    void setUp() {
        provider = new PortalMediaPolicyProvider(configService, configMapper, cache);
    }

    private PortalMediaOssRow ossRow(String domain, String endpoint) {
        PortalMediaOssRow row = new PortalMediaOssRow();
        row.setDomain(domain);
        row.setEndpoint(endpoint);
        return row;
    }

    @Test
    void defaultsAppliedWhenParamsMissing() {
        PortalMediaPolicy policy = provider.build();

        assertEquals(5, policy.getImageMaxSizeMb());
        assertEquals(200, policy.getVideoMaxSizeMb());
        assertEquals(List.of("jpg", "jpeg", "png", "webp", "gif"), policy.getImageExtensions());
        assertEquals(List.of("mp4", "webm"), policy.getVideoExtensions());
        assertTrue(policy.getOssHosts().isEmpty());
        assertTrue(policy.getAllowedImageHosts().isEmpty());
    }

    @Test
    void customParamsNormalizedToLowercaseDistinct() {
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_MAX_SIZE_MB)).thenReturn("10");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_VIDEO_MAX_SIZE_MB)).thenReturn("50");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_EXTENSIONS))
            .thenReturn(" JPG , png ,, jpg ,WebP");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_VIDEO_EXTENSIONS))
            .thenReturn("mp4, MOV");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_ALLOWED_DOMAINS))
            .thenReturn("https://img.allow.com/a, CDN2.allow.com:8443, img.allow.com");

        PortalMediaPolicy policy = provider.build();

        assertEquals(10, policy.getImageMaxSizeMb());
        assertEquals(50, policy.getVideoMaxSizeMb());
        assertEquals(List.of("jpg", "png", "webp"), policy.getImageExtensions());
        assertEquals(List.of("mp4", "mov"), policy.getVideoExtensions());
        assertEquals(List.of("img.allow.com", "cdn2.allow.com"), policy.getAllowedImageHosts());
    }

    @Test
    void invalidParamsFallBackToDefaults() {
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_MAX_SIZE_MB)).thenReturn("abc");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_VIDEO_MAX_SIZE_MB)).thenReturn("0");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_EXTENSIONS)).thenReturn(" , ");
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_VIDEO_EXTENSIONS)).thenReturn("-3");

        PortalMediaPolicy policy = provider.build();

        assertEquals(5, policy.getImageMaxSizeMb());
        assertEquals(200, policy.getVideoMaxSizeMb());
        assertEquals(List.of("jpg", "jpeg", "png", "webp", "gif"), policy.getImageExtensions());
        assertEquals(List.of("mp4", "webm"), policy.getVideoExtensions());
    }

    @Test
    void ossHostsPreferDomainThenEndpoint() {
        when(configMapper.selectDefaultOssConfig()).thenReturn(ossRow("https://cdn.example.com/", "https://oss-cn.example.com"));
        assertEquals(List.of("cdn.example.com"), provider.build().getOssHosts());

        when(configMapper.selectDefaultOssConfig()).thenReturn(ossRow("  ", "https://oss-cn-beijing.aliyuncs.com:443/"));
        assertEquals(List.of("oss-cn-beijing.aliyuncs.com"), provider.build().getOssHosts());

        when(configMapper.selectDefaultOssConfig()).thenReturn(ossRow(null, "oss-plain.example.com"));
        assertEquals(List.of("oss-plain.example.com"), provider.build().getOssHosts());
    }

    @Test
    void currentReturnsCachedPolicyWithoutRebuild() {
        PortalMediaPolicy cached = new PortalMediaPolicy();
        cached.setImageMaxSizeMb(9);
        cached.setOssHosts(List.of("cached.example.com"));
        when(cache.getPolicy()).thenReturn(cached);

        PortalMediaPolicy policy = provider.current();

        assertSame(cached, policy);
        verify(cache, never()).putPolicy(any());
        verifyNoInteractions(configService, configMapper);
    }

    @Test
    void currentBuildsAndStoresPolicyOnCacheMiss() {
        when(cache.getPolicy()).thenReturn(null);
        when(configMapper.selectDefaultOssConfig()).thenReturn(ossRow("oss.example.com", null));

        PortalMediaPolicy policy = provider.current();

        assertEquals(List.of("oss.example.com"), policy.getOssHosts());
        assertEquals(5, policy.getImageMaxSizeMb());
        verify(cache).putPolicy(policy);
    }

    @Test
    void cacheTtlIs300Seconds() {
        assertEquals(Duration.ofSeconds(300), PortalMediaCache.POLICY_TTL);
    }

    @Test
    void evictDelegatesToCache() {
        provider.evict();
        verify(cache).evictPolicy();
    }

    @Test
    void evictThenRebuildReadsUpdatedMaxSizeMb() {
        // 保存 portal.media.image.maxSizeMb=8 并驱逐后，policy 立即读到新值而非缓存旧值
        AtomicReference<PortalMediaPolicy> stored = new AtomicReference<>();
        doAnswer(invocation -> stored.get()).when(cache).getPolicy();
        doAnswer(invocation -> {
            stored.set(invocation.getArgument(0));
            return null;
        }).when(cache).putPolicy(any());
        doAnswer(invocation -> {
            stored.set(null);
            return null;
        }).when(cache).evictPolicy();
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_MAX_SIZE_MB)).thenReturn("5");

        assertEquals(5, provider.current().getImageMaxSizeMb());

        when(configService.selectConfigByKey(PortalMediaConstants.CFG_IMAGE_MAX_SIZE_MB)).thenReturn("8");
        assertEquals(5, provider.current().getImageMaxSizeMb(), "未失效前 TTL 300s 内仍返回缓存值");

        provider.evict();
        assertEquals(8, provider.current().getImageMaxSizeMb());
        assertEquals(8, stored.get().getImageMaxSizeMb());
    }

    @Test
    void policyPayloadIsZeroCredential() throws Exception {
        when(configMapper.selectDefaultOssConfig()).thenReturn(ossRow("oss.example.com", "oss-cn.example.com"));
        when(configService.selectConfigByKey(PortalMediaConstants.CFG_ALLOWED_DOMAINS))
            .thenReturn("https://img.allow.com");

        PortalMediaPolicy policy = provider.build();
        PortalMediaVo.Policy vo = policy.toVo();

        assertEquals(5, vo.getImage().getMaxSizeMb());
        assertEquals(List.of("jpg", "jpeg", "png", "webp", "gif"), vo.getImage().getExtensions());
        assertEquals(200, vo.getVideo().getMaxSizeMb());
        assertEquals(List.of("mp4", "webm"), vo.getVideo().getExtensions());
        assertEquals(List.of("oss.example.com"), vo.getOssHosts());
        assertEquals(List.of("img.allow.com"), vo.getAllowedImageHosts());

        ObjectMapper mapper = new ObjectMapper();
        List<String> forbidden = List.of("accesskey", "secretkey", "access_key", "secret_key",
            "api_key", "apikey", "password", "token");
        for (Object payload : new Object[]{vo, policy}) {
            String json = mapper.writeValueAsString(payload).toLowerCase(Locale.ROOT);
            for (String key : forbidden) {
                assertFalse(json.contains(key), "payload must not contain " + key + ": " + json);
            }
        }
    }
}
