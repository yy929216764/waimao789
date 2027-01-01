package org.ruoyi.portal.billing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalModelRoute;
import org.ruoyi.portal.mapper.PortalAgentMapper;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 真实调用通道（docs/07 裁定口径）：百炼工作区网关 OpenAI 兼容 {@code /chat/completions}，
 * 路由取 {@code agent_info.model_id → chat_model.api_host/api_key/model_name}（custom_api 供应商，
 * 因基线 {@code QianWenChatServiceImpl} 不读 {@code api_host}，不复用 qianwen 直连）。
 *
 * <p>安全：{@code api_key} 仅进入请求头，不写日志 / 异常 / 响应；响应体设 4 MiB 上限。
 * QA 桩场景（stubScenario / QA_STUB_* ，仅 dev/test）委托 {@link PortalStubChannel} 接管，桩断言语义不变。</p>
 */
@Slf4j
@Primary
@Component
@RequiredArgsConstructor
public class PortalBailianChannel implements IPortalInvokeChannel {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final int MAX_BODY_CHARS = 4 * 1024 * 1024;

    private final PortalAgentMapper agentMapper;
    private final PortalStubChannel stubChannel;

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    @Override
    public String channelName() {
        return "bailian-compat";
    }

    @Override
    public Outcome invoke(Request request) {
        long start = System.currentTimeMillis();
        if (stubChannel.qaEngaged(request)) {
            return stubChannel.invoke(request);
        }
        PortalModelRoute route;
        try {
            route = agentMapper.selectModelRoute(request.getAgentId());
        } catch (Exception e) {
            log.error("调用路由读取失败 agentId={}", request.getAgentId(), e);
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        if (route == null || isBlank(route.getApiKey()) || isBlank(route.getApiHost()) || isBlank(route.getModelName())) {
            log.warn("真实调用路由不完整（模型停用或 api_key/api_host/model_name 缺失）agentId={}", request.getAgentId());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }

        String payload;
        try {
            payload = MAPPER.writeValueAsString(buildPayload(request, route));
        } catch (Exception e) {
            log.error("调用请求体组装失败 agentId={}", request.getAgentId(), e);
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }

        HttpRequest httpRequest = HttpRequest.newBuilder(URI.create(completionsUrl(route.getApiHost())))
            .timeout(Duration.ofMillis(Math.max(request.getTimeoutMs(), 1000)))
            .header("Content-Type", "application/json")
            .header("Authorization", "Bearer " + route.getApiKey())
            .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
            .build();
        try {
            HttpResponse<String> response = httpClient.send(httpRequest,
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            String raw = response.body() == null ? "" : response.body();
            if (raw.length() > MAX_BODY_CHARS) {
                raw = raw.substring(0, MAX_BODY_CHARS);
            }
            if (response.statusCode() != 200) {
                log.warn("百炼网关非 200 agentId={} status={} head={}", request.getAgentId(),
                    response.statusCode(), head(raw));
                return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                    elapsed(start), channelName());
            }
            return parseResponse(raw, elapsed(start));
        } catch (HttpTimeoutException e) {
            return Outcome.fail(PortalConstants.FAIL_REASON_TIMEOUT, PortalConstants.MSG_MODEL_TIMEOUT,
                elapsed(start), channelName());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.fail(PortalConstants.FAIL_REASON_CANCELLED, PortalConstants.MSG_INVOKE_CANCELLED,
                elapsed(start), channelName());
        } catch (Exception e) {
            log.warn("百炼调用异常 agentId={} err={}", request.getAgentId(), e.toString());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
    }

    Map<String, Object> buildPayload(Request request, PortalModelRoute route) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", route.getModelName());
        payload.put("messages", List.of(Map.of("role", "user",
            "content", request.getPrompt() == null ? "" : request.getPrompt())));
        if (route.getMaxOutput() != null && route.getMaxOutput() > 0) {
            payload.put("max_tokens", route.getMaxOutput());
        }
        // 07 已签口径透传（BE-2 A/B 实证：不传时开关失效，非流式重尾撞 120s 超时线）：
        // '0'→false、'1'→true、null/其他→省略键随模型默认，不改变存量未配置行语义
        if ("0".equals(route.getEnableThinking())) {
            payload.put("enable_thinking", false);
        } else if ("1".equals(route.getEnableThinking())) {
            payload.put("enable_thinking", true);
        }
        payload.put("stream", false);
        return payload;
    }

    /**
     * OpenAI 兼容响应 → Outcome：无 choices/空正文走「模型返回为空」，解析失败走「模型调用失败」，均为契约固定文案。
     */
    Outcome parseResponse(String raw, int durationMs) {
        try {
            JsonNode root = MAPPER.readTree(raw);
            JsonNode choices = root.path("choices");
            if (!choices.isArray() || choices.isEmpty()) {
                return Outcome.fail(PortalConstants.FAIL_REASON_EMPTY, PortalConstants.MSG_MODEL_EMPTY,
                    durationMs, channelName());
            }
            String content = choices.get(0).path("message").path("content").asText("");
            if (content.isBlank()) {
                return Outcome.fail(PortalConstants.FAIL_REASON_EMPTY, PortalConstants.MSG_MODEL_EMPTY,
                    durationMs, channelName());
            }
            int tokens = root.path("usage").path("total_tokens").asInt(content.length() / 2 + 32);
            return Outcome.ok(content, tokens, durationMs, channelName());
        } catch (Exception e) {
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                durationMs, channelName());
        }
    }

    static String completionsUrl(String apiHost) {
        String host = apiHost.trim();
        while (host.endsWith("/")) {
            host = host.substring(0, host.length() - 1);
        }
        return host + "/chat/completions";
    }

    private static String head(String value) {
        return value.length() > 200 ? value.substring(0, 200) : value;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static int elapsed(long start) {
        return (int) Math.min(Integer.MAX_VALUE, System.currentTimeMillis() - start);
    }

}
