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
}
