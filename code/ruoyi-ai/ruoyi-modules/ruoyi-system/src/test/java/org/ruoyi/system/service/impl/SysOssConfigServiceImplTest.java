package org.ruoyi.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.system.domain.SysOssConfig;
import org.ruoyi.system.domain.bo.SysOssConfigBo;
import org.ruoyi.system.domain.vo.SysOssConfigVo;
import org.ruoyi.system.mapper.SysOssConfigMapper;
import org.ruoyi.system.service.support.MediaPolicyCacheEvictor;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@Tag("dev")
class SysOssConfigServiceImplTest {

    private static final String STORED_ACCESS_KEY = "demoAccessKey0000abcd";
    private static final String STORED_SECRET_KEY = "topSecretValue";

    private SysOssConfigMapper mapper;
    private SysOssConfigServiceImpl service;

    @BeforeAll
    static void startBridge() {
        TestSpringBridge.start();
        TestSpringBridge.initTable(SysOssConfig.class);
    }

    @BeforeEach
    void setUp() {
        TestSpringBridge.resetInteractions();
        mapper = mock(SysOssConfigMapper.class);
        service = spy(new SysOssConfigServiceImpl(mapper, new MediaPolicyCacheEvictor(TestSpringBridge.REDISSON)));
    }

    @Test
    void queryByIdMasksAccessKeyAndEmptiesSecretKey() {
        SysOssConfigVo vo = new SysOssConfigVo();
        vo.setOssConfigId(3L);
        vo.setAccessKey(STORED_ACCESS_KEY);
        vo.setSecretKey(STORED_SECRET_KEY);
        when(mapper.selectVoById(3L)).thenReturn(vo);

        SysOssConfigVo result = service.queryById(3L);

        assertEquals("demo****abcd", result.getAccessKey());
        assertEquals("", result.getSecretKey());
    }

    @Test
    @SuppressWarnings("unchecked")
    void queryPageListMasksEveryRow() {
        SysOssConfigVo first = new SysOssConfigVo();
        first.setOssConfigId(3L);
        first.setAccessKey(STORED_ACCESS_KEY);
        first.setSecretKey(STORED_SECRET_KEY);
        SysOssConfigVo second = new SysOssConfigVo();
        second.setOssConfigId(4L);
        second.setAccessKey("demoCosKey000000abcd");
        second.setSecretKey("anotherSecret");
        Page<SysOssConfigVo> page = new Page<>(1, 10);
        page.setRecords(List.of(first, second));
        when(mapper.selectVoPage(any(Page.class), any())).thenReturn(page);

        TableDataInfo<SysOssConfigVo> result = service.queryPageList(new SysOssConfigBo(), new PageQuery(1, 10));

        assertEquals(2, result.getRows().size());
        assertEquals("demo****abcd", result.getRows().get(0).getAccessKey());
        assertEquals("", result.getRows().get(0).getSecretKey());
        assertEquals("demo****abcd", result.getRows().get(1).getAccessKey());
        assertEquals("", result.getRows().get(1).getSecretKey());
    }

