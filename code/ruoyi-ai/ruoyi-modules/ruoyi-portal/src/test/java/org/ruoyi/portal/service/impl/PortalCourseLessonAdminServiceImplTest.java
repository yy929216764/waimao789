package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.PortalTableInfo;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalCourse;
import org.ruoyi.portal.domain.PortalCourseLesson;
import org.ruoyi.portal.mapper.PortalCourseLessonMapper;
import org.ruoyi.portal.mapper.PortalCourseMapper;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.service.support.PortalRichMediaValidator;
import org.ruoyi.portal.vo.PortalAdminVo;

import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 后台课时 CRUD / 排序 / 删除与 lesson_count 回写单测（03-api-admin §13.4）
 */
@Tag("dev")
class PortalCourseLessonAdminServiceImplTest {

    private final PortalCourseLessonMapper lessonMapper = mock(PortalCourseLessonMapper.class);
    private final PortalCourseMapper courseMapper = mock(PortalCourseMapper.class);
    private final PortalRichMediaValidator mediaValidator = mock(PortalRichMediaValidator.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalCourseLessonAdminServiceImpl service;

    @BeforeAll
    static void initTables() {
        PortalTableInfo.init(PortalCourseLesson.class);
    }

    @BeforeEach
    void setUp() {
        service = new PortalCourseLessonAdminServiceImpl(lessonMapper, courseMapper, mediaValidator, cacheEvictor);
        PortalCourse course = new PortalCourse();
        course.setId(6L);
        course.setCourseName("课程");
        when(courseMapper.selectById(6L)).thenReturn(course);
    }

    private PortalAdminBo.LessonSave doc() {
        PortalAdminBo.LessonSave bo = new PortalAdminBo.LessonSave();
        bo.setLessonTitle("  第一章 选品  ");
        bo.setContentType("0");
        bo.setContentMd("<p>正文</p>");
        return bo;
    }

    private PortalAdminBo.LessonSave video() {
        PortalAdminBo.LessonSave bo = new PortalAdminBo.LessonSave();
        bo.setLessonTitle("视频课");
        bo.setContentType("1");
        bo.setVideoUrl("https://oss.example.com/portal/v.mp4");
        bo.setVideoOssId("5002");
        bo.setDurationSeconds(120);
        return bo;
    }

    private PortalCourseLesson existingLesson(Long id) {
        PortalCourseLesson lesson = new PortalCourseLesson();
        lesson.setId(id);
        lesson.setCourseId(6L);
        lesson.setLessonTitle("旧标题");
        lesson.setContentType("0");
        lesson.setContentMd("旧正文");
        lesson.setSortOrder(3);
        lesson.setCreateTime(new Date(1_700_000_000_000L));
        return lesson;
    }

    // ---------------- save ----------------

    @Test
    void saveDocInsertDefaultsSortOrderAndWritesBackCount() {
        when(mediaValidator.requireLessonCover(null)).thenReturn(null);
        when(mediaValidator.requireLessonDocContent("<p>正文</p>")).thenReturn("<p>正文</p>");
        when(lessonMapper.selectMaxSortOrder(6L)).thenReturn(null);
        when(lessonMapper.insert(any(PortalCourseLesson.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalCourseLesson.class).setId(101L);
            return 1;
        });
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(3L);

        Long id = service.save(6L, doc());

        assertEquals(Long.valueOf(101L), id);
        ArgumentCaptor<PortalCourseLesson> captor = ArgumentCaptor.forClass(PortalCourseLesson.class);
        verify(lessonMapper).insert(captor.capture());
        PortalCourseLesson saved = captor.getValue();
        assertEquals(6L, saved.getCourseId());
        assertEquals("第一章 选品", saved.getLessonTitle());
        assertEquals("0", saved.getContentType());
        assertEquals("<p>正文</p>", saved.getContentMd());
        assertNull(saved.getVideoUrl());
        assertNull(saved.getVideoOssId());
        assertNull(saved.getDurationSeconds());
        assertEquals(1, saved.getSortOrder());

        ArgumentCaptor<PortalCourse> courseCaptor = ArgumentCaptor.forClass(PortalCourse.class);
        verify(courseMapper).updateById(courseCaptor.capture());
        assertEquals(Long.valueOf(6L), courseCaptor.getValue().getId());
        assertEquals(Integer.valueOf(3), courseCaptor.getValue().getLessonCount());
        verify(cacheEvictor).courseDetail(6L);
        verify(lessonMapper, never()).updateById(any(PortalCourseLesson.class));
    }

    @Test
    void saveVideoInsertUsesMaxPlusOneAndKeepsVideoFields() {
        PortalAdminBo.LessonSave bo = video();
        bo.setCover("https://oss.example.com/portal/c.png");
        when(mediaValidator.requireLessonCover("https://oss.example.com/portal/c.png"))
            .thenReturn("https://oss.example.com/portal/c.png");
        when(mediaValidator.requireLessonVideoUrl("https://oss.example.com/portal/v.mp4"))
            .thenReturn("https://oss.example.com/portal/v.mp4");
        when(mediaValidator.requireOssId("5002")).thenReturn(5002L);
        when(lessonMapper.selectMaxSortOrder(6L)).thenReturn(4);
        when(lessonMapper.insert(any(PortalCourseLesson.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalCourseLesson.class).setId(102L);
            return 1;
        });
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(5L);

        assertEquals(Long.valueOf(102L), service.save(6L, bo));

        ArgumentCaptor<PortalCourseLesson> captor = ArgumentCaptor.forClass(PortalCourseLesson.class);
        verify(lessonMapper).insert(captor.capture());
        PortalCourseLesson saved = captor.getValue();
        assertEquals("1", saved.getContentType());
        assertNull(saved.getContentMd());
        assertEquals("https://oss.example.com/portal/v.mp4", saved.getVideoUrl());
        assertEquals(Long.valueOf(5002L), saved.getVideoOssId());
        assertEquals(Integer.valueOf(120), saved.getDurationSeconds());
        assertEquals("https://oss.example.com/portal/c.png", saved.getCover());
        assertEquals(5, saved.getSortOrder());
        verify(mediaValidator, never()).requireLessonDocContent(any());
        verify(courseMapper).updateById(any(PortalCourse.class));
    }

    @Test
    void saveUpdateKeepsExistingSortOrderWhenNotSubmittedAndUpdatesById() {
        when(mediaValidator.requireLessonCover(null)).thenReturn(null);
        when(mediaValidator.requireLessonDocContent("<p>正文</p>")).thenReturn("<p>正文</p>");
        when(lessonMapper.selectOne(any())).thenReturn(existingLesson(101L));
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(2L);

        PortalAdminBo.LessonSave bo = doc();
        bo.setId(101L);
        assertEquals(Long.valueOf(101L), service.save(6L, bo));

        ArgumentCaptor<PortalCourseLesson> captor = ArgumentCaptor.forClass(PortalCourseLesson.class);
        verify(lessonMapper).updateById(captor.capture());
        PortalCourseLesson updated = captor.getValue();
        assertEquals(101L, updated.getId());
        assertEquals("第一章 选品", updated.getLessonTitle());
        assertEquals(3, updated.getSortOrder());
        assertNull(updated.getVideoUrl());
        verify(lessonMapper, never()).insert(any(PortalCourseLesson.class));
        verify(lessonMapper, never()).selectMaxSortOrder(anyLong());
        verify(courseMapper).updateById(any(PortalCourse.class));
        verify(cacheEvictor).courseDetail(6L);
    }

    @Test
    void saveUpdateAppliesSubmittedSortOrder() {
        when(mediaValidator.requireLessonCover(null)).thenReturn(null);
        when(mediaValidator.requireLessonDocContent("<p>正文</p>")).thenReturn("<p>正文</p>");
        when(lessonMapper.selectOne(any())).thenReturn(existingLesson(101L));
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(2L);

        PortalAdminBo.LessonSave bo = doc();
        bo.setId(101L);
        bo.setSortOrder(9);
        service.save(6L, bo);

        ArgumentCaptor<PortalCourseLesson> captor = ArgumentCaptor.forClass(PortalCourseLesson.class);
        verify(lessonMapper).updateById(captor.capture());
        assertEquals(9, captor.getValue().getSortOrder());
    }

    @Test
    void saveValidatesTitleContentTypeAndMedia() {
        PortalAdminBo.LessonSave blankTitle = doc();
        blankTitle.setLessonTitle(" ");
        assertEquals("课时标题不能为空",
            assertThrows(ServiceException.class, () -> service.save(6L, blankTitle)).getMessage());

        PortalAdminBo.LessonSave longTitle = doc();
        longTitle.setLessonTitle("a".repeat(201));
        assertEquals("课时标题超出长度上限 200",
            assertThrows(ServiceException.class, () -> service.save(6L, longTitle)).getMessage());

        PortalAdminBo.LessonSave badType = doc();
        badType.setContentType("2");
        assertEquals("内容形态不合法",
            assertThrows(ServiceException.class, () -> service.save(6L, badType)).getMessage());

        PortalAdminBo.LessonSave nullType = doc();
        nullType.setContentType(null);
        assertEquals("内容形态不合法",
            assertThrows(ServiceException.class, () -> service.save(6L, nullType)).getMessage());
    }

    @Test
    void saveRejectsNonPositiveVideoDuration() {
        PortalAdminBo.LessonSave bo = video();
        bo.setDurationSeconds(0);
        when(mediaValidator.requireLessonCover(null)).thenReturn(null);
        when(mediaValidator.requireLessonVideoUrl("https://oss.example.com/portal/v.mp4"))
            .thenReturn("https://oss.example.com/portal/v.mp4");
        assertEquals("视频时长不合法",
            assertThrows(ServiceException.class, () -> service.save(6L, bo)).getMessage());
        verify(lessonMapper, never()).insert(any(PortalCourseLesson.class));
        verify(courseMapper, never()).updateById(any(PortalCourse.class));
    }

    @Test
    void saveAndDetailRequireExistingCourseAndLesson() {
        when(courseMapper.selectById(99L)).thenReturn(null);
        ServiceException noCourse = assertThrows(ServiceException.class, () -> service.save(99L, doc()));
        assertEquals(601, noCourse.getCode());
        assertEquals("课程不存在或已删除", noCourse.getMessage());
        assertEquals(601, assertThrows(ServiceException.class, () -> service.list(99L)).getCode());

        when(lessonMapper.selectOne(any())).thenReturn(null);
        ServiceException noLesson = assertThrows(ServiceException.class, () -> service.detail(6L, 404L));
        assertEquals(601, noLesson.getCode());
        assertEquals("课时不存在或已删除", noLesson.getMessage());

        PortalAdminBo.LessonSave updateMissing = doc();
        updateMissing.setId(404L);
        when(mediaValidator.requireLessonCover(null)).thenReturn(null);
        when(mediaValidator.requireLessonDocContent("<p>正文</p>")).thenReturn("<p>正文</p>");
        assertEquals("课时不存在或已删除",
            assertThrows(ServiceException.class, () -> service.save(6L, updateMissing)).getMessage());
        verify(lessonMapper, never()).insert(any(PortalCourseLesson.class));
        verify(lessonMapper, never()).updateById(any(PortalCourseLesson.class));
    }

    // ---------------- list / detail ----------------

    @Test
    void listAndDetailMapRowsWithStringIdsAndTimes() {
        PortalCourseLesson row = existingLesson(101L);
        row.setVideoOssId(5002L);
        row.setUpdateTime(new Date(1_700_000_100_000L));
        when(lessonMapper.selectList(any())).thenReturn(List.of(row));
        when(lessonMapper.selectOne(any())).thenReturn(row);

        List<PortalAdminVo.LessonAdminRow> rows = service.list(6L);
        assertEquals(1, rows.size());
        PortalAdminVo.LessonAdminRow mapped = rows.get(0);
        assertEquals("101", mapped.getId());
        assertEquals("6", mapped.getCourseId());
        assertEquals("旧标题", mapped.getLessonTitle());
        assertEquals("5002", mapped.getVideoOssId());
        assertEquals("0", mapped.getContentType());
        assertEquals("旧正文", mapped.getContentMd());
        assertEquals(Integer.valueOf(3), mapped.getSortOrder());
        assertNotNull(mapped.getCreateTime());
        assertNotNull(mapped.getUpdateTime());

        PortalAdminVo.LessonAdminRow detail = service.detail(6L, 101L);
        assertEquals("101", detail.getId());
        assertEquals("旧标题", detail.getLessonTitle());
    }

    // ---------------- sort ----------------

    @Test
    void sortAppliesSubmittedOrderAsOneBasedSequenceAndWritesBack() {
        when(lessonMapper.selectActiveIdsByCourseId(6L)).thenReturn(List.of(1L, 2L, 3L));
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(3L);

        PortalAdminBo.LessonSort bo = new PortalAdminBo.LessonSort();
        bo.setLessonIds(List.of("3", " 1 ", "2"));
        service.sort(6L, bo);

        ArgumentCaptor<PortalCourseLesson> captor = ArgumentCaptor.forClass(PortalCourseLesson.class);
        verify(lessonMapper, times(3)).updateById(captor.capture());
        List<PortalCourseLesson> updates = captor.getAllValues();
        assertEquals(3L, updates.get(0).getId());
        assertEquals(1, updates.get(0).getSortOrder());
        assertEquals(1L, updates.get(1).getId());
        assertEquals(2, updates.get(1).getSortOrder());
        assertEquals(2L, updates.get(2).getId());
        assertEquals(3, updates.get(2).getSortOrder());
        ArgumentCaptor<PortalCourse> courseCaptor = ArgumentCaptor.forClass(PortalCourse.class);
        verify(courseMapper).updateById(courseCaptor.capture());
        assertEquals(Integer.valueOf(3), courseCaptor.getValue().getLessonCount());
        verify(cacheEvictor).courseDetail(6L);
    }

    @Test
    void sortRejectsMissingExtraDuplicateOrNonNumericIds() {
        when(lessonMapper.selectActiveIdsByCourseId(6L)).thenReturn(List.of(1L, 2L, 3L));

        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, sortOf("1", "2"))).getMessage());
        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, sortOf("1", "2", "3", "4"))).getMessage());
        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, sortOf("1", "1", "2"))).getMessage());
        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, sortOf("1", "2", "abc"))).getMessage());
        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, sortOf("1", "2", " "))).getMessage());
        assertEquals("课时排序数据不合法", assertThrows(ServiceException.class,
            () -> service.sort(6L, new PortalAdminBo.LessonSort())).getMessage());

        verify(lessonMapper, never()).updateById(any(PortalCourseLesson.class));
        verify(courseMapper, never()).updateById(any(PortalCourse.class));
        verify(cacheEvictor, never()).courseDetail(anyLong());
    }

    // ---------------- remove ----------------

    @Test
    void removeLogicallyDeletesOnlyCourseScopedIdsAndWritesBack() {
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(1L);

        service.remove(6L, List.of(101L, 102L));

        verify(lessonMapper).delete(any());
        ArgumentCaptor<PortalCourse> courseCaptor = ArgumentCaptor.forClass(PortalCourse.class);
        verify(courseMapper).updateById(courseCaptor.capture());
        assertEquals(Integer.valueOf(1), courseCaptor.getValue().getLessonCount());
        verify(cacheEvictor).courseDetail(6L);
        // 不物理删除、不动 OSS
        verify(lessonMapper, never()).deleteById(anyLong());
    }

    @Test
    void removeBlankIdsStillRecomputesCount() {
        when(lessonMapper.countActiveByCourseId(6L)).thenReturn(2L);

        service.remove(6L, List.of());

        verify(lessonMapper, never()).delete(any());
        verify(courseMapper).updateById(any(PortalCourse.class));
    }

    private static PortalAdminBo.LessonSort sortOf(String... ids) {
        PortalAdminBo.LessonSort bo = new PortalAdminBo.LessonSort();
        bo.setLessonIds(List.of(ids));
        return bo;
    }
}
