package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalCourse;
import org.ruoyi.portal.domain.PortalCourseLesson;
import org.ruoyi.portal.mapper.PortalCourseLessonMapper;
import org.ruoyi.portal.mapper.PortalCourseMapper;
import org.ruoyi.portal.service.IPortalCourseLessonAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalRichMediaValidator;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 门户后台 · 课程课时实现（03-api-admin §13.4 / §13.7）
 * <p>
 * 写操作同事务回写 portal_course.lesson_count = COUNT(del_flag='0') 并失效课程/首页缓存；
 * 删除仅逻辑删除，不物理删除 OSS 对象与 sys_oss 行。
 */
@Service
@RequiredArgsConstructor
public class PortalCourseLessonAdminServiceImpl implements IPortalCourseLessonAdminService {

    private static final int NOT_FOUND = 601;

    private final PortalCourseLessonMapper lessonMapper;
    private final PortalCourseMapper courseMapper;
    private final PortalRichMediaValidator mediaValidator;
    private final PortalCacheEvictor cacheEvictor;

    @Override
    public List<PortalAdminVo.LessonAdminRow> list(Long courseId) {
        requireCourse(courseId);
        return lessonMapper.selectList(Wrappers.<PortalCourseLesson>lambdaQuery()
                .eq(PortalCourseLesson::getCourseId, courseId)
                .orderByAsc(PortalCourseLesson::getSortOrder, PortalCourseLesson::getId))
            .stream()
            .map(this::toRow)
            .toList();
    }

