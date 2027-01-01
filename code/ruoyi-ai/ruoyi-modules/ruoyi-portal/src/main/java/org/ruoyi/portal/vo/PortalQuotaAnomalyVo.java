package org.ruoyi.portal.vo;

import cn.idev.excel.annotation.ExcelProperty;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 额度行对账原始数据（03 §6.3：used_count 应等于「抵扣次数 − 退回次数」）
 */
@Data
public class PortalQuotaAnomalyVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    @JsonSerialize(using = ToStringSerializer.class)
    @ExcelProperty("智能体ID")
    private Long agentId;

    @ExcelProperty("周期")
    private String period;

    private Integer totalCount;

    @ExcelProperty("记录用量")
    private Integer usedCount;

    @ExcelProperty("退回次数")
    private Integer refundCount;

    /** 抵扣额度的调用次数 */
    private Integer chargedCount;

    /** 其中已退回的调用次数 */
    private Integer refundedCount;

    /** chargedCount - refundedCount */
    public int expectedUsed() {
        int charged = chargedCount == null ? 0 : chargedCount;
        int refunded = refundedCount == null ? 0 : refundedCount;
        return charged - refunded;
    }
}
