package org.ruoyi.portal.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 积分规则详情（03 §6.2 detail），读自 sys_config 的 portal.* 参数
 */
@Data
public class PortalAdminRuleVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Boolean registerGiftEnabled;

    private Integer registerGiftPoints;

    private Boolean dailyGiftEnabled;

    private Integer dailyGiftPoints;

    private Boolean announcementEnabled;

    private String announcementText;

    /** sys_config 中最后更新的参数维护人 */
    private String updatedBy;

    /** yyyy-MM-dd HH:mm:ss */
    private String updatedTime;
}
