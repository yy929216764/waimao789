package org.ruoyi.portal.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 对账原始行（03 §6.3 reconcile）：账户余额与流水累计逐用户比对
 */
@Data
public class PortalAccountAuditVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long userId;

    private String email;

    private String nickname;

    private Integer points;

    private Integer totalEarned;

    private Integer totalUsed;

    /** SUM(record.points) */
    private Integer ledgerSum;

    /** SUM(record.points) where points > 0 */
    private Integer ledgerEarned;

    /** SUM(-record.points) where points < 0 */
    private Integer ledgerUsed;
}
