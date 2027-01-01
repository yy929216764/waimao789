package org.ruoyi.common.chat.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.ruoyi.common.chat.domain.bo.chat.ChatModelBo;
import org.ruoyi.common.chat.domain.bo.chat.ModelBatchKeyBo;
import org.ruoyi.common.chat.domain.vo.chat.ChatModelVo;
import org.ruoyi.common.chat.domain.vo.chat.ChatModelDetailVo;
import org.ruoyi.common.core.validate.AddGroup;
import org.ruoyi.common.core.validate.EditGroup;

import static org.junit.jupiter.api.Assertions.*;

@Tag("dev")
class ModelApiKeyValidationTest {
    @ParameterizedTest
    @ValueSource(strings = {"qianwen", "zhipu", "openai", "deepseek", "ppio", "atlas",
        "minimax", "dify", "coze", "xiaomi", "custom_api", "custom_anthropic"})
    void acceptsAdminConfiguredKeysForEveryProvider(String provider) {
        var model = new ChatModelBo();
        model.setId(1L);
        model.setCategory("chat");
        model.setProviderCode(provider);
        model.setModelName("configured-model");
        model.setApiHost("http://localhost:11434/v1");
        model.setApiKey("test-key-" + provider);
        var batch = new ModelBatchKeyBo();
        batch.setProviderCode(provider);
        batch.setApiKey(model.getApiKey());
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertTrue(validator.validate(model, AddGroup.class, EditGroup.class).isEmpty());
            assertTrue(validator.validate(batch).isEmpty());
        }
    }

    @Test
    void acceptsKeylessLocalModelsAndDoesNotRequireHiddenHostField() {
        var model = new ChatModelBo();
        model.setCategory("chat");
        model.setProviderCode("ollama");
        model.setModelName("local-model");
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            assertTrue(factory.getValidator().validate(model, AddGroup.class).isEmpty());
        }
    }

    @Test
    void keyRemainsWritableButIsNotSerializedOrIncludedInToString() throws Exception {
        var mapper = new ObjectMapper();
        var model = mapper.readValue("{\"providerCode\":\"qianwen\",\"apiKey\":\"test-secret\"}", ChatModelBo.class);
        assertEquals("test-secret", model.getApiKey());
        var view = new ChatModelVo();
        view.setApiKey(model.getApiKey());
        assertFalse(mapper.writeValueAsString(model).contains("test-secret"));
        // v1.1 起出参会带只读位 apiKeyConfigured，故这里精确断言「密钥字段本身」不出现在出参中
        assertFalse(mapper.writeValueAsString(view).contains("\"apiKey\":\""));
        assertFalse(model.toString().contains("test-secret"));
        assertFalse(view.toString().contains("test-secret"));
    }

    /**
     * contracts/03 §4.2 v1.1（PM 2027-01-02 裁定，`07` V3.26）改了本用例的期望：
     * v1.0 允许管理员详情回显原值，v1.1 起「apiKey 出参一律不回显（含掩码）」，
     * 「是否已配置」只由 {@code apiKeyConfigured} 只读位表达。原断言
     * {@code adminDetailReturnsExactKey...} 编码的是已被裁定废止的旧口径。
     */
    @Test
    void bothListAndDetailHideKeyAndExposeConfiguredFlag() throws Exception {
        var mapper = new ObjectMapper();
        var model = new ChatModelVo();
        model.setId(12L);
        model.setApiKey(" 任意/key: value ");
        var detail = ChatModelDetailVo.from(model);

        String detailJson = mapper.writeValueAsString(detail);
        assertFalse(detailJson.contains("apiKey\":\""), "详情不得再序列化 apiKey");
        assertFalse(detailJson.contains("任意/key: value"), "详情泄露密钥原文");

        assertTrue(mapper.readTree(mapper.writeValueAsString(model)).get("apiKeyConfigured").asBoolean(),
            "列表 VO 应报已配置");
        assertTrue(mapper.readTree(detailJson).get("apiKeyConfigured").asBoolean(),
            "详情 VO 应与列表同源报已配置");

        // 判据逐字对齐 SQL：api_key IS NOT NULL AND api_key <> ''
        var unset = new ChatModelVo();
        assertFalse(mapper.readTree(mapper.writeValueAsString(unset)).get("apiKeyConfigured").asBoolean(),
            "NULL 密钥应报未配置");
        unset.setApiKey("");
        assertFalse(mapper.readTree(mapper.writeValueAsString(unset)).get("apiKeyConfigured").asBoolean(),
            "空串密钥应报未配置");

        assertFalse(mapper.writeValueAsString(model).contains("\"apiKey\":\""), "列表仍不得回显密钥");
        assertEquals(model.getId(), detail.getId());
        assertFalse(detail.toString().contains(model.getApiKey()));
        assertNull(ChatModelDetailVo.from(null));
    }

    @Test
    void configuredFlagIsDerivedFromCopiedKeySoNoSecondSourceOfTruth() {
        var model = new ChatModelVo();
        model.setApiKey("sk-real-value");
        var detail = ChatModelDetailVo.from(model);
        assertTrue(detail.isApiKeyConfigured());
        // 编辑表单留空 → 布尔位转 false，但入参仍可写入（WRITE_ONLY 未变）
        detail.setApiKey("");
        assertFalse(detail.isApiKeyConfigured());
    }

    @Test
    void customEndpointsNeedNoDeploymentVariablesAndSupportLocalServices() {
        assertEquals("http://localhost:11434/v1", CustomApiCredentialPolicy.normalizeBaseUrl(
            "custom_api", "http://localhost:11434/v1/chat/completions"));
        assertEquals("https://example.com/v1", CustomApiCredentialPolicy.normalizeBaseUrl(
            "custom_anthropic", "https://example.com/v1/messages"));
        assertThrows(IllegalArgumentException.class, () -> CustomApiCredentialPolicy.normalizeBaseUrl(
            "custom_anthropic", "https://example.com/v1/chat/completions"));
    }
    @Test
    void arkEndpointDefaultsToAgentPlanAndAcceptsACompleteEndpoint() {
        assertEquals("https://ark.cn-beijing.volces.com/api/plan/v3",
            CustomApiCredentialPolicy.normalizeBaseUrl("ark", null));
        assertEquals("https://ark.cn-beijing.volces.com/api/plan/v3",
            CustomApiCredentialPolicy.normalizeBaseUrl("ark",
                "https://ark.cn-beijing.volces.com/api/plan/v3/chat/completions"));
        assertThrows(IllegalArgumentException.class, () -> CustomApiCredentialPolicy.normalizeBaseUrl(
            "ark", "https://example.com/v1/messages"));
        assertThrows(IllegalArgumentException.class, () -> CustomApiCredentialPolicy.normalizeBaseUrl(
            "custom_api", null));
    }
}
