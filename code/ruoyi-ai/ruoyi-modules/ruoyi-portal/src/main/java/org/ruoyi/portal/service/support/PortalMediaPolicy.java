package org.ruoyi.portal.service.support;

import lombok.Data;
import org.ruoyi.portal.constant.PortalMediaConstants;
import org.ruoyi.portal.vo.PortalMediaVo;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * 媒体策略快照（02-api-portal §9.4；01-db-schema §11.4）
 * <p>
 * 由 {@link PortalMediaPolicyProvider} 从 portal.media.* 参数与默认 sys_oss_config 行装配并缓存；
 * 只含域名/扩展名/大小上限，不含任何凭据。
 */
@Data
public class PortalMediaPolicy implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private int imageMaxSizeMb = PortalMediaConstants.DEFAULT_IMAGE_MAX_SIZE_MB;
    private int videoMaxSizeMb = PortalMediaConstants.DEFAULT_VIDEO_MAX_SIZE_MB;
    private List<String> imageExtensions = new ArrayList<>(List.of("jpg", "jpeg", "png", "webp", "gif"));
    private List<String> videoExtensions = new ArrayList<>(List.of("mp4", "webm"));
    private List<String> ossHosts = new ArrayList<>();
    private List<String> allowedImageHosts = new ArrayList<>();

    /** 扩展名（小写不含点）→ 媒体形态；均不命中返回 null */
    public String mediaTypeOf(String ext) {
        if (ext == null || ext.isEmpty()) {
            return null;
        }
        String e = ext.toLowerCase(Locale.ROOT);
        if (imageExtensions.contains(e)) {
            return PortalMediaConstants.MEDIA_IMAGE;
        }
        if (videoExtensions.contains(e)) {
            return PortalMediaConstants.MEDIA_VIDEO;
        }
        return null;
    }

    public boolean isOssHost(String host) {
        return host != null && ossHosts.contains(host);
    }

    public boolean isAllowedImageHost(String host) {
        return host != null && (ossHosts.contains(host) || allowedImageHosts.contains(host));
    }

    public PortalMediaVo.Policy toVo() {
        PortalMediaVo.Policy vo = new PortalMediaVo.Policy();
        vo.setImage(new PortalMediaVo.TypeLimit(imageMaxSizeMb, imageExtensions));
        vo.setVideo(new PortalMediaVo.TypeLimit(videoMaxSizeMb, videoExtensions));
        vo.setOssHosts(new ArrayList<>(ossHosts));
        vo.setAllowedImageHosts(new ArrayList<>(allowedImageHosts));
        return vo;
    }
}
