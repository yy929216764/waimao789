package org.ruoyi.system.service.impl;

import jakarta.validation.Validation;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.system.domain.SysConfig;
import org.ruoyi.system.domain.bo.SysConfigBo;
import org.ruoyi.system.mapper.SysConfigMapper;
import org.ruoyi.system.service.support.MediaPolicyCacheEvictor;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * GAP-RO-CFG-EMPTY：参数保存允许 portal.media.allowedDomains 保存空串（清空媒体域名白名单），
 * 其余参数键保持非空校验（从 BO 注解收敛到服务层）。
 */
@Tag("dev")
class SysConfigBlankValueTest {

    private static final String ALLOWED_DOMAINS = "portal.media.allowedDomains";

    @Test
    void boValidationAcceptsBlankValueButStillBoundsLength() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            SysConfigBo blank = bo(ALLOWED_DOMAINS, "");
            assertTrue(factory.getValidator().validate(blank).isEmpty(),
                "空串参数键值必须通过 BO 校验，由服务层按参数键做最小豁免");

            SysConfigBo tooLong = bo(ALLOWED_DOMAINS, "a".repeat(501));
            assertTrue(factory.getValidator().validate(tooLong).stream()
                .anyMatch(v -> "configValue".equals(v.getPropertyPath().toString())),
                "长度上限校验必须保留");
        }
    }

    @Test
    void updateAllowsBlankAllowedDomainsAndEvictsMediaPolicy() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = spy(new SysConfigServiceImpl(mapper, null, evictor));
        SysConfig stored = new SysConfig();
        stored.setConfigId(3016L);
        stored.setConfigKey(ALLOWED_DOMAINS);
        stored.setConfigValue("cdn.example.com");
        SysConfig submitted = new SysConfig();
        submitted.setConfigId(3016L);
        submitted.setConfigKey(ALLOWED_DOMAINS);
        submitted.setConfigValue("");
        when(mapper.selectById(3016L)).thenReturn(stored);
        when(mapper.updateById(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("", service.updateConfig(bo(ALLOWED_DOMAINS, "")));

        verify(mapper).updateById(submitted);
        verify(evictor).evictOnConfigChange(ALLOWED_DOMAINS);
    }

    @Test
    void insertAllowsBlankAllowedDomains() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = spy(new SysConfigServiceImpl(mapper, null, evictor));
        SysConfig submitted = new SysConfig();
        submitted.setConfigKey(ALLOWED_DOMAINS);
        submitted.setConfigValue("");
        when(mapper.insert(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("", service.insertConfig(bo(ALLOWED_DOMAINS, "")));

        verify(mapper).insert(submitted);
        verify(evictor).evictOnConfigChange(ALLOWED_DOMAINS);
    }

    @Test
    void updateRejectsBlankValueForOtherConfigKeys() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = spy(new SysConfigServiceImpl(mapper, null, evictor));
        doReturn(submitted("portal.media.image.maxSizeMb", "   "))
            .when(service).convertBo(any(SysConfigBo.class));

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.updateConfig(bo("portal.media.image.maxSizeMb", "   ")));

        assertEquals("参数键值不能为空", error.getMessage());
        verifyNoInteractions(mapper, evictor);
    }

    @Test
    void insertRejectsNullValueForOtherConfigKeys() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = spy(new SysConfigServiceImpl(mapper, null, evictor));
        doReturn(submitted("portal.invoke.timeout", null))
            .when(service).convertBo(any(SysConfigBo.class));

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.insertConfig(bo("portal.invoke.timeout", null)));

        assertEquals("参数键值不能为空", error.getMessage());
        verifyNoInteractions(mapper, evictor);
    }

    @Test
    void upsertRejectsBlankValueExceptAllowedDomains() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = new SysConfigServiceImpl(mapper, null, evictor);

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upsertConfigValue("portal.media.video.extensions", "视频扩展名", " "));
        assertEquals("参数键值不能为空", error.getMessage());
        verify(mapper, never()).selectOne(any());

        when(mapper.selectOne(any())).thenReturn(null);
        when(mapper.insert(any(SysConfig.class))).thenReturn(1);
        assertDoesNotThrow(() -> service.upsertConfigValue(ALLOWED_DOMAINS, "媒体白名单", ""));
        verify(evictor).evictOnConfigChange(ALLOWED_DOMAINS);
    }

    @Test
    void nonBlankOtherConfigKeysStillUpdate() {
        SysConfigMapper mapper = mock(SysConfigMapper.class);
        MediaPolicyCacheEvictor evictor = mock(MediaPolicyCacheEvictor.class);
        SysConfigServiceImpl service = spy(new SysConfigServiceImpl(mapper, null, evictor));
        SysConfig stored = new SysConfig();
        stored.setConfigId(3012L);
        stored.setConfigKey("portal.media.image.maxSizeMb");
        stored.setConfigValue("5");
        SysConfig submitted = new SysConfig();
        submitted.setConfigId(3012L);
        submitted.setConfigKey("portal.media.image.maxSizeMb");
        submitted.setConfigValue("8");
        when(mapper.selectById(3012L)).thenReturn(stored);
        when(mapper.updateById(any(SysConfig.class))).thenReturn(1);
        doReturn(submitted).when(service).convertBo(any(SysConfigBo.class));

        assertEquals("8", service.updateConfig(bo("portal.media.image.maxSizeMb", "8")));
        verify(mapper).updateById(submitted);
        verify(evictor).evictOnConfigChange("portal.media.image.maxSizeMb");
    }

    private SysConfig submitted(String configKey, String configValue) {
        SysConfig config = new SysConfig();
        config.setConfigKey(configKey);
        config.setConfigValue(configValue);
        return config;
    }

    private SysConfigBo bo(String configKey, String configValue) {
        SysConfigBo bo = new SysConfigBo();
        bo.setConfigId(3016L);
        bo.setConfigName("测试参数");
        bo.setConfigKey(configKey);
        bo.setConfigValue(configValue);
        return bo;
    }
}
