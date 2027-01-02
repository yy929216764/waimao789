package org.ruoyi.portal.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 调用路由读模型（agent_info.model_id × chat_model，07 真实通道口径：custom_api + compatible-mode 网关）。
 * api_key 只在本对象与 HTTP 请求头内流转，禁止写入日志 / 响应 / 仓库。
 */
@Data
public class PortalModelRoute implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String apiHost;

    private String apiKey;

    /** 供应商编码（chat_model.provider_code；B 模式 Key 优先取绑定模型） */
    private String providerCode;

    private String modelName;

    private Integer maxOutput;

    /**
     * 思考模式开关（agent_info.enable_thinking：'0' 关 / '1' 开 / null 未配置随模型默认）。
     * 07 已签口径：调用链路必须透传该位，否则库内开关失效、非流式重尾超时风险放大。
     */
    private String enableThinking;

}
