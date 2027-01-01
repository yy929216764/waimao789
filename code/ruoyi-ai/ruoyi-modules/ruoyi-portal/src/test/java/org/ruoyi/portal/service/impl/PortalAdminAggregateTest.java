package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.Test;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.system.service.ISysUserService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalAdminAggregateTest {

    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);

    @Test
    void dashboardTrendIsZeroFilledAndStatusLabelComesFromDictionary() {
        when(queryMapper.selectDashboardCards()).thenReturn(null);
        when(queryMapper.selectInvocationTrend(anyString())).thenReturn(List.of(day("2027-01-02", 3)));
        when(queryMapper.selectNewUserTrend(anyString())).thenReturn(List.of());
        when(queryMapper.selectPointsTrend(anyString())).thenReturn(List.of(day("2027-01-01", 2)));
        when(queryMapper.selectRecentInvocations()).thenReturn(List.of(recent("2")));
        when(queryMapper.selectTopAgents(anyString())).thenReturn(List.of());
        PortalAdminVo.CodeName label = new PortalAdminVo.CodeName();
        label.setCode("2");
        label.setName("失败");
        when(queryMapper.selectDictItems("portal_invocation_status")).thenReturn(List.of(label));

        PortalAdminVo.Dashboard dashboard = new PortalDashboardAdminServiceImpl(queryMapper).overview(null);

        // 默认窗口 30 天，三个趋势数组必须等长且缺日补 0
        assertEquals(30, dashboard.getTrend().getDates().size());
        assertEquals(30, dashboard.getTrend().getInvocations().size());
        assertEquals(30, dashboard.getTrend().getPointsConsumed().size());
        assertEquals(0, dashboard.getTrend().getInvocations().get(0));
        assertEquals(3, dashboard.getTrend().getInvocations().get(29));
        assertEquals(2, dashboard.getTrend().getPointsConsumed().get(28));
        assertEquals("失败", dashboard.getRecentInvocations().get(0).getStatusLabel());
        // 空库返回全 0 卡片而不是报错
        assertEquals(0, dashboard.getCards().getAgentTotal());
        assertTrue(dashboard.getTopAgents().isEmpty());
    }

    @Test
    void dashboardClampsWindowToContractRange() {
        when(queryMapper.selectDashboardCards()).thenReturn(new PortalAdminVo.Cards());
        when(queryMapper.selectInvocationTrend(anyString())).thenReturn(List.of());
        when(queryMapper.selectNewUserTrend(anyString())).thenReturn(List.of());
        when(queryMapper.selectPointsTrend(anyString())).thenReturn(List.of());
        when(queryMapper.selectRecentInvocations()).thenReturn(List.of());
        when(queryMapper.selectTopAgents(anyString())).thenReturn(List.of());
        when(queryMapper.selectDictItems(anyString())).thenReturn(List.of());

        PortalDashboardAdminServiceImpl service = new PortalDashboardAdminServiceImpl(queryMapper);
        assertEquals(7, service.overview(1).getTrend().getDates().size());
        assertEquals(90, service.overview(500).getTrend().getDates().size());
    }

    @Test
    void portalUserListAttachesQuotaSummaryWithZeroDefaults() {
        ISysUserService userService = mock(ISysUserService.class);
        PortalUserAdminServiceImpl service = new PortalUserAdminServiceImpl(queryMapper, userService);
        PortalAdminVo.PortalUserRow row = user("10002");
        when(queryMapper.selectPortalUserList(any(), any(), any(), any())).thenReturn(List.of(row));
        when(queryMapper.selectQuotaSummary(anyList(), anyString())).thenReturn(List.of());

        var result = service.list(null, null, null, new org.ruoyi.common.mybatis.core.page.PageQuery(10, 1));
        assertEquals(1, result.getRows().size());
        assertEquals(0, result.getRows().get(0).getFreeQuotaSummary().getDailyRemaining());

        PortalAdminVo.UserQuotaSummary summary = new PortalAdminVo.UserQuotaSummary();
        summary.setUserId(10002L);
        summary.setDailyRemaining(1);
        summary.setTotalRemaining(3);
        summary.setUnlimitedCount(1);
        when(queryMapper.selectQuotaSummary(anyList(), anyString())).thenReturn(List.of(summary));
        var again = service.list(null, null, null, new org.ruoyi.common.mybatis.core.page.PageQuery(10, 1));
        assertEquals(3, again.getRows().get(0).getFreeQuotaSummary().getTotalRemaining());
        assertEquals(1, again.getRows().get(0).getFreeQuotaSummary().getUnlimitedCount());
    }

    @Test
    void portalUserStatusToggleRejectsNonPortalUser() {
        ISysUserService userService = mock(ISysUserService.class);
        PortalUserAdminServiceImpl service = new PortalUserAdminServiceImpl(queryMapper, userService);
        when(queryMapper.countPortalUser(1L)).thenReturn(0L);
        ServiceException error = assertThrows(ServiceException.class, () -> service.changeStatus(1L, "1"));
        assertEquals("门户用户不存在", error.getMessage());
        verify(userService, never()).updateUserStatus(any(), anyString());
    }

    @Test
    void portalUserStatusToggleRejectsIllegalStatus() {
        ISysUserService userService = mock(ISysUserService.class);
        PortalUserAdminServiceImpl service = new PortalUserAdminServiceImpl(queryMapper, userService);
        assertThrows(ServiceException.class, () -> service.changeStatus(1L, "9"));
        verify(userService, never()).updateUserStatus(any(), anyString());
    }

    @Test
    void portalUserDetailRejectsMissingUser() {
        ISysUserService userService = mock(ISysUserService.class);
        PortalUserAdminServiceImpl service = new PortalUserAdminServiceImpl(queryMapper, userService);
        when(queryMapper.selectPortalUserById(eq(7L))).thenReturn(null);
        assertEquals("门户用户不存在", assertThrows(ServiceException.class, () -> service.detail(7L)).getMessage());
    }

    private PortalAdminVo.DayCount day(String day, int total) {
        PortalAdminVo.DayCount row = new PortalAdminVo.DayCount();
        row.setDay(day);
        row.setTotal(total);
        return row;
    }

    private PortalAdminVo.RecentInvocation recent(String status) {
        PortalAdminVo.RecentInvocation row = new PortalAdminVo.RecentInvocation();
        row.setId("1004");
        row.setStatus(status);
        row.setCostPoints(6);
        return row;
    }

    private PortalAdminVo.PortalUserRow user(String id) {
        PortalAdminVo.PortalUserRow row = new PortalAdminVo.PortalUserRow();
        row.setUserId(id);
        row.setEmail("demo@example.com");
        row.setStatus("0");
        row.setPoints(90);
        return row;
    }
}
