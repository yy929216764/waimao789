package org.ruoyi.portal.service.support;

import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.constant.PortalMediaConstants;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 资讯封面与正文媒体校验（03-api-admin §13.5；渲染白名单见 02-api-portal §9.3）
 * <p>
 * 纯函数：成功时返回规范化后的正文（剥离 {@code <video autoplay>}）；失败抛固定文案 ServiceException。
 */
public final class PortalMediaContentGuard {

    /** 标签属性体：允许引号内含 {@code >}，避免被提前截断绕过 src 校验 */
    private static final String ATTRS = "((?:\"[^\"]*\"|'[^']*'|[^>\"'])*)";
    private static final Pattern IMG_TAG =
        Pattern.compile("<img\\b" + ATTRS + ">", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern VIDEO_TAG =
        Pattern.compile("<video\\b" + ATTRS + ">", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern VIDEO_BLOCK =
        Pattern.compile("<video\\b" + ATTRS + ">(.*?)</video\\s*>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern SOURCE_TAG =
        Pattern.compile("<source\\b" + ATTRS + ">", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    /** DEF-RO-SEC-03：一期未放行框架嵌入，出现 {@code <iframe>}/{@code </iframe>} 即拒 */
    private static final Pattern IFRAME_TAG =
        Pattern.compile("</?iframe\\b" + ATTRS + ">", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    /** DEF-RO-SEC-03：{@code <a>} 锚点与 img/video 同口径做协议把关（{@code \b} 避免误伤 {@code <article>}） */
    private static final Pattern A_TAG =
        Pattern.compile("<a\\b" + ATTRS + ">", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern SRC_ATTR =
        Pattern.compile("\\bsrc\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))", Pattern.CASE_INSENSITIVE);
    private static final Pattern HREF_ATTR =
        Pattern.compile("\\bhref\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))", Pattern.CASE_INSENSITIVE);
    private static final Pattern MD_IMAGE =
        Pattern.compile("!\\[[^\\]]*\\]\\(\\s*(<[^>]*>|[^)\\s]+)(?:\\s+[\"'][^\"']*[\"'])?\\s*\\)");
    /** Markdown 链接语法（排除 {@code ![...]} 图片，图片另按 host 白名单口径校验） */
    private static final Pattern MD_LINK =
        Pattern.compile("(?<!!)\\[[^\\]\\n]*\\]\\(\\s*(<[^>]*>|[^)\\s]+)(?:\\s+[\"'][^\"']*[\"'])?\\s*\\)");
    /** 数字字符实体（十进制/十六进制）——协议判定前还原，防 {@code jav&#x44;ascript:} 同形绕过 */
    private static final Pattern NUMERIC_ENTITY =
        Pattern.compile("&#0*([0-9]{1,7});|&#x0*([0-9a-fA-F]{1,6});");
    /** 具名冒号实体（{@code &colon;}） */
    private static final Pattern COLON_ENTITY =
        Pattern.compile("&colon;", Pattern.CASE_INSENSITIVE);
    private static final Pattern AUTOPLAY_ATTR =
        Pattern.compile("\\s+autoplay(?:\\s*=\\s*(?:\"[^\"]*\"|'[^']*'|[^\\s\"'>]+))?", Pattern.CASE_INSENSITIVE);
    private static final Pattern SCHEME =
        Pattern.compile("^[a-zA-Z][a-zA-Z0-9+.-]*$");
    /** 协议名内的空白与控制字符（{@code java\tscript:}）——判定前剥离，渲染侧会折叠 */
    private static final Pattern SCHEME_NOISE =
        Pattern.compile("[\\x00-\\x20\\x7f]+");

    private PortalMediaContentGuard() {
    }

    /**
     * 封面校验：空放行；旧值兼容例外（提交值与库中现值一致且为非 https 存量图标标识）；
     * 否则须为 https + 本站 OSS 域名 + 图片扩展名。
     */
    public static void validateCover(String cover, String storedCover, PortalMediaPolicy policy) {
        if (StringUtils.isBlank(cover)) {
            return;
        }
        String value = cover.trim();
        if (storedCover != null && storedCover.equals(value) && !isHttpsPrefix(value)) {
            return;
        }
        if (!isOssImageUrl(value, policy)) {
            throw new ServiceException(PortalMediaConstants.MSG_COVER_INVALID);
        }
    }

    /**
     * 正文媒体校验 + 规范化：校验 img/&lt;video&gt;/Markdown 图片，以及 a[href] 与 Markdown 链接的协议；
     * iframe 等框架嵌入标签一期整类拒绝。成功返回剥离 autoplay 后的正文。
     */
    public static String normalizeAndValidate(String content, PortalMediaPolicy policy) {
        if (StringUtils.isBlank(content)) {
            return content;
        }
        if (IFRAME_TAG.matcher(content).find()) {
            throw new ServiceException(PortalMediaConstants.MSG_CONTENT_IFRAME);
        }
        Matcher img = IMG_TAG.matcher(content);
        while (img.find()) {
            String src = attr(img.group(1), SRC_ATTR);
            if (src != null) {
                checkImageSrc(src, policy);
            }
        }
        Matcher md = MD_IMAGE.matcher(content);
        while (md.find()) {
            String url = md.group(1);
            if (url.startsWith("<") && url.endsWith(">")) {
                url = url.substring(1, url.length() - 1).trim();
            }
            checkImageSrc(url, policy);
        }
        Matcher video = VIDEO_TAG.matcher(content);
        while (video.find()) {
            String src = attr(video.group(1), SRC_ATTR);
            if (src != null) {
                checkVideoSrc(src, policy);
            }
        }
        Matcher block = VIDEO_BLOCK.matcher(content);
        while (block.find()) {
            Matcher source = SOURCE_TAG.matcher(block.group(2));
            while (source.find()) {
                String src = attr(source.group(1), SRC_ATTR);
                if (src != null) {
                    checkVideoSrc(src, policy);
                }
            }
        }
        checkAnchors(content);
        return stripAutoplay(content);
    }

    /** 锚点与 Markdown 链接与 img/video 同口径做协议把关（DEF-RO-SEC-03） */
    private static void checkAnchors(String content) {
        Matcher anchor = A_TAG.matcher(content);
        while (anchor.find()) {
            String href = attr(anchor.group(1), HREF_ATTR);
            if (href != null) {
                checkScheme(href);
            }
        }
        Matcher link = MD_LINK.matcher(content);
        while (link.find()) {
            String url = link.group(1);
            if (url.startsWith("<") && url.endsWith(">")) {
                url = url.substring(1, url.length() - 1).trim();
            }
            checkScheme(url);
        }
    }

    /** 封面：https + 本站 OSS host + 图片扩展名 */
    public static boolean isOssImageUrl(String rawUrl, PortalMediaPolicy policy) {
        UrlParts parts = parseUrl(rawUrl);
        if (parts == null || !parts.https || parts.host == null || !policy.isOssHost(parts.host)) {
            return false;
        }
        String ext = extOf(parts.path);
        return ext != null && policy.getImageExtensions().contains(ext);
    }

    private static void checkImageSrc(String rawSrc, PortalMediaPolicy policy) {
        String src = rawSrc == null ? "" : rawSrc.trim();
        checkScheme(src);
        UrlParts parts = parseUrl(src);
        if (parts == null || !parts.https || parts.host == null || !policy.isAllowedImageHost(parts.host)) {
            throw new ServiceException(PortalMediaConstants.MSG_CONTENT_IMAGE);
        }
    }

    private static void checkVideoSrc(String rawSrc, PortalMediaPolicy policy) {
        String src = rawSrc == null ? "" : rawSrc.trim();
        checkScheme(src);
        UrlParts parts = parseUrl(src);
        if (parts == null || !parts.https || parts.host == null || !policy.isOssHost(parts.host)) {
            throw new ServiceException(PortalMediaConstants.MSG_CONTENT_VIDEO);
        }
        String ext = extOf(parts.path);
        if (ext == null || !policy.getVideoExtensions().contains(ext)) {
            throw new ServiceException(PortalMediaConstants.MSG_CONTENT_VIDEO);
        }
    }

    /** 非法协议（javascript:/data:/vbscript:/file:/mailto: 等非 http(s) scheme）→ 固定文案 */
    private static void checkScheme(String src) {
        if (StringUtils.isBlank(src)) {
            return;
        }
        // 渲染侧会解码实体并折叠空白，判定须先看穿同形绕过（&#58;／&#x3A;／&colon;／jav&#x44;ascript:）
        String value = decodeEntitiesForScheme(src);
        int colon = value.indexOf(':');
        if (colon <= 0) {
            return;
        }
        String scheme = SCHEME_NOISE.matcher(value.substring(0, colon)).replaceAll("");
        if (!SCHEME.matcher(scheme).matches()) {
            return;
        }
        String lower = scheme.toLowerCase(Locale.ROOT);
        if (!"http".equals(lower) && !"https".equals(lower)) {
            throw new ServiceException(PortalMediaConstants.MSG_CONTENT_SCHEME);
        }
    }

    /** 协议判定专用的实体还原（不改动入库正文） */
    private static String decodeEntitiesForScheme(String value) {
        Matcher entity = NUMERIC_ENTITY.matcher(value);
        StringBuilder out = new StringBuilder();
        while (entity.find()) {
            int cp = entity.group(1) != null
                ? Integer.parseInt(entity.group(1), 10)
                : Integer.parseInt(entity.group(2), 16);
            String decoded = cp <= Character.MAX_VALUE ? String.valueOf((char) cp) : entity.group();
            entity.appendReplacement(out, Matcher.quoteReplacement(decoded));
        }
        entity.appendTail(out);
        return COLON_ENTITY.matcher(out).replaceAll(":").toString();
    }    /** 剥离 <video ...> 开标签上的 autoplay 属性（含 autoplay="autoplay" 等取值） */
    private static String stripAutoplay(String content) {
        Matcher tag = VIDEO_TAG.matcher(content);
        StringBuilder out = new StringBuilder();
        int last = 0;
        boolean changed = false;
        while (tag.find()) {
            String attrs = tag.group(1);
            String cleaned = AUTOPLAY_ATTR.matcher(attrs).replaceAll("");
            if (!cleaned.equals(attrs)) {
                changed = true;
                out.append(content, last, tag.start());
                out.append("<video").append(cleaned).append('>');
                last = tag.end();
            }
        }
        if (!changed) {
            return content;
        }
        out.append(content, last, content.length());
        return out.toString();
    }

    private static String attr(String attrs, Pattern attrPattern) {
        if (attrs == null) {
            return null;
        }
        Matcher m = attrPattern.matcher(attrs);
        if (!m.find()) {
            return null;
        }
        if (m.group(1) != null) {
            return m.group(1);
        }
        if (m.group(2) != null) {
            return m.group(2);
        }
        // 无引号属性值：去掉自闭合标签残留的结尾斜杠（如 src=https://host/a.mp4/>）
        String bare = m.group(3);
        while (bare.endsWith("/")) {
            bare = bare.substring(0, bare.length() - 1);
        }
        return bare;
    }

    private static boolean isHttpsPrefix(String value) {
        return value.toLowerCase(Locale.ROOT).startsWith("https://");
    }

    private static String extOf(String path) {
        if (path == null) {
            return null;
        }
        int slash = path.lastIndexOf('/');
        String name = slash >= 0 ? path.substring(slash + 1) : path;
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return null;
        }
        return name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    /** 宽松 URL 拆分（不依赖 URI，容忍中文路径）；host 取小写，端口/用户信息忽略 */
    private static UrlParts parseUrl(String raw) {
        if (StringUtils.isBlank(raw)) {
            return null;
        }
        String value = raw.trim();
        if (value.chars().anyMatch(Character::isWhitespace)) {
            return null;
        }
        int colon = value.indexOf(':');
        if (colon <= 0) {
            return null;
        }
        String scheme = value.substring(0, colon);
        if (!SCHEME.matcher(scheme).matches()) {
            return null;
        }
        String lower = scheme.toLowerCase(Locale.ROOT);
        boolean https = "https".equals(lower);
        boolean http = "http".equals(lower);
        if (!https && !http) {
            return null;
        }
        String rest = value.substring(colon + 1);
        if (!rest.startsWith("//")) {
            return new UrlParts(https, null, "");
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
        return new UrlParts(https, host.isEmpty() ? null : host, path);
    }

    private static final class UrlParts {
        private final boolean https;
        private final String host;
        private final String path;

        private UrlParts(boolean https, String host, String path) {
            this.https = https;
            this.host = host;
            this.path = path;
        }
    }
}
