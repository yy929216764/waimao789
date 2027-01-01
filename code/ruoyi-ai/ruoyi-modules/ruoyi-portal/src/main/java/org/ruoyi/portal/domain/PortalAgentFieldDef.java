package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 调用入参字段定义（portal_agent_field，02 §5.2 ③ 校验依据）
 */
@Data
public class PortalAgentFieldDef implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String fieldKey;

    private String fieldLabel;

    /** text / textarea / number / select */
    private String fieldType;

    /** 0 否 1 是 */
    private String required;

    /** select 选项 JSON 数组字符串 */
    private String optionsJson;

    /** number 取值下限或文本长度下限 */
    private Integer minValue;

    /** number 取值上限或文本长度上限 */
    private Integer maxValue;

    private Integer sortOrder;
}
