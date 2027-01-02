package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * sys_oss_config 默认行只读投影（仅域名/访问站点，刻意不取 access_key/secret_key 等凭据列）
 */
@Data
public class PortalMediaOssRow implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 自定义域名（空则用 endpoint） */
    private String domain;

    /** 访问站点 */
    private String endpoint;
}
