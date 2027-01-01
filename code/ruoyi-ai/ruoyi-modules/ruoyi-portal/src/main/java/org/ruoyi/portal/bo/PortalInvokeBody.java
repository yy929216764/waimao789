package org.ruoyi.portal.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Map;

/**
 * 调用请求体（契约 02 §5.2）
 */
@Data
public class PortalInvokeBody implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** agent_info.id，前端以字符串传输，Jackson 自动转 Long */
    private Long agentId;

    /** 客户端生成的 UUID v4，幂等键 */
    private String requestNo;

    /** 表单字段值，key 为 portal_agent_field.field_key，多余 key 忽略 */
    private Map<String, Object> inputs;

    /** 仅 dev/test 生效的桩场景覆盖：slow / malicious-html / malicious-markdown / long */
    private String stubScenario;

    /** 取消与超时判定用的会话标识，非契约字段，便于日志关联 */
    private String clientRef;

}
