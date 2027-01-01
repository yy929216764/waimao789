package org.ruoyi.portal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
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
import org.ruoyi.portal.service.impl.PortalAdminBillingServiceImpl;
import org.ruoyi.portal.vo.PortalAccountAuditVo;
import org.ruoyi.portal.vo.PortalAdminInvocationDetailVo;
import org.ruoyi.portal.vo.PortalAdminRuleVo;
import org.ruoyi.portal.vo.PortalQuotaAnomalyVo;
import org.ruoyi.portal.vo.PortalReconcileVo;
import org.ruoyi.system.service.ISysConfigService;

import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * WP-06 后台计费契约单测（03 §6.2/§6.3/§6.4）：固定文案、调账记账、对账口径、详情截断。
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
@org.junit.jupiter.api.Tag("dev")
class PortalAdminBillingContractTest {

    @Mock
    private PortalConfigMapper configMapper;
    @Mock
    private ISysConfigService configService;
    @Mock
    private PortalCreditAccountMapper accountMapper;
    @Mock
    private PortalCreditRecordMapper recordMapper;
    @Mock
    private PortalFreeQuotaMapper freeQuotaMapper;
    @Mock
    private PortalInvocationMapper invocationMapper;
    @Mock
    private IPortalCreditService creditService;
    @Mock
    private IPortalInvokeService invokeService;

    private IPortalAdminBillingService service;

    @BeforeEach
    void setUp() {
        service = new PortalAdminBillingServiceImpl(configMapper, configService, accountMapper, recordMapper,
            freeQuotaMapper, invocationMapper, creditService, invokeService);
        when(freeQuotaMapper.selectQuotaAuditRows()).thenReturn(List.of());
        when(recordMapper.selectByInvocation(anyLong())).thenReturn(List.of());
    }

    // ---------------- §6.2 积分规则 ----------------

    @Test
    @DisplayName("规则详情：布尔/整数解析与最后维护人取最大更新时间")
    void ruleDetailParsesConfig() {
        when(configMapper.selectByKeys(any())).thenReturn(List.of(
            config(PortalConstants.CFG_REGISTER_GIFT_ENABLED, "true", "admin", days(3)),
            config(PortalConstants.CFG_REGISTER_GIFT_POINTS, "100", "admin", days(3)),
            config(PortalConstants.CFG_DAILY_GIFT_ENABLED, "false", "admin", days(3)),
            config(PortalConstants.CFG_DAILY_GIFT_POINTS, "10", "system", days(1)),
            config(PortalConstants.CFG_ANNOUNCEMENT_TEXT, "  公告正文  ", "system", days(1))));

        PortalAdminRuleVo vo = service.ruleDetail();
        assertTrue(vo.getRegisterGiftEnabled());
        assertEquals(100, vo.getRegisterGiftPoints());
        assertTrue(!vo.getDailyGiftEnabled());
        assertEquals(10, vo.getDailyGiftPoints());
        assertTrue(!vo.getAnnouncementEnabled());
        assertEquals("  公告正文  ", vo.getAnnouncementText());
        assertEquals("system", vo.getUpdatedBy());
        assertTrue(vo.getUpdatedTime().length() == 19);
    }

    @Test
    @DisplayName("规则保存：积分越界与公告超长固定文案；缺行只报未初始化、不兜底建行")
    void ruleUpdateValidatesAndUpserts() {
        PortalAdminRuleBody bad = new PortalAdminRuleBody();
        bad.setRegisterGiftPoints(200000);
        assertEquals(PortalConstants.MSG_RULE_POINTS_RULE, error(() -> service.ruleUpdate(bad)).getMessage());

        PortalAdminRuleBody longText = new PortalAdminRuleBody();
        longText.setAnnouncementText("经".repeat(121));
        assertEquals(PortalConstants.MSG_RULE_ANNOUNCEMENT_RULE, error(() -> service.ruleUpdate(longText)).getMessage());

        // sys_config.config_key 无唯一索引：缺行不得 insert（乔峰 seq=331 第 3 条）
        when(configMapper.selectByKey(PortalConstants.CFG_REGISTER_GIFT_POINTS)).thenReturn(null);
        PortalAdminRuleBody missing = new PortalAdminRuleBody();
        missing.setRegisterGiftPoints(120);
        assertEquals(PortalConstants.MSG_CONFIG_NOT_SEEDED + "：" + PortalConstants.CFG_REGISTER_GIFT_POINTS,
            error(() -> service.ruleUpdate(missing)).getMessage());
        verify(configService, never()).insertConfig(any());

        when(configMapper.selectByKey(PortalConstants.CFG_ANNOUNCEMENT_ENABLED))
            .thenReturn(config(PortalConstants.CFG_ANNOUNCEMENT_ENABLED, "false", "admin", days(2)));
        PortalAdminRuleBody body = new PortalAdminRuleBody();
        body.setAnnouncementEnabled(true);
        service.ruleUpdate(body);

        ArgumentCaptor<org.ruoyi.system.domain.bo.SysConfigBo> updated =
            ArgumentCaptor.forClass(org.ruoyi.system.domain.bo.SysConfigBo.class);
        verify(configService).updateConfig(updated.capture());
        assertEquals("true", updated.getValue().getConfigValue());
        assertEquals(5L, updated.getValue().getConfigId());
        verify(configService, never()).insertConfig(any());
    }

