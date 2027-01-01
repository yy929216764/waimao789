package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 免费额度行（02 §4.4 QuotaRow / §4.8）
 */
@Data
public class PortalQuotaVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    private String agentName;

    private String agentSlug;

    /** 0 每日 1 总量 2 不限 */
    private String quotaType;

    /** yyyyMMdd / ALL；不限类型为 ALL */
    private String period;

    private Integer totalCount;

    private Integer usedCount;

    private Integer refundCount;

    /** 剩余次数；quota_type=2 返回 -1 表示不限 */
    private Integer remaining;

    @JsonIgnore
    private Long quotaId;

    /** portal_agent_ext.quota_count，惰性重置当期行时使用 */
    @JsonIgnore
    private Integer configQuotaCount;

    @JsonIgnore
    private String publishStatus;
}
