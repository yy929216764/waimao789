package org.ruoyi.portal.service.support;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.ruoyi.common.core.exception.ServiceException;

/**
 * 门户后台自有 JSON 装配工具。
 * <p>
 * 不复用 {@code JsonUtils}：它通过 Spring 上下文取全局 ObjectMapper，单测（无容器）下静态初始化失败；
 * 后台只需要数组/对象形态的宽容解析（兼容 [5001] 与 ["5001"]、[{label,value}] 与 ["value"]）。
 */
public final class PortalJson {

    private static final ObjectMapper MAPPER = new ObjectMapper()
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    private PortalJson() {
    }

    public static String toJson(Object value) {
        try {
            return MAPPER.writeValueAsString(value);
        } catch (Exception e) {
            throw new ServiceException("内容序列化失败，请检查输入格式");
        }
    }

    /** 宽容解析：非法 JSON 直接返回 null，由调用方按「空」处理 */
    public static JsonNode tree(String json) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readTree(json);
        } catch (Exception e) {
            return null;
        }
    }
}
