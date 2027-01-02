package org.ruoyi.portal.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.ruoyi.common.tenant.core.TenantEntity;

/**
 * 门户课程课时实体 portal_course_lesson（01 §11.2 / 03 §13.4）
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("portal_course_lesson")
public class PortalCourseLesson extends TenantEntity {

    @TableId(value = "id", type = IdType.AUTO)
    private Long id;

    private Long courseId;

    private String lessonTitle;

    /** 内容形态：0 文档 1 视频（字典 portal_lesson_type） */
    private String contentType;

    /** 文档正文 Markdown（content_type=0 时必填） */
    private String contentMd;

    /** 视频可访问地址（content_type=1 时必填；仅 OSS 上传 mp4/webm 的 https URL） */
    private String videoUrl;

    /** 视频文件 sys_oss.oss_id（可空，仅追溯引用） */
    private Long videoOssId;

    /** 课时封面图片 URL（可空，OSS 上传） */
    private String cover;

    /** 视频时长（秒，可空，>0） */
    private Integer durationSeconds;

    private Integer sortOrder;

    private String remark;

    @TableLogic(value = "0", delval = "2")
    private String delFlag;

}
