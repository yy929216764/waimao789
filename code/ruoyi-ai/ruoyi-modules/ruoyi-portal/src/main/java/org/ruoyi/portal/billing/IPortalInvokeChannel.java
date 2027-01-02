package org.ruoyi.portal.billing;

import lombok.Data;

import java.util.Map;

/**
 * 调用通道抽象：桩通道、真实模型通道（ChatServiceFacade）实现同一接口，便于按配置切换。
 */
public interface IPortalInvokeChannel {

    /**
     * 同步执行一次模型调用（调用方已在独立线程内，允许阻塞到超时）
     */
    Outcome invoke(Request request);

    /**
     * 通道标识，便于日志与回报
     */
    String channelName();

    @Data
    class Request {

        private Long invocationId;

        private Long userId;

        private Long agentId;

        private String agentName;

        /** 已按字段定义拼装好的提示词 */
        private String prompt;

        /** 本次调用的毫秒预算（portal.invoke.timeout 秒 × 1000） */
        private int timeoutMs;

        /** 请求体覆盖的桩场景（仅 dev/test 生效） */
        private String stubScenario;

        private Map<String, Object> inputs;

        /** 接入模式：'0' 基线编排 A（默认）/ '1' 百炼应用 B（02 §9.5） */
        private String accessMode;

        /** B 模式百炼应用 App ID（portal_agent_ext.platform_app_code） */
        private String platformAppCode;
    }

    @Data
    class Outcome {

        private boolean success;

        /** 成功正文（Markdown 原文或 HTML 片段） */
        private String content;

        /** 失败时的 fail_reason 落库口径 */
        private String failReason;

        /** 失败时下发给前端的 error 事件 msg */
        private String errorMsg;

        private Integer totalTokens;

        private Integer durationMs;

        private String channel;

        public static Outcome ok(String content, Integer tokens, int durationMs, String channel) {
            Outcome outcome = new Outcome();
            outcome.setSuccess(true);
            outcome.setContent(content);
            outcome.setTotalTokens(tokens);
            outcome.setDurationMs(durationMs);
            outcome.setChannel(channel);
            return outcome;
        }

        public static Outcome fail(String failReason, String errorMsg, int durationMs, String channel) {
            Outcome outcome = new Outcome();
            outcome.setSuccess(false);
            outcome.setFailReason(failReason);
            outcome.setErrorMsg(errorMsg);
            outcome.setDurationMs(durationMs);
            outcome.setChannel(channel);
            return outcome;
        }
    }

}
