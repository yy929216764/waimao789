package org.ruoyi.portal.controller.admin;

import cn.dev33.satoken.annotation.SaCheckPermission;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.idempotent.annotation.RepeatSubmit;
import org.ruoyi.common.log.annotation.Log;
import org.ruoyi.common.log.enums.BusinessType;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.common.web.core.BaseController;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.service.IPortalCourseAdminService;
import org.ruoyi.portal.service.IPortalCourseLessonAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 门户后台 · 公开课程（03-api-admin §4.4，大纲整体覆盖）+ 课时管理（§13.4）
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/portal/admin/course")
public class PortalCourseAdminController extends BaseController {

    private final IPortalCourseAdminService courseService;
    private final IPortalCourseLessonAdminService lessonService;

    @SaCheckPermission("portal:course:list")
    @GetMapping("/list")
    public TableDataInfo<PortalAdminVo.CourseRow> list(@RequestParam(required = false) String courseName,
                                                      @RequestParam(required = false) String level,
                                                      @RequestParam(required = false) String status,
                                                      PageQuery pageQuery) {
        return courseService.list(courseName, level, status, pageQuery);
    }

    @SaCheckPermission("portal:course:query")
    @GetMapping("/{id}")
    public R<PortalAdminVo.CourseDetail> getInfo(@PathVariable Long id) {
        return R.ok(courseService.detail(id));
    }

    @SaCheckPermission("portal:course:add")
    @Log(title = "门户课程", businessType = BusinessType.INSERT)
    @RepeatSubmit()
    @PostMapping
    public R<Void> add(@Validated @RequestBody PortalAdminBo.CourseSave bo) {
        courseService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "门户课程", businessType = BusinessType.UPDATE)
    @RepeatSubmit()
    @PutMapping
    public R<Void> edit(@Validated @RequestBody PortalAdminBo.CourseSave bo) {
        courseService.save(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "门户课程状态", businessType = BusinessType.UPDATE)
    @PutMapping("/changeStatus")
    public R<Void> changeStatus(@Validated @RequestBody PortalAdminBo.ChangeStatus bo) {
        courseService.changeStatus(bo);
        return R.ok();
    }

    @SaCheckPermission("portal:course:remove")
    @Log(title = "门户课程", businessType = BusinessType.DELETE)
    @DeleteMapping("/{ids}")
    public R<Void> remove(@PathVariable String ids) {
        courseService.remove(PortalAdminSupport.parseIds(ids));
        return R.ok();
    }

    // ---------------------------------------------------------------- §13.4 课时

    @SaCheckPermission("portal:course:query")
    @GetMapping("/{courseId}/lesson/list")
    public R<List<PortalAdminVo.LessonAdminRow>> lessonList(@PathVariable Long courseId) {
        return R.ok(lessonService.list(courseId));
    }

    @SaCheckPermission("portal:course:query")
    @GetMapping("/{courseId}/lesson/{id}")
    public R<PortalAdminVo.LessonAdminRow> lessonInfo(@PathVariable Long courseId, @PathVariable Long id) {
        return R.ok(lessonService.detail(courseId, id));
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "课程课时", businessType = BusinessType.INSERT)
    @PostMapping("/{courseId}/lesson")
    public R<Long> lessonAdd(@PathVariable Long courseId, @RequestBody PortalAdminBo.LessonSave bo) {
        return R.ok(lessonService.save(courseId, bo));
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "课程课时", businessType = BusinessType.UPDATE)
    @PutMapping("/{courseId}/lesson")
    public R<Void> lessonEdit(@PathVariable Long courseId, @RequestBody PortalAdminBo.LessonSave bo) {
        lessonService.save(courseId, bo);
        return R.ok();
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "课程课时", businessType = BusinessType.UPDATE)
    @PutMapping("/{courseId}/lesson/sort")
    public R<Void> lessonSort(@PathVariable Long courseId, @RequestBody PortalAdminBo.LessonSort bo) {
        lessonService.sort(courseId, bo);
        return R.ok();
    }

    @SaCheckPermission("portal:course:edit")
    @Log(title = "课程课时", businessType = BusinessType.DELETE)
    @DeleteMapping("/{courseId}/lesson/{ids}")
    public R<Void> lessonRemove(@PathVariable Long courseId, @PathVariable String ids) {
        lessonService.remove(courseId, PortalAdminSupport.parseIds(ids));
        return R.ok();
    }
}
