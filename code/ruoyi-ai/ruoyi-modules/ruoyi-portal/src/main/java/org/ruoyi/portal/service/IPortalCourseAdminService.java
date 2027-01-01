package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

/**
 * 门户后台 · 公开课程（03-api-admin §4.4，大纲整体覆盖保存）
 */
public interface IPortalCourseAdminService {

    TableDataInfo<PortalAdminVo.CourseRow> list(String courseName, String level, String status, PageQuery pageQuery);

    PortalAdminVo.CourseDetail detail(Long id);

    Long save(PortalAdminBo.CourseSave bo);

    void changeStatus(PortalAdminBo.ChangeStatus bo);

    void remove(List<Long> ids);
}
