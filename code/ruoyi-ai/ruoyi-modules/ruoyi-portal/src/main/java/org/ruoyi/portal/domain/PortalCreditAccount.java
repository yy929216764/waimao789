package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户积分账户 portal_credit_account（01 §4.3）
 */
@Data
@TableName("portal_credit_account")
public class PortalCreditAccount implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 主键 = sys_user.user_id */
    @TableId(value = "user_id", type = IdType.INPUT)
    private Long userId;

    private Integer points;

    private Integer totalEarned;

    private Integer totalUsed;

    /** 乐观锁版本号 */
    private Integer version;

    private Date lastChangeTime;

    private String remark;

    private Long createDept;

    private Long createBy;

    private Date createTime;

    private Long updateBy;

    private Date updateTime;
}
