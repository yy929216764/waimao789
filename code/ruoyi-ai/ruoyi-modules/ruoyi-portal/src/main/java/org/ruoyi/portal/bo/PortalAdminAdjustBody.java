package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 后台积分调账入参（03 §6.3 POST /portal/admin/credit/adjust）
 */
@Data
public class PortalAdminAdjustBody implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long userId;

    /** 非 0 整数，-100000 ~ 100000 */
    private Integer points;

    /** 必填，2-100 字 */
    private String reason;
}
