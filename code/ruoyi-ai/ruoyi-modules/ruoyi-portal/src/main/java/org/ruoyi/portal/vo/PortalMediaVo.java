package org.ruoyi.portal.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * 门户媒体出参（03-api-admin §13.2 上传；02-api-portal §9.4 policy）
 */
public final class PortalMediaVo {

    private PortalMediaVo() {
    }

    /** POST /portal/admin/media/upload 出参 data */
    @Data
    public static class UploadResult implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private String url;
        private String fileName;
        private String ossId;
        private String bizType;
        private String mediaType;
        private Long size;
        private String ext;
    }

    /** GET /portal/public/media/policy 出参 data（零凭据：仅域名/扩展名/大小上限） */
    @Data
    public static class Policy implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private TypeLimit image;
        private TypeLimit video;
        private List<String> ossHosts = new ArrayList<>();
        private List<String> allowedImageHosts = new ArrayList<>();
    }

    /** 媒体形态限额 */
    @Data
    public static class TypeLimit implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
        private Integer maxSizeMb;
        private List<String> extensions = new ArrayList<>();

        public TypeLimit() {
        }

        public TypeLimit(Integer maxSizeMb, List<String> extensions) {
            this.maxSizeMb = maxSizeMb;
            this.extensions = extensions == null ? new ArrayList<>() : new ArrayList<>(extensions);
        }
    }
}
