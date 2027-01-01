package org.ruoyi.portal.service.impl;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.common.core.utils.StringUtils;
import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminAdjustBody;
import org.ruoyi.portal.bo.PortalAdminRuleBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalConfigRow;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.domain.PortalInvocation;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.mapper.PortalConfigMapper;
import org.ruoyi.portal.mapper.PortalCreditAccountMapper;
import org.ruoyi.portal.mapper.PortalCreditRecordMapper;
import org.ruoyi.portal.mapper.PortalFreeQuotaMapper;
import org.ruoyi.portal.mapper.PortalInvocationMapper;
import org.ruoyi.portal.service.IPortalAdminBillingService;
import org.ruoyi.portal.service.IPortalCreditService;
import org.ruoyi.portal.service.IPortalInvokeService;
import org.ruoyi.portal.vo.PortalAccountAuditVo;
import org.ruoyi.portal.vo.PortalAdminAccountVo;
import org.ruoyi.portal.vo.PortalAdminInvocationDetailVo;
import org.ruoyi.portal.vo.PortalAdminInvocationVo;
import org.ruoyi.portal.vo.PortalAdminRecordVo;
import org.ruoyi.portal.vo.PortalAdminRuleVo;
import org.ruoyi.portal.vo.PortalQuotaAnomalyVo;
import org.ruoyi.portal.vo.PortalReconcileVo;
import org.ruoyi.system.domain.bo.SysConfigBo;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * 后台积分规则 / 账户调账对账 / 调用记录（契约 03 §6.2–§6.4）。
 *
 * <p>参数写操作复用基线 {@code ISysConfigService}（自带缓存刷新），只读维护人信息走
 * {@code PortalConfigMapper}；对账一次性聚合取数，避免逐用户 N+1。</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PortalAdminBillingServiceImpl implements IPortalAdminBillingService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int EXPORT_LIMIT = 10000;
    private static final int RESULT_PREVIEW_LENGTH = 20000;
    private static final String TIME_PATTERN = "yyyy-MM-dd HH:mm:ss";

    private static final List<String> RULE_KEYS = List.of(
        PortalConstants.CFG_REGISTER_GIFT_ENABLED, PortalConstants.CFG_REGISTER_GIFT_POINTS,
        PortalConstants.CFG_DAILY_GIFT_ENABLED, PortalConstants.CFG_DAILY_GIFT_POINTS,
        PortalConstants.CFG_ANNOUNCEMENT_ENABLED, PortalConstants.CFG_ANNOUNCEMENT_TEXT);

    private final PortalConfigMapper configMapper;
    private final ISysConfigService configService;
    private final PortalCreditAccountMapper accountMapper;
    private final PortalCreditRecordMapper recordMapper;
    private final PortalFreeQuotaMapper freeQuotaMapper;
    private final PortalInvocationMapper invocationMapper;
    private final IPortalCreditService creditService;
    private final IPortalInvokeService invokeService;

    // ---------------- §6.2 积分规则 ----------------

    @Override
    public PortalAdminRuleVo ruleDetail() {
        Map<String, PortalConfigRow> rows = configMapper.selectByKeys(RULE_KEYS).stream()
            .collect(Collectors.toMap(PortalConfigRow::getConfigKey, r -> r, (a, b) -> a));
        PortalAdminRuleVo vo = new PortalAdminRuleVo();
        vo.setRegisterGiftEnabled(bool(rows.get(PortalConstants.CFG_REGISTER_GIFT_ENABLED)));
        vo.setRegisterGiftPoints(intValue(rows.get(PortalConstants.CFG_REGISTER_GIFT_POINTS)));
        vo.setDailyGiftEnabled(bool(rows.get(PortalConstants.CFG_DAILY_GIFT_ENABLED)));
        vo.setDailyGiftPoints(intValue(rows.get(PortalConstants.CFG_DAILY_GIFT_POINTS)));
        vo.setAnnouncementEnabled(bool(rows.get(PortalConstants.CFG_ANNOUNCEMENT_ENABLED)));
        PortalConfigRow text = rows.get(PortalConstants.CFG_ANNOUNCEMENT_TEXT);
        vo.setAnnouncementText(text == null ? "" : StringUtils.defaultString(text.getConfigValue()));
        rows.values().stream()
            .filter(r -> r.getUpdateTime() != null)
            .max(Comparator.comparing(PortalConfigRow::getUpdateTime))
            .ifPresent(r -> {
                vo.setUpdatedBy(r.getUpdateBy());
                vo.setUpdatedTime(new SimpleDateFormat(TIME_PATTERN).format(r.getUpdateTime()));
            });
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void ruleUpdate(PortalAdminRuleBody body) {
        if (body == null) {
            throw PortalApiException.fail(PortalConstants.MSG_RULE_POINTS_RULE);
        }
        checkPoints(body.getRegisterGiftPoints());
        checkPoints(body.getDailyGiftPoints());
        if (StringUtils.isNotBlank(body.getAnnouncementText())
            && body.getAnnouncementText().trim().length() > 120) {
            throw PortalApiException.fail(PortalConstants.MSG_RULE_ANNOUNCEMENT_RULE);
        }
        writeConfig(PortalConstants.CFG_REGISTER_GIFT_ENABLED, "门户注册赠送开关", boolText(body.getRegisterGiftEnabled()));
        writeConfig(PortalConstants.CFG_REGISTER_GIFT_POINTS, "门户注册赠送积分", numberText(body.getRegisterGiftPoints()));
        writeConfig(PortalConstants.CFG_DAILY_GIFT_ENABLED, "门户每日登录赠送开关", boolText(body.getDailyGiftEnabled()));
        writeConfig(PortalConstants.CFG_DAILY_GIFT_POINTS, "门户每日登录赠送积分", numberText(body.getDailyGiftPoints()));
        writeConfig(PortalConstants.CFG_ANNOUNCEMENT_ENABLED, "门户公告开关", boolText(body.getAnnouncementEnabled()));
        writeConfig(PortalConstants.CFG_ANNOUNCEMENT_TEXT, "门户公告文案", body.getAnnouncementText());
    }

    // ---------------- §6.3 账户 / 调账 / 流水 / 对账 ----------------

    @Override
    public TableDataInfo<PortalAdminAccountVo> accountPage(String email, String nickname, Integer pageNum,
                                                           Integer pageSize) {
        Page<PortalAdminAccountVo> page = newPage(pageNum, pageSize);
        IPage<PortalAdminAccountVo> result = accountMapper.selectAdminAccountPage(page,
            StringUtils.trimToNull(email), StringUtils.trimToNull(nickname));
        return TableDataInfo.build(result);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> adjust(PortalAdminAdjustBody body, Long operatorId) {
        if (body == null || body.getUserId() == null) {
            throw PortalApiException.fail("请选择要调整的门户账号");
        }
        int delta = body.getPoints() == null ? 0 : body.getPoints();
        if (delta == 0 || delta < -100000 || delta > 100000) {
            throw PortalApiException.fail(PortalConstants.MSG_ADJUST_POINTS_RULE);
        }
        String reason = StringUtils.trimToNull(body.getReason());
        if (reason == null) {
            throw PortalApiException.fail(PortalConstants.MSG_ADJUST_REASON_REQUIRED);
        }
        if (reason.length() < 2 || reason.length() > 100) {
            throw PortalApiException.fail(PortalConstants.MSG_ADJUST_REASON_RULE);
        }
        PortalCreditAccount before = creditService.getAccount(body.getUserId());
        if (before == null) {
            creditService.ensureAccount(body.getUserId(), null);
        }
        Long recordId = creditService.changePointsAsOperator(body.getUserId(), delta,
            PortalConstants.CHANGE_TYPE_ADMIN_ADJUST, reason, null, null, operatorId);
        if (recordId == null) {
            throw PortalApiException.fail(PortalConstants.MSG_ADJUST_NEGATIVE);
        }
        PortalCreditAccount after = creditService.getAccount(body.getUserId());
        log.info("后台调账 operator={} userId={} delta={} before={} after={} reason={}", operatorId,
            body.getUserId(), delta, before == null ? 0 : before.getPoints(),
            after == null ? 0 : after.getPoints(), reason);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("userId", String.valueOf(body.getUserId()));
        data.put("points", after == null ? 0 : after.getPoints());
        data.put("recordId", String.valueOf(recordId));
        return data;
    }

    @Override
    public TableDataInfo<PortalAdminRecordVo> recordPage(Long userId, String email, String changeType,
                                                         Long invocationId, String beginTime, String endTime,
                                                         Integer pageNum, Integer pageSize) {
        Page<PortalAdminRecordVo> page = newPage(pageNum, pageSize);
        return TableDataInfo.build(fillRecordLabels(
            recordMapper.selectAdminRecordPage(page, userId, StringUtils.trimToNull(email),
                StringUtils.trimToNull(changeType), invocationId, StringUtils.trimToNull(beginTime),
                StringUtils.trimToNull(endTime))));
    }

    @Override
    public List<PortalAdminRecordVo> recordExportList(Long userId, String email, String changeType, Long invocationId,
                                                      String beginTime, String endTime) {
        Page<PortalAdminRecordVo> page = new Page<>(1, EXPORT_LIMIT);
        return fillRecordLabels(recordMapper.selectAdminRecordPage(page, userId, StringUtils.trimToNull(email),
            StringUtils.trimToNull(changeType), invocationId, StringUtils.trimToNull(beginTime),
            StringUtils.trimToNull(endTime))).getRecords();
    }

    @Override
    public PortalReconcileVo reconcile() {
        PortalReconcileVo vo = new PortalReconcileVo();
        List<PortalAccountAuditVo> accounts = accountMapper.selectAccountAuditRows();
        Map<Long, List<PortalQuotaAnomalyVo>> quotaByUser = freeQuotaMapper.selectQuotaAuditRows().stream()
            .filter(PortalAdminBillingServiceImpl::isQuotaAnomaly)
            .collect(Collectors.groupingBy(PortalQuotaAnomalyVo::getUserId));
        vo.setCheckedAt(new SimpleDateFormat(TIME_PATTERN).format(new Date()));
        vo.setAccountCount(accounts.size());
        List<PortalReconcileVo.Anomaly> anomalies = new ArrayList<>();
        for (PortalAccountAuditVo row : accounts) {
            int points = nullToZero(row.getPoints());
            int ledgerSum = nullToZero(row.getLedgerSum());
            boolean pointsMismatch = points != ledgerSum;
            boolean earnedMismatch = nullToZero(row.getTotalEarned()) != nullToZero(row.getLedgerEarned());
            boolean usedMismatch = nullToZero(row.getTotalUsed()) != nullToZero(row.getLedgerUsed());
            List<PortalQuotaAnomalyVo> quotaRows = quotaByUser.getOrDefault(row.getUserId(), List.of());
            if (!pointsMismatch && !earnedMismatch && !usedMismatch && quotaRows.isEmpty()) {
                continue;
            }
            PortalReconcileVo.Anomaly anomaly = new PortalReconcileVo.Anomaly();
            anomaly.setUserId(row.getUserId());
            anomaly.setEmail(StringUtils.defaultIfBlank(row.getEmail(), row.getNickname()));
            anomaly.setPoints(points);
            anomaly.setLedgerSum(ledgerSum);
            anomaly.setDiff(points - ledgerSum);
            anomaly.setEarnedMismatch(earnedMismatch);
            anomaly.setUsedMismatch(usedMismatch);
            anomaly.setQuotaAnomalies(quotaRows.stream().map(PortalAdminBillingServiceImpl::toQuotaAnomaly)
                .collect(Collectors.toList()));
            anomaly.setQuotaSummary(quotaSummary(anomaly.getQuotaAnomalies()));
            anomalies.add(anomaly);
        }
        vo.setAnomalies(anomalies);
        vo.setOk(anomalies.isEmpty());
        return vo;
    }

    @Override
    public List<PortalReconcileVo.Anomaly> reconcileAnomaliesForExport() {
        PortalReconcileVo vo = reconcile();
        if (Boolean.TRUE.equals(vo.getOk())) {
            throw PortalApiException.fail(PortalConstants.MSG_NO_ANOMALY);
        }
        return vo.getAnomalies();
    }

    // ---------------- §6.4 调用记录 ----------------

    @Override
    public TableDataInfo<PortalAdminInvocationVo> invocationPage(Long userId, String email, Long agentId,
                                                                String agentName, String status, String outputFormat,
                                                                String requestNo, String keyword, String beginTime,
                                                                String endTime, Integer pageNum, Integer pageSize) {
        Page<PortalAdminInvocationVo> page = newPage(pageNum, pageSize);
        return TableDataInfo.build(fillInvocationLabels(invocationMapper.selectAdminPage(page, userId,
            StringUtils.trimToNull(email), agentId, StringUtils.trimToNull(agentName), StringUtils.trimToNull(status),
            StringUtils.trimToNull(outputFormat), StringUtils.trimToNull(requestNo), StringUtils.trimToNull(keyword),
            StringUtils.trimToNull(beginTime), StringUtils.trimToNull(endTime))));
    }

    @Override
    public List<PortalAdminInvocationVo> invocationExportList(Long userId, String email, Long agentId,
                                                             String agentName, String status, String outputFormat,
                                                             String requestNo, String keyword, String beginTime,
                                                             String endTime) {
        Page<PortalAdminInvocationVo> page = new Page<>(1, EXPORT_LIMIT);
        return fillInvocationLabels(invocationMapper.selectAdminPage(page, userId, StringUtils.trimToNull(email),
            agentId, StringUtils.trimToNull(agentName), StringUtils.trimToNull(status),
            StringUtils.trimToNull(outputFormat), StringUtils.trimToNull(requestNo), StringUtils.trimToNull(keyword),
            StringUtils.trimToNull(beginTime), StringUtils.trimToNull(endTime))).getRecords();
    }

    @Override
    public PortalAdminInvocationDetailVo invocationDetail(Long invocationId) {
        PortalInvocation row = invocationMapper.selectActiveById(invocationId);
        if (Objects.isNull(row)) {
            throw PortalApiException.notFound(PortalConstants.MSG_INVOCATION_NOT_FOUND);
        }
        PortalAdminInvocationDetailVo vo = new PortalAdminInvocationDetailVo();
        vo.setId(row.getId());
        vo.setRequestNo(row.getRequestNo());
        vo.setUserId(row.getUserId());
        vo.setAgentId(row.getAgentId());
        vo.setAgentName(row.getAgentName());
        vo.setOutputFormat(row.getOutputFormat());
        vo.setStatus(row.getStatus());
        vo.setStatusLabel(PortalConstants.INVOCATION_STATUS_LABELS.getOrDefault(row.getStatus(), row.getStatus()));
        vo.setCostPoints(nullToZero(row.getCostPoints()));
        vo.setCostQuota(nullToZero(row.getCostQuota()));
        vo.setRefundFlag("1".equals(row.getRefundFlag()));
        vo.setDurationMs(row.getDurationMs());
        vo.setFailReason(row.getFailReason());
        vo.setCreateTime(row.getCreateTime());
        vo.setFinishTime(row.getUpdateTime());
        vo.setTotalTokens(row.getTotalTokens());
        vo.setSessionId(row.getSessionId());
        vo.setMessageId(row.getMessageId());
        vo.setClientIp(row.getClientIp());
        vo.setInputValues(invokeService.parseInputValues(row.getInputJson()));
        String content = "1".equals(row.getStatus()) ? row.getResultContent() : null;
        vo.setContentOmitted(content != null && content.length() > RESULT_PREVIEW_LENGTH);
        vo.setResultContent(vo.getContentOmitted() ? content.substring(0, RESULT_PREVIEW_LENGTH) : content);
        List<PortalAdminRecordVo> records = recordMapper.selectByInvocation(row.getId());
        records.forEach(r -> r.setChangeTypeLabel(
            PortalConstants.CHANGE_TYPE_LABELS.getOrDefault(r.getChangeType(), r.getChangeType())));
        vo.setRecords(records);
        return vo;
    }

    @Override
    public Map<String, Object> reconcileTimeout() {
        return invokeService.compensateTimeoutsReport();
    }

    // ---------------- 内部工具 ----------------

    private void writeConfig(String configKey, String configName, String configValue) {
        if (configValue == null) {
            return;
        }
        // sys_config.config_key 无唯一索引、selectConfigByKey 用 selectOne：参数行只能由 V1.0.2 种子单一来源建行，
        // 这里只按 config_key 更新，缺行直接报未初始化，不做兜底 insert（乔峰 seq=331 第 3 条）
        PortalConfigRow existing = configMapper.selectByKey(configKey);
        if (existing == null) {
            log.warn("门户参数缺行 configKey={} expectedName={}", configKey, configName);
            throw PortalApiException.fail(PortalConstants.MSG_CONFIG_NOT_SEEDED + '：' + configKey);
        }
        SysConfigBo bo = new SysConfigBo();
        bo.setConfigId(existing.getConfigId());
        bo.setConfigKey(configKey);
        bo.setConfigValue(configValue);
        bo.setConfigName(StringUtils.defaultIfBlank(existing.getConfigName(), configName));
        configService.updateConfig(bo);
    }

    private static <T> Page<T> newPage(Integer pageNum, Integer pageSize) {
        return new Page<>(pageNum == null || pageNum < 1 ? 1 : pageNum,
            pageSize == null || pageSize < 1 ? 10 : Math.min(pageSize, MAX_PAGE_SIZE));
    }

    private IPage<PortalAdminRecordVo> fillRecordLabels(IPage<PortalAdminRecordVo> page) {
        page.getRecords().forEach(row -> row.setChangeTypeLabel(
            PortalConstants.CHANGE_TYPE_LABELS.getOrDefault(row.getChangeType(), row.getChangeType())));
        return page;
    }

    private IPage<PortalAdminInvocationVo> fillInvocationLabels(IPage<PortalAdminInvocationVo> page) {
        page.getRecords().forEach(row -> row.setStatusLabel(
            PortalConstants.INVOCATION_STATUS_LABELS.getOrDefault(row.getStatus(), row.getStatus())));
        return page;
    }

    private static boolean isQuotaAnomaly(PortalQuotaAnomalyVo row) {
        int used = nullToZero(row.getUsedCount());
        return used < 0 || used != row.expectedUsed();
    }

    private static PortalReconcileVo.QuotaAnomaly toQuotaAnomaly(PortalQuotaAnomalyVo row) {
        PortalReconcileVo.QuotaAnomaly anomaly = new PortalReconcileVo.QuotaAnomaly();
        anomaly.setAgentId(row.getAgentId());
        anomaly.setPeriod(row.getPeriod());
        anomaly.setUsedCount(row.getUsedCount());
        anomaly.setRefundCount(row.getRefundCount());
        anomaly.setExpectedUsed(row.expectedUsed());
        return anomaly;
    }

    private static String quotaSummary(List<PortalReconcileVo.QuotaAnomaly> rows) {
        if (rows == null || rows.isEmpty()) {
            return "";
        }
        return rows.stream().map(q -> q.getAgentId() + "/" + q.getPeriod() + " 记录"
            + nullToZero(q.getUsedCount()) + " 应为" + nullToZero(q.getExpectedUsed()))
            .collect(Collectors.joining("; "));
    }

    private static void checkPoints(Integer value) {
        if (value != null && (value < 0 || value > 100000)) {
            throw PortalApiException.fail(PortalConstants.MSG_RULE_POINTS_RULE);
        }
    }

    private static String boolText(Boolean value) {
        return value == null ? null : String.valueOf(value);
    }

    private static String numberText(Integer value) {
        return value == null ? null : String.valueOf(value);
    }

    private static Boolean bool(PortalConfigRow row) {
        if (row == null || StringUtils.isBlank(row.getConfigValue())) {
            return Boolean.FALSE;
        }
        String value = row.getConfigValue().trim();
        return "true".equalsIgnoreCase(value) || "1".equals(value) || "Y".equalsIgnoreCase(value);
    }

    private static Integer intValue(PortalConfigRow row) {
        if (row == null || StringUtils.isBlank(row.getConfigValue())) {
            return 0;
        }
        try {
            return Integer.parseInt(row.getConfigValue().trim());
        } catch (NumberFormatException e) {
            log.warn("参数 {} 值 {} 非整数，按 0 处理", row.getConfigKey(), row.getConfigValue());
            return 0;
        }
    }

    private static int nullToZero(Integer value) {
        return value == null ? 0 : value;
    }
}
