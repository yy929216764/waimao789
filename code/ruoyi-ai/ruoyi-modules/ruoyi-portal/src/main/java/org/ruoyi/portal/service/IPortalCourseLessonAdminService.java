package org.ruoyi.portal.service;

import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台 · 课程课时（03-api-admin §13.4）
 */
public interface IPortalCourseLessonAdminService {

    List<PortalAdminVo.LessonAdminRow> list(Long courseId);

    PortalAdminVo.LessonAdminRow detail(Long courseId, Long id);

    Long save(Long courseId, PortalAdminBo.LessonSave bo);

    void sort(Long courseId, PortalAdminBo.LessonSort bo);

    void remove(Long courseId, List<Long> ids);
}