    @Test
    void updateWithMaskedCredentialsKeepsStoredValuesAndEvictsMediaPolicy() {
        SysOssConfig existing = existingConfig();
        when(mapper.selectById(3L)).thenReturn(existing);
        when(mapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(existing);
        when(mapper.update(any(SysOssConfig.class), any(LambdaUpdateWrapper.class))).thenReturn(1);

        SysOssConfig submitted = new SysOssConfig();
        submitted.setOssConfigId(3L);
        submitted.setConfigKey("aliyun");
        submitted.setAccessKey("demo****abcd");
        submitted.setSecretKey("");
        submitted.setBucketName("portal-bucket");
        submitted.setEndpoint("oss-cn-beijing.aliyuncs.com");
        submitted.setAccessPolicy("1");
        doReturnConvert(submitted);

        assertTrue(service.updateByBo(new SysOssConfigBo()));

        ArgumentCaptor<SysOssConfig> captor = ArgumentCaptor.forClass(SysOssConfig.class);
        verify(mapper).update(captor.capture(), any(LambdaUpdateWrapper.class));
        assertEquals(STORED_ACCESS_KEY, captor.getValue().getAccessKey());
        assertEquals(STORED_SECRET_KEY, captor.getValue().getSecretKey());
        verify(TestSpringBridge.BUCKET).delete();
    }

    @Test
    void updateWithNewPlaintextCredentialsOverridesStoredValues() {
        SysOssConfig existing = existingConfig();
        when(mapper.selectById(3L)).thenReturn(existing);
        when(mapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(existing);
        when(mapper.update(any(SysOssConfig.class), any(LambdaUpdateWrapper.class))).thenReturn(1);

        SysOssConfig submitted = new SysOssConfig();
        submitted.setOssConfigId(3L);
        submitted.setConfigKey("aliyun");
        submitted.setAccessKey("demoRotatedKey0000wxyz");
        submitted.setSecretKey("newSecretValue");
        submitted.setBucketName("portal-bucket");
        submitted.setEndpoint("oss-cn-beijing.aliyuncs.com");
        submitted.setAccessPolicy("1");
        doReturnConvert(submitted);

        assertTrue(service.updateByBo(new SysOssConfigBo()));

        ArgumentCaptor<SysOssConfig> captor = ArgumentCaptor.forClass(SysOssConfig.class);
        verify(mapper).update(captor.capture(), any(LambdaUpdateWrapper.class));
        assertEquals("demoRotatedKey0000wxyz", captor.getValue().getAccessKey());
        assertEquals("newSecretValue", captor.getValue().getSecretKey());
    }

    @Test
    void insertEvictsMediaPolicyCache() {
        SysOssConfig saved = existingConfig();
        saved.setOssConfigId(9L);
        when(mapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null);
        when(mapper.insert(any(SysOssConfig.class))).thenAnswer(invocation -> {
            SysOssConfig entity = invocation.getArgument(0);
            entity.setOssConfigId(9L);
            return 1;
        });
        when(mapper.selectById(9L)).thenReturn(saved);
        SysOssConfig submitted = new SysOssConfig();
        submitted.setConfigKey("aliyun");
        submitted.setAccessKey(STORED_ACCESS_KEY);
        submitted.setSecretKey(STORED_SECRET_KEY);
        doReturnConvert(submitted);

        assertTrue(service.insertByBo(new SysOssConfigBo()));

        verify(TestSpringBridge.BUCKET).delete();
    }

    @Test
    void deleteEvictsMediaPolicyCache() {
        when(mapper.selectById(3L)).thenReturn(existingConfig());
        when(mapper.deleteByIds(anyCollection())).thenReturn(1);

        assertTrue(service.deleteWithValidByIds(List.of(3L), false));

        verify(TestSpringBridge.BUCKET).delete();
    }

    @Test
    void statusChangeEvictsMediaPolicyAndNeverOverwritesMaskedCredentials() {
        when(mapper.selectById(3L)).thenReturn(existingConfig());
        when(mapper.update(isNull(), any(LambdaUpdateWrapper.class))).thenReturn(1);
        when(mapper.updateById(any(SysOssConfig.class))).thenReturn(1);

        SysOssConfig submitted = new SysOssConfig();
        submitted.setOssConfigId(3L);
        submitted.setConfigKey("aliyun");
        submitted.setStatus("0");
        submitted.setAccessKey("demo****abcd");
        submitted.setSecretKey("");
        doReturnConvert(submitted);

        assertEquals(2, service.updateOssConfigStatus(new SysOssConfigBo()));

        ArgumentCaptor<SysOssConfig> captor = ArgumentCaptor.forClass(SysOssConfig.class);
        verify(mapper).updateById(captor.capture());
        assertNull(captor.getValue().getAccessKey());
        assertNull(captor.getValue().getSecretKey());
        verify(TestSpringBridge.BUCKET).delete();
    }

    private void doReturnConvert(SysOssConfig submitted) {
        org.mockito.Mockito.doReturn(submitted).when(service).convertBo(any(SysOssConfigBo.class));
    }

    private static SysOssConfig existingConfig() {
        SysOssConfig existing = new SysOssConfig();
        existing.setOssConfigId(3L);
        existing.setConfigKey("aliyun");
        existing.setAccessKey(STORED_ACCESS_KEY);
        existing.setSecretKey(STORED_SECRET_KEY);
        existing.setBucketName("portal-bucket");
        existing.setEndpoint("oss-cn-beijing.aliyuncs.com");
        existing.setAccessPolicy("1");
        existing.setStatus("0");
        return existing;
    }
}
