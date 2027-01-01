package org.ruoyi.portal.vo;

import cn.idev.excel.annotation.ExcelIgnore;
import cn.idev.excel.annotation.ExcelProperty;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * 积分/额度对账结果（03 §6.3 reconcile）
 */
@Data
public class PortalReconcileVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** yyyy-MM-dd HH:mm:ss */
    private String checkedAt;

    private Integer accountCount;

    private Boolean ok;

    private List<Anomaly> anomalies = new ArrayList<>();

    @Data
    public static class Anomaly implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;

        @JsonSerialize(using = ToStringSerializer.class)
        private Long userId;

        private String email;

        private Integer points;

        private Integer ledgerSum;

        /** points - ledgerSum */
        private Integer diff;

        private Boolean earnedMismatch;

        private Boolean usedMismatch;

        @ExcelIgnore
        private List<QuotaAnomaly> quotaAnomalies = new ArrayList<>();

        /** 导出用：额度异常摘要文本，由服务层填充 */
        @ExcelProperty("额度异常")
        private String quotaSummary;
    }

    @Data
    public static class QuotaAnomaly implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;

        @JsonSerialize(using = ToStringSerializer.class)
        private Long agentId;

        private String period;

        private Integer usedCount;

        private Integer refundCount;

        private Integer expectedUsed;
    }
}
