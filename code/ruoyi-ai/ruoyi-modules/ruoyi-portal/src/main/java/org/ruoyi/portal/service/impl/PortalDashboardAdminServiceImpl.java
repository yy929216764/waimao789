package org.ruoyi.portal.service.impl;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.service.IPortalDashboardAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 门户后台 · 运营概览实现（03-api-admin §3.1）
 * <p>
 * 全部为实时聚合只读，不加缓存：卡片口径与 docs/04 §4 一致，空库返回全 0 结构体 + 空数组。
 */
@Service
@RequiredArgsConstructor
public class PortalDashboardAdminServiceImpl implements IPortalDashboardAdminService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final Map<String, String> STATUS_LABELS = Map.of(
        "0", "调用中", "1", "成功", "2", "失败", "3", "超时已退");

    private final PortalAdminQueryMapper queryMapper;

    @Override
    public PortalAdminVo.Dashboard overview(Integer days) {
        int window = clampDays(days);
        LocalDate begin = LocalDate.now().minusDays(window - 1L);

        PortalAdminVo.Dashboard dashboard = new PortalAdminVo.Dashboard();
        PortalAdminVo.Cards cards = queryMapper.selectDashboardCards();
        dashboard.setCards(cards == null ? emptyCards() : cards);
        dashboard.setTrend(buildTrend(begin, window));
        dashboard.setRecentInvocations(buildRecent());
        dashboard.setTopAgents(queryMapper.selectTopAgents(begin.format(DAY)));
        return dashboard;
    }

    /** 入参口径 7–90 天，越界按最近合法值收敛（后台不提供无限窗口，避免全表扫描） */
    private int clampDays(Integer days) {
        if (days == null) {
            return 30;
        }
        return Math.max(7, Math.min(90, days));
    }

    private PortalAdminVo.Cards emptyCards() {
        PortalAdminVo.Cards cards = new PortalAdminVo.Cards();
        cards.setAgentTotal(0);
        cards.setAgentOnline(0);
        cards.setAgentDraft(0);
        cards.setAgentOffline(0);
        cards.setUserTotal(0);
        cards.setPortalUserTotal(0);
        cards.setSiteTotal(0);
        cards.setArticleTotal(0);
        cards.setCourseTotal(0);
        cards.setInvocationTotal(0);
        cards.setInvocationSuccess(0);
        cards.setInvocationFailed(0);
        cards.setInvocationTimeout(0);
        cards.setPointsIssued(0);
        cards.setPointsConsumed(0);
        cards.setPointsBalanceTotal(0);
        return cards;
    }

    private PortalAdminVo.Trend buildTrend(LocalDate begin, int window) {
        List<String> dates = new ArrayList<>(window);
        for (int offset = 0; offset < window; offset++) {
            dates.add(begin.plusDays(offset).format(DAY));
        }
        PortalAdminVo.Trend trend = new PortalAdminVo.Trend();
        trend.setDates(dates);
        trend.setInvocations(series(queryMapper.selectInvocationTrend(begin.format(DAY)), dates));
        trend.setNewUsers(series(queryMapper.selectNewUserTrend(begin.format(DAY)), dates));
        trend.setPointsConsumed(series(queryMapper.selectPointsTrend(begin.format(DAY)), dates));
        return trend;
    }

    /** 按日补 0，保证三个数组与 dates 等长 */
    private List<Integer> series(List<PortalAdminVo.DayCount> rows, List<String> dates) {
        Map<String, Integer> byDay = new HashMap<>();
        for (PortalAdminVo.DayCount row : rows) {
            if (StringUtils.isNotBlank(row.getDay())) {
                byDay.put(row.getDay(), PortalAdminSupport.defaultInt(row.getTotal(), 0));
            }
        }
        List<Integer> series = new ArrayList<>(dates.size());
        for (String date : dates) {
            series.add(byDay.getOrDefault(date, 0));
        }
        return series;
    }

    private List<PortalAdminVo.RecentInvocation> buildRecent() {
        Map<String, String> labels = dictLabels("portal_invocation_status");
        List<PortalAdminVo.RecentInvocation> rows = queryMapper.selectRecentInvocations();
        for (PortalAdminVo.RecentInvocation row : rows) {
            row.setStatusLabel(labels.getOrDefault(row.getStatus(), STATUS_LABELS.getOrDefault(row.getStatus(), row.getStatus())));
        }
        return rows;
    }

    private Map<String, String> dictLabels(String dictType) {
        Map<String, String> labels = new HashMap<>();
        for (PortalAdminVo.CodeName item : queryMapper.selectDictItems(dictType)) {
            if (StringUtils.isNotBlank(item.getCode())) {
                labels.put(item.getCode(), item.getName());
            }
        }
        return labels;
    }
}
