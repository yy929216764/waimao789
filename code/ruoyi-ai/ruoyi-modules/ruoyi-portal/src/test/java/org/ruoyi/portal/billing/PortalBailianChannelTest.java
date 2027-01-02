package org.ruoyi.portal.billing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalModelRoute;
import org.ruoyi.portal.mapper.PortalAgentMapper;
import org.springframework.core.env.Environment;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

/**
 * 真实通道单测（WP-05/06 百炼链路）：路由缺失降级、响应解析三态、URL 归一、桩委托。
 * 不发真实 HTTP 请求（网络路径由联调首跑覆盖）。
 */
// 基线 surefire 用 <groups>${profiles.active}</groups> 过滤 @Tag，默认 profile 为 dev
@org.junit.jupiter.api.Tag("dev")
@ExtendWith(MockitoExtension.class)
class PortalBailianChannelTest {

    @Mock
    private PortalAgentMapper agentMapper;
    @Mock
    private Environment environment;
    @Mock
    private org.ruoyi.system.service.ISysConfigService configService;

    private PortalBailianChannel channel;

    @BeforeEach
    void setUp() {
        channel = new PortalBailianChannel(agentMapper, new PortalStubChannel(environment),
            configService, environment);
    }

    private static IPortalInvokeChannel.Request request() {
        IPortalInvokeChannel.Request request = new IPortalInvokeChannel.Request();
        request.setInvocationId(1L);
        request.setAgentId(20001L);
        request.setPrompt("p");
        request.setTimeoutMs(30000);
        return request;
    }

    private static PortalModelRoute route(String host, String key) {
        PortalModelRoute route = new PortalModelRoute();
        route.setApiHost(host);
        route.setApiKey(key);
        route.setModelName("qwen3.8-flash");
        route.setMaxOutput(8192);
        return route;
    }

