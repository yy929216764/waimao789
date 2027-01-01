package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 调用记录行（02 §4.7 InvocationRow）
 */
@Data
public class PortalInvocationVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long id;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    private String agentName;

    private String agentSlug;

    /** 0 Markdown 1 HTML */
    private String outputFormat;

    /** 0 调用中 1 成功 2 失败 3 超时已退 */
    private String status;

    private String statusLabel;

    private Integer costPoints;

    private Integer costQuota;

    private Boolean refundFlag;

    private Integer durationMs;

    private String failReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date finishTime;

    /** 映射用，不对外输出 */
    @JsonIgnore
    private String refundFlagCode;
}
