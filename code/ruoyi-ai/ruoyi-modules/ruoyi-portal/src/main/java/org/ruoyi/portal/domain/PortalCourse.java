package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户公开课程实体 portal_course
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_course")
public class PortalCourse extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private String courseName;

    private String subTitle;

    private String lecturer;

    private String orgName;

    /** 入门 / 进阶 / 实战，字典 portal_course_level */
    private String level;

    private Integer lessonCount;

    private Integer durationMinutes;

    private String cover;

    private String intro;

    /** 逗号分隔标签 */
    private String tags;

    private Integer sortOrder;

    /** 状态：0 上架 1 下架 */
    private String status;

    /** 报名预留：一期恒为 0 */
    private String enrollFlag;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
