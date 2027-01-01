package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalCourse;
import org.ruoyi.portal.domain.PortalCourseOutline;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalCourseMapper;
import org.ruoyi.portal.mapper.PortalCourseOutlineMapper;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalCourseAdminServiceImplTest {

    private final PortalCourseMapper courseMapper = mock(PortalCourseMapper.class);
    private final PortalCourseOutlineMapper outlineMapper = mock(PortalCourseOutlineMapper.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalCourseAdminServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalCourseAdminServiceImpl(courseMapper, outlineMapper, queryMapper, cacheEvictor);
        when(queryMapper.selectOutlineCountByCourse()).thenReturn(List.of());
    }

    private PortalAdminBo.CourseSave valid() {
        PortalAdminBo.CourseSave bo = new PortalAdminBo.CourseSave();
        bo.setCourseName("跨境电商入门");
        bo.setLecturer("王讲师");
        bo.setLessonCount(6);
        bo.setDurationMinutes(120);
        return bo;
    }

    @Test
    void saveRequiresLecturerAndPositiveCounts() {
        PortalAdminBo.CourseSave noLecturer = valid();
        noLecturer.setLecturer(" ");
        assertEquals("讲师不能为空", assertThrows(ServiceException.class, () -> service.save(noLecturer)).getMessage());

        PortalAdminBo.CourseSave zeroLesson = valid();
        zeroLesson.setLessonCount(0);
        assertEquals("课时数需大于 0", assertThrows(ServiceException.class, () -> service.save(zeroLesson)).getMessage());

        PortalAdminBo.CourseSave zeroDuration = valid();
        zeroDuration.setDurationMinutes(null);
        assertEquals("课程时长需大于 0 分钟", assertThrows(ServiceException.class, () -> service.save(zeroDuration)).getMessage());
    }

    @Test
    void levelMustBeInDictionary() {
        when(queryMapper.selectDictValues("portal_course_level")).thenReturn(List.of("basic", "intermediate", "advanced"));
        PortalAdminBo.CourseSave bo = valid();
        bo.setLevel("master");
        assertEquals("课程层级取值不在允许范围", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());
    }

    @Test
    void outlineOverwriteUsesArrayOrderAsSortOrder() {
        PortalAdminBo.CourseSave bo = valid();
        PortalAdminBo.OutlineInput first = new PortalAdminBo.OutlineInput();
        first.setSectionTitle("选品");
        PortalAdminBo.OutlineInput second = new PortalAdminBo.OutlineInput();
        second.setSectionTitle("物流");
        bo.setOutline(List.of(first, second));
        when(courseMapper.insert(any(PortalCourse.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalCourse.class).setId(21L);
            return 1;
        });

        service.save(bo);

        verify(outlineMapper).delete(any());
        ArgumentCaptor<PortalCourseOutline> captor = ArgumentCaptor.forClass(PortalCourseOutline.class);
        verify(outlineMapper, times(2)).insert(captor.capture());
        assertEquals(1, captor.getAllValues().get(0).getSortOrder());
        assertEquals(2, captor.getAllValues().get(1).getSortOrder());
        assertEquals(21L, captor.getAllValues().get(1).getCourseId());
        verify(cacheEvictor).courseDetail(21L);
    }

    @Test
    void blankOutlineTitleRejected() {
        PortalAdminBo.CourseSave bo = valid();
        PortalAdminBo.OutlineInput blank = new PortalAdminBo.OutlineInput();
        blank.setSectionTitle(" ");
        bo.setOutline(List.of(blank));
        assertEquals("章节标题不能为空", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());
    }

    @Test
    void deleteRejectsOnShelfCourse() {
        PortalCourse onShelf = new PortalCourse();
        onShelf.setId(4L);
        onShelf.setStatus("0");
        when(courseMapper.selectByIds(List.of(4L))).thenReturn(List.of(onShelf));
        ServiceException error = assertThrows(ServiceException.class, () -> service.remove(List.of(4L)));
        assertEquals("已上架课程不可删除，请先下架", error.getMessage());
        verify(courseMapper, never()).deleteByIds(any());
    }

    @Test
    void detailReturnsOutlineOrderedBySortOrder() {
        PortalCourse course = new PortalCourse();
        course.setId(6L);
        course.setCourseName("课程");
        course.setIntro("简介");
        when(courseMapper.selectById(6L)).thenReturn(course);
        PortalCourseOutline outline = new PortalCourseOutline();
        outline.setCourseId(6L);
        outline.setSortOrder(1);
        outline.setSectionTitle("第一章");
        outline.setContent("要点");
        when(outlineMapper.selectList(any())).thenReturn(List.of(outline));

        PortalAdminVo.CourseDetail detail = service.detail(6L);
        assertEquals("简介", detail.getIntro());
        assertEquals(1, detail.getOutline().size());
        assertEquals("第一章", detail.getOutline().get(0).getSectionTitle());
    }
}
