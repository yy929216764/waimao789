package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * sys_config 只读行（03 §6.2 积分规则取维护人与更新时间）
 */
@Data
public class PortalConfigRow implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long configId;

    private String configKey;

    private String configValue;

    private String configName;

    private String updateBy;

    private Date updateTime;
}