    // ---------------- §6.3 调账 ----------------

    @Test
    @DisplayName("调账：原因为空、积分非法、余额不足三条固定文案逐字一致")
    void adjustValidationTexts() {
        assertEquals(PortalConstants.MSG_ADJUST_REASON_REQUIRED,
            error(() -> service.adjust(adjust(9L, 10, "  "), 1L)).getMessage());
        assertEquals(PortalConstants.MSG_ADJUST_POINTS_RULE,
            error(() -> service.adjust(adjust(9L, 0, "运营补偿"), 1L)).getMessage());
        assertEquals(PortalConstants.MSG_ADJUST_POINTS_RULE,
            error(() -> service.adjust(adjust(9L, 200000, "运营补偿"), 1L)).getMessage());
        assertEquals(PortalConstants.MSG_ADJUST_REASON_RULE,
            error(() -> service.adjust(adjust(9L, 10, "短"), 1L)).getMessage());

        when(creditService.getAccount(9L)).thenReturn(account(5), account(5));
        when(creditService.changePointsAsOperator(eq(9L), eq(-10), eq("admin_adjust"), anyString(), isNull(),
            isNull(), eq(1L))).thenReturn(null);
        assertEquals(PortalConstants.MSG_ADJUST_NEGATIVE,
            error(() -> service.adjust(adjust(9L, -10, "误发回收"), 1L)).getMessage());
    }

    @Test
    @DisplayName("调账成功：写 admin_adjust 流水并返回调整后余额与流水号")
    void adjustSuccess() {
        when(creditService.getAccount(9L)).thenReturn(account(5), account(15));
        when(creditService.changePointsAsOperator(eq(9L), eq(10), eq("admin_adjust"), eq("活动补偿"), isNull(),
            isNull(), eq(1L))).thenReturn(888L);

        Map<String, Object> data = service.adjust(adjust(9L, 10, "活动补偿"), 1L);
        assertEquals("9", data.get("userId"));
        assertEquals(15, data.get("points"));
        assertEquals("888", data.get("recordId"));
        verify(creditService, never()).ensureAccount(anyLong(), any());
    }

    // ---------------- §6.3 对账 ----------------

    @Test
    @DisplayName("对账：余额与流水不符、额度净用量不符均进异常，全对平返回 ok=true")
    void reconcileDetectsAnomalies() {
        when(accountMapper.selectAccountAuditRows()).thenReturn(List.of(
            audit(9L, "ops@eztravia.com", 90, 80, 100, 10, 10),
            audit(10L, "ok@eztravia.com", 50, 50, 0, 0, 0)));
        PortalQuotaAnomalyVo quota = new PortalQuotaAnomalyVo();
        quota.setUserId(9L);
        quota.setAgentId(77L);
        quota.setPeriod("20270102");
        quota.setUsedCount(5);
        quota.setRefundCount(1);
        quota.setChargedCount(4);
        quota.setRefundedCount(2);
        when(freeQuotaMapper.selectQuotaAuditRows()).thenReturn(List.of(quota));

        PortalReconcileVo vo = service.reconcile();
        assertEquals(2, vo.getAccountCount());
        assertTrue(!vo.getOk());
        assertEquals(1, vo.getAnomalies().size());
        PortalReconcileVo.Anomaly anomaly = vo.getAnomalies().get(0);
        assertEquals(9L, anomaly.getUserId());
        assertEquals(10, anomaly.getDiff());
        assertTrue(anomaly.getEarnedMismatch());
        assertTrue(!anomaly.getUsedMismatch());
        assertEquals(1, anomaly.getQuotaAnomalies().size());
        assertEquals(2, anomaly.getQuotaAnomalies().get(0).getExpectedUsed());

        when(accountMapper.selectAccountAuditRows()).thenReturn(List.of(
            audit(10L, "ok@eztravia.com", 50, 50, 0, 0, 0)));
        when(freeQuotaMapper.selectQuotaAuditRows()).thenReturn(List.of());
        assertTrue(service.reconcile().getOk());
        assertEquals(PortalConstants.MSG_NO_ANOMALY, error(service::reconcileAnomaliesForExport).getMessage());
    }

