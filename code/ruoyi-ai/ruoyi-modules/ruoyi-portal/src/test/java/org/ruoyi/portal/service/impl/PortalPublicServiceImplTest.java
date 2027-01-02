package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.PortalSpringBridge;
import org.ruoyi.portal.mapper.PortalPublicQueryMapper;
import org.ruoyi.portal.vo.PortalPublicVo;
import org.ruoyi.system.service.ISysConfigService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 公开课程详情 lessons 装配单测（02-api-portal §3.9 / R-01-03 RO-01）
 */
@Tag("dev")
class PortalPublicServiceImplTest {

    private final PortalPublicQueryMapper queryMapper = mock(PortalPublicQueryMapper.class);
    private final ISysConfigService configService = mock(ISysConfigService.class);

    private PortalPublicServiceImpl service;

    @BeforeAll
    static void startBridge() {
        PortalSpringBridge.start();
    }

    @BeforeEach
    void setUp() {
        service = new PortalPublicServiceImpl(queryMapper, configService);
    }

    private PortalPublicVo.CourseDetail courseDetail(Long id, String level) {
        PortalPublicVo.CourseDetail detail = new PortalPublicVo.CourseDetail();
        detail.setId(String.valueOf(id));
        detail.setCourseName("课程" + id);
        detail.setLevel(level);
        detail.setIntro("简介");
        detail.setTagsRaw("市场,国别");
        return detail;
    }

    private PortalPublicVo.LessonRow lessonRow(Long id, Long courseId, String type) {
        PortalPublicVo.LessonRow row = new PortalPublicVo.LessonRow();
        row.setId(id);
        row.setCourseId(courseId);
        row.setLessonTitle("课时" + id);
        row.setContentType(type);
        row.setCover("https://oss.example.com/portal/c" + id + ".png");
        row.setSortOrder(1);
        return row;
    }

    @Test
    void courseDetailAssemblesLessonsGroupedByCourseWithTypeShapedFields() {
        when(queryMapper.selectCourseById(6L)).thenReturn(courseDetail(6L, "basic"));
        PortalPublicVo.LessonRow doc = lessonRow(101L, 6L, "0");
        doc.setContentMd("<p>文档正文</p>");
        doc.setVideoUrl("https://oss.example.com/portal/should-be-null.mp4");
        doc.setSortOrder(1);
        PortalPublicVo.LessonRow video = lessonRow(102L, 6L, "1");
        video.setContentMd("should-be-null");
        video.setVideoUrl("https://oss.example.com/portal/v.mp4");
        video.setDurationSeconds(120);
        video.setSortOrder(2);
        PortalPublicVo.LessonRow other = lessonRow(201L, 99L, "0");
        other.setContentMd("<p>别的课程</p>");
        when(queryMapper.selectCourseLessons()).thenReturn(List.of(doc, video, other));

        PortalPublicVo.CourseDetail detail = service.courseDetail(6L);

        assertNotNull(detail.getLessons());
        assertEquals(2, detail.getLessons().size());
        PortalPublicVo.LessonVo first = detail.getLessons().get(0);
        assertEquals("101", first.getId());
        assertEquals("课时101", first.getLessonTitle());
        assertEquals("0", first.getContentType());
        assertEquals("<p>文档正文</p>", first.getContentMd());
        assertNull(first.getVideoUrl());
        assertEquals("https://oss.example.com/portal/c101.png", first.getCover());
        assertEquals(Integer.valueOf(1), first.getSortOrder());

        PortalPublicVo.LessonVo second = detail.getLessons().get(1);
        assertEquals("102", second.getId());
        assertEquals("1", second.getContentType());
        assertNull(second.getContentMd());
        assertEquals("https://oss.example.com/portal/v.mp4", second.getVideoUrl());
        assertEquals(Integer.valueOf(120), second.getDurationSeconds());
        assertEquals(Integer.valueOf(2), second.getSortOrder());

        assertEquals(List.of("市场", "国别"), detail.getTags());
        verify(queryMapper, atLeastOnce()).selectCourseLessons();
    }

    @Test
    void courseDetailWithoutLessonsReturnsEmptyListNotNull() {
        when(queryMapper.selectCourseById(6L)).thenReturn(courseDetail(6L, "basic"));
        when(queryMapper.selectCourseLessons()).thenReturn(List.of());

        PortalPublicVo.CourseDetail detail = service.courseDetail(6L);

        assertNotNull(detail.getLessons());
        assertTrue(detail.getLessons().isEmpty());
        assertNotNull(detail.getOutline());
        assertNotNull(detail.getRelated());
    }

    @Test
    void courseDetailMissingCourseThrows601() {
        when(queryMapper.selectCourseById(404L)).thenReturn(null);

        ServiceException error = assertThrows(ServiceException.class, () -> service.courseDetail(404L));
        assertEquals(601, error.getCode());
        assertEquals("该课程已下线或不存在", error.getMessage());
    }

    // ---------------- R-QA2 DEF-RO-COURSE-01 lessonCount 一致性守卫（02 §9.2 / 03 §4.4） ----------------

    private PortalPublicVo.CourseCard courseCard(Long id, int columnLessonCount) {
        PortalPublicVo.CourseCard card = new PortalPublicVo.CourseCard();
        card.setId(String.valueOf(id));
        card.setCourseName("课程" + id);
        card.setLevel("basic");
        card.setLessonCount(columnLessonCount);
        card.setTagsRaw("市场");
        return card;
    }

    @Test
    void courseCardsDeriveLessonCountFromActiveLessonRows() {
        when(queryMapper.selectCourses()).thenReturn(List.of(courseCard(3L, 5), courseCard(1L, 9)));
        when(queryMapper.selectCourseLessons())
            .thenReturn(List.of(lessonRow(101L, 1L, "0"), lessonRow(102L, 1L, "1")));

        var page = service.courses(null, null, 1, 10);

        assertEquals(2, page.getRows().size());
        assertEquals(0, page.getRows().get(0).getLessonCount(), "列值 5 但该课无有效课时行 → 前台卡片显 0");
        assertEquals(2, page.getRows().get(1).getLessonCount(), "前台卡片按真实有效课时行数（列值 9 不采信）");
    }

    @Test
    void courseDetailLessonCountEqualsAssembledLessonsSize() {
        PortalPublicVo.CourseDetail detail = courseDetail(6L, "basic");
        detail.setLessonCount(5);
        when(queryMapper.selectCourseById(6L)).thenReturn(detail);
        when(queryMapper.selectCourseLessons())
            .thenReturn(List.of(lessonRow(101L, 6L, "0"), lessonRow(201L, 9L, "0")));

        PortalPublicVo.CourseDetail result = service.courseDetail(6L);

        assertEquals(1, result.getLessons().size());
        assertEquals(result.getLessons().size(), result.getLessonCount(), "出参 lessonCount 必须等于 lessons[] 行数");
    }

    @Test
    void courseDetailWithoutLessonsShowsZeroLessonCount() {
        PortalPublicVo.CourseDetail detail = courseDetail(6L, "basic");
        detail.setLessonCount(4);
        when(queryMapper.selectCourseById(6L)).thenReturn(detail);
        when(queryMapper.selectCourseLessons()).thenReturn(List.of());

        PortalPublicVo.CourseDetail result = service.courseDetail(6L);

        assertTrue(result.getLessons().isEmpty());
        assertEquals(0, result.getLessonCount(), "课时删至 0 → 前台详情同显 0，不再与 lessons=[] 矛盾");
    }
}
