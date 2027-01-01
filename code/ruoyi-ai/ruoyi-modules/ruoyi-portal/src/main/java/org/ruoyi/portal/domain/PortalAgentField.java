package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户智能体输入字段实体 portal_agent_field
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_agent_field")
public class PortalAgentField extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long agentId;

    /** portal_agent_ext.id */
    private Long extId;

    private String fieldKey;

    private String fieldLabel;

    /** text / textarea / number / select */
    private String fieldType;

    /** 必填：0 否 1 是 */
    private String required;

    private String placeholder;

    private String defaultValue;

    /** select 选项 JSON；其余为空 */
    private String optionsJson;

    private Integer minValue;

    private Integer maxValue;

    private Integer sortOrder;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
