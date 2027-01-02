package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalCourse;
import org.ruoyi.portal.domain.PortalCourseLesson;
import org.ruoyi.portal.domain.PortalCourseOutline;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalCourseLessonMapper;
import org.ruoyi.portal.mapper.PortalCourseMapper;
import org.ruoyi.portal.mapper.PortalCourseOutlineMapper;
import org.ruoyi.portal.service.IPortalCourseAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalRichMediaValidator;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 门户后台 · 公开课程实现（03-api-admin §4.4 + §7 课程删除守卫）
 */
@Service
@RequiredArgsConstructor
public class PortalCourseAdminServiceImpl implements IPortalCourseAdminService {

    private static final String DICT_LEVEL = "portal_course_level";

    private final PortalCourseMapper courseMapper;
    private final PortalCourseOutlineMapper outlineMapper;
    private final PortalCourseLessonMapper lessonMapper;
    private final PortalAdminQueryMapper queryMapper;
    private final PortalRichMediaValidator mediaValidator;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    public TableDataInfo<PortalAdminVo.CourseRow> list(String courseName, String level, String status, PageQuery pageQuery) {
        Page<PortalCourse> page = courseMapper.selectPage(pageQuery.build(), Wrappers.<PortalCourse>lambdaQuery()
            .like(StringUtils.isNotBlank(courseName), PortalCourse::getCourseName, courseName)
            .eq(StringUtils.isNotBlank(level), PortalCourse::getLevel, level)
            .eq(StringUtils.isNotBlank(status), PortalCourse::getStatus, status)
            .orderByAsc(PortalCourse::getSortOrder, PortalCourse::getId));
        Map<Long, Integer> counts = PortalAdminSupport.countMap(queryMapper.selectOutlineCountByCourse());
        // DEF-RO-COURSE-01：lessonCount 一律取真实有效课时行数，不采信 portal_course.lesson_count 冗余列
        Map<Long, Integer> lessonCounts = PortalAdminSupport.countMap(queryMapper.selectActiveLessonCountByCourse());
        List<PortalAdminVo.CourseRow> rows = page.getRecords().stream()
            .map(item -> toRow(item, counts, PortalAdminSupport.countOf(lessonCounts, item.getId())))
            .toList();
        TableDataInfo<PortalAdminVo.CourseRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.CourseDetail detail(Long id) {
        PortalCourse entity = requireCourse(id);
        PortalAdminVo.CourseDetail detail = new PortalAdminVo.CourseDetail();
        copyTo(entity, detail, PortalAdminSupport.countMap(queryMapper.selectOutlineCountByCourse()),
            (int) lessonMapper.countActiveByCourseId(entity.getId()));
        detail.setIntro(entity.getIntro());
        detail.setOutline(outlineMapper.selectList(Wrappers.<PortalCourseOutline>lambdaQuery()
                .eq(PortalCourseOutline::getCourseId, entity.getId())
                .orderByAsc(PortalCourseOutline::getSortOrder, PortalCourseOutline::getId))
            .stream()
            .map(item -> {
                PortalPublicVo.OutlineRow row = new PortalPublicVo.OutlineRow();
                row.setSortOrder(PortalAdminSupport.defaultInt(item.getSortOrder(), 0));
                row.setSectionTitle(item.getSectionTitle());
                row.setContent(item.getContent());
                return row;
            })
            .toList());
        return detail;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(PortalAdminBo.CourseSave bo) {
        if (StringUtils.isBlank(bo.getLecturer())) {
            throw new ServiceException("讲师不能为空");
        }
        if (PortalAdminSupport.defaultInt(bo.getDurationMinutes(), 0) < 1) {
            throw new ServiceException("课程时长需大于 0 分钟");
        }
        String level = PortalAdminSupport.trimToNull(bo.getLevel());
        requireDictValue(level);
        PortalCourse entity = bo.getId() == null ? new PortalCourse() : requireCourse(bo.getId());
        // §13.4：已有课时行（含逻辑删除）时忽略入参 lessonCount，以有效课时数回写；从未有课时时沿用入参校验与落库
        boolean hasLessons = entity.getId() != null && lessonMapper.countAllByCourseId(entity.getId()) > 0;
        int lessonCount;
        if (hasLessons) {
            lessonCount = (int) lessonMapper.countActiveByCourseId(entity.getId());
        } else {
            if (PortalAdminSupport.defaultInt(bo.getLessonCount(), 0) < 1) {
                throw new ServiceException("课时数需大于 0");
            }
            lessonCount = bo.getLessonCount();
        }
        // §13.4：封面非空须为 OSS 图片 URL；旧值兼容例外（与库中现值一致且为存量非 https 图标标识）
        String cover = mediaValidator.requireCourseCover(bo.getCover(), entity.getId() == null ? null : entity.getCover());
        entity.setCourseName(StringUtils.trim(bo.getCourseName()));
        entity.setSubTitle(PortalAdminSupport.trimToNull(bo.getSubTitle()));
        entity.setLecturer(StringUtils.trim(bo.getLecturer()));
        entity.setOrgName(PortalAdminSupport.trimToNull(bo.getOrgName()));
        entity.setCover(cover);
        entity.setLevel(level);
        entity.setLessonCount(lessonCount);
        entity.setDurationMinutes(bo.getDurationMinutes());
        entity.setTags(PortalAdminSupport.joinTags(bo.getTags()));
        entity.setIntro(bo.getIntro());
        entity.setSortOrder(PortalAdminSupport.defaultInt(bo.getSortOrder(), 0));
        entity.setStatus(PortalAdminSupport.optionalIn(bo.getStatus(), "0", "0", "1"));
        entity.setEnrollFlag("0");
        entity.setRemark(PortalAdminSupport.trimToNull(bo.getRemark()));
        if (entity.getId() == null) {
            courseMapper.insert(entity);
        } else {
            courseMapper.updateById(entity);
        }
        saveOutline(entity.getId(), bo.getOutline());
        cacheEvictor.courseDetail(entity.getId());
        return entity.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStatus(PortalAdminBo.ChangeStatus bo) {
        PortalCourse entity = requireCourse(bo.getId());
        PortalCourse update = new PortalCourse();
        update.setId(entity.getId());
        update.setStatus(PortalAdminSupport.requireIn(bo.getStatus(), "状态", "0", "1"));
        courseMapper.updateById(update);
        cacheEvictor.courseDetail(entity.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(List<Long> ids) {
        for (PortalCourse course : courseMapper.selectByIds(ids)) {
            if ("0".equals(course.getStatus())) {
                throw new ServiceException("已上架课程不可删除，请先下架");
            }
        }
        courseMapper.deleteByIds(ids);
        // 大纲随课程逻辑删除（同事务，整体覆盖口径一致）
        outlineMapper.delete(Wrappers.<PortalCourseOutline>lambdaQuery().in(PortalCourseOutline::getCourseId, ids));
        // §13.4/§13.7：课程删除同事务逻辑删除其下全部课时（不物理删除 OSS 对象与 sys_oss 行）
        lessonMapper.delete(Wrappers.<PortalCourseLesson>lambdaQuery().in(PortalCourseLesson::getCourseId, ids));
        cacheEvictor.course();
    }

    /** 大纲整体覆盖：先逻辑删后插，数组顺序即 sort_order */
    private void saveOutline(Long courseId, List<PortalAdminBo.OutlineInput> outline) {
        outlineMapper.delete(Wrappers.<PortalCourseOutline>lambdaQuery().eq(PortalCourseOutline::getCourseId, courseId));
        if (outline == null || outline.isEmpty()) {
            return;
        }
        List<PortalCourseOutline> rows = new ArrayList<>(outline.size());
        for (int index = 0; index < outline.size(); index++) {
            PortalAdminBo.OutlineInput input = outline.get(index);
            if (input == null || StringUtils.isBlank(input.getSectionTitle())) {
                throw new ServiceException("章节标题不能为空");
            }
            PortalCourseOutline row = new PortalCourseOutline();
            row.setCourseId(courseId);
            row.setSectionTitle(StringUtils.trim(input.getSectionTitle()));
            row.setContent(PortalAdminSupport.trimToNull(input.getContent()));
            row.setSortOrder(index + 1);
            rows.add(row);
        }
        for (PortalCourseOutline row : rows) {
            outlineMapper.insert(row);
        }
    }

    private void requireDictValue(String level) {
        if (level == null) {
            return;
        }
        Set<String> values = new HashSet<>(queryMapper.selectDictValues(DICT_LEVEL));
        if (!values.contains(level)) {
            throw new ServiceException("课程层级取值不在允许范围");
        }
    }

    private PortalCourse requireCourse(Long id) {
        PortalCourse entity = id == null ? null : courseMapper.selectById(id);
        if (entity == null) {
            throw new ServiceException("课程不存在或已删除");
        }
        return entity;
    }

    private PortalAdminVo.CourseRow toRow(PortalCourse entity, Map<Long, Integer> counts, int lessonCount) {
        PortalAdminVo.CourseRow row = new PortalAdminVo.CourseRow();
        copyTo(entity, row, counts, lessonCount);
        return row;
    }

    private void copyTo(PortalCourse entity, PortalAdminVo.CourseRow row, Map<Long, Integer> counts, int lessonCount) {
        row.setId(String.valueOf(entity.getId()));
        row.setCourseName(entity.getCourseName());
        row.setSubTitle(entity.getSubTitle());
        row.setLecturer(entity.getLecturer());
        row.setOrgName(entity.getOrgName());
        row.setCover(entity.getCover());
        row.setLevel(entity.getLevel());
        row.setLessonCount(lessonCount);
        row.setDurationMinutes(PortalAdminSupport.defaultInt(entity.getDurationMinutes(), 0));
        row.setTags(PortalAdminSupport.splitTags(entity.getTags()));
        row.setStatus(entity.getStatus());
        row.setSortOrder(PortalAdminSupport.defaultInt(entity.getSortOrder(), 0));
        row.setOutlineCount(PortalAdminSupport.countOf(counts, entity.getId()));
        row.setCreateTime(PortalAdminSupport.formatTime(entity.getCreateTime()));
        row.setUpdateTime(PortalAdminSupport.formatTime(entity.getUpdateTime()));
    }
}
