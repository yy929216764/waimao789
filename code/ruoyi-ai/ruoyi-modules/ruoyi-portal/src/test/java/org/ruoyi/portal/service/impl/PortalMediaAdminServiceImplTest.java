package org.ruoyi.portal.service.impl;

import cn.dev33.satoken.exception.NotPermissionException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.ruoyi.portal.service.support.PortalMediaPolicy;
import org.ruoyi.portal.service.support.PortalMediaPolicyProvider;
import org.ruoyi.portal.service.support.PortalMediaPermitter;
import org.ruoyi.portal.vo.PortalMediaVo;
import org.ruoyi.system.domain.vo.SysOssVo;
import org.ruoyi.system.service.ISysOssService;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * 媒体上传服务单测（03-api-admin §13.2 固定校验顺序与文案）
 */
@Tag("dev")
class PortalMediaAdminServiceImplTest {

    private final ISysOssService ossService = mock(ISysOssService.class);
    private final PortalMediaPolicyProvider policyProvider = mock(PortalMediaPolicyProvider.class);
    private final PortalMediaPermitter permitter = mock(PortalMediaPermitter.class);

    private PortalMediaAdminServiceImpl service;
    private PortalMediaPolicy policy;

    @BeforeEach
    void setUp() {
        service = new PortalMediaAdminServiceImpl(ossService, policyProvider, permitter);
        policy = new PortalMediaPolicy();
        policy.setOssHosts(List.of("oss.example.com"));
        when(policyProvider.current()).thenReturn(policy);
    }

    private MultipartFile file(String name, long size) {
        MultipartFile file = mock(MultipartFile.class);
        when(file.isEmpty()).thenReturn(false);
        when(file.getOriginalFilename()).thenReturn(name);
        when(file.getSize()).thenReturn(size);
        return file;
    }

    private void stubUpload() {
        SysOssVo oss = new SysOssVo();
        oss.setOssId(9L);
        oss.setFileName("portal/2027/01/02/uuid.jpg");
        oss.setOriginalName("产品图.JPG");
        oss.setUrl("https://oss.example.com/portal/2027/01/02/uuid.jpg");
        when(ossService.upload(any(MultipartFile.class))).thenReturn(oss);
    }

    @Test
    void missingOrEmptyFileRejectedBeforeAnythingElse() {
        assertEquals("上传文件不能为空", assertThrows(ServiceException.class,
            () -> service.upload(null, "course")).getMessage());

        MultipartFile empty = mock(MultipartFile.class);
        when(empty.isEmpty()).thenReturn(true);
        assertEquals("上传文件不能为空", assertThrows(ServiceException.class,
            () -> service.upload(empty, "bad-type")).getMessage());
        verifyNoInteractions(permitter, ossService, policyProvider);
    }

    @Test
    void invalidBizTypeRejectedBeforePermissionCheck() {
        MultipartFile file = file("a.jpg", 1024L);
        assertEquals("业务类型不合法", assertThrows(ServiceException.class,
            () -> service.upload(file, null)).getMessage());
        assertEquals("业务类型不合法", assertThrows(ServiceException.class,
            () -> service.upload(file, "news")).getMessage());
        assertEquals("业务类型不合法", assertThrows(ServiceException.class,
            () -> service.upload(file, " ")).getMessage());
        verifyNoInteractions(permitter, ossService);
    }

    @Test
    void permissionCheckedForBizTypeBeforeExtension() {
        MultipartFile file = file("a.exe", 1024L);
        doThrow(new NotPermissionException("portal:course:add"))
            .when(permitter).checkUpload("course");

        assertThrows(NotPermissionException.class, () -> service.upload(file, "course"));
        verify(permitter).checkUpload("course");
        verifyNoInteractions(ossService);
    }

    @Test
    void unsupportedExtensionRejectedWithParamValues() {
        MultipartFile file = file("a.exe", 1024L);
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upload(file, "article"));
        assertEquals("不支持的文件类型，仅支持图片 jpg,jpeg,png,webp,gif 或视频 mp4,webm", error.getMessage());
        verify(permitter).checkUpload("article");
        verifyNoInteractions(ossService);

