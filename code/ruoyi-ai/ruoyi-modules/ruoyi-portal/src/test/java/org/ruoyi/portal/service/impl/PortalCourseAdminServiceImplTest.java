package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.mybatis.core.page.PageQuery;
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
    private final org.ruoyi.portal.mapper.PortalCourseLessonMapper lessonMapper =
        mock(org.ruoyi.portal.mapper.PortalCourseLessonMapper.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private final org.ruoyi.portal.service.support.PortalRichMediaValidator mediaValidator =
        mock(org.ruoyi.portal.service.support.PortalRichMediaValidator.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalCourseAdminServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalCourseAdminServiceImpl(courseMapper, outlineMapper, lessonMapper,
            queryMapper, mediaValidator, cacheEvictor);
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

    // ---------------- R-01-03 RO-01 增量 ----------------

    @Test
    void saveDelegatesCoverToValidatorAndPersistsReturnedValue() {
        PortalAdminBo.CourseSave bo = valid();
        bo.setCover("/icon/legacy.png");
        when(mediaValidator.requireCourseCover("/icon/legacy.png", null)).thenReturn("/icon/legacy.png");
        when(courseMapper.insert(any(PortalCourse.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalCourse.class).setId(30L);
            return 1;
        });

        service.save(bo);

        verify(mediaValidator).requireCourseCover("/icon/legacy.png", null);
        ArgumentCaptor<PortalCourse> captor = ArgumentCaptor.forClass(PortalCourse.class);
        verify(courseMapper).insert(captor.capture());
        assertEquals("/icon/legacy.png", captor.getValue().getCover());
    }

    @Test
    void saveUpdatePassesStoredCoverForLegacyException() {
        PortalCourse stored = new PortalCourse();
        stored.setId(31L);
        stored.setCover("/icon/legacy.png");
        stored.setStatus("1");
        when(courseMapper.selectById(31L)).thenReturn(stored);
        PortalAdminBo.CourseSave bo = valid();
        bo.setId(31L);
        bo.setCover("/icon/legacy.png");
        when(mediaValidator.requireCourseCover("/icon/legacy.png", "/icon/legacy.png"))
            .thenReturn("/icon/legacy.png");

        service.save(bo);

        verify(mediaValidator).requireCourseCover("/icon/legacy.png", "/icon/legacy.png");
        verify(courseMapper).updateById(any(PortalCourse.class));
    }

    @Test
    void saveWithExistingLessonsIgnoresSubmittedLessonCountAndUsesActiveCount() {
        PortalCourse stored = new PortalCourse();
        stored.setId(32L);
        stored.setStatus("1");
        when(courseMapper.selectById(32L)).thenReturn(stored);
        when(lessonMapper.countAllByCourseId(32L)).thenReturn(5L);
        when(lessonMapper.countActiveByCourseId(32L)).thenReturn(2L);
        when(mediaValidator.requireCourseCover(null, null)).thenReturn(null);

        PortalAdminBo.CourseSave bo = valid();
        bo.setId(32L);
        bo.setLessonCount(99);
        service.save(bo);

        ArgumentCaptor<PortalCourse> captor = ArgumentCaptor.forClass(PortalCourse.class);
        verify(courseMapper).updateById(captor.capture());
        assertEquals(Integer.valueOf(2), captor.getValue().getLessonCount());

        // 已有课时行时（含逻辑删除行）不再校验入参 lessonCount
        bo.setLessonCount(0);
        service.save(bo);
        verify(courseMapper, times(2)).updateById(any(PortalCourse.class));
    }

    @Test
    void saveWithoutAnyLessonRowsStillRequiresPositiveLessonCount() {
        PortalCourse stored = new PortalCourse();
        stored.setId(33L);
        stored.setStatus("1");
        when(courseMapper.selectById(33L)).thenReturn(stored);
        when(lessonMapper.countAllByCourseId(33L)).thenReturn(0L);
        when(mediaValidator.requireCourseCover(null, null)).thenReturn(null);

        PortalAdminBo.CourseSave bo = valid();
        bo.setId(33L);
        bo.setLessonCount(0);
        assertEquals("课时数需大于 0",
            assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());
        verify(courseMapper, never()).updateById(any(PortalCourse.class));
    }

    @Test
    void removeCascadesLogicalDeleteToLessonsWithoutTouchingOss() {
        PortalCourse offShelf = new PortalCourse();
        offShelf.setId(8L);
        offShelf.setStatus("1");
        when(courseMapper.selectByIds(List.of(8L))).thenReturn(List.of(offShelf));

        service.remove(List.of(8L));

        verify(courseMapper).deleteByIds(List.of(8L));
        verify(outlineMapper).delete(any());
        verify(lessonMapper).delete(any());
        verify(cacheEvictor).course();
    }

    // ---------------- R-QA2 DEF-RO-COURSE-01 lessonCount 一致性守卫（03 §4.4 / 02 §9.2） ----------------

    private PortalAdminVo.CountItem countItem(Long id, int total) {
        PortalAdminVo.CountItem item = new PortalAdminVo.CountItem();
        item.setId(id);
        item.setTotal(total);
        return item;
    }

    private PortalCourse course(Long id, int columnLessonCount) {
        PortalCourse course = new PortalCourse();
        course.setId(id);
        course.setCourseName("课程" + id);
        course.setLessonCount(columnLessonCount);
        course.setStatus("1");
        return course;
    }

    @Test
    void listDerivesLessonCountFromActiveLessonRowsNotColumnValue() {
        when(courseMapper.selectPage(any(), any())).thenAnswer(invocation -> {
            Page<PortalCourse> page = invocation.getArgument(0);
            page.setRecords(List.of(course(3L, 5), course(1L, 9)));
            page.setTotal(2);
            return page;
        });
        when(queryMapper.selectActiveLessonCountByCourse()).thenReturn(List.of(countItem(1L, 3)));

        var result = service.list(null, null, null, new PageQuery(10, 1));

        assertEquals(2, result.getRows().size());
        assertEquals(0, result.getRows().get(0).getLessonCount(), "列值 5 但无有效课时行 → 出参必须 0");
        assertEquals(3, result.getRows().get(1).getLessonCount(), "列值 9 但有效课时 3 行 → 出参按真实行数");
    }

    @Test
    void detailDerivesLessonCountFromActiveLessonRows() {
        when(courseMapper.selectById(6L)).thenReturn(course(6L, 4));
        when(outlineMapper.selectList(any())).thenReturn(List.of());
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(0L);

        assertEquals(0, service.detail(6L).getLessonCount(), "课时删至 0 → 后台详情同显 0");

        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(2L);
        assertEquals(2, service.detail(6L).getLessonCount());
    }
}
