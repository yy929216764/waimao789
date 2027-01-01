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

    private String modelName;

    private Integer maxOutput;

}
