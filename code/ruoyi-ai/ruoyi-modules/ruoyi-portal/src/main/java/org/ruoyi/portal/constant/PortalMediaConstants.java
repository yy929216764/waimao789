package org.ruoyi.portal.constant;

/**
 * 门户媒体常量（03-api-admin §13.2/§13.3/§13.5；02-api-portal §9.4；01-db-schema §11.4/§11.6）
 * <p>
 * 固定文案与 docs/contracts 逐字一致；只出现配置键名/Redis 键名，不含任何凭据。
 */
public final class PortalMediaConstants {

    // ---------------- sys_config 键（01 §11.4） ----------------

    public static final String CFG_IMAGE_MAX_SIZE_MB = "portal.media.image.maxSizeMb";
    public static final String CFG_VIDEO_MAX_SIZE_MB = "portal.media.video.maxSizeMb";
    public static final String CFG_IMAGE_EXTENSIONS = "portal.media.image.extensions";
    public static final String CFG_VIDEO_EXTENSIONS = "portal.media.video.extensions";
    public static final String CFG_ALLOWED_DOMAINS = "portal.media.allowedDomains";

    public static final int DEFAULT_IMAGE_MAX_SIZE_MB = 5;
    public static final int DEFAULT_VIDEO_MAX_SIZE_MB = 200;
    public static final String DEFAULT_IMAGE_EXTENSIONS = "jpg,jpeg,png,webp,gif";
    public static final String DEFAULT_VIDEO_EXTENSIONS = "mp4,webm";

    // ---------------- Redis 键（01 §11.6 / 02 §9.4） ----------------

    public static final String REDIS_MEDIA_POLICY = "portal:media:policy";
    public static final long MEDIA_POLICY_TTL_SECONDS = 300L;

    // ---------------- 业务类型与媒体形态（03 §13.2） ----------------

    public static final String BIZ_COURSE = "course";
    public static final String BIZ_ARTICLE = "article";
    public static final String MEDIA_IMAGE = "image";
    public static final String MEDIA_VIDEO = "video";

    // ---------------- 权限标识（复用既有，不新增；03 §13.8） ----------------

    public static final String PERM_COURSE_ADD = "portal:course:add";
    public static final String PERM_COURSE_EDIT = "portal:course:edit";
    public static final String PERM_ARTICLE_ADD = "portal:article:add";
    public static final String PERM_ARTICLE_EDIT = "portal:article:edit";

    // ---------------- 固定文案（03 §13.2 / §13.5） ----------------

    public static final String MSG_FILE_EMPTY = "上传文件不能为空";
    public static final String MSG_BIZ_TYPE_INVALID = "业务类型不合法";
    public static final String MSG_UNSUPPORTED_TYPE = "不支持的文件类型，仅支持图片 %s 或视频 %s";
    public static final String MSG_IMAGE_TOO_LARGE = "文件大小超过图片上限 %dMB";
    public static final String MSG_VIDEO_TOO_LARGE = "文件大小超过视频上限 %dMB";
    public static final String MSG_UPLOAD_FAILED = "文件上传失败，请稍后重试";
    public static final String MSG_COVER_INVALID = "封面须为 OSS 上传的图片地址";
    public static final String MSG_CONTENT_SCHEME = "正文包含不允许的链接协议";
    /** DEF-RO-SEC-03：一期未放行框架嵌入（03-api-admin §13.5），出现 iframe 标签即拒 */
    public static final String MSG_CONTENT_IFRAME = "正文不支持 iframe 等框架嵌入标签";
    public static final String MSG_CONTENT_IMAGE = "正文图片地址不在允许范围";
    public static final String MSG_CONTENT_VIDEO = "正文视频地址须为 OSS 上传的 mp4/webm 地址";

    private PortalMediaConstants() {
    }
}
