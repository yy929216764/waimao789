package org.ruoyi.portal.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/**
 * 门户个人中心聚合出参（契约 02 §4.4）
 */
@Data
public class PortalMeVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @JsonSerialize(using = ToStringSerializer.class)
    private Long userId;

    private String email;

    private String nickname;

    /** 头像 URL */
    private String avatar;

    private Integer points;

    private Integer totalEarned;

    private Integer totalUsed;

    /** 有效调用记录条数 */
    private Long invocationCount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date registerTime;

    /** 当前有效周期内的额度行（最多 10 条，按剩余降序） */
    private List<PortalQuotaVo> quotas = new ArrayList<>();

}
