package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户积分流水 portal_credit_record（01 §4.4，账本只增不改不删，无 update_* 列）
 */
@Data
@TableName("portal_credit_record")
public class PortalCreditRecord implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long userId;

    /** register_gift / daily_gift / invoke / refund / admin_adjust / quota_reset */
    private String changeType;

    /** 变动值：正数入账、负数出账 */
    private Integer points;

    private Integer balanceAfter;

    private Long agentId;

    /** 非调用类流水置 NULL（uk_biz 对 NULL 不去重，幂等由业务保证） */
    private Long invocationId;

    private String reason;

    private Long createDept;

    private Long createBy;

    private Date createTime;
}
