package org.ruoyi.portal.service.support;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * 课程/课时媒体校验（03-api-admin §13.4/§13.5）
 * <p>
 * 本站 OSS 域名、图片/视频扩展名与正文媒体白名单统一复用 {@link PortalMediaPolicyProvider}
 * 与 {@link PortalMediaContentGuard}（与资讯侧同一份 {@code portal:media:policy} 口径）。
 */
@Component
@RequiredArgsConstructor
public class PortalRichMediaValidator {

    private final PortalMediaPolicyProvider policyProvider;
    private final PortalAdminQueryMapper queryMapper;

    /**
     * 课程封面：空 → null；旧值兼容例外（提交值与库中现值一致且为存量非 https 图标标识）；
     * 否则须为 https + 本站 OSS 域名 + 图片扩展名。
     */
    public String requireCourseCover(String cover, String currentDbCover) {
        String value = trimToNull(cover);
        if (value == null) {
            return null;
        }
        PortalMediaContentGuard.validateCover(value, currentDbCover, policyProvider.current());
        return value;
    }

    /** 课时封面：空 → null；否则须为 https + 本站 OSS 域名 + 图片扩展名 */
    public String requireLessonCover(String cover) {
        String value = trimToNull(cover);
        if (value == null) {
            return null;
        }
        PortalMediaContentGuard.validateCover(value, null, policyProvider.current());
        return value;
    }

    /** 视频课时地址：必填；须 https + 本站 OSS 域名 + 扩展名 ∈ portal.media.video.extensions */
    public String requireLessonVideoUrl(String videoUrl) {
        String value = trimToNull(videoUrl);
        if (value == null) {
            throw new ServiceException(PortalConstants.MSG_LESSON_VIDEO_URL_REQUIRED);
        }
        if (!isOssVideoUrl(value, policyProvider.current())) {
            throw new ServiceException(PortalConstants.MSG_LESSON_VIDEO_URL_INVALID);
        }
        return value;
    }

    /** 文档课时正文：必填非空白；媒体引用按 §13.5 白名单校验并规范化（剥离 video autoplay） */
    public String requireLessonDocContent(String contentMd) {
        if (StringUtils.isBlank(contentMd)) {
            throw new ServiceException(PortalConstants.MSG_LESSON_DOC_CONTENT_REQUIRED);
        }
        return PortalMediaContentGuard.normalizeAndValidate(contentMd, policyProvider.current());
    }

    /** videoOssId：可空；非空须在 sys_oss 存在，返回解析后的 ossId */
    public Long requireOssId(String videoOssId) {
        String value = trimToNull(videoOssId);
        if (value == null) {
            return null;
        }
        Long ossId;
        try {
            ossId = Long.valueOf(value);
        } catch (NumberFormatException e) {
            throw new ServiceException(PortalConstants.MSG_VIDEO_OSS_NOT_FOUND);
        }
        if (ossId <= 0 || queryMapper.countOssById(ossId) <= 0) {
            throw new ServiceException(PortalConstants.MSG_VIDEO_OSS_NOT_FOUND);
        }
        return ossId;
    }

    /** https + host ∈ 本站 OSS 域名 + 扩展名 ∈ 视频扩展名列表 */
    static boolean isOssVideoUrl(String raw, PortalMediaPolicy policy) {
        if (raw == null || raw.isEmpty() || raw.chars().anyMatch(Character::isWhitespace)) {
            return false;
        }
        int colon = raw.indexOf(':');
        if (colon <= 0 || !"https".equalsIgnoreCase(raw.substring(0, colon))) {
            return false;
        }
        String rest = raw.substring(colon + 1);
        if (!rest.startsWith("//")) {
            return false;
        }
        String after = rest.substring(2);
        int end = after.length();
        for (char c : new char[]{'/', '?', '#'}) {
            int idx = after.indexOf(c);
            if (idx >= 0 && idx < end) {
                end = idx;
            }
        }
        String authority = after.substring(0, end);
        String path = after.substring(end);
        int q = path.indexOf('?');
        if (q >= 0) {
            path = path.substring(0, q);
        }
        int f = path.indexOf('#');
        if (f >= 0) {
            path = path.substring(0, f);
        }
        int at = authority.lastIndexOf('@');
        if (at >= 0) {
            authority = authority.substring(at + 1);
        }
        if (!authority.startsWith("[")) {
            int portColon = authority.indexOf(':');
            if (portColon >= 0) {
                authority = authority.substring(0, portColon);
            }
        }
        String host = authority.trim().toLowerCase(Locale.ROOT);
        if (host.isEmpty() || !policy.isOssHost(host)) {
            return false;
        }
        int slash = path.lastIndexOf('/');
        String name = slash >= 0 ? path.substring(slash + 1) : path;
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return false;
        }
        String ext = name.substring(dot + 1).toLowerCase(Locale.ROOT);
        return policy.getVideoExtensions().contains(ext);
    }

    static String trimToNull(String raw) {
        if (StringUtils.isBlank(raw)) {
            return null;
        }
        return raw.trim();
    }
}
