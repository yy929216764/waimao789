package org.ruoyi.portal.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.util.List;
import java.util.Map;

/**
 * 后台调用记录详情（03 §6.4 /{id} = 列表行 + 正文与关联流水）
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class PortalAdminInvocationDetailVo extends PortalAdminInvocationVo {

    @Serial
    private static final long serialVersionUID = 1L;

    private Map<String, Object> inputValues;

    /** 超 20000 字符截断返回，DB 存全量 */
    private String resultContent;

    private Boolean contentOmitted;

    private Integer totalTokens;

    private Long sessionId;

    private Long messageId;

    private String clientIp;

    /** 该调用关联的扣费/退回流水 */
    private List<PortalAdminRecordVo> records;
}