    @Override
    public PortalAdminVo.LessonAdminRow detail(Long courseId, Long id) {
        requireCourse(courseId);
        return toRow(requireLesson(courseId, id));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(Long courseId, PortalAdminBo.LessonSave bo) {
        PortalCourse course = requireCourse(courseId);
        String lessonTitle = validateTitle(bo.getLessonTitle());
        String contentType = StringUtils.trim(bo.getContentType());
        if (!PortalConstants.LESSON_TYPE_DOC.equals(contentType)
            && !PortalConstants.LESSON_TYPE_VIDEO.equals(contentType)) {
            throw new ServiceException(PortalConstants.MSG_LESSON_CONTENT_TYPE_INVALID);
        }
        String contentMd = null;
        String videoUrl = null;
        Long videoOssId = null;
        Integer durationSeconds = null;
        String cover = mediaValidator.requireLessonCover(bo.getCover());
        if (PortalConstants.LESSON_TYPE_DOC.equals(contentType)) {
            contentMd = mediaValidator.requireLessonDocContent(bo.getContentMd());
        } else {
            videoUrl = mediaValidator.requireLessonVideoUrl(bo.getVideoUrl());
            durationSeconds = bo.getDurationSeconds();
            if (durationSeconds != null && durationSeconds <= 0) {
                throw new ServiceException(PortalConstants.MSG_LESSON_DURATION_INVALID);
            }
            videoOssId = mediaValidator.requireOssId(bo.getVideoOssId());
        }

        PortalCourseLesson entity;
        if (bo.getId() == null) {
            entity = new PortalCourseLesson();
            entity.setCourseId(course.getId());
            Integer sortOrder = bo.getSortOrder();
            if (sortOrder == null) {
                Integer max = lessonMapper.selectMaxSortOrder(course.getId());
                sortOrder = max == null ? 1 : max + 1;
            }
            entity.setSortOrder(sortOrder);
        } else {
            entity = requireLesson(course.getId(), bo.getId());
            if (bo.getSortOrder() != null) {
                entity.setSortOrder(bo.getSortOrder());
            }
        }
        entity.setLessonTitle(lessonTitle);
        entity.setContentType(contentType);
        entity.setContentMd(contentMd);
        entity.setVideoUrl(videoUrl);
        entity.setVideoOssId(videoOssId);
        entity.setCover(cover);
        entity.setDurationSeconds(durationSeconds);
        if (entity.getId() == null) {
            lessonMapper.insert(entity);
        } else {
            lessonMapper.updateById(entity);
        }
        writebackLessonCount(course.getId());
        return entity.getId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void sort(Long courseId, PortalAdminBo.LessonSort bo) {
        PortalCourse course = requireCourse(courseId);
        List<Long> activeIds = lessonMapper.selectActiveIdsByCourseId(course.getId());
        List<Long> submitted = parseSortIds(bo == null ? null : bo.getLessonIds());
        Set<Long> activeSet = new HashSet<>(activeIds);
        Set<Long> submittedSet = new HashSet<>(submitted);
        if (submitted.size() != submittedSet.size() || !activeSet.equals(submittedSet)
            || submitted.size() != activeIds.size()) {
            throw new ServiceException(PortalConstants.MSG_LESSON_SORT_INVALID);
        }
        for (int index = 0; index < submitted.size(); index++) {
            PortalCourseLesson update = new PortalCourseLesson();
            update.setId(submitted.get(index));
            update.setSortOrder(index + 1);
            lessonMapper.updateById(update);
            // updateById 会跳过 null 字段，此处仅改 sort_order
        }
        writebackLessonCount(course.getId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long courseId, List<Long> ids) {
        PortalCourse course = requireCourse(courseId);
        if (ids != null && !ids.isEmpty()) {
            lessonMapper.delete(Wrappers.<PortalCourseLesson>lambdaQuery()
                .eq(PortalCourseLesson::getCourseId, course.getId())
                .in(PortalCourseLesson::getId, ids));
        }
        writebackLessonCount(course.getId());
    }

    private List<Long> parseSortIds(List<String> lessonIds) {
        List<Long> result = new ArrayList<>();
        if (lessonIds == null) {
            return result;
        }
        for (String raw : lessonIds) {
            String value = StringUtils.trim(raw);
            if (StringUtils.isBlank(value)) {
                throw new ServiceException(PortalConstants.MSG_LESSON_SORT_INVALID);
            }
            try {
                result.add(Long.valueOf(value));
            } catch (NumberFormatException e) {
                throw new ServiceException(PortalConstants.MSG_LESSON_SORT_INVALID);
            }
        }
        return result;
    }

    /** 课时写操作后同事务回写有效课时数并失效课程详情/列表/首页缓存 */
    private void writebackLessonCount(Long courseId) {
        int active = (int) lessonMapper.countActiveByCourseId(courseId);
        PortalCourse update = new PortalCourse();
        update.setId(courseId);
        update.setLessonCount(active);
        courseMapper.updateById(update);
        cacheEvictor.courseDetail(courseId);
    }

    private String validateTitle(String raw) {
        String title = StringUtils.trim(raw);
        if (StringUtils.isBlank(title)) {
            throw new ServiceException(PortalConstants.MSG_LESSON_TITLE_REQUIRED);
        }
        if (title.length() > 200) {
            throw new ServiceException(PortalConstants.MSG_LESSON_TITLE_TOO_LONG);
        }
        return title;
    }

    private PortalCourse requireCourse(Long courseId) {
        PortalCourse course = courseId == null ? null : courseMapper.selectById(courseId);
        if (course == null) {
            throw new ServiceException(PortalConstants.MSG_COURSE_NOT_FOUND, NOT_FOUND);
        }
        return course;
    }

    private PortalCourseLesson requireLesson(Long courseId, Long id) {
        PortalCourseLesson lesson = id == null ? null : lessonMapper.selectOne(
            Wrappers.<PortalCourseLesson>lambdaQuery()
                .eq(PortalCourseLesson::getId, id)
                .eq(PortalCourseLesson::getCourseId, courseId));
        if (lesson == null) {
            throw new ServiceException(PortalConstants.MSG_LESSON_NOT_FOUND, NOT_FOUND);
        }
        return lesson;
    }

    private PortalAdminVo.LessonAdminRow toRow(PortalCourseLesson item) {
        PortalAdminVo.LessonAdminRow row = new PortalAdminVo.LessonAdminRow();
        row.setId(String.valueOf(item.getId()));
        row.setCourseId(item.getCourseId() == null ? null : String.valueOf(item.getCourseId()));
        row.setLessonTitle(item.getLessonTitle());
        row.setContentType(item.getContentType());
        row.setContentMd(item.getContentMd());
        row.setVideoUrl(item.getVideoUrl());
        row.setVideoOssId(item.getVideoOssId() == null ? null : String.valueOf(item.getVideoOssId()));
        row.setCover(item.getCover());
        row.setDurationSeconds(item.getDurationSeconds());
        row.setSortOrder(item.getSortOrder());
        row.setCreateTime(PortalAdminSupport.formatTime(item.getCreateTime()));
        row.setUpdateTime(PortalAdminSupport.formatTime(item.getUpdateTime()));
        return row;
    }
}
