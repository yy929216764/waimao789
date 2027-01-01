package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 积分明细行（02 §4.6 LedgerRow）
 */
@Data
public class PortalLedgerVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long id;

    private String changeType;

    private String changeTypeLabel;

    /** 带符号：正数入账、负数出账 */
    private Integer points;

    private Integer balanceAfter;

    private String reason;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long invocationId;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    private String agentName;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;
}
