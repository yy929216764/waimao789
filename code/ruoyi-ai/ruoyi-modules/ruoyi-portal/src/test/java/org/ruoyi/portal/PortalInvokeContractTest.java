package org.ruoyi.portal;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.portal.billing.IPortalInvokeChannel;
import org.ruoyi.portal.billing.PortalIdemGuard;
import org.ruoyi.portal.billing.PortalInvokeTx;
import org.ruoyi.portal.billing.PortalRateLimiter;
import org.ruoyi.portal.bo.PortalInvokeBody;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalAgentContext;
import org.ruoyi.portal.domain.PortalAgentFieldDef;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.domain.PortalFreeQuota;
import org.ruoyi.portal.domain.PortalInvocation;
import org.ruoyi.portal.exception.PortalApiException;
import org.ruoyi.portal.mapper.PortalAgentMapper;
import org.ruoyi.portal.mapper.PortalFreeQuotaMapper;
import org.ruoyi.portal.mapper.PortalInvocationMapper;
import org.ruoyi.portal.service.IPortalCreditService;
import org.ruoyi.portal.service.impl.PortalInvokeServiceImpl;
import org.ruoyi.portal.vo.PortalQuoteVo;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * WP-05/06 报价、幂等、计费与取消的关键行为单测（契约 02 §5）。
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
@org.junit.jupiter.api.Tag("dev")
class PortalInvokeContractTest {

    @Mock
    private PortalAgentMapper agentMapper;
    @Mock
    private PortalInvocationMapper invocationMapper;
    @Mock
    private PortalFreeQuotaMapper freeQuotaMapper;
    @Mock
    private IPortalCreditService creditService;
    @Mock
    private PortalInvokeTx invokeTx;
    @Mock
    private PortalRateLimiter rateLimiter;
    @Mock
    private PortalIdemGuard idemGuard;
    @Mock
    private IPortalInvokeChannel channel;
    @Mock
    private ISysConfigService configService;

