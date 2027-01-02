package org.ruoyi.portal.billing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalModelRoute;
import org.ruoyi.portal.mapper.PortalAgentMapper;
import org.ruoyi.system.service.ISysConfigService;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;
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
 * 真实调用通道（docs/07 裁定口径 + v1.1 模式 B）：
 * <ul>
 *   <li>A 模式（默认）：百炼工作区网关 OpenAI 兼容 {@code /chat/completions}，路由取
 *   {@code agent_info.model_id → chat_model.api_host/api_key/model_name}（custom_api 供应商，
 *   因基线 {@code QianWenChatServiceImpl} 不读 {@code api_host}，不复用 qianwen 直连）。</li>
 *   <li>B 模式（{@code access_mode='1'}）：百炼应用 {@code POST {endpoint}/{platformAppCode}/completion}，
 *   请求体 {@code {"input":{...},"parameters":{}}}，解析 {@code output.text}（02 §9.5）。</li>
 * </ul>
 *
 * <p>安全：{@code api_key} / 百炼 API Key 仅进入请求头，不写日志 / 异常 / 响应；响应体设 4 MiB 上限。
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
    private final ISysConfigService configService;
    private final Environment environment;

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
        if (PortalConstants.ACCESS_MODE_B.equals(request.getAccessMode())) {
            return invokeModeB(request, start);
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

    // ------------------------------------------------------------ 模式 B（百炼应用，02 §9.5）

    private Outcome invokeModeB(Request request, long start) {
        String appCode = request.getPlatformAppCode() == null ? null : request.getPlatformAppCode().trim();
        if (isBlank(appCode)) {
            log.warn("百炼应用模式配置脏数据（platform_app_code 缺失）agentId={}", request.getAgentId());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        boolean providerEnabled;
        try {
            providerEnabled = agentMapper.countEnabledProvider(PortalConstants.PROVIDER_QIANWEN) > 0;
        } catch (Exception e) {
            log.error("百炼供应商校验读取失败 agentId={}", request.getAgentId(), e);
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        if (!providerEnabled) {
            log.warn("百炼应用模式配置脏数据（供应商 qianwen 未启用）agentId={}", request.getAgentId());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        String apiKey = resolveBailianKey(request.getAgentId());
        if (isBlank(apiKey)) {
            log.warn("百炼应用调用 Key 缺失（绑定模型/百炼模型/环境变量均无）agentId={}", request.getAgentId());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        String payload;
        try {
            payload = MAPPER.writeValueAsString(buildModeBPayload(request));
        } catch (Exception e) {
            log.error("百炼应用请求体组装失败 agentId={}", request.getAgentId(), e);
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        HttpRequest httpRequest;
        try {
            httpRequest = HttpRequest.newBuilder(URI.create(appCompletionUrl(resolveAppEndpoint(), appCode)))
                .timeout(Duration.ofMillis(Math.max(request.getTimeoutMs(), 1000)))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();
        } catch (Exception e) {
            log.warn("百炼应用地址非法 agentId={} err={}", request.getAgentId(), e.getClass().getSimpleName());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
        try {
            HttpResponse<String> response = httpClient.send(httpRequest,
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            String raw = response.body() == null ? "" : response.body();
            if (raw.length() > MAX_BODY_CHARS) {
                raw = raw.substring(0, MAX_BODY_CHARS);
            }
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("百炼应用非 2xx agentId={} status={} head={}", request.getAgentId(),
                    response.statusCode(), head(raw));
                return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                    elapsed(start), channelName());
            }
            return parseAppResponse(raw, elapsed(start));
        } catch (HttpTimeoutException e) {
            return Outcome.fail(PortalConstants.FAIL_REASON_TIMEOUT, PortalConstants.MSG_MODEL_TIMEOUT,
                elapsed(start), channelName());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.fail(PortalConstants.FAIL_REASON_CANCELLED, PortalConstants.MSG_INVOKE_CANCELLED,
                elapsed(start), channelName());
        } catch (Exception e) {
            log.warn("百炼应用调用异常 agentId={} err={}", request.getAgentId(), e.getClass().getSimpleName());
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                elapsed(start), channelName());
        }
    }

    /** 请求体：{"input":{fieldKey:value,...},"parameters":{}}（input 键 = 已定义字段 fieldKey） */
    Map<String, Object> buildModeBPayload(Request request) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("input", request.getInputs() == null ? Map.of() : request.getInputs());
        payload.put("parameters", Map.of());
        return payload;
    }

    /**
     * 百炼应用响应 → Outcome：取 {@code output.text}（非空成功，空/缺失走「模型返回为空」）；
     * 业务错码（无 output 且带 code）走「模型调用失败」；usage.totalTokens 可用时入账，否则 null。
     */
    Outcome parseAppResponse(String raw, int durationMs) {
        try {
            JsonNode root = MAPPER.readTree(raw);
            String text = root.path("output").path("text").asText("");
            if (text.isBlank()) {
                String code = root.path("code").asText("");
                if (!code.isBlank()) {
                    return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                        durationMs, channelName());
                }
                return Outcome.fail(PortalConstants.FAIL_REASON_EMPTY, PortalConstants.MSG_MODEL_EMPTY,
                    durationMs, channelName());
            }
            JsonNode usage = root.path("usage");
            Integer tokens = null;
            if (usage.isObject()) {
                JsonNode total = usage.has("totalTokens") ? usage.get("totalTokens") : usage.get("total_tokens");
                if (total != null && total.isNumber()) {
                    tokens = total.asInt();
                }
            }
            return Outcome.ok(text, tokens, durationMs, channelName());
        } catch (Exception e) {
            return Outcome.fail(PortalConstants.FAIL_REASON_MODEL, PortalConstants.MSG_MODEL_FAIL,
                durationMs, channelName());
        }
    }

    /** 百炼应用入口：配置 portal.bailian.app.endpoint（缺省回落契约默认入口），去掉尾部斜杠 */
    String resolveAppEndpoint() {
        String configured = null;
        try {
            configured = configService == null ? null
                : configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT);
        } catch (Exception e) {
            log.warn("百炼应用入口配置读取失败，回落默认入口");
        }
        String endpoint = isBlank(configured)
            ? PortalConstants.BAILIAN_APP_ENDPOINT_DEFAULT : configured.trim();
        while (endpoint.endsWith("/")) {
            endpoint = endpoint.substring(0, endpoint.length() - 1);
        }
        return endpoint;
    }

    static String appCompletionUrl(String endpoint, String appCode) {
        String base = endpoint.trim();
        while (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + "/" + appCode + "/completion";
    }

    /**
     * 模式 B 调用 Key 解析（03 §13.6 / 02 §9.5）：绑定模型（百炼启用对话模型）api_key →
     * 同供应商任一启用对话模型 api_key → 环境变量 PORTAL_BAILIAN_API_KEY。
     * Key 只在请求头使用，不写日志/响应/记录。
     */
    private String resolveBailianKey(Long agentId) {
        try {
            PortalModelRoute route = agentId == null ? null : agentMapper.selectModelRoute(agentId);
            if (route != null && PortalConstants.PROVIDER_QIANWEN.equals(route.getProviderCode())
                && !isBlank(route.getApiKey())) {
                return route.getApiKey().trim();
            }
            String fallback = agentMapper.selectQianwenApiKey();
            if (!isBlank(fallback)) {
                return fallback.trim();
            }
        } catch (Exception e) {
            log.warn("百炼 Key 解析读取异常 agentId={} err={}", agentId, e.getClass().getSimpleName());
        }
        String env = environment == null ? null : environment.getProperty(PortalConstants.ENV_BAILIAN_API_KEY);
        return isBlank(env) ? null : env.trim();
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
