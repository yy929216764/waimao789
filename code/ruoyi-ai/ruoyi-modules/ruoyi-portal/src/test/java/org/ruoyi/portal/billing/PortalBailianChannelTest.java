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

    private PortalBailianChannel channel;

    @BeforeEach
    void setUp() {
        Environment environment = org.mockito.Mockito.mock(Environment.class);
        channel = new PortalBailianChannel(agentMapper, new PortalStubChannel(environment));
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
}
