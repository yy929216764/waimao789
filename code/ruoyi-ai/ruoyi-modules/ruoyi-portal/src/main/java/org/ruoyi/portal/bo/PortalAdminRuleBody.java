package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 积分规则保存入参（03 §6.2 PUT /portal/admin/rule）
 */
@Data
public class PortalAdminRuleBody implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Boolean registerGiftEnabled;

    private Integer registerGiftPoints;

    private Boolean dailyGiftEnabled;

    private Integer dailyGiftPoints;

    private Boolean announcementEnabled;

    private String announcementText;
}
