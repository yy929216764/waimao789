package org.ruoyi.portal.service.support;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 资讯封面/正文媒体白名单单测（03-api-admin §13.5）
 */
@Tag("dev")
class PortalMediaContentGuardTest {

    private PortalMediaPolicy policy;

    @BeforeEach
    void setUp() {
        policy = new PortalMediaPolicy();
        policy.setOssHosts(List.of("oss.example.com"));
        policy.setAllowedImageHosts(List.of("img.partner.com"));
    }

    private String coverError(String cover, String storedCover) {
        return assertThrows(ServiceException.class,
            () -> PortalMediaContentGuard.validateCover(cover, storedCover, policy)).getMessage();
    }

    private String contentError(String content) {
        return assertThrows(ServiceException.class,
            () -> PortalMediaContentGuard.normalizeAndValidate(content, policy)).getMessage();
    }

    // ---------------- cover ----------------

    @Test
    void coverBlankAllowed() {
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover(null, null, policy));
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover("  ", "/old/icon.png", policy));
    }

    @Test
    void coverAcceptsHttpsOssImage() {
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover(
            "https://oss.example.com/portal/2027/01/02/a.png", null, policy));
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover(
            "https://OSS.EXAMPLE.COM/portal/a.JPG?x-oss-process=style", null, policy));
    }

    @Test
    void coverRejectsNonOssOrNonImage() {
        assertEquals("封面须为 OSS 上传的图片地址",
            coverError("http://oss.example.com/portal/a.png", null));
        assertEquals("封面须为 OSS 上传的图片地址",
            coverError("https://cdn.other.com/portal/a.png", null));
        assertEquals("封面须为 OSS 上传的图片地址",
            coverError("https://oss.example.com/portal/a.mp4", null));
        assertEquals("封面须为 OSS 上传的图片地址",
            coverError("https://oss.example.com/portal/a", null));
        assertEquals("封面须为 OSS 上传的图片地址",
            coverError("https://img.partner.com/a.png", null));
        // 端口被忽略，仅按 host 判定
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover(
            "https://oss.example.com:8443/portal/a.png", null, policy));
    }

    @Test
    void coverLegacyValueAllowedOnlyWhenUnchanged() {
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover("/icon/old.png", "/icon/old.png", policy));
        assertEquals("封面须为 OSS 上传的图片地址", coverError("/icon/old.png", null));
        assertEquals("封面须为 OSS 上传的图片地址", coverError("/icon/other.png", "/icon/old.png"));
        assertDoesNotThrow(() -> PortalMediaContentGuard.validateCover(
            "https://oss.example.com/portal/a.png", "/icon/old.png", policy));
    }

    // ---------------- content: images ----------------

    @Test
    void plainContentPassesUnchanged() {
        String content = "<p>普通正文 3000 字</p><a href=\"https://example.com\">外链</a>";
        assertEquals(content, PortalMediaContentGuard.normalizeAndValidate(content, policy));
    }

    @Test
    void imageAllowedFromOssOrWhitelistedDomain() {
        String content = "<p><img src=\"https://oss.example.com/portal/a.png\"></p>"
            + "<p><img class=\"x\" src=\"https://img.partner.com/b.jpg?w=100\" alt=\"图\"></p>"
            + "<p>![说明](https://img.partner.com/c.webp)</p>";
        assertEquals(content, PortalMediaContentGuard.normalizeAndValidate(content, policy));
    }

    @Test
    void imageRejectsIllegalProtocols() {
        assertEquals("正文包含不允许的链接协议", contentError("<p><img src=\"javascript:alert(1)\"></p>"));
        assertEquals("正文包含不允许的链接协议", contentError("<p><img src=\"data:image/png;base64,AAAA\"></p>"));
        assertEquals("正文包含不允许的链接协议", contentError("<p><img src=\"vbscript:msgbox(1)\"></p>"));
        assertEquals("正文包含不允许的链接协议", contentError("<p><img src=\"file:///etc/passwd\"></p>"));
        assertEquals("正文包含不允许的链接协议", contentError("![x](javascript:alert(1))"));
    }

    @Test
    void imageRejectsNonHttpsOrDisallowedHost() {
        assertEquals("正文图片地址不在允许范围", contentError("<p><img src=\"http://oss.example.com/a.png\"></p>"));
        assertEquals("正文图片地址不在允许范围", contentError("<p><img src=\"https://evil.com/a.png\"></p>"));
        assertEquals("正文图片地址不在允许范围", contentError("![x](https://evil.com/a.png)"));
        assertEquals("正文图片地址不在允许范围", contentError("<p><img src=\"/portal/a.png\"></p>"));
    }

    @Test
    void imageSingleQuotedAndMarkdownAngleForms() {
        assertEquals("<p><img src='https://oss.example.com/a.png'></p>",
            PortalMediaContentGuard.normalizeAndValidate("<p><img src='https://oss.example.com/a.png'></p>", policy));
        String angleForm = "![x](<https://img.partner.com/a.png>)";
        assertEquals(angleForm, PortalMediaContentGuard.normalizeAndValidate(angleForm, policy));
    }

    // ---------------- content: videos ----------------

    @Test
    void videoAllowedOssMp4Webm() {
        String content = "<video src=\"https://oss.example.com/portal/v.mp4\" controls></video>"
            + "<video controls><source src=\"https://oss.example.com/portal/w.webm\" type=\"video/webm\"></video>";
        assertEquals(content, PortalMediaContentGuard.normalizeAndValidate(content, policy));
    }

    @Test
    void videoRejectsIllegalSchemeHostOrExt() {
        assertEquals("正文包含不允许的链接协议",
            contentError("<video src=\"javascript:void(0)\"></video>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video src=\"http://oss.example.com/a.mp4\"></video>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video src=\"https://img.partner.com/a.mp4\"></video>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video src=\"https://oss.example.com/a.avi\"></video>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video><source src=\"https://evil.com/a.mp4\"></video>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video><source src=\"https://oss.example.com/a.m3u8\"></video>"));
    }

    @Test
    void videoAutoplayStrippedOnSave() {
        assertEquals("<video src=\"https://oss.example.com/a.mp4\" controls></video>",
            PortalMediaContentGuard.normalizeAndValidate(
                "<video src=\"https://oss.example.com/a.mp4\" controls autoplay></video>", policy));
        assertEquals("<video src=\"https://oss.example.com/a.mp4\"></video>",
            PortalMediaContentGuard.normalizeAndValidate(
                "<video autoplay=\"autoplay\" src=\"https://oss.example.com/a.mp4\" AUTOPLAY></video>", policy));
        assertEquals("<video src=\"https://oss.example.com/a.mp4\" controls muted></video>",
            PortalMediaContentGuard.normalizeAndValidate(
                "<video src=\"https://oss.example.com/a.mp4\" controls autoplay muted></video>", policy));
        // 嵌套在正文中的位置保持不变
        assertEquals("<p>前</p><video src=\"https://oss.example.com/a.mp4\"></video><p>后</p>",
            PortalMediaContentGuard.normalizeAndValidate(
                "<p>前</p><video src=\"https://oss.example.com/a.mp4\" autoplay></video><p>后</p>", policy));
        // 非 video 标签的 autoplay 不动
        String untouched = "<audio src=\"x\" autoplay></audio><videoplayer autoplay></videoplayer>";
        assertEquals(untouched, PortalMediaContentGuard.normalizeAndValidate(untouched, policy));
    }

    @Test
    void quotedAngleBracketInEarlierAttributeCannotBypassSrcCheck() {
        assertEquals("正文图片地址不在允许范围",
            contentError("<p><img alt=\"x>y\" src=\"https://evil.com/a.png\"></p>"));
        assertEquals("正文视频地址须为 OSS 上传的 mp4/webm 地址",
            contentError("<video title=\"a>b\" src=\"https://evil.com/a.mp4\"></video>"));
        String ok = "<p><img alt=\"x>y\" src=\"https://oss.example.com/a.png\"></p>";
        assertEquals(ok, PortalMediaContentGuard.normalizeAndValidate(ok, policy));
        // 自闭合、无引号写法
        String bare = "<video src=https://oss.example.com/a.mp4/>";
        assertEquals(bare, PortalMediaContentGuard.normalizeAndValidate(bare, policy));
    }

    @Test
    void urlHelpersMatchPolicy() {
        assertTrue(PortalMediaContentGuard.isOssImageUrl("https://oss.example.com/a.PNG", policy));
        assertFalse(PortalMediaContentGuard.isOssImageUrl("https://oss.example.com/a.svg", policy));
        assertFalse(PortalMediaContentGuard.isOssImageUrl("https://oss.example.com.evil.com/a.png", policy));
        // userinfo 被忽略，host 仍为 oss.example.com，不属于外站
        assertTrue(PortalMediaContentGuard.isOssImageUrl("https://evil.com@oss.example.com/a.png", policy));
        assertFalse(PortalMediaContentGuard.isOssImageUrl("https://user@evil.com/a.png", policy));
        assertFalse(PortalMediaContentGuard.isOssImageUrl(null, policy));
        assertFalse(PortalMediaContentGuard.isOssImageUrl("https://oss.example.com/a.png space", policy));
    }
}
