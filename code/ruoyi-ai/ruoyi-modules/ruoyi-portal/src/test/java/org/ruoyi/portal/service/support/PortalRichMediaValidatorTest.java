package org.ruoyi.portal.service.support;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 课程/课时媒体校验单测（03-api-admin §13.4/§13.5）
 */
@Tag("dev")
class PortalRichMediaValidatorTest {

    private final PortalMediaPolicyProvider policyProvider = mock(PortalMediaPolicyProvider.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private PortalMediaPolicy policy;

    private PortalRichMediaValidator validator;

    @BeforeEach
    void setUp() {
        policy = new PortalMediaPolicy();
        policy.setOssHosts(List.of("oss.example.com"));
        when(policyProvider.current()).thenReturn(policy);
        validator = new PortalRichMediaValidator(policyProvider, queryMapper);
    }

    // ---------------- 课程封面 ----------------

    @Test
    void courseCoverBlankReturnsNullAndLegacyUnchangedAllowed() {
        assertNull(validator.requireCourseCover("  ", "/icon/old.png"));

        // 旧值兼容例外：提交值 == 库中现值且为非 https 存量标识
        assertEquals("/icon/old.png", validator.requireCourseCover("/icon/old.png", "/icon/old.png"));
        // 非 https 新值/被改动值均拒绝
        assertEquals("封面须为 OSS 上传的图片地址", assertThrows(ServiceException.class,
            () -> validator.requireCourseCover("/icon/old.png", null)).getMessage());
        assertEquals("封面须为 OSS 上传的图片地址", assertThrows(ServiceException.class,
            () -> validator.requireCourseCover("/icon/new.png", "/icon/old.png")).getMessage());
    }

    @Test
    void courseCoverAcceptsHttpsOssImageAndTrims() {
        assertEquals("https://oss.example.com/portal/a.png",
            validator.requireCourseCover(" https://oss.example.com/portal/a.png ", null));
        assertEquals("封面须为 OSS 上传的图片地址", assertThrows(ServiceException.class,
            () -> validator.requireCourseCover("http://oss.example.com/portal/a.png", null)).getMessage());
        assertEquals("封面须为 OSS 上传的图片地址", assertThrows(ServiceException.class,
            () -> validator.requireCourseCover("https://cdn.other.com/a.png", null)).getMessage());
    }

    // ---------------- 课时封面 ----------------

    @Test
    void lessonCoverRejectsNonOssAndHasNoLegacyException() {
        assertNull(validator.requireLessonCover(null));
        assertEquals("https://oss.example.com/portal/b.webp",
            validator.requireLessonCover("https://oss.example.com/portal/b.webp"));
        // 课时封面不享受课程封面旧值例外
        assertEquals("封面须为 OSS 上传的图片地址", assertThrows(ServiceException.class,
            () -> validator.requireLessonCover("/icon/old.png")).getMessage());
    }

    // ---------------- 视频课时地址 ----------------

    @Test
    void videoUrlRequiredAndTrimmed() {
        assertEquals("视频地址不能为空", assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl(null)).getMessage());
        assertEquals("视频地址不能为空", assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl(" ")).getMessage());
        assertEquals("https://oss.example.com/portal/v.mp4",
            validator.requireLessonVideoUrl("  https://oss.example.com/portal/v.mp4  "));
    }

    @Test
    void videoUrlRejectsNonOssHttpAndBadExtension() {
        String msg = "视频地址须为 OSS 上传的 mp4/webm 地址";
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("http://oss.example.com/portal/v.mp4")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("https://cdn.other.com/portal/v.mp4")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("https://oss.example.com/portal/v.avi")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("https://oss.example.com/portal/v")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("https://oss.example.com/portal/v.mp4 x")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("javascript:alert(1)")).getMessage());
        assertEquals(msg, assertThrows(ServiceException.class,
            () -> validator.requireLessonVideoUrl("https://oss.example.com.evil.com/v.mp4")).getMessage());
    }

    @Test
    void videoUrlAcceptsCasePortUserInfoAndQuery() {
        assertEquals("https://OSS.EXAMPLE.COM:8443/portal/V.MP4?x-oss-process=style",
            validator.requireLessonVideoUrl("https://OSS.EXAMPLE.COM:8443/portal/V.MP4?x-oss-process=style"));
        assertEquals("https://u:p@oss.example.com/portal/clip.webm#t=1",
            validator.requireLessonVideoUrl("https://u:p@oss.example.com/portal/clip.webm#t=1"));
    }

    // ---------------- 文档课时正文 ----------------

    @Test
    void docContentRequiredAndDelegatesToGuard() {
        assertEquals("文档正文不能为空", assertThrows(ServiceException.class,
            () -> validator.requireLessonDocContent("  ")).getMessage());
        assertEquals("<p>正文</p>", validator.requireLessonDocContent("<p>正文</p>"));
        String normalized = validator.requireLessonDocContent(
            "<video src=\"https://oss.example.com/v.mp4\" autoplay controls></video>");
        assertEquals("<video src=\"https://oss.example.com/v.mp4\" controls></video>", normalized);
        assertEquals("正文图片地址不在允许范围", assertThrows(ServiceException.class,
            () -> validator.requireLessonDocContent("<img src=\"https://evil.com/a.png\">")).getMessage());
    }

    // ---------------- videoOssId ----------------

    @Test
    void videoOssIdOptionalAndMustExistInSysOss() {
        assertNull(validator.requireOssId(null));
        assertNull(validator.requireOssId("  "));
        verify(queryMapper, never()).countOssById(anyLong());

        assertEquals("视频文件不存在", assertThrows(ServiceException.class,
            () -> validator.requireOssId("abc")).getMessage());
        assertEquals("视频文件不存在", assertThrows(ServiceException.class,
            () -> validator.requireOssId("0")).getMessage());
        assertEquals("视频文件不存在", assertThrows(ServiceException.class,
            () -> validator.requireOssId("-3")).getMessage());

        when(queryMapper.countOssById(5001L)).thenReturn(0L);
        assertEquals("视频文件不存在", assertThrows(ServiceException.class,
            () -> validator.requireOssId("5001")).getMessage());

        when(queryMapper.countOssById(5002L)).thenReturn(1L);
        assertEquals(Long.valueOf(5002L), validator.requireOssId(" 5002 "));
        verify(queryMapper).countOssById(5002L);
    }
}
