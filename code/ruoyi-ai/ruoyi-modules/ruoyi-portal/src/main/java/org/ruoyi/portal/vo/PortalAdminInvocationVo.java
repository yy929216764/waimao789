package org.ruoyi.portal.vo;

import cn.idev.excel.annotation.ExcelProperty;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 后台调用记录行（03 §6.4 list）
 */
@Data
public class PortalAdminInvocationVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long id;

    @ExcelProperty("调用编号")
    private String requestNo;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    private String userNickname;

    @ExcelProperty("用户邮箱")
    private String userEmail;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    @ExcelProperty("智能体")
    private String agentName;

    private String outputFormat;

    private String status;

    @ExcelProperty("状态")
    private String statusLabel;

    @ExcelProperty("消耗积分")
    private Integer costPoints;

    @ExcelProperty("抵扣额度")
    private Integer costQuota;

    private Boolean refundFlag;

    @ExcelProperty("耗时(ms)")
    private Integer durationMs;

    @ExcelProperty("失败原因")
    private String failReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @ExcelProperty("调用时间")
    private Date createTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date finishTime;
}