    // ---------------- §6.4 调用记录 ----------------

    @Test
    @DisplayName("详情：正文超 20000 截断并标记，流水补齐类型标签")
    void invocationDetailTruncates() {
        PortalInvocation row = new PortalInvocation();
        row.setId(500L);
        row.setUserId(9L);
        row.setAgentId(77L);
        row.setAgentName("关税助手");
        row.setStatus("1");
        row.setOutputFormat("0");
        row.setRefundFlag("0");
        row.setCostPoints(5);
        row.setCostQuota(0);
        row.setInputJson("{\"hs\":\"8471\"}");
        row.setResultContent("结".repeat(20001));
        when(invocationMapper.selectActiveById(500L)).thenReturn(row);
        when(invokeService.parseInputValues(row.getInputJson())).thenReturn(Map.of("hs", "8471"));
        org.ruoyi.portal.vo.PortalAdminRecordVo record = new org.ruoyi.portal.vo.PortalAdminRecordVo();
        record.setChangeType("invoke");
        record.setPoints(-5);
        when(recordMapper.selectByInvocation(500L)).thenReturn(List.of(record));

        PortalAdminInvocationDetailVo vo = service.invocationDetail(500L);
        assertEquals(20000, vo.getResultContent().length());
        assertTrue(vo.getContentOmitted());
        assertEquals("成功", vo.getStatusLabel());
        assertEquals("8471", vo.getInputValues().get("hs"));
        assertEquals("调用扣减", vo.getRecords().get(0).getChangeTypeLabel());

        when(invocationMapper.selectActiveById(501L)).thenReturn(null);
        PortalApiException e = assertThrows(PortalApiException.class, () -> service.invocationDetail(501L));
        assertEquals(601, e.getCode());
        assertEquals(PortalConstants.MSG_INVOCATION_NOT_FOUND, e.getMessage());
    }

    @Test
    @DisplayName("超时补偿：直接复用调用服务的计数口径")
    void reconcileTimeoutDelegates() {
        when(invokeService.compensateTimeoutsReport()).thenReturn(Map.of("scanned", 3, "failedCount", 2,
            "timeoutCount", 1));
        assertEquals(3, service.reconcileTimeout().get("scanned"));
        verify(invokeService).compensateTimeoutsReport();
    }

    // ---------------- helpers ----------------

    private static PortalConfigRow config(String key, String value, String updateBy, Date updateTime) {
        PortalConfigRow row = new PortalConfigRow();
        row.setConfigId(5L);
        row.setConfigKey(key);
        row.setConfigValue(value);
        row.setConfigName(key);
        row.setUpdateBy(updateBy);
        row.setUpdateTime(updateTime);
        return row;
    }

    private static Date days(int ago) {
        return new Date(System.currentTimeMillis() - ago * 86400_000L);
    }

    private static PortalAdminAdjustBody adjust(Long userId, Integer points, String reason) {
        PortalAdminAdjustBody bo = new PortalAdminAdjustBody();
        bo.setUserId(userId);
        bo.setPoints(points);
        bo.setReason(reason);
        return bo;
    }

    private static PortalCreditAccount account(int points) {
        PortalCreditAccount account = new PortalCreditAccount();
        account.setUserId(9L);
        account.setPoints(points);
        account.setVersion(1);
        return account;
    }

    private static PortalAccountAuditVo audit(Long userId, String email, int points, int ledgerSum, int earned,
                                              int ledgerEarned, int used) {
        PortalAccountAuditVo row = new PortalAccountAuditVo();
        row.setUserId(userId);
        row.setEmail(email);
        row.setPoints(points);
        row.setLedgerSum(ledgerSum);
        row.setTotalEarned(earned);
        row.setLedgerEarned(ledgerEarned);
        row.setTotalUsed(used);
        row.setLedgerUsed(used);
        return row;
    }

    private static PortalApiException error(Runnable action) {
        return assertThrows(PortalApiException.class, action::run);
    }
}