    @Test
    @DisplayName("路由缺失（模型停用/无行）→ 模型调用失败固定文案，不发起请求")
    void routeMissingFails() {
        when(agentMapper.selectModelRoute(anyLong())).thenReturn(null);
        IPortalInvokeChannel.Outcome outcome = channel.invoke(request());
        assertFalse(outcome.isSuccess());
        assertEquals(PortalConstants.FAIL_REASON_MODEL, outcome.getFailReason());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, outcome.getErrorMsg());
        assertEquals("bailian-compat", outcome.getChannel());
    }

    @Test
    @DisplayName("api_key 空串 → 模型调用失败（密钥未写入不误报成功）")
    void blankApiKeyFails() {
        when(agentMapper.selectModelRoute(anyLong())).thenReturn(route("https://h/compatible-mode/v1", ""));
        IPortalInvokeChannel.Outcome outcome = channel.invoke(request());
        assertFalse(outcome.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, outcome.getErrorMsg());
    }

    @Test
    @DisplayName("OpenAI 兼容响应解析：正文与 usage.total_tokens 入账")
    void parsesOpenAiSuccess() {
        String json = "{\"choices\":[{\"message\":{\"content\":\"# 结论\\n可行\"}}],"
            + "\"usage\":{\"total_tokens\":123}}";
        IPortalInvokeChannel.Outcome outcome = channel.parseResponse(json, 2400);
        assertTrue(outcome.isSuccess());
        assertEquals("# 结论\n可行", outcome.getContent());
        assertEquals(123, outcome.getTotalTokens());
        assertEquals(2400, outcome.getDurationMs());
    }

    @Test
    @DisplayName("无 choices / 空正文 → 模型返回为空固定文案")
    void emptyOutcomes() {
        assertEquals(PortalConstants.MSG_MODEL_EMPTY,
            channel.parseResponse("{\"choices\":[]}", 10).getErrorMsg());
        assertEquals(PortalConstants.MSG_MODEL_EMPTY,
            channel.parseResponse("{\"choices\":[{\"message\":{\"content\":\"  \"}}]}", 10).getErrorMsg());
    }

    @Test
    @DisplayName("非 JSON 响应 → 模型调用失败固定文案")
    void malformedJsonFails() {
        IPortalInvokeChannel.Outcome outcome = channel.parseResponse("<html>502</html>", 10);
        assertFalse(outcome.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, outcome.getErrorMsg());
    }

    @Test
    @DisplayName("api_host 尾部斜杠归一 → {host}/chat/completions")
    void urlNormalization() {
        assertEquals("https://h/compatible-mode/v1/chat/completions",
            PortalBailianChannel.completionsUrl("https://h/compatible-mode/v1///"));
    }

    @Test
    @DisplayName("请求体：model/messages/max_tokens/stream=false 契约字段齐备")
    void payloadShape() {
        Map<String, Object> payload = channel.buildPayload(request(),
            route("https://h/v1", "sk-x"));
        assertEquals("qwen3.8-flash", payload.get("model"));
        assertEquals(8192, payload.get("max_tokens"));
        assertEquals(Boolean.FALSE, payload.get("stream"));
        assertTrue(payload.get("messages").toString().contains("role"));
    }

    @Test
    @DisplayName("enable_thinking 透传：'0'→false、'1'→true、未配置→省略键（07 已签口径）")
    void payloadEnableThinkingPassthrough() {
        PortalModelRoute off = route("https://h/v1", "sk-x");
        off.setEnableThinking("0");
        assertEquals(Boolean.FALSE, channel.buildPayload(request(), off).get("enable_thinking"));

        PortalModelRoute on = route("https://h/v1", "sk-x");
        on.setEnableThinking("1");
        assertEquals(Boolean.TRUE, channel.buildPayload(request(), on).get("enable_thinking"));

        // 未配置（null）与历史脏值均省略该键，随模型默认，不改存量行语义
        assertFalse(channel.buildPayload(request(), route("https://h/v1", "sk-x"))
            .containsKey("enable_thinking"));
        PortalModelRoute legacy = route("https://h/v1", "sk-x");
        legacy.setEnableThinking("");
        assertFalse(channel.buildPayload(request(), legacy).containsKey("enable_thinking"));
    }

    // ---------------- 模式 B（百炼应用，02 §9.5） ----------------

    private static IPortalInvokeChannel.Request modeBRequest(String appCode, Map<String, Object> inputs) {
        IPortalInvokeChannel.Request request = request();
        request.setAccessMode(PortalConstants.ACCESS_MODE_B);
        request.setPlatformAppCode(appCode);
        request.setInputs(inputs);
        return request;
    }

    private static PortalModelRoute qianwenRoute(String key) {
        PortalModelRoute route = route("https://h/v1", key);
        route.setProviderCode(PortalConstants.PROVIDER_QIANWEN);
        return route;
    }

    @Test
    @DisplayName("B 请求体：{input:{字段},parameters:{}}，inputs 缺失时 input 为空对象")
    void modeBPayloadShape() {
        Map<String, Object> payload = channel.buildModeBPayload(
            modeBRequest("app-12345678", Map.of("country", "KZ", "lang", "ru")));
        assertEquals(Map.of("country", "KZ", "lang", "ru"), payload.get("input"));
        assertEquals(Map.of(), payload.get("parameters"));
        assertEquals(2, payload.size());

        Map<String, Object> empty = channel.buildModeBPayload(modeBRequest("app-12345678", null));
        assertEquals(Map.of(), empty.get("input"));
        assertEquals(Map.of(), empty.get("parameters"));
    }

    @Test
    @DisplayName("B 响应解析：output.text 成功 + usage.totalTokens/total_tokens 入账")
    void modeBParseAppResponseSuccess() {
        IPortalInvokeChannel.Outcome outcome = channel.parseAppResponse(
            "{\"output\":{\"text\":\"B 模式结论\"},\"usage\":{\"totalTokens\":321}}", 50);
        assertTrue(outcome.isSuccess());
        assertEquals("B 模式结论", outcome.getContent());
        assertEquals(321, outcome.getTotalTokens());
        assertEquals(50, outcome.getDurationMs());
        assertEquals("bailian-compat", outcome.getChannel());

        IPortalInvokeChannel.Outcome snake = channel.parseAppResponse(
            "{\"output\":{\"text\":\"ok\"},\"usage\":{\"total_tokens\":12}}", 5);
        assertTrue(snake.isSuccess());
        assertEquals(12, snake.getTotalTokens());

        IPortalInvokeChannel.Outcome noUsage = channel.parseAppResponse(
            "{\"output\":{\"text\":\"ok\"}}", 5);
        assertTrue(noUsage.isSuccess());
        assertEquals(null, noUsage.getTotalTokens());
    }

    @Test
    @DisplayName("B 响应解析：业务错码→模型调用失败；空文本→模型返回为空；非 JSON→模型调用失败")
    void modeBParseAppResponseFailures() {
        IPortalInvokeChannel.Outcome codeFail = channel.parseAppResponse(
            "{\"code\":\"InvalidApiKey\",\"message\":\"bad\"}", 5);
        assertFalse(codeFail.isSuccess());
        assertEquals(PortalConstants.FAIL_REASON_MODEL, codeFail.getFailReason());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, codeFail.getErrorMsg());

        IPortalInvokeChannel.Outcome empty = channel.parseAppResponse(
            "{\"output\":{\"text\":\"   \"}}", 5);
        assertFalse(empty.isSuccess());
        assertEquals(PortalConstants.FAIL_REASON_EMPTY, empty.getFailReason());
        assertEquals(PortalConstants.MSG_MODEL_EMPTY, empty.getErrorMsg());

        IPortalInvokeChannel.Outcome blank = channel.parseAppResponse("{}", 5);
        assertEquals(PortalConstants.MSG_MODEL_EMPTY, blank.getErrorMsg());

        IPortalInvokeChannel.Outcome malformed = channel.parseAppResponse("<html>502</html>", 5);
        assertFalse(malformed.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, malformed.getErrorMsg());
    }

    @Test
    @DisplayName("B 入口地址：配置去除尾部斜杠，空白/异常回落契约默认入口")
    void modeBEndpointResolution() {
        when(configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT))
            .thenReturn("https://x.example.com/api/v1/apps///");
        assertEquals("https://x.example.com/api/v1/apps", channel.resolveAppEndpoint());

        when(configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT)).thenReturn("  ");
        assertEquals(PortalConstants.BAILIAN_APP_ENDPOINT_DEFAULT, channel.resolveAppEndpoint());

        when(configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT))
            .thenThrow(new RuntimeException("config down"));
        assertEquals(PortalConstants.BAILIAN_APP_ENDPOINT_DEFAULT, channel.resolveAppEndpoint());

        assertEquals("https://x.example.com/api/v1/apps/app-12345678/completion",
            PortalBailianChannel.appCompletionUrl("https://x.example.com/api/v1/apps///", "app-12345678"));
    }

    @Test
    @DisplayName("B 脏配置：App 编码缺失/供应商未启用/Key 全链路缺失 → 模型调用失败且不发请求")
    void modeBDirtyConfigFailsWithoutHttp() {
        IPortalInvokeChannel.Outcome noCode = channel.invoke(modeBRequest("  ", Map.of("a", "b")));
        assertFalse(noCode.isSuccess());
        assertEquals(PortalConstants.FAIL_REASON_MODEL, noCode.getFailReason());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, noCode.getErrorMsg());

        when(agentMapper.countEnabledProvider(PortalConstants.PROVIDER_QIANWEN)).thenReturn(0L);
        IPortalInvokeChannel.Outcome providerOff = channel.invoke(modeBRequest("app-12345678", Map.of()));
        assertFalse(providerOff.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, providerOff.getErrorMsg());

        when(agentMapper.countEnabledProvider(PortalConstants.PROVIDER_QIANWEN)).thenReturn(1L);
        when(agentMapper.selectModelRoute(anyLong())).thenReturn(route("https://h/v1", "not-qianwen-key"));
        when(agentMapper.selectQianwenApiKey()).thenReturn(null);
        when(environment.getProperty(PortalConstants.ENV_BAILIAN_API_KEY)).thenReturn(null);
        IPortalInvokeChannel.Outcome noKey = channel.invoke(modeBRequest("app-12345678", Map.of()));
        assertFalse(noKey.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, noKey.getErrorMsg());

        // 读取异常同样收口为模型调用失败，不抛异常到调用线程
        when(agentMapper.selectModelRoute(anyLong())).thenThrow(new RuntimeException("db down"));
        IPortalInvokeChannel.Outcome dbDown = channel.invoke(modeBRequest("app-12345678", Map.of()));
        assertFalse(dbDown.isSuccess());
        assertEquals(PortalConstants.MSG_MODEL_FAIL, dbDown.getErrorMsg());
    }

    @Test
    @DisplayName("B 真实 HTTP：POST {endpoint}/{appCode}/completion，Bearer Key，解析 output.text")
    void modeBHttpSuccessAndKeyFallbacks() throws Exception {
        java.util.concurrent.atomic.AtomicReference<String> method = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> path = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> auth = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<String> body = new java.util.concurrent.atomic.AtomicReference<>();
        com.sun.net.httpserver.HttpServer server =
            com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            method.set(exchange.getRequestMethod());
            path.set(exchange.getRequestURI().getPath());
            auth.set(exchange.getRequestHeaders().getFirst("Authorization"));
            body.set(new String(exchange.getRequestBody().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
            byte[] resp = "{\"output\":{\"text\":\"B 模式结果\"},\"usage\":{\"totalTokens\":77}}"
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            exchange.getResponseBody().write(resp);
            exchange.close();
        });
        server.start();
        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/v1/apps/";
            when(configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT)).thenReturn(base);
            when(agentMapper.countEnabledProvider(PortalConstants.PROVIDER_QIANWEN)).thenReturn(1L);

            // ① 绑定模型为 qianwen → 用绑定模型 api_key
            when(agentMapper.selectModelRoute(anyLong())).thenReturn(qianwenRoute("test-route-key"));
            IPortalInvokeChannel.Outcome first = channel.invoke(
                modeBRequest("app-12345678", Map.of("country", "KZ")));
            assertTrue(first.isSuccess());
            assertEquals("B 模式结果", first.getContent());
            assertEquals(77, first.getTotalTokens());
            assertEquals("POST", method.get());
            assertEquals("/api/v1/apps/app-12345678/completion", path.get());
            assertEquals("Bearer test-route-key", auth.get());
            assertEquals("{\"input\":{\"country\":\"KZ\"},\"parameters\":{}}", body.get());

            // ② 绑定模型非 qianwen → 回落启用中 qianwen 对话模型 api_key
            when(agentMapper.selectModelRoute(anyLong())).thenReturn(route("https://h/v1", "not-qianwen-key"));
            when(agentMapper.selectQianwenApiKey()).thenReturn("test-fallback-key");
            IPortalInvokeChannel.Outcome second = channel.invoke(modeBRequest("app-12345678", Map.of()));
            assertTrue(second.isSuccess());
            assertEquals("Bearer test-fallback-key", auth.get());

            // ③ 模型表无 Key → 回落环境变量 PORTAL_BAILIAN_API_KEY
            when(agentMapper.selectQianwenApiKey()).thenReturn(" ");
            when(environment.getProperty(PortalConstants.ENV_BAILIAN_API_KEY)).thenReturn("test-env-key");
            IPortalInvokeChannel.Outcome third = channel.invoke(modeBRequest("app-12345678", Map.of()));
            assertTrue(third.isSuccess());
            assertEquals("Bearer test-env-key", auth.get());
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("B 真实 HTTP：非 2xx → 模型调用失败；超时 → 模型响应超时")
    void modeBHttpNon2xxAndTimeout() throws Exception {
        com.sun.net.httpserver.HttpServer server =
            com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/fail-app-1234/", exchange -> {
            byte[] resp = "{\"code\":\"InternalError\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(500, resp.length);
            exchange.getResponseBody().write(resp);
            exchange.close();
        });
        server.createContext("/slow-app-1234/", exchange -> {
            try {
                Thread.sleep(2500);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            byte[] resp = "{\"output\":{\"text\":\"late\"}}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
            try {
                exchange.sendResponseHeaders(200, resp.length);
                exchange.getResponseBody().write(resp);
            } catch (Exception ignored) {
                // 客户端已超时断开
            }
            exchange.close();
        });
        server.setExecutor(java.util.concurrent.Executors.newCachedThreadPool());
        server.start();
        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            when(configService.selectConfigByKey(PortalConstants.CFG_BAILIAN_APP_ENDPOINT)).thenReturn(base);
            when(agentMapper.countEnabledProvider(PortalConstants.PROVIDER_QIANWEN)).thenReturn(1L);
            when(agentMapper.selectModelRoute(anyLong())).thenReturn(qianwenRoute("test-key"));

            IPortalInvokeChannel.Outcome non2xx = channel.invoke(
                modeBRequest("fail-app-1234", Map.of()));
            assertFalse(non2xx.isSuccess());
            assertEquals(PortalConstants.FAIL_REASON_MODEL, non2xx.getFailReason());
            assertEquals(PortalConstants.MSG_MODEL_FAIL, non2xx.getErrorMsg());

            IPortalInvokeChannel.Request slow = modeBRequest("slow-app-1234", Map.of());
            slow.setTimeoutMs(1000);
            IPortalInvokeChannel.Outcome timeout = channel.invoke(slow);
            assertFalse(timeout.isSuccess());
            assertEquals(PortalConstants.FAIL_REASON_TIMEOUT, timeout.getFailReason());
            assertEquals(PortalConstants.MSG_MODEL_TIMEOUT, timeout.getErrorMsg());
        } finally {
            server.stop(0);
        }
    }
}
