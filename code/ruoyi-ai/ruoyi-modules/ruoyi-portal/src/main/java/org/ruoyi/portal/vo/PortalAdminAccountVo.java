package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 后台积分账户行（03 §6.3 account/list）
 */
@Data
public class PortalAdminAccountVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    private String email;

    private String nickname;

    private Integer points;

    private Integer totalEarned;

    private Integer totalUsed;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date lastChangeTime;

    private Integer version;
}