    private PortalInvokeServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalInvokeServiceImpl(agentMapper, invocationMapper, freeQuotaMapper, creditService,
            invokeTx, rateLimiter, idemGuard, channel, configService, new ObjectMapper());
        when(configService.selectConfigByKey(PortalConstants.CFG_INVOKE_TIMEOUT)).thenReturn("120");
        when(configService.selectConfigByKey(PortalConstants.CFG_INVOKE_MAX_INPUT_LENGTH)).thenReturn("4000");
        when(configService.selectConfigByKey(PortalConstants.CFG_INVOKE_MAX_RESULT_LENGTH)).thenReturn("200000");
        when(configService.selectConfigByKey(PortalConstants.CFG_RATE_USER_PER_MINUTE)).thenReturn("20");
        when(configService.selectConfigByKey(PortalConstants.CFG_RATE_GLOBAL_PER_MINUTE)).thenReturn("100");
        when(invocationMapper.selectTimeoutCandidates(any())).thenReturn(List.of());
        when(rateLimiter.allowUser(anyLong(), anyInt())).thenReturn(true);
        when(rateLimiter.allowGlobal(anyInt())).thenReturn(true);
        when(agentMapper.selectFieldDefs(anyLong())).thenReturn(List.of());
    }

    // ---------------- 报价 §5.1 ----------------

    @Test
    @DisplayName("报价：有可用免费额度 → free 且可调用")
    void quoteWithQuota() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 5, 10));
        when(creditService.getAccount(9L)).thenReturn(account(3));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 10, 4, 0));

        PortalQuoteVo vo = service.quote(9L, 1L);
        assertEquals("free", vo.getCostPreview());
        assertTrue(vo.getCanInvoke());
        assertEquals(6, vo.getFreeQuota().getRemaining());
        assertEquals(0, vo.getShortagePoints());
    }

    @Test
    @DisplayName("报价：额度用尽且余额不足 → points 与差额")
    void quoteInsufficientPoints() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "1", 5, 20));
        when(creditService.getAccount(9L)).thenReturn(account(3));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 20, 20, 0));

        PortalQuoteVo vo = service.quote(9L, 1L);
        assertEquals("points", vo.getCostPreview());
        assertFalse(vo.getCanInvoke());
        assertEquals(2, vo.getShortagePoints());
        assertEquals(PortalConstants.QUOTA_PERIOD_ALL, vo.getFreeQuota().getPeriod());
    }

    @Test
    @DisplayName("报价：pointsPerCall=0 且无额度 → free_tool；不限类型 remaining=-1")
    void quoteFreeToolAndUnlimited() {
        when(agentMapper.selectAgentContext(2L)).thenReturn(agent(2L, "1", 0, 20));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(2L), anyString())).thenReturn(quota(78L, 20, 20, 0));
        when(creditService.getAccount(9L)).thenReturn(account(0));
        PortalQuoteVo freeTool = service.quote(9L, 2L);
        assertEquals("free_tool", freeTool.getCostPreview());
        assertTrue(freeTool.getCanInvoke());

        PortalAgentContext unlimited = agent(3L, "2", 5, 0);
        when(agentMapper.selectAgentContext(3L)).thenReturn(unlimited);
        when(invocationMapper.countQuotaUsed(9L, 3L)).thenReturn(4L);
        PortalQuoteVo vo = service.quote(9L, 3L);
        assertEquals(-1, vo.getFreeQuota().getRemaining());
        assertEquals(4, vo.getFreeQuota().getUsedCount());
        assertEquals("free", vo.getCostPreview());
    }

    @Test
    @DisplayName("报价：智能体下架 → 601 该工具已下架或不存在")
    void quoteOffline() {
        PortalAgentContext offline = agent(4L, "0", 5, 10);
        offline.setPublishStatus("2");
        when(agentMapper.selectAgentContext(4L)).thenReturn(offline);
        PortalApiException e = assertThrows(PortalApiException.class, () -> service.quote(9L, 4L));
        assertEquals(601, e.getCode());
        assertEquals(PortalConstants.MSG_TOOL_OFFLINE, e.getMessage());
    }

    // ---------------- 入参校验 §5.2 ③ ----------------

    @Test
    @DisplayName("调用：select 取值越界与必填缺失按 500 固定文案返回")
    void invokeFieldValidation() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 1, 10));
        PortalAgentFieldDef select = new PortalAgentFieldDef();
        select.setFieldKey("mode");
        select.setFieldLabel("模式");
        select.setFieldType("select");
        select.setRequired("1");
        select.setOptionsJson("[\"a\",\"b\"]");
        when(agentMapper.selectFieldDefs(1L)).thenReturn(List.of(select));

        PortalApiException bad = assertThrows(PortalApiException.class,
            () -> service.invoke(9L, invokeBody(1L, "req-1", Map.of("mode", "z"))));
        assertEquals(500, bad.getCode());
        assertEquals("模式取值不在可选范围内", bad.getMessage());

        PortalApiException missing = assertThrows(PortalApiException.class,
            () -> service.invoke(9L, invokeBody(1L, "req-2", Map.of())));
        assertEquals("请填写模式", missing.getMessage());
    }

    @Test
    @DisplayName("调用：options_json 为对象数组（label/value）时按 value 校验放行")
    void invokeFieldOptionsAcceptObjectForm() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 6, 2));
        when(creditService.getAccount(9L)).thenReturn(account(100));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 2, 0, 0));
        PortalAgentFieldDef language = new PortalAgentFieldDef();
        language.setFieldKey("language");
        language.setFieldLabel("目标语言");
        language.setFieldType("select");
        language.setRequired("1");
        language.setOptionsJson("[{\"label\":\"英语\",\"value\":\"英语\"}]");
        when(agentMapper.selectFieldDefs(1L)).thenReturn(List.of(language));
        when(invokeTx.createAndCharge(eq(9L), any(), any(), eq("req-obj"), any(), any(), eq(0), eq(77L), eq(1)))
            .thenReturn(invocation(700L, "0", null));

        Object result = service.invoke(9L, invokeBody(1L, "req-obj", Map.of("language", "英语")));
        assertInstanceOf(SseEmitter.class, result);

        when(invocationMapper.selectByRequestNo("req-bad")).thenReturn(null);
        assertEquals("目标语言取值不在可选范围内", assertThrows(PortalApiException.class,
            () -> service.invoke(9L, invokeBody(1L, "req-bad", Map.of("language", "德语")))).getMessage());
    }

    // ---------------- 幂等 §5.4 ----------------
    @Test
    @DisplayName("幂等：处理中原记录 → 500 该请求正在处理中并带 invocationId，不重复扣费")
    void idempotencyProcessing() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 5, 10));
        PortalInvocation running = invocation(500L, "0", null);
        when(invocationMapper.selectByRequestNo("req-9")).thenReturn(running);

        Object result = service.invoke(9L, invokeBody(1L, "req-9", Map.of()));
        R<?> r = assertInstanceOf(R.class, result);
        assertEquals(500, r.getCode());
        assertEquals(PortalConstants.MSG_REQUEST_PROCESSING, r.getMsg());
        assertEquals("500", ((Map<?, ?>) r.getData()).get("invocationId"));
        verify(invokeTx, never()).createAndCharge(any(), any(), any(), any(), any(), any(),
            anyInt(), any(), anyInt());
    }

    @Test
    @DisplayName("幂等：原记录已成功 → 直接重放 SSE，不二次扣费")
    void idempotencyReplaySuccess() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 5, 10));
        PortalInvocation done = invocation(501L, "1", null);
        done.setInputJson("{}");
        done.setResultContent("既有结果全文");
        when(invocationMapper.selectByRequestNo("req-10")).thenReturn(done);

        Object result = service.invoke(9L, invokeBody(1L, "req-10", Map.of()));
        assertInstanceOf(SseEmitter.class, result);
        verify(invokeTx, never()).createAndCharge(any(), any(), any(), any(), any(), any(),
            anyInt(), any(), anyInt());
    }

    @Test
    @DisplayName("幂等：原记录已失败 → 500 退回文案与状态；不同入参 → 请求号已被使用")
    void idempotencyTerminalAndMismatch() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 5, 10));
        PortalInvocation failed = invocation(502L, "2", PortalConstants.FAIL_REASON_TIMEOUT);
        failed.setInputJson("{}");
        when(invocationMapper.selectByRequestNo("req-11")).thenReturn(failed);
        R<?> r = assertInstanceOf(R.class, service.invoke(9L, invokeBody(1L, "req-11", Map.of())));
        assertEquals(PortalConstants.MSG_MODEL_TIMEOUT, r.getMsg());
        assertEquals("2", ((Map<?, ?>) r.getData()).get("status"));

        when(invocationMapper.selectByRequestNo("req-12")).thenReturn(failed);
        PortalAgentFieldDef k = new PortalAgentFieldDef();
        k.setFieldKey("k");
        k.setFieldLabel("参数K");
        k.setFieldType("text");
        k.setRequired("0");
        when(agentMapper.selectFieldDefs(1L)).thenReturn(List.of(k));
        R<?> mismatch = assertInstanceOf(R.class, service.invoke(9L, invokeBody(1L, "req-12", Map.of("k", "v"))));
        assertEquals(PortalConstants.MSG_REQUEST_NO_USED, mismatch.getMsg());
    }

    // ---------------- 计费顺序 §2.3 ----------------

    @Test
    @DisplayName("计费：先额度后积分；额度可用时 costQuota=1 且不扣积分")
    void chargeQuotaFirst() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "0", 5, 10));
        when(creditService.getAccount(9L)).thenReturn(account(100));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 10, 3, 0));
        when(invokeTx.createAndCharge(eq(9L), any(), any(), eq("req-13"), any(), any(), eq(0), eq(77L), eq(1)))
            .thenReturn(invocation(600L, "0", null));

        Object result = service.invoke(9L, invokeBody(1L, "req-13", Map.of()));
        assertInstanceOf(SseEmitter.class, result);
        verify(invokeTx).createAndCharge(eq(9L), any(), any(), eq("req-13"), any(), any(), eq(0), eq(77L), eq(1));
        verify(idemGuard).mark(eq("req-13"), eq(600L), eq(120));
    }

    @Test
    @DisplayName("计费：无额度且余额不足 → 500 积分不足，还差 N 积分，且不建记录")
    void chargeInsufficient() {
        when(agentMapper.selectAgentContext(1L)).thenReturn(agent(1L, "1", 8, 20));
        when(creditService.getAccount(9L)).thenReturn(account(3));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 20, 20, 0));

        R<?> r = assertInstanceOf(R.class, service.invoke(9L, invokeBody(1L, "req-14", Map.of())));
        assertEquals(500, r.getCode());
        assertEquals("积分不足，还差 5 积分", r.getMsg());
        verify(invokeTx, never()).createAndCharge(any(), any(), any(), any(), any(), any(),
            anyInt(), any(), anyInt());
    }

    // ---------------- 结果与取消 §5.5/§5.6 ----------------

    @Test
    @DisplayName("结果与取消：非本人 403，非生成中不可取消")
    void detailAndCancelGuards() {
        PortalInvocation other = invocation(700L, "1", null);
        other.setUserId(8888L);
        when(invocationMapper.selectActiveById(700L)).thenReturn(other);
        assertEquals(403, assertThrows(PortalApiException.class, () -> service.detail(9L, 700L)).getCode());
        assertEquals(403, assertThrows(PortalApiException.class, () -> service.cancel(9L, 700L)).getCode());

        PortalInvocation mine = invocation(701L, "1", null);
        when(invocationMapper.selectActiveById(701L)).thenReturn(mine);
        assertEquals(PortalConstants.MSG_NOT_CANCELLABLE,
            assertThrows(PortalApiException.class, () -> service.cancel(9L, 701L)).getMessage());
        verify(invokeTx, never()).refundAndFail(any(), anyString(), anyString(), any(), anyString());
    }

    @Test
    @DisplayName("结果与取消：记录不存在 → 601 调用记录不存在或已删除（非「工具已下架」）")
    void detailAndCancelMissingRecord() {
        when(invocationMapper.selectActiveById(999L)).thenReturn(null);
        PortalApiException onDetail = assertThrows(PortalApiException.class, () -> service.detail(9L, 999L));
        assertEquals(601, onDetail.getCode());
        assertEquals(PortalConstants.MSG_INVOCATION_NOT_FOUND, onDetail.getMessage());
        PortalApiException onCancel = assertThrows(PortalApiException.class, () -> service.cancel(9L, 999L));
        assertEquals(601, onCancel.getCode());
        assertEquals(PortalConstants.MSG_INVOCATION_NOT_FOUND, onCancel.getMessage());
        verify(invokeTx, never()).refundAndFail(any(), anyString(), anyString(), any(), anyString());
    }

    @Test
    @DisplayName("超时补偿：逐条退回并计数，已终态记录不计入")
    void compensateCountsOnlyFresh() {
        when(invocationMapper.selectTimeoutCandidates(any()))
            .thenReturn(List.of(invocation(800L, "0", null), invocation(801L, "0", null)));
        when(invokeTx.refundAndFail(any(), eq("2"), eq(PortalConstants.FAIL_REASON_COMPENSATED), anyInt(),
            eq(PortalConstants.MSG_MODEL_TIMEOUT))).thenReturn(true, false);
        assertEquals(1, service.compensateTimeouts());

        // 有效超时按行在 SQL 内计算，应用侧截止时间传入当前时刻（而非 config 超时 + 60s 之前）
        org.mockito.ArgumentCaptor<Date> deadlineCaptor = org.mockito.ArgumentCaptor.forClass(Date.class);
        verify(invocationMapper).selectTimeoutCandidates(deadlineCaptor.capture());
        long skewMs = Math.abs(System.currentTimeMillis() - deadlineCaptor.getValue().getTime());
        assertTrue(skewMs < 5000L, "deadline should be around now, skew=" + skewMs);
    }

    // ---------------- R-01-03 RO-03：按智能体有效超时与模式 B 透传 ----------------

    @Test
    @DisplayName("超时：timeout_seconds=300 → 锁 TTL 300s、请求预算 300000ms，并透传 accessMode/platformAppCode")
    void effectiveTimeoutAndModeBPassedToChannel() throws Exception {
        PortalAgentContext ctx = agent(1L, "0", 5, 10);
        ctx.setTimeoutSeconds(300);
        ctx.setAccessMode("1");
        ctx.setPlatformAppCode("app-12345678");
        when(agentMapper.selectAgentContext(1L)).thenReturn(ctx);
        when(creditService.getAccount(9L)).thenReturn(account(100));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 10, 0, 0));
        PortalInvocation created = invocation(610L, "0", null);
        created.setInputJson("{\"country\":\"KZ\"}");
        when(invokeTx.createAndCharge(eq(9L), any(), any(), eq("req-300"), any(), any(), eq(0), eq(77L), eq(1)))
            .thenReturn(created);
        java.util.concurrent.CountDownLatch invoked = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.atomic.AtomicReference<IPortalInvokeChannel.Request> captured =
            new java.util.concurrent.atomic.AtomicReference<>();
        when(channel.invoke(any())).thenAnswer(answer -> {
            captured.set(answer.getArgument(0, IPortalInvokeChannel.Request.class));
            invoked.countDown();
            return IPortalInvokeChannel.Outcome.ok("结果", 12, 40, "test-channel");
        });

        Object result = service.invoke(9L, invokeBody(1L, "req-300", Map.of("country", "KZ")));
        assertInstanceOf(SseEmitter.class, result);
        assertTrue(invoked.await(5, java.util.concurrent.TimeUnit.SECONDS), "channel should be invoked");
        IPortalInvokeChannel.Request request = captured.get();
        assertEquals(300_000, request.getTimeoutMs());
        assertEquals("1", request.getAccessMode());
        assertEquals("app-12345678", request.getPlatformAppCode());
        assertEquals("KZ", request.getInputs().get("country"));
        verify(idemGuard).mark(eq("req-300"), eq(610L), eq(300));
        verify(invokeTx).createAndCharge(eq(9L), any(), any(), eq("req-300"), any(), any(), eq(0), eq(77L), eq(1));
    }

    @Test
    @DisplayName("超时：timeout_seconds 脏值（5）→ 回退 portal.invoke.timeout 配置值")
    void dirtyTimeoutSecondsFallsBackToConfig() {
        when(configService.selectConfigByKey(PortalConstants.CFG_INVOKE_TIMEOUT)).thenReturn("45");
        PortalAgentContext ctx = agent(1L, "0", 5, 10);
        ctx.setTimeoutSeconds(5);
        when(agentMapper.selectAgentContext(1L)).thenReturn(ctx);
        when(creditService.getAccount(9L)).thenReturn(account(100));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 10, 0, 0));
        when(invokeTx.createAndCharge(eq(9L), any(), any(), eq("req-dirty"), any(), any(), eq(0), eq(77L), eq(1)))
            .thenReturn(invocation(611L, "0", null));

        Object result = service.invoke(9L, invokeBody(1L, "req-dirty", Map.of()));
        assertInstanceOf(SseEmitter.class, result);
        verify(idemGuard).mark(eq("req-dirty"), eq(611L), eq(45));
    }

    @Test
    @DisplayName("超时：timeout_seconds 越界（601）→ 回退默认 120")
    void outOfRangeTimeoutSecondsFallsBackToDefault() {
        PortalAgentContext ctx = agent(1L, "0", 5, 10);
        ctx.setTimeoutSeconds(601);
        when(agentMapper.selectAgentContext(1L)).thenReturn(ctx);
        when(creditService.getAccount(9L)).thenReturn(account(100));
        when(freeQuotaMapper.selectByUserAgentPeriod(eq(9L), eq(1L), anyString())).thenReturn(quota(77L, 10, 0, 0));
        when(invokeTx.createAndCharge(eq(9L), any(), any(), eq("req-601"), any(), any(), eq(0), eq(77L), eq(1)))
            .thenReturn(invocation(612L, "0", null));

        Object result = service.invoke(9L, invokeBody(1L, "req-601", Map.of()));
        assertInstanceOf(SseEmitter.class, result);
        verify(idemGuard).mark(eq("req-601"), eq(612L), eq(120));
    }

    // ---------------- helpers ----------------

    private static PortalInvokeBody invokeBody(Long agentId, String requestNo, Map<String, Object> inputs) {
        PortalInvokeBody body = new PortalInvokeBody();
        body.setAgentId(agentId);
        body.setRequestNo(requestNo);
        body.setInputs(new HashMap<>(inputs));
        return body;
    }

    private static PortalAgentContext agent(Long id, String quotaType, int pointsPerCall, int quotaCount) {
        PortalAgentContext ctx = new PortalAgentContext();
        ctx.setAgentId(id);
        ctx.setAgentName("智能体" + id);
        ctx.setAgentStatus("0");
        ctx.setSlug("agent-" + id);
        ctx.setPublishStatus("0");
        ctx.setExtDelFlag("0");
        ctx.setCategoryStatus("0");
        ctx.setOutputFormat("0");
        ctx.setPointsPerCall(pointsPerCall);
        ctx.setQuotaType(quotaType);
        ctx.setQuotaCount(quotaCount);
        return ctx;
    }

    private static PortalCreditAccount account(int points) {
        PortalCreditAccount account = new PortalCreditAccount();
        account.setUserId(9L);
        account.setPoints(points);
        return account;
    }

    private static PortalFreeQuota quota(Long id, int total, int used, int refund) {
        PortalFreeQuota quota = new PortalFreeQuota();
        quota.setId(id);
        quota.setUserId(9L);
        quota.setAgentId(1L);
        quota.setTotalCount(total);
        quota.setUsedCount(used);
        quota.setRefundCount(refund);
        quota.setPeriod("ALL");
        return quota;
    }

    private static PortalInvocation invocation(Long id, String status, String failReason) {
        PortalInvocation row = new PortalInvocation();
        row.setId(id);
        row.setUserId(9L);
        row.setAgentId(1L);
        row.setAgentName("智能体1");
        row.setRequestNo("req-x");
        row.setStatus(status);
        row.setFailReason(failReason);
        row.setOutputFormat("0");
        row.setCostPoints(5);
        row.setCostQuota(0);
        row.setRefundFlag("0");
        row.setInputJson("{}");
        row.setCreateTime(new Date());
        return row;
    }

}
