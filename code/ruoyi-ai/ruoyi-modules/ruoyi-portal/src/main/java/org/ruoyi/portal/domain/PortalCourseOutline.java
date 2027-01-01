package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户课程大纲实体 portal_course_outline
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_course_outline")
public class PortalCourseOutline extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long courseId;

    private String sectionTitle;

    private String content;

    private Integer sortOrder;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
