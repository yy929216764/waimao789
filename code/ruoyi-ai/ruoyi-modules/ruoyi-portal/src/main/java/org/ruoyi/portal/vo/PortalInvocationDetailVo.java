package org.ruoyi.portal.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.util.Map;

/**
 * 调用结果详情（契约 02 §5.5 InvocationDetail = InvocationRow + 结果正文）
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class PortalInvocationDetailVo extends PortalInvocationVo {

    @Serial
    private static final long serialVersionUID = 1L;

    private String requestNo;

    /** portal_invocation.input_json 反序列化结果 */
    private Map<String, Object> inputValues;

    /** 成功时为全文，其余状态为 null */
    private String resultContent;

    private Integer totalTokens;

    private Long sessionId;

    private Long messageId;

    /** 正文超 portal.invoke.maxResultLength 被截断时为 true（02 §5.5 入库截断口径的可观测标记） */
    private Boolean contentOmitted;

}
