package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 门户调用记录 portal_invocation（01 §4.6）
 */
@Data
@TableName("portal_invocation")
public class PortalInvocation implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    /** 客户端幂等键（02 §1.1） */
    private String requestNo;

    private Long userId;

    private Long agentId;

    private String agentName;

    private Long sessionId;

    private Long messageId;

    private String inputJson;

    /** 0 Markdown 1 HTML */
    private String outputFormat;

    private String resultContent;

    /** 0 调用中 1 成功 2 失败 3 超时已退 */
    private String status;

    private String failReason;

    private Integer costPoints;

    private Integer costQuota;

    /** 0 否 1 是 */
    private String refundFlag;

    private Integer durationMs;

    private Integer totalTokens;

    private String clientIp;

    private String remark;

    private Long createDept;

    private Long createBy;

    private Date createTime;

    private Long updateBy;

    private Date updateTime;

    @TableLogic
    private String delFlag;
}