        MultipartFile noExt = file("README", 10L);
        assertEquals("不支持的文件类型，仅支持图片 jpg,jpeg,png,webp,gif 或视频 mp4,webm",
            assertThrows(ServiceException.class, () -> service.upload(noExt, "course")).getMessage());
    }

    @Test
    void imageSizeLimitEnforcedAtBoundary() {
        long fiveMb = 5L * 1024 * 1024;
        stubUpload();

        PortalMediaVo.UploadResult ok = service.upload(file("a.png", fiveMb), "course");
        assertEquals(fiveMb, ok.getSize());

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upload(file("a.png", fiveMb + 1), "course"));
        assertEquals("文件大小超过图片上限 5MB", error.getMessage());
    }

    @Test
    void videoSizeLimitUsesVideoParameter() {
        policy.setVideoMaxSizeMb(1);
        long oneMb = 1024L * 1024;
        stubUpload();

        PortalMediaVo.UploadResult ok = service.upload(file("v.mp4", oneMb), "article");
        assertEquals("video", ok.getMediaType());

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upload(file("v.mp4", oneMb + 1), "article"));
        assertEquals("文件大小超过视频上限 1MB", error.getMessage());
    }

    /** DEF-RO-MEDIA-01：契约默认 200MB 视频上限在应用层可达，超限回逐字文案 */
    @Test
    void contractDefaultVideoCeilingIsEnforcedAtAppLayer() {
        assertEquals(PortalMediaConstants.DEFAULT_VIDEO_MAX_SIZE_MB, policy.getVideoMaxSizeMb());
        long limit = 200L * 1024 * 1024;
        stubUpload();

        assertEquals("video", service.upload(file("big.mp4", limit), "article").getMediaType());

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upload(file("big.mp4", limit + 1), "article"));
        assertEquals("文件大小超过视频上限 200MB", error.getMessage());
    }

    @Test
    void uploadSuccessMapsResponseFields() {
        stubUpload();
        PortalMediaVo.UploadResult result = service.upload(file("D:/tmp/产品图.JPG", 2048L), "article");

        assertEquals("https://oss.example.com/portal/2027/01/02/uuid.jpg", result.getUrl());
        assertEquals("产品图.JPG", result.getFileName());
        assertEquals("9", result.getOssId());
        assertEquals("article", result.getBizType());
        assertEquals("image", result.getMediaType());
        assertEquals(2048L, result.getSize());
        assertEquals("jpg", result.getExt());
        verify(permitter).checkUpload("article");
    }

    @Test
    void uploadExceptionMappedToFixedMessageWithoutLeakingDetails() {
        when(ossService.upload(any(MultipartFile.class)))
            .thenThrow(new RuntimeException("AccessDenied: key=secret-ak"));
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.upload(file("a.jpg", 100L), "course"));
        assertEquals("文件上传失败，请稍后重试", error.getMessage());
    }

    @Test
    void emptyOssResultMappedToUploadFailed() {
        when(ossService.upload(any(MultipartFile.class))).thenReturn(null);
        assertEquals("文件上传失败，请稍后重试", assertThrows(ServiceException.class,
            () -> service.upload(file("a.jpg", 100L), "course")).getMessage());

        SysOssVo noUrl = new SysOssVo();
        noUrl.setOssId(1L);
        when(ossService.upload(any(MultipartFile.class))).thenReturn(noUrl);
        assertEquals("文件上传失败，请稍后重试", assertThrows(ServiceException.class,
            () -> service.upload(file("a.jpg", 100L), "course")).getMessage());
    }

    @Test
    void rejectedUploadsNeverTouchOss() {
        assertThrows(ServiceException.class, () -> service.upload(file("a.bmp", 10L), "course"));
        assertThrows(ServiceException.class, () -> service.upload(file("a.mp4", 300L * 1024 * 1024), "course"));
        verify(ossService, never()).upload(any(MultipartFile.class));
    }
}
