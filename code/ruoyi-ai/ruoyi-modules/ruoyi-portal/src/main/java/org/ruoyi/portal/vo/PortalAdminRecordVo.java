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
 * 后台积分流水行（03 §6.3 record/list = LedgerRow + operatorName）
 */
@Data
public class PortalAdminRecordVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long id;

    private String changeType;

    private String changeTypeLabel;

    @ExcelProperty("变动积分")
    private Integer points;

    @ExcelProperty("变动后余额")
    private Integer balanceAfter;

    @ExcelProperty("原因")
    private String reason;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    private String email;

    private String nickname;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long invocationId;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long agentId;

    private String agentName;

    /** 仅 admin_adjust 有值（create_by 解析后台账号昵称） */
    @ExcelProperty("操作人")
    private String operatorName;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @ExcelProperty("时间")
    private Date createTime;
}
