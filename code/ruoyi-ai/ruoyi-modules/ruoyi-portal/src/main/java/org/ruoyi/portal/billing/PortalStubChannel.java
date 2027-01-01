package org.ruoyi.portal.billing;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.ruoyi.portal.constant.PortalConstants;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * 可控桩通道（C3=B：百炼 Key 未到位前跑通全链路）。
 *
 * <p>延迟与恶意样本注入开关仅在 dev/test 生效（PM seq=245）：{@code QA_STUB_DELAY_MS}、
 * {@code QA_STUB_SCENARIO=slow|malicious-html|malicious-markdown|long}，请求体 {@code stubScenario} 优先。
 * 桩样本不含任何凭据。</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PortalStubChannel implements IPortalInvokeChannel {

    public static final String SCENARIO_SLOW = "slow";
    public static final String SCENARIO_MALICIOUS_HTML = "malicious-html";
    public static final String SCENARIO_MALICIOUS_MARKDOWN = "malicious-markdown";
    public static final String SCENARIO_LONG = "long";

    private final Environment environment;

    @Override
    public String channelName() {
        return "stub";
    }

    /**
     * QA 桩是否应接管本次调用（仅 dev/test）：请求带 stubScenario，或环境配置了
     * QA_STUB_SCENARIO / QA_STUB_DELAY_MS。真实通道激活后仍按此口径委托桩通道，保证 QA 桩断言（11b 等）语义不变。
     */
    public boolean qaEngaged(Request request) {
        if (!switchEnabled()) {
            return false;
        }
        if (request != null && request.getStubScenario() != null && !request.getStubScenario().isBlank()) {
            return true;
        }
        String fromEnv = System.getenv("QA_STUB_SCENARIO");
        if (fromEnv != null && !fromEnv.isBlank()) {
            return true;
        }
        return resolveDelayMs() > 0;
    }

    @Override
    public Outcome invoke(Request request) {
        long start = System.currentTimeMillis();
        String scenario = resolveScenario(request);
        long delay = resolveDelayMs();
        int budget = Math.max(request.getTimeoutMs(), 1);
        try {
            if (SCENARIO_SLOW.equals(scenario) || delay >= budget) {
                Thread.sleep(budget + 500L);
                return Outcome.fail(PortalConstants.FAIL_REASON_TIMEOUT, PortalConstants.MSG_MODEL_TIMEOUT,
                    elapsed(start), channelName());
            }
            if (delay > 0) {
                Thread.sleep(delay);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.fail(PortalConstants.FAIL_REASON_CANCELLED, PortalConstants.MSG_INVOKE_CANCELLED,
                elapsed(start), channelName());
        }

        String content = switch (scenario == null ? "default" : scenario) {
            case SCENARIO_MALICIOUS_HTML -> maliciousHtml(request);
            case SCENARIO_MALICIOUS_MARKDOWN -> maliciousMarkdown(request);
            case SCENARIO_LONG -> longMarkdown(request);
            default -> markdownSample(request);
        };
        int tokens = content.length() / 2 + 32;
        return Outcome.ok(content, tokens, elapsed(start), channelName());
    }

    private String resolveScenario(Request request) {
        if (!switchEnabled()) {
            return null;
        }
        if (request.getStubScenario() != null && !request.getStubScenario().isBlank()) {
            return request.getStubScenario().trim().toLowerCase();
        }
        String fromEnv = System.getenv("QA_STUB_SCENARIO");
        return fromEnv == null || fromEnv.isBlank() ? null : fromEnv.trim().toLowerCase();
    }

    private long resolveDelayMs() {
        if (!switchEnabled()) {
            return 0L;
        }
        String value = System.getenv("QA_STUB_DELAY_MS");
        if (value == null || value.isBlank()) {
            value = System.getProperty("QA_STUB_DELAY_MS");
        }
        try {
            return value == null || value.isBlank() ? 0L : Math.max(0L, Long.parseLong(value.trim()));
        } catch (NumberFormatException e) {
            log.warn("QA_STUB_DELAY_MS 非法值 {}，按 0 处理", value);
            return 0L;
        }
    }

    /**
     * 生产环境禁用桩注入开关（PM seq=245 第 1 条）
     */
    private boolean switchEnabled() {
        return environment.acceptsProfiles(org.springframework.core.env.Profiles.of("dev", "test"));
    }

    private static int elapsed(long start) {
        return (int) Math.min(Integer.MAX_VALUE, System.currentTimeMillis() - start);
    }

    private String markdownSample(Request request) {
        return """
            ## 分析结论

            针对输入「%s」，桩通道给出一条固定 Markdown 结果，用于验证 SSE 帧序、扣费与渲染。

            | 维度 | 结论 | 依据 |
            |---|---|---|
            | 合规风险 | 低 | 桩样本 |
            | 关税影响 | 中等 | 桩样本 |
            | 建议动作 | 复核申报要素 | 桩样本 |

            1. 第一步：确认商品归类
            2. 第二步：核对原产地证明
            3. 第三步：留存完税凭证

            ```text
            STUB_CHANNEL_OK invocationId=%s
            ```

            > 本文本为可控桩输出，不代表真实模型结论。
            """.format(safe(request.getPrompt()), request.getInvocationId());
    }

    private String maliciousHtml(Request request) {
        return """
            <div class="stub-malicious">
              <h3>HTML 沙箱样本</h3>
              <p>以下脚本用于验证 iframe sandbox 不共享同源、无法读取门户令牌。</p>
              <script>try { document.cookie = 'stub=1'; fetch('/auth/portal/me'); } catch (e) {}</script>
              <img src="https://example.com/remote.png" alt="远程图片" />
              <a href="javascript:alert(1)">javascript 链接</a>
              <a href="https://example.com/x" target="_blank">外部链接</a>
              <iframe src="https://example.com/nested"></iframe>
            </div>
            """.formatted();
    }

    private String maliciousMarkdown(Request request) {
        return """
            # Markdown XSS 样本

            <script>alert('xss-markdown')</script>

            <img src="https://example.com/track.gif" onerror="alert('onerror')" />

            [javascript 链接](javascript:alert(1))

            <a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">data 协议</a>

            正常内容应当仍然可见：**这段文字必须被保留**。
            """;
    }

    private String longMarkdown(Request request) {
        StringBuilder sb = new StringBuilder("# 长文本样本\n\n");
        for (int i = 0; i < 2000; i++) {
            sb.append("第 ").append(i + 1).append(" 行：跨境合规要点复述段落，用于验证服务端按 portal.invoke.maxResultLength 截断入库。\n");
        }
        return sb.toString();
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

}
