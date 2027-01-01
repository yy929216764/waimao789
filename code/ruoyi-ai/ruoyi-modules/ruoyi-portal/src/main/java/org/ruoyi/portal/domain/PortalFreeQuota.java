package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户免费额度 portal_free_quota（01 §4.5）
 */
@Data
@TableName("portal_free_quota")
public class PortalFreeQuota implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long userId;

    private Long agentId;

    /** 快照自 portal_agent_ext.quota_type：0 每日 1 总量 2 不限 */
    private String quotaType;

    /** yyyyMMdd（每日）或 ALL（总量） */
    private String period;

    private Integer totalCount;

    private Integer usedCount;

    private Integer refundCount;

    private String remark;

    private Long createDept;

    private Long createBy;

    private Date createTime;

    private Long updateBy;

    private Date updateTime;
}
