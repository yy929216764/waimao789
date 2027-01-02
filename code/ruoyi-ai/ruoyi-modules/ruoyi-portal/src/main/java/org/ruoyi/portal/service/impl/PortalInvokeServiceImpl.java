package org.ruoyi.portal.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.common.core.domain.R;
import org.ruoyi.common.core.utils.ServletUtils;
import org.ruoyi.common.core.utils.StringUtils;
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
import org.ruoyi.portal.service.IPortalInvokeService;
import org.ruoyi.portal.vo.PortalInvocationDetailVo;
import org.ruoyi.portal.vo.PortalQuoteVo;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.text.SimpleDateFormat;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * 调用与计费实现：前置校验 → 幂等 → 限流 → 先额度后积分 → SSE（meta/content/done|error + keepalive）→ 终态与全额退回。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PortalInvokeServiceImpl implements IPortalInvokeService {

    private static final int KEEPALIVE_SECONDS = 15;
    private static final long SSE_EXTRA_MILLIS = 60_000L;

    private final PortalAgentMapper agentMapper;
    private final PortalInvocationMapper invocationMapper;
    private final PortalFreeQuotaMapper freeQuotaMapper;
    private final IPortalCreditService creditService;
    private final PortalInvokeTx invokeTx;
    private final PortalRateLimiter rateLimiter;
    private final PortalIdemGuard idemGuard;
    private final IPortalInvokeChannel invokeChannel;
    private final org.ruoyi.system.service.ISysConfigService configService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    private final ExecutorService modelPool = new ThreadPoolExecutor(4, 32, 60L, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(256), r -> {
        Thread t = new Thread(r, "portal-invoke-");
        t.setDaemon(true);
        return t;
    }, new ThreadPoolExecutor.CallerRunsPolicy());

    private final ScheduledExecutorService keepalivePool = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "portal-sse-keepalive-");
        t.setDaemon(true);
        return t;
    });

    /** 运行中的调用，用于取消时中断通道线程 */
    private final Map<Long, Future<?>> running = new ConcurrentHashMap<>();

    @Override
    public PortalQuoteVo quote(Long userId, Long agentId) {
        PortalAgentContext ctx = requireOnlineAgent(agentId);
        PortalCreditAccount account = creditService.getAccount(userId);
        int balance = account == null || account.getPoints() == null ? 0 : account.getPoints();
        PortalQuoteVo vo = new PortalQuoteVo();
        vo.setAgentId(ctx.getAgentId());
        vo.setSlug(ctx.getSlug());
        vo.setAgentName(ctx.getAgentName());
        vo.setPointsPerCall(nullToZero(ctx.getPointsPerCall()));
        vo.setQuotaType(ctx.getQuotaType());
        vo.setBalance(balance);
        QuotePlan plan = planQuote(userId, ctx);
        vo.setFreeQuota(plan.freeQuota());
        if ("2".equals(ctx.getQuotaType()) || plan.freeQuota().getRemaining() > 0) {
            vo.setCostPreview("free");
        } else if (nullToZero(ctx.getPointsPerCall()) <= 0) {
            vo.setCostPreview("free_tool");
        } else {
            vo.setCostPreview("points");
        }
        boolean insufficient = "points".equals(vo.getCostPreview()) && balance < vo.getPointsPerCall();
        vo.setCanInvoke(!insufficient);
        vo.setShortagePoints(insufficient ? vo.getPointsPerCall() - balance : 0);
        return vo;
    }

    @Override
    public Object invoke(Long userId, PortalInvokeBody body) {
        compensateTimeouts();
        if (body == null || body.getAgentId() == null) {
            throw PortalApiException.notFound(PortalConstants.MSG_TOOL_OFFLINE);
        }
        String requestNo = StringUtils.trimToNull(body.getRequestNo());
        if (requestNo == null) {
            // 02 §1.3 未定义缺少幂等号的文案，登记为契约缺口
            throw PortalApiException.fail("缺少请求号，请重试");
        }
        PortalAgentContext ctx = requireOnlineAgent(body.getAgentId());
        List<PortalAgentFieldDef> defs = agentMapper.selectFieldDefs(ctx.getAgentId());
        Map<String, Object> inputs = validateInputs(defs, body.getInputs());

        Object replay = handleReplay(userId, ctx, requestNo, inputs);
        if (replay != null) {
            return replay;
        }

        int timeoutSeconds = effectiveTimeoutSeconds(ctx);
        if (!rateLimiter.allowUser(userId, intConfig(PortalConstants.CFG_RATE_USER_PER_MINUTE, 20))
            || !rateLimiter.allowGlobal(intConfig(PortalConstants.CFG_RATE_GLOBAL_PER_MINUTE, 100))) {
            throw PortalApiException.fail(PortalConstants.MSG_RATE_LIMITED);
        }

        QuotePlan plan = planQuote(userId, ctx);
        int points = nullToZero(ctx.getPointsPerCall());
        boolean useQuota = !"2".equals(ctx.getQuotaType()) && plan.freeQuota().getRemaining() > 0;
        int costQuota = useQuota ? 1 : 0;
        int costPoints = costQuota == 1 || points <= 0 ? 0 : points;
        int balance = plan.balance();
        if (costPoints > 0 && balance < costPoints) {
            return insufficient(costPoints - balance);
        }

        PortalInvocation invocation;
        try {
            invocation = invokeTx.createAndCharge(userId, null, ctx, requestNo, writeJson(inputs),
                clientIp(), costPoints, plan.quotaId(), costQuota);
        } catch (PortalInvokeTx.PortalQuotaRaceException e) {
            // 并发把额度/余额扣完：重新报价给出差额
            QuotePlan again = planQuote(userId, ctx);
            int shortage = Math.max(points - again.balance(), 1);
            return insufficient(shortage);
        }
        idemGuard.mark(requestNo, invocation.getId(), timeoutSeconds);

        return stream(invocation, ctx, timeoutSeconds, body.getStubScenario());
    }

    @Override
    public PortalInvocationDetailVo detail(Long userId, Long invocationId) {
        PortalInvocation row = invocationMapper.selectActiveById(invocationId);
        if (Objects.isNull(row)) {
            throw PortalApiException.notFound(PortalConstants.MSG_INVOCATION_NOT_FOUND);
        }
        if (!Objects.equals(row.getUserId(), userId)) {
            throw PortalApiException.forbidden(PortalConstants.MSG_FORBIDDEN);
        }
        PortalInvocationDetailVo vo = new PortalInvocationDetailVo();
        vo.setId(row.getId());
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
        vo.setRequestNo(row.getRequestNo());
        vo.setTotalTokens(row.getTotalTokens());
        vo.setSessionId(row.getSessionId());
        vo.setMessageId(row.getMessageId());
        vo.setInputValues(parseInputs(row.getInputJson()));
        boolean success = "1".equals(row.getStatus());
        vo.setResultContent(success ? row.getResultContent() : null);
        vo.setContentOmitted(success && StringUtils.isNotBlank(row.getResultContent())
            && row.getResultContent().length() >= intConfig(PortalConstants.CFG_INVOKE_MAX_RESULT_LENGTH, 200000));
        return vo;
    }

    @Override
    public void cancel(Long userId, Long invocationId) {
        PortalInvocation row = invocationMapper.selectActiveById(invocationId);
        if (Objects.isNull(row)) {
            throw PortalApiException.notFound(PortalConstants.MSG_INVOCATION_NOT_FOUND);
        }
        if (!Objects.equals(row.getUserId(), userId)) {
            throw PortalApiException.forbidden(PortalConstants.MSG_FORBIDDEN);
        }
        if (!"0".equals(row.getStatus())) {
            throw PortalApiException.fail(PortalConstants.MSG_NOT_CANCELLABLE);
        }
        boolean done = invokeTx.refundAndFail(row, "2", PortalConstants.FAIL_REASON_CANCELLED,
            elapsedOf(row), PortalConstants.MSG_INVOKE_CANCELLED);
        if (!done) {
            throw PortalApiException.fail(PortalConstants.MSG_NOT_CANCELLABLE);
        }
        Future<?> future = running.remove(invocationId);
        if (future != null) {
            future.cancel(true);
        }
    }

    @Override
    public int compensateTimeouts() {
        Object failed = compensateTimeoutsReport().get("failedCount");
        return failed instanceof Integer value ? value : 0;
    }

    @Override
    public Map<String, Object> compensateTimeoutsReport() {
        // 有效超时按行计算（timeout_seconds 合法 30–600 优先，否则 portal.invoke.timeout/120），
        // 阈值 = 有效超时 + 60s（02 §9.5 / §5.3），SQL 内以 now() 比较，这里只卡 create_time 上限。
        Date deadline = new Date();
        List<PortalInvocation> candidates = invocationMapper.selectTimeoutCandidates(deadline);
        int failed = 0;
        int skipped = 0;
        for (PortalInvocation row : candidates) {
            // 02 §5.3：补偿统一置「2 失败 / 调用超时补偿」并全额退回
            if (invokeTx.refundAndFail(row, "2", PortalConstants.FAIL_REASON_COMPENSATED, elapsedOf(row),
                PortalConstants.MSG_MODEL_TIMEOUT)) {
                failed++;
            } else {
                // 已被成功/取消链路改写终态，不重复退
                skipped++;
            }
        }
        if (failed > 0) {
            log.info("门户调用超时补偿 {} 条", failed);
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("scanned", candidates.size());
        data.put("failedCount", failed);
        data.put("timeoutCount", skipped);
        return data;
    }

    @Override
    public Map<String, Object> parseInputValues(String inputJson) {
        return parseInputs(inputJson);
    }

    // ---------------- 内部实现 ----------------

    private Object handleReplay(Long userId, PortalAgentContext ctx, String requestNo, Map<String, Object> inputs) {
        PortalInvocation existing = invocationMapper.selectByRequestNo(requestNo);
        if (Objects.isNull(existing)) {
            return null;
        }
        if (!Objects.equals(existing.getUserId(), userId)) {
            throw PortalApiException.forbidden(PortalConstants.MSG_FORBIDDEN);
        }
        boolean sameRequest = Objects.equals(existing.getAgentId(), ctx.getAgentId())
            && Objects.equals(existing.getInputJson(), writeJson(inputs));
        if (!sameRequest) {
            return usedRequestNo(existing.getId());
        }
        return switch (StringUtils.defaultString(existing.getStatus())) {
            case "1" -> streamReplay(existing);
            case "0" -> processing(existing.getId());
            default -> terminal(existing);
        };
    }

    private R<Map<String, Object>> insufficient(int shortage) {
        return R.fail(500, String.format(PortalConstants.MSG_INSUFFICIENT_POINTS, shortage));
    }

    private R<Map<String, Object>> processing(Long invocationId) {
        R<Map<String, Object>> fail = R.fail(500, PortalConstants.MSG_REQUEST_PROCESSING);
        fail.setData(Map.of("invocationId", String.valueOf(invocationId)));
        return fail;
    }

    private R<Map<String, Object>> usedRequestNo(Long invocationId) {
        R<Map<String, Object>> fail = R.fail(500, PortalConstants.MSG_REQUEST_NO_USED);
        fail.setData(Map.of("invocationId", String.valueOf(invocationId)));
        return fail;
    }

    private R<Map<String, Object>> terminal(PortalInvocation existing) {
        R<Map<String, Object>> fail = R.fail(500, errorTextOf(existing.getFailReason()));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("invocationId", String.valueOf(existing.getId()));
        data.put("status", existing.getStatus());
        fail.setData(data);
        return fail;
    }

    private static String errorTextOf(String failReason) {
        String reason = StringUtils.defaultString(failReason);
        if (reason.contains("超时") || reason.contains("补偿")) {
            return PortalConstants.MSG_MODEL_TIMEOUT;
        }
        if (reason.contains("取消")) {
            return PortalConstants.MSG_INVOKE_CANCELLED;
        }
        if (reason.contains("为空")) {
            return PortalConstants.MSG_MODEL_EMPTY;
        }
        return PortalConstants.MSG_MODEL_FAIL;
    }

    private SseEmitter streamReplay(PortalInvocation existing) {
        SseEmitter emitter = new SseEmitter(30_000L);
        try {
            sendMeta(emitter, existing);
            sendContent(emitter, existing.getId(), StringUtils.defaultString(existing.getResultContent()));
            Map<String, Object> done = new LinkedHashMap<>();
            done.put("invocationId", String.valueOf(existing.getId()));
            done.put("status", "1");
            done.put("costPoints", nullToZero(existing.getCostPoints()));
            done.put("costQuota", nullToZero(existing.getCostQuota()));
            done.put("durationMs", nullToZero(existing.getDurationMs()));
            done.put("finishTime", format(existing.getUpdateTime()));
            done.put("replayed", true);
            emitter.send(SseEmitter.event().name("done").data(writeJson(done)));
            emitter.complete();
        } catch (Exception e) {
            emitter.completeWithError(e);
        }
        return emitter;
    }

    private SseEmitter stream(PortalInvocation invocation, PortalAgentContext ctx, int timeoutSeconds,
                              String stubScenario) {
        int budgetMs = timeoutSeconds * 1000;
        SseEmitter emitter = new SseEmitter(budgetMs + SSE_EXTRA_MILLIS);
        ScheduledFuture<?> keepalive = keepalivePool.scheduleAtFixedRate(() -> {
            try {
                emitter.send(SseEmitter.event().comment("keepalive"));
            } catch (Exception e) {
                // 流已关闭，保活任务自行退出
            }
        }, KEEPALIVE_SECONDS, KEEPALIVE_SECONDS, TimeUnit.SECONDS);

        Future<?> task = modelPool.submit(() -> {
            try {
                sendMeta(emitter, invocation);
                IPortalInvokeChannel.Request request = new IPortalInvokeChannel.Request();
                request.setInvocationId(invocation.getId());
                request.setUserId(invocation.getUserId());
                request.setAgentId(ctx.getAgentId());
                request.setAgentName(ctx.getAgentName());
                request.setPrompt(buildPrompt(ctx, invocation));
                request.setTimeoutMs(budgetMs);
                request.setStubScenario(stubScenario);
                request.setInputs(parseInputs(invocation.getInputJson()));
                request.setAccessMode(ctx.getAccessMode());
                request.setPlatformAppCode(ctx.getPlatformAppCode());

                IPortalInvokeChannel.Outcome outcome;
                try {
                    outcome = invokeChannel.invoke(request);
                } catch (Exception e) {
                    log.error("门户调用通道异常 invocationId={}", invocation.getId(), e);
                    outcome = IPortalInvokeChannel.Outcome.fail(PortalConstants.FAIL_REASON_MODEL,
                        PortalConstants.MSG_MODEL_FAIL, budgetMs, invokeChannel.channelName());
                }
                finish(emitter, invocation, ctx, outcome, budgetMs);
            } catch (Exception e) {
                log.error("门户调用流处理异常 invocationId={}", invocation.getId(), e);
            } finally {
                keepalive.cancel(true);
                running.remove(invocation.getId());
                try {
                    emitter.complete();
                } catch (Exception ignored) {
                    // 已完成
                }
            }
        });
        running.put(invocation.getId(), task);
        emitter.onCompletion(() -> keepalive.cancel(true));
        emitter.onError(e -> keepalive.cancel(true));
        return emitter;
    }

    private void finish(SseEmitter emitter, PortalInvocation invocation, PortalAgentContext ctx,
                        IPortalInvokeChannel.Outcome outcome, int budgetMs) throws Exception {
        boolean timedOut = outcome.getDurationMs() != null && outcome.getDurationMs() >= budgetMs
            && PortalConstants.FAIL_REASON_TIMEOUT.equals(outcome.getFailReason());
        if (outcome.isSuccess() && StringUtils.isNotBlank(outcome.getContent())) {
            String content = truncate(outcome.getContent());
            boolean written = invokeTx.succeed(invocation.getId(), content, outcome.getTotalTokens(),
                outcome.getDurationMs(), null, null);
            Map<String, Object> done = new LinkedHashMap<>();
            done.put("invocationId", String.valueOf(invocation.getId()));
            done.put("status", "1");
            done.put("costPoints", nullToZero(invocation.getCostPoints()));
            done.put("costQuota", nullToZero(invocation.getCostQuota()));
            done.put("durationMs", nullToZero(outcome.getDurationMs()));
            done.put("finishTime", format(new Date()));
            done.put("replayed", false);
            if (written) {
                sendContent(emitter, invocation.getId(), content);
            }
            emitter.send(SseEmitter.event().name("done").data(writeJson(done)));
            return;
        }

        String failReason = StringUtils.defaultIfBlank(outcome.getFailReason(), PortalConstants.FAIL_REASON_MODEL);
        String errorMsg = StringUtils.defaultIfBlank(outcome.getErrorMsg(), PortalConstants.MSG_MODEL_FAIL);
        String status = timedOut ? "3" : "2";
        PortalInvocation fresh = invocationMapper.selectActiveById(invocation.getId());
        boolean refunded = invokeTx.refundAndFail(fresh == null ? invocation : fresh, status, failReason,
            outcome.getDurationMs(), errorMsg);
        Map<String, Object> error = new LinkedHashMap<>();
        error.put("invocationId", String.valueOf(invocation.getId()));
        error.put("code", 500);
        error.put("msg", errorMsg);
        error.put("refunded", refunded || isAlreadyRefunded(invocation.getId()));
        error.put("costPoints", 0);
        error.put("costQuota", 0);
        emitter.send(SseEmitter.event().name("error").data(writeJson(error)));
    }

    private boolean isAlreadyRefunded(Long invocationId) {
        PortalInvocation row = invocationMapper.selectActiveById(invocationId);
        return row != null && "1".equals(row.getRefundFlag());
    }

    private void sendMeta(SseEmitter emitter, PortalInvocation invocation) throws Exception {
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("invocationId", String.valueOf(invocation.getId()));
        meta.put("requestNo", invocation.getRequestNo());
        meta.put("status", "0");
        meta.put("outputFormat", invocation.getOutputFormat());
        meta.put("createTime", format(invocation.getCreateTime()));
        emitter.send(SseEmitter.event().name("meta").data(writeJson(meta)));
    }

    private void sendContent(SseEmitter emitter, Long invocationId, String delta) throws Exception {
        Map<String, Object> content = new LinkedHashMap<>();
        content.put("invocationId", String.valueOf(invocationId));
        content.put("delta", delta);
        emitter.send(SseEmitter.event().name("content").data(writeJson(content)));
    }

    private PortalAgentContext requireOnlineAgent(Long agentId) {
        PortalAgentContext ctx = agentMapper.selectAgentContext(agentId);
        boolean online = ctx != null
            && "0".equals(ctx.getAgentStatus())
            && "0".equals(ctx.getPublishStatus())
            && "0".equals(ctx.getExtDelFlag())
            && "0".equals(ctx.getCategoryStatus());
        if (!online) {
            throw PortalApiException.notFound(PortalConstants.MSG_TOOL_OFFLINE);
        }
        return ctx;
    }

    private QuotePlan planQuote(Long userId, PortalAgentContext ctx) {
        PortalCreditAccount account = creditService.getAccount(userId);
        int balance = account == null || account.getPoints() == null ? 0 : account.getPoints();
        PortalQuoteVo.FreeQuota free = new PortalQuoteVo.FreeQuota();
        Long quotaId = null;
        if ("2".equals(ctx.getQuotaType())) {
            free.setPeriod(PortalConstants.QUOTA_PERIOD_ALL);
            free.setRemaining(PortalConstants.QUOTA_REMAINING_UNLIMITED);
            free.setUsedCount(countUsedQuota(userId, ctx));
            return new QuotePlan(free, balance, null);
        }
        String period = "1".equals(ctx.getQuotaType()) ? PortalConstants.QUOTA_PERIOD_ALL
            : new SimpleDateFormat(PortalConstants.QUOTA_PERIOD_DATE_PATTERN).format(new Date());
        int configCount = nullToZero(ctx.getQuotaCount());
        PortalFreeQuota row = freeQuotaMapper.selectByUserAgentPeriod(userId, ctx.getAgentId(), period);
        if (row == null) {
            if (configCount <= 0) {
                free.setPeriod(period);
                return new QuotePlan(free, balance, null);
            }
            row = new PortalFreeQuota();
            row.setUserId(userId);
            row.setAgentId(ctx.getAgentId());
            row.setQuotaType(ctx.getQuotaType());
            row.setPeriod(period);
            row.setTotalCount(configCount);
            row.setUsedCount(0);
            row.setRefundCount(0);
            row.setCreateTime(new Date());
            try {
                freeQuotaMapper.insert(row);
            } catch (Exception e) {
                row = freeQuotaMapper.selectByUserAgentPeriod(userId, ctx.getAgentId(), period);
            }
        }
        quotaId = row.getId();
        free.setPeriod(period);
        free.setTotalCount(nullToZero(row.getTotalCount()));
        free.setUsedCount(nullToZero(row.getUsedCount()));
        free.setRemaining(Math.max(free.getTotalCount() - free.getUsedCount(), 0));
        return new QuotePlan(free, balance, quotaId);
    }

    private int countUsedQuota(Long userId, PortalAgentContext ctx) {
        return (int) invocationMapper.countQuotaUsed(userId, ctx.getAgentId());
    }

    private Map<String, Object> validateInputs(List<PortalAgentFieldDef> defs, Map<String, Object> raw) {
        Map<String, Object> result = new LinkedHashMap<>();
        int maxInput = intConfig(PortalConstants.CFG_INVOKE_MAX_INPUT_LENGTH, 4000);
        for (PortalAgentFieldDef def : defs) {
            Object value = raw == null ? null : raw.get(def.getFieldKey());
            boolean blank = value == null || (value instanceof String s && StringUtils.isBlank(s));
            if (blank) {
                if ("1".equals(def.getRequired())) {
                    throw PortalApiException.fail("请填写" + def.getFieldLabel());
                }
                continue;
            }
            String type = StringUtils.defaultString(def.getFieldType());
            switch (type) {
                case "number" -> {
                    double number;
                    try {
                        number = Double.parseDouble(String.valueOf(value).trim());
                    } catch (NumberFormatException e) {
                        throw PortalApiException.fail(def.getFieldLabel() + "需为数字");
                    }
                    if (def.getMinValue() != null && number < def.getMinValue()
                        || def.getMaxValue() != null && number > def.getMaxValue()) {
                        throw PortalApiException.fail(def.getFieldLabel() + "需介于 "
                            + def.getMinValue() + "-" + def.getMaxValue() + " 之间");
                    }
                    result.put(def.getFieldKey(), value);
                }
                case "select" -> {
                    List<String> options = parseOptions(def.getOptionsJson());
                    if (!options.contains(String.valueOf(value))) {
                        throw PortalApiException.fail(def.getFieldLabel() + "取值不在可选范围内");
                    }
                    result.put(def.getFieldKey(), value);
                }
                default -> {
                    String text = String.valueOf(value);
                    int limit = def.getMaxValue() == null ? maxInput : def.getMaxValue();
                    if (text.length() > limit) {
                        throw PortalApiException.fail(def.getFieldLabel() + "长度不能超过 " + limit + " 个字符");
                    }
                    result.put(def.getFieldKey(), text);
                }
            }
        }
        return result;
    }

    private List<String> parseOptions(String optionsJson) {
        if (StringUtils.isBlank(optionsJson)) {
            return new ArrayList<>();
        }
        try {
            // 种子 options_json 既可能是 ["a","b"]，也可能是 [{"label":"英语","value":"英语"}]
            List<Object> raw = objectMapper.readValue(optionsJson, new TypeReference<List<Object>>() {
            });
            List<String> values = new ArrayList<>();
            for (Object item : raw) {
                if (item instanceof Map<?, ?> map) {
                    Object value = map.containsKey("value") ? map.get("value") : map.get("label");
                    if (value != null) {
                        values.add(String.valueOf(value));
                    }
                } else if (item != null) {
                    values.add(String.valueOf(item));
                }
            }
            return values;
        } catch (Exception e) {
            log.warn("字段选项 JSON 解析失败 {}", optionsJson, e);
            return new ArrayList<>();
        }    }

    private String buildPrompt(PortalAgentContext ctx, PortalInvocation invocation) {
        Map<String, Object> inputs = parseInputs(invocation.getInputJson());
        StringBuilder sb = new StringBuilder();
        sb.append("智能体：").append(StringUtils.defaultString(ctx.getAgentName())).append('\n');
        for (Map.Entry<String, Object> entry : inputs.entrySet()) {
            sb.append(entry.getKey()).append("：").append(entry.getValue()).append('\n');
        }
        return sb.toString();
    }

    private Map<String, Object> parseInputs(String inputJson) {
        if (StringUtils.isBlank(inputJson)) {
            return new LinkedHashMap<>();
        }
        try {
            return objectMapper.readValue(inputJson, new TypeReference<Map<String, Object>>() {
            });
        } catch (Exception e) {
            log.warn("入参 JSON 解析失败 {}", inputJson, e);
            return new LinkedHashMap<>();
        }
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            log.error("JSON 序列化失败", e);
            throw PortalApiException.fail(PortalConstants.MSG_INTERNAL);
        }
    }

    private String truncate(String content) {
        int limit = intConfig(PortalConstants.CFG_INVOKE_MAX_RESULT_LENGTH, 200000);
        return content.length() <= limit ? content : content.substring(0, limit);
    }

    private static int elapsedOf(PortalInvocation row) {
        Date created = row.getCreateTime() == null ? new Date() : row.getCreateTime();
        return (int) Math.min(Integer.MAX_VALUE, System.currentTimeMillis() - created.getTime());
    }

    private String clientIp() {
        try {
            return ServletUtils.getClientIP();
        } catch (Exception e) {
            return null;
        }
    }

    private int intConfig(String key, int def) {
        String value = configService.selectConfigByKey(key);
        try {
            return StringUtils.isBlank(value) ? def : Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return def;
        }
    }

    /** 单智能体有效超时（02 §9.5）：timeout_seconds 合法 30–600 优先，脏数据/缺失回退 portal.invoke.timeout（默认 120） */
    private int effectiveTimeoutSeconds(PortalAgentContext ctx) {
        Integer perAgent = ctx == null ? null : ctx.getTimeoutSeconds();
        if (perAgent != null && perAgent >= PortalConstants.AGENT_TIMEOUT_MIN_SECONDS
            && perAgent <= PortalConstants.AGENT_TIMEOUT_MAX_SECONDS) {
            return perAgent;
        }
        return intConfig(PortalConstants.CFG_INVOKE_TIMEOUT, 120);
    }

    private static int nullToZero(Integer value) {
        return value == null ? 0 : value;
    }

    private static String format(Date date) {
        return date == null ? null : new SimpleDateFormat("yyyy-MM-dd HH:mm:ss").format(date);
    }

    /** 报价中间结果 */
    private record QuotePlan(PortalQuoteVo.FreeQuota freeQuota, int balance, Long quotaId) {
    }

}
