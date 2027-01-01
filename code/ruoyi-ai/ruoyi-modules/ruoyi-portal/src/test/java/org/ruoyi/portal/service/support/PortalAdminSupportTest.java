package org.ruoyi.portal.service.support;

import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalAdminSupportTest {

    @Test
    void splitTagsTrimsAndDeduplicates() {
        assertEquals(List.of("市场", "国别"), PortalAdminSupport.splitTags(" 市场 , 国别 , 市场 "));
        assertTrue(PortalAdminSupport.splitTags(null).isEmpty());
        assertTrue(PortalAdminSupport.splitTags("   ").isEmpty());
    }

    @Test
    void joinTagsKeepsOrderAndRejectsOverlongSingleTag() {
        assertEquals("a,b", PortalAdminSupport.joinTags(List.of("a", "b", "a")));
        assertNull(PortalAdminSupport.joinTags(List.of(" ", "")));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.joinTags(List.of("标".repeat(31))));
    }

    @Test
    void joinTagsRejectsOverlongTotalLength() {
        List<String> many = java.util.stream.IntStream.rangeClosed(1, 100)
            .mapToObj(index -> "标签" + index)
            .toList();
        assertThrows(ServiceException.class, () -> PortalAdminSupport.joinTags(many));
    }

    @Test
    void flagAndBooleanHelpers() {
        assertTrue(PortalAdminSupport.isOn("1"));
        assertTrue(PortalAdminSupport.isOn("Y"));
        assertEquals("1", PortalAdminSupport.flagOf(Boolean.TRUE));
        assertEquals("0", PortalAdminSupport.flagOf(null));
    }

    @Test
    void requireInRejectsIllegalEnum() {
        assertEquals("0", PortalAdminSupport.requireIn("0", "状态", "0", "1"));
        ServiceException error = assertThrows(ServiceException.class,
            () -> PortalAdminSupport.requireIn("9", "状态", "0", "1"));
        assertEquals("状态取值不合法", error.getMessage());
    }

    @Test
    void parseDateAcceptsIsoOnly() {
        assertEquals("2027-01-02", PortalAdminSupport.parseDate("2027-01-02", "发布日期").toString());
        assertNull(PortalAdminSupport.parseDate("  ", "发布日期"));
        ServiceException error = assertThrows(ServiceException.class,
            () -> PortalAdminSupport.parseDate("2027/01/02", "发布日期"));
        assertEquals("发布日期格式应为 yyyy-MM-dd", error.getMessage());
    }

    @Test
    void parseIdsHandlesCsvAndRejectsGarbage() {
        assertEquals(List.of(1L, 2L), PortalAdminSupport.parseIds("1, 2"));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.parseIds(""));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.parseIds("1,abc"));
    }

    @Test
    void requireHttpUrlAcceptsOnlyHttpScheme() {
        assertEquals("https://a.com", PortalAdminSupport.requireHttpUrl(" https://a.com ", "来源链接不能为空"));
        assertEquals("http://a.com", PortalAdminSupport.requireHttpUrl("http://a.com", "来源链接不能为空"));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.requireHttpUrl("ftp://a.com", "来源链接不能为空"));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.requireHttpUrl("javascript:alert(1)", "来源链接不能为空"));
        assertThrows(ServiceException.class, () -> PortalAdminSupport.requireHttpUrl("https://a.com b", "来源链接不能为空"));
        assertNull(PortalAdminSupport.optionalHttpUrl("  "));
    }

    @Test
    void countMapDefaultsToZero() {
        var items = new java.util.ArrayList<org.ruoyi.portal.vo.PortalAdminVo.CountItem>();
        var item = new org.ruoyi.portal.vo.PortalAdminVo.CountItem();
        item.setId(7L);
        item.setTotal(3);
        items.add(item);
        var map = PortalAdminSupport.countMap(items);
        assertEquals(3, PortalAdminSupport.countOf(map, 7L));
        assertEquals(0, PortalAdminSupport.countOf(map, 8L));
        assertEquals(0, PortalAdminSupport.countOf(map, null));
    }
}
