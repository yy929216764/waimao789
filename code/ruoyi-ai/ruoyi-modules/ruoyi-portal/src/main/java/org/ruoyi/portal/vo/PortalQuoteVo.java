package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 调用前报价（契约 02 §5.1 QuoteVo）
 */
@Data
public class PortalQuoteVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    private String slug;

    private String agentName;

    private Integer pointsPerCall;

    /** 0 每日 1 总量 2 不限 */
    private String quotaType;

    private FreeQuota freeQuota = new FreeQuota();

    private Integer balance;

    private Boolean canInvoke;

    private Integer shortagePoints = 0;

    /** free / points / free_tool */
    private String costPreview;

    @Data
    @JsonInclude(JsonInclude.Include.ALWAYS)
    public static class FreeQuota implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;

        /** 每日型 yyyyMMdd，总量型 ALL */
        private String period;

        private Integer totalCount = 0;

        private Integer usedCount = 0;

        /** 不限类型为 -1 */
        private Integer remaining = 0;
    }

}
