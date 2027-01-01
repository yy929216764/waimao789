package org.ruoyi.portal.service.impl;

import lombok.RequiredArgsConstructor;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.PageQuery;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.service.IPortalUserAdminService;
import org.ruoyi.portal.service.support.PortalAdminSupport;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalUserExportVo;
import org.ruoyi.system.service.ISysUserService;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 门户后台 · 门户用户读侧聚合实现（03-api-admin §6.1）
 */
@Service
@RequiredArgsConstructor
public class PortalUserAdminServiceImpl implements IPortalUserAdminService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final String DICT_CHANGE_TYPE = "portal_credit_change_type";

    private final PortalAdminQueryMapper queryMapper;
    private final ISysUserService userService;

    @Override
    public TableDataInfo<PortalAdminVo.PortalUserRow> list(String email, String nickname, String status, PageQuery pageQuery) {
        Page<PortalAdminVo.PortalUserRow> page = pageQuery.build();
        List<PortalAdminVo.PortalUserRow> rows = queryMapper.selectPortalUserList(page,
            StringUtils.trimToNull(email), StringUtils.trimToNull(nickname), StringUtils.trimToNull(status));
        attachQuotaSummary(rows);
        TableDataInfo<PortalAdminVo.PortalUserRow> result = TableDataInfo.build(rows);
        result.setTotal(page.getTotal());
        return result;
    }

    @Override
    public PortalAdminVo.PortalUserDetail detail(Long userId) {
        PortalAdminVo.PortalUserRow row = queryMapper.selectPortalUserById(userId);
        if (row == null) {
            throw new ServiceException("门户用户不存在");
        }
        PortalAdminVo.PortalUserDetail detail = new PortalAdminVo.PortalUserDetail();
        copy(row, detail);
        attachQuotaSummary(List.of(detail));
        detail.setQuotas(queryMapper.selectQuotaRows(userId));
        Map<String, String> labels = dictLabels();
        List<PortalAdminVo.LedgerRow> records = queryMapper.selectRecentRecords(userId);
        for (PortalAdminVo.LedgerRow record : records) {
            record.setChangeTypeLabel(labels.getOrDefault(record.getChangeType(), record.getChangeType()));
        }
        detail.setRecentRecords(records);
        return detail;
    }

    @Override
    public List<PortalUserExportVo> exportList(String email, String nickname, String status) {
        List<PortalAdminVo.PortalUserRow> rows = queryMapper.selectPortalUserList(
            (com.baomidou.mybatisplus.core.metadata.IPage<PortalAdminVo.PortalUserRow>) null,
            StringUtils.trimToNull(email), StringUtils.trimToNull(nickname), StringUtils.trimToNull(status));
        attachQuotaSummary(rows);
        List<PortalUserExportVo> result = new ArrayList<>(rows.size());
        for (PortalAdminVo.PortalUserRow row : rows) {
            PortalUserExportVo item = new PortalUserExportVo();
            item.setUserId(row.getUserId());
            item.setEmail(row.getEmail());
            item.setNickname(row.getNickname());
            item.setStatusLabel("0".equals(row.getStatus()) ? "正常" : "停用");
            item.setPoints(row.getPoints());
            item.setTotalEarned(row.getTotalEarned());
            item.setTotalUsed(row.getTotalUsed());
            PortalAdminVo.FreeQuotaSummary summary = row.getFreeQuotaSummary();
            item.setDailyRemaining(summary == null ? 0 : summary.getDailyRemaining());
            item.setTotalRemaining(summary == null ? 0 : summary.getTotalRemaining());
            item.setUnlimitedCount(summary == null ? 0 : summary.getUnlimitedCount());
            item.setInvocationCount(row.getInvocationCount());
            item.setRegisterTime(row.getRegisterTime());
            item.setLastLoginTime(row.getLastLoginTime());
            item.setLastLoginIp(row.getLastLoginIp());
            result.add(item);
        }
        return result;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStatus(Long userId, String status) {
        String target = PortalAdminSupport.requireIn(status, "状态", "0", "1");
        if (userId == null || queryMapper.countPortalUser(userId) < 1) {
            throw new ServiceException("门户用户不存在");
        }
        userService.updateUserStatus(userId, target);
    }

    /** 批量补额度汇总（03 §6.1 注：旧周期行按惰性重置口径不计） */
    private void attachQuotaSummary(List<PortalAdminVo.PortalUserRow> rows) {
        if (rows.isEmpty()) {
            return;
        }
        List<Long> ids = new ArrayList<>(rows.size());
        for (PortalAdminVo.PortalUserRow row : rows) {
            row.setFreeQuotaSummary(emptySummary());
            ids.add(Long.valueOf(row.getUserId()));
        }
        Map<Long, PortalAdminVo.FreeQuotaSummary> summaries = new HashMap<>();
        for (PortalAdminVo.UserQuotaSummary item : queryMapper.selectQuotaSummary(ids, LocalDate.now().format(DAY))) {
            PortalAdminVo.FreeQuotaSummary summary = new PortalAdminVo.FreeQuotaSummary();
            summary.setDailyRemaining(PortalAdminSupport.defaultInt(item.getDailyRemaining(), 0));
            summary.setTotalRemaining(PortalAdminSupport.defaultInt(item.getTotalRemaining(), 0));
            summary.setUnlimitedCount(PortalAdminSupport.defaultInt(item.getUnlimitedCount(), 0));
            summaries.put(item.getUserId(), summary);
        }
        for (PortalAdminVo.PortalUserRow row : rows) {
            PortalAdminVo.FreeQuotaSummary summary = summaries.get(Long.valueOf(row.getUserId()));
            if (summary != null) {
                row.setFreeQuotaSummary(summary);
            }
        }
    }

    private PortalAdminVo.FreeQuotaSummary emptySummary() {
        PortalAdminVo.FreeQuotaSummary summary = new PortalAdminVo.FreeQuotaSummary();
        summary.setDailyRemaining(0);
        summary.setTotalRemaining(0);
        summary.setUnlimitedCount(0);
        return summary;
    }

    private void copy(PortalAdminVo.PortalUserRow source, PortalAdminVo.PortalUserRow target) {
        target.setUserId(source.getUserId());
        target.setEmail(source.getEmail());
        target.setNickname(source.getNickname());
        target.setAvatar(source.getAvatar());
        target.setStatus(source.getStatus());
        target.setPoints(source.getPoints());
        target.setTotalEarned(source.getTotalEarned());
        target.setTotalUsed(source.getTotalUsed());
        target.setFreeQuotaSummary(source.getFreeQuotaSummary());
        target.setInvocationCount(source.getInvocationCount());
        target.setRegisterTime(source.getRegisterTime());
        target.setLastLoginTime(source.getLastLoginTime());
        target.setLastLoginIp(source.getLastLoginIp());
    }

    private Map<String, String> dictLabels() {
        Map<String, String> labels = new HashMap<>();
        for (PortalAdminVo.CodeName item : queryMapper.selectDictItems(DICT_CHANGE_TYPE)) {
            if (StringUtils.isNotBlank(item.getCode())) {
                labels.put(item.getCode(), item.getName());
            }
        }
        return labels;
    }
}
