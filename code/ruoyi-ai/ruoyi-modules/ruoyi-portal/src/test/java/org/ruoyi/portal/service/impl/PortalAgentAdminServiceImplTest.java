package org.ruoyi.portal.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.ruoyi.chat.domain.Agent;
import org.ruoyi.chat.mapper.AgentMapper;
import org.ruoyi.common.core.exception.ServiceException;
import org.ruoyi.portal.bo.PortalAdminBo;
import org.ruoyi.portal.domain.PortalAgentExt;
import org.ruoyi.portal.domain.PortalAgentField;
import org.ruoyi.portal.domain.PortalNavCategory;
import org.ruoyi.portal.mapper.PortalAdminQueryMapper;
import org.ruoyi.portal.mapper.PortalAgentExtMapper;
import org.ruoyi.portal.mapper.PortalAgentFieldMapper;
import org.ruoyi.portal.mapper.PortalNavCategoryMapper;
import org.ruoyi.portal.service.support.PortalCacheEvictor;
import org.ruoyi.portal.vo.PortalAdminVo;
import org.ruoyi.portal.vo.PortalPublicVo;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalAgentAdminServiceImplTest {

    private final AgentMapper agentMapper = mock(AgentMapper.class);
    private final PortalAgentExtMapper extMapper = mock(PortalAgentExtMapper.class);
    private final PortalAgentFieldMapper fieldMapper = mock(PortalAgentFieldMapper.class);
    private final PortalNavCategoryMapper categoryMapper = mock(PortalNavCategoryMapper.class);
    private final PortalAdminQueryMapper queryMapper = mock(PortalAdminQueryMapper.class);
    private final PortalCacheEvictor cacheEvictor = mock(PortalCacheEvictor.class);

    private PortalAgentAdminServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PortalAgentAdminServiceImpl(agentMapper, extMapper, fieldMapper,
            categoryMapper, queryMapper, cacheEvictor);
        when(queryMapper.selectInvocationCountByAgent()).thenReturn(List.of());
    }

    /** 打通全链路的桩：分类启用、模型为 chat 且正常、供应商正常、无 MCP 工具 */
    private void stubHappyPath() {
        when(extMapper.exists(any())).thenReturn(false);
        PortalNavCategory category = new PortalNavCategory();
        category.setId(1L);
        category.setCategoryCode("market");
        category.setStatus("0");
        when(categoryMapper.selectOne(any())).thenReturn(category);
        PortalAdminVo.ModelRef model = new PortalAdminVo.ModelRef();
        model.setId(14L);
        model.setCategory("chat");
        model.setStatus("0");
        model.setProviderCode("bailian");
        when(queryMapper.selectModelRefs(anyList())).thenReturn(List.of(model));
        PortalAdminVo.ProviderRef provider = new PortalAdminVo.ProviderRef();
        provider.setId(3L);
        provider.setCode("bailian");
        provider.setStatus("0");
        when(queryMapper.selectProviderRef(isNull(), eq("bailian"))).thenReturn(provider);
    }

    private PortalAdminBo.AgentSave valid() {
        PortalAdminBo.AgentSave bo = new PortalAdminBo.AgentSave();
        bo.setSlug("market-entry-report");
        bo.setAgentName("海外市场进入报告");
        bo.setCategoryCode("market");
        bo.setModelId(14L);
        bo.setOutputFormat("0");
        bo.setPointsPerCall(2);
        bo.setQuotaType("1");
        bo.setQuotaCount(1);
        bo.setPublishStatus("0");
        return bo;
    }

    @Test
    void slugFormatAndUniqueness() {
        PortalAdminBo.AgentSave bo = valid();
        bo.setSlug("Bad_Slug");
        assertEquals("平台调用编码格式不正确", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());

        stubHappyPath();
        when(extMapper.exists(any())).thenReturn(true);
        assertEquals("平台调用编码已存在", assertThrows(ServiceException.class, () -> service.save(valid())).getMessage());
    }

    @Test
    void categoryMustBeEnabledDictionaryValue() {
        when(categoryMapper.selectOne(any())).thenReturn(null);
        assertEquals("分类不存在或已停用", assertThrows(ServiceException.class, () -> service.save(valid())).getMessage());

        PortalAdminBo.AgentSave bo = valid();
        bo.setCategoryCode("nope");
        assertEquals("分类不存在或已停用", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());
    }

    @Test
    void billingAndPublishStatusValidation() {
        when(categoryMapper.selectOne(any())).thenReturn(enabledCategory());
        PortalAdminBo.AgentSave points = valid();
        points.setPointsPerCall(10000);
        assertEquals("计费参数不合法", assertThrows(ServiceException.class, () -> service.save(points)).getMessage());

        PortalAdminBo.AgentSave quotaCount = valid();
        quotaCount.setQuotaCount(100001);
        assertEquals("计费参数不合法", assertThrows(ServiceException.class, () -> service.save(quotaCount)).getMessage());

        PortalAdminBo.AgentSave publish = valid();
        publish.setPublishStatus("9");
        assertEquals("发布状态不合法", assertThrows(ServiceException.class, () -> service.save(publish)).getMessage());
    }

    @Test
    void modelMustBeChatAndEnabled() {
        when(categoryMapper.selectOne(any())).thenReturn(enabledCategory());
        PortalAdminVo.ModelRef embedding = new PortalAdminVo.ModelRef();
        embedding.setId(14L);
        embedding.setCategory("embedding");
        embedding.setStatus("0");
        when(queryMapper.selectModelRefs(anyList())).thenReturn(List.of(embedding));
        assertEquals("仅支持绑定对话类模型", assertThrows(ServiceException.class, () -> service.save(valid())).getMessage());

        embedding.setCategory("chat");
        embedding.setStatus("1");
        assertEquals("所选模型已停用", assertThrows(ServiceException.class, () -> service.save(valid())).getMessage());
    }

    @Test
    void providerMustBeEnabled() {
        stubHappyPath();
        PortalAdminVo.ProviderRef disabled = new PortalAdminVo.ProviderRef();
        disabled.setStatus("1");
        when(queryMapper.selectProviderRef(isNull(), eq("bailian"))).thenReturn(disabled);
        assertEquals("所选供应商已停用，无法绑定", assertThrows(ServiceException.class, () -> service.save(valid())).getMessage());
    }

    @Test
    void mcpToolMustExistAndBeEnabled() {
        stubHappyPath();
        PortalAdminBo.AgentSave bo = valid();
        bo.setMcpToolIds(List.of("5001"));
        when(queryMapper.selectToolRefs(anyList())).thenReturn(List.of());
        assertEquals("所选 MCP 工具不存在或已停用", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());

        PortalAdminBo.AgentSave garbage = valid();
        garbage.setMcpToolIds(List.of("abc"));
        assertEquals("所选 MCP 工具不存在或已停用", assertThrows(ServiceException.class, () -> service.save(garbage)).getMessage());
    }

    @Test
    void savePersistsThreeTablesAndEvictsCache() {
        stubHappyPath();
        when(agentMapper.insert(any(Agent.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, Agent.class).setId(20027L);
            return 1;
        });
        when(extMapper.selectOne(any())).thenReturn(null);
        when(extMapper.insert(any(PortalAgentExt.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalAgentExt.class).setId(777L);
            return 1;
        });

        PortalAdminBo.AgentSave bo = valid();
        PortalPublicVo.FieldDef field = new PortalPublicVo.FieldDef();
        field.setFieldKey("country");
        field.setFieldLabel("目标国家");
        field.setFieldType("text");
        field.setRequired(true);
        bo.setFields(List.of(field));

        Long id = service.save(bo);
        assertEquals(20027L, id);
        ArgumentCaptor<Agent> agentCaptor = ArgumentCaptor.forClass(Agent.class);
        verify(agentMapper).insert(agentCaptor.capture());
        assertEquals("0", agentCaptor.getValue().getStatus());

        ArgumentCaptor<PortalAgentExt> extCaptor = ArgumentCaptor.forClass(PortalAgentExt.class);
        verify(extMapper).insert(extCaptor.capture());
        assertEquals("market-entry-report", extCaptor.getValue().getSlug());
        assertEquals(2, extCaptor.getValue().getPointsPerCall());

        ArgumentCaptor<PortalAgentField> fieldCaptor = ArgumentCaptor.forClass(PortalAgentField.class);
        verify(fieldMapper).insert(fieldCaptor.capture());
        assertEquals(20027L, fieldCaptor.getValue().getAgentId());
        assertEquals(777L, fieldCaptor.getValue().getExtId());
        assertEquals("1", fieldCaptor.getValue().getRequired());
        verify(extMapper).purgeDeleted("market-entry-report", 20027L);
        verify(cacheEvictor).agent();
    }

    @Test
    void fieldValidationRejectsBadKeyDuplicateAndOptions() {
        stubHappyPath();
        when(agentMapper.selectById(1L)).thenReturn(agent(1L));
        when(extMapper.selectOne(any())).thenReturn(ext(1L, 9L));

        PortalPublicVo.FieldDef badKey = new PortalPublicVo.FieldDef();
        badKey.setFieldKey("1bad");
        badKey.setFieldLabel("x");
        badKey.setFieldType("text");
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.saveFields(1L, List.of(badKey)));
        assertEquals("字段标识格式不正确", error.getMessage());

        PortalPublicVo.FieldDef left = field("country", "text");
        PortalPublicVo.FieldDef right = field("country", "text");
        assertEquals("字段标识重复", assertThrows(ServiceException.class,
            () -> service.saveFields(1L, List.of(left, right))).getMessage());

        PortalPublicVo.FieldDef selectNoOptions = field("lang", "select");
        assertEquals("下拉字段必须提供选项", assertThrows(ServiceException.class,
            () -> service.saveFields(1L, List.of(selectNoOptions))).getMessage());

        PortalPublicVo.FieldDef select = field("lang", "select");
        PortalPublicVo.FieldOption one = new PortalPublicVo.FieldOption();
        one.setValue("en");
        PortalPublicVo.FieldOption dup = new PortalPublicVo.FieldOption();
        dup.setValue("en");
        dup.setLabel("英文");
        select.setOptions(List.of(dup, one));
        assertEquals("下拉选项取值重复", assertThrows(ServiceException.class,
            () -> service.saveFields(1L, List.of(select))).getMessage());
    }

    @Test
    void selectOptionsStoredWithLabelFallbackAndAllowedTypes() {
        stubHappyPath();
        when(extMapper.selectOne(any())).thenReturn(ext(1L, 9L));
        PortalPublicVo.FieldDef select = field("lang", "select");
        PortalPublicVo.FieldOption only = new PortalPublicVo.FieldOption();
        only.setValue("ru");
        select.setOptions(List.of(only));

        service.saveFields(1L, List.of(select));

        ArgumentCaptor<PortalAgentField> captor = ArgumentCaptor.forClass(PortalAgentField.class);
        verify(fieldMapper).insert(captor.capture());
        assertTrue(captor.getValue().getOptionsJson().contains("\"label\":\"ru\""));
        assertEquals("select", captor.getValue().getFieldType());
    }

    @Test
    void illegalFieldTypeRejected() {
        stubHappyPath();
        when(extMapper.selectOne(any())).thenReturn(ext(1L, 9L));
        PortalPublicVo.FieldDef def = field("a", "richtext");
        assertEquals("字段类型取值不合法",
            assertThrows(ServiceException.class, () -> service.saveFields(1L, List.of(def))).getMessage());
    }

    @Test
    void deleteRejectsAgentWithInvocationHistory() {
        PortalAgentExt ext = ext(20001L, 5L);
        ext.setSlug("tariff-lookup");
        when(extMapper.selectOne(any())).thenReturn(ext);
        PortalAdminVo.CountItem counter = new PortalAdminVo.CountItem();
        counter.setId(20001L);
        counter.setTotal(4);
        when(queryMapper.selectInvocationCountByAgent()).thenReturn(List.of(counter));

        ServiceException error = assertThrows(ServiceException.class, () -> service.remove(List.of(20001L)));
        assertEquals("该智能体已有 4 条调用记录，不可删除，请改为下架", error.getMessage());
        verify(extMapper, never()).deleteById(5L);
    }

    @Test
    void deleteMarksExtDeletedAndDisablesAgentInfo() {
        PortalAgentExt ext = ext(20002L, 6L);
        ext.setSlug("competitor-weekly");
        when(extMapper.selectOne(any())).thenReturn(ext);
        when(extMapper.deleteById(6L)).thenReturn(1);

        service.remove(List.of(20002L));

        verify(extMapper).purgeDeleted("competitor-weekly", 20002L);
        verify(extMapper).deleteById(6L);
        verify(fieldMapper).purgeDeletedByAgent(20002L);
        verify(agentMapper).update(isNull(), any());
        verify(cacheEvictor).agent();
    }

    @Test
    void detailParsesBothOptionsShapesAndCsvTags() {
        PortalAdminVo.AgentDetail detail = new PortalAdminVo.AgentDetail();
        detail.setId("20001");
        detail.setMcpToolIdsRaw("[5001,\"5002\"]");
        detail.setHighlightsRaw("[\"多维度数据\",\"附落地建议\"]");
        detail.setTagsRaw("市场,国别");
        when(queryMapper.selectAgentDetail(20001L)).thenReturn(detail);
        when(extMapper.selectOne(any())).thenReturn(ext(20001L, 1L));
        PortalAgentField numeric = new PortalAgentField();
        numeric.setFieldKey("lang");
        numeric.setFieldLabel("语言");
        numeric.setFieldType("select");
        numeric.setRequired("1");
        numeric.setOptionsJson("[{\"label\":\"英文\",\"value\":\"en\"}]");
        PortalAgentField plain = new PortalAgentField();
        plain.setFieldKey("country");
        plain.setFieldLabel("国家");
        plain.setFieldType("text");
        plain.setRequired("0");
        plain.setOptionsJson("[\"ru\",\"kz\"]");
        when(fieldMapper.selectList(any())).thenReturn(List.of(numeric, plain));

        PortalAdminVo.AgentDetail result = service.detail(20001L);
        assertEquals(List.of("5001", "5002"), result.getMcpToolIds());
        assertEquals(List.of("多维度数据", "附落地建议"), result.getHighlights());
        assertEquals(List.of("市场", "国别"), result.getTags());
        assertEquals("英文", result.getFields().get(0).getOptions().get(0).getLabel());
        assertEquals(List.of("en"), List.of(result.getFields().get(0).getOptions().get(0).getValue()));
        // 纯字符串形态选项：label 回落 value，两项都保留
        assertEquals("ru", result.getFields().get(1).getOptions().get(0).getValue());
        assertEquals("ru", result.getFields().get(1).getOptions().get(0).getLabel());
        assertEquals("kz", result.getFields().get(1).getOptions().get(1).getValue());
        assertEquals(2, result.getFields().get(1).getOptions().size());
        assertEquals(Boolean.FALSE, result.getFields().get(1).getRequired());
    }

    @Test
    void missingAgentRejected() {
        when(extMapper.selectOne(any())).thenReturn(null);
        assertEquals("智能体不存在或已删除",
            assertThrows(ServiceException.class, () -> service.changeHome(home(9L))).getMessage());
        when(queryMapper.selectAgentDetail(9L)).thenReturn(null);
        assertEquals("智能体不存在或已删除",
            assertThrows(ServiceException.class, () -> service.detail(9L)).getMessage());
    }

    @Test
    void publishGuardRejectsDisabledAgentInfo() {
        when(extMapper.selectOne(any())).thenReturn(ext(20003L, 7L));
        Agent offline = agent(20003L);
        offline.setStatus("1");
        when(agentMapper.selectById(20003L)).thenReturn(offline);

        assertEquals("智能体已停用，无法上架",
            assertThrows(ServiceException.class, () -> service.changePublishStatus(publish(20003L, "0"))).getMessage());
        verify(extMapper, never()).update(isNull(), any());
        verify(cacheEvictor, never()).agent();
    }

    @Test
    void publishGuardReadsAgentInfoStatusOnlyNotCurrentPublishStatus() {
        PortalAgentExt draft = ext(20004L, 8L);
        draft.setPublishStatus("2");
        when(extMapper.selectOne(any())).thenReturn(draft);
        when(agentMapper.selectById(20004L)).thenReturn(agent(20004L));

        service.changePublishStatus(publish(20004L, "0"));
        verify(extMapper).update(isNull(), any());
        verify(cacheEvictor).agent();

        // 同态重复提交（已上架再上架）幂等放行：守卫不看 publish_status 当前值
        service.changePublishStatus(publish(20004L, "0"));
        // 停用智能体允许下架/转草稿
        Agent offline = agent(20004L);
        offline.setStatus("1");
        when(agentMapper.selectById(20004L)).thenReturn(offline);
        service.changePublishStatus(publish(20004L, "2"));
    }

    @Test
    void saveWithPublishStatusAppliesSameAgentInfoStatusGuard() {
        stubHappyPath();
        when(extMapper.selectOne(any())).thenReturn(ext(1L, 9L));
        Agent offline = agent(1L);
        offline.setStatus("1");
        when(agentMapper.selectById(1L)).thenReturn(offline);

        PortalAdminBo.AgentSave bo = valid();
        bo.setId(1L);
        bo.setPublishStatus("0");
        assertEquals("智能体已停用，无法上架", assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());

        bo.setPublishStatus("1");
        assertEquals(Long.valueOf(1L), service.save(bo));
    }

    @Test
    void removeRejectsIdWithoutPortalExtension() {
        // ADM-06：门户域没有该智能体时不得静默 200「操作成功」
        when(extMapper.selectOne(any())).thenReturn(null);

        assertEquals("智能体不存在或已删除",
            assertThrows(ServiceException.class, () -> service.remove(List.of(1L))).getMessage());
        verify(extMapper, never()).deleteById(any());
        verify(agentMapper, never()).update(isNull(), any());
    }

    private PortalAdminBo.AgentPublish publish(Long id, String publishStatus) {
        PortalAdminBo.AgentPublish bo = new PortalAdminBo.AgentPublish();
        bo.setId(id);
        bo.setPublishStatus(publishStatus);
        return bo;
    }

    private PortalAdminBo.AgentHome home(Long id) {
        PortalAdminBo.AgentHome bo = new PortalAdminBo.AgentHome();
        bo.setId(id);
        bo.setHomeFlag(true);
        return bo;
    }

    private PortalNavCategory enabledCategory() {
        PortalNavCategory category = new PortalNavCategory();
        category.setId(1L);
        category.setCategoryCode("market");
        category.setStatus("0");
        return category;
    }

    private PortalPublicVo.FieldDef field(String key, String type) {
        PortalPublicVo.FieldDef def = new PortalPublicVo.FieldDef();
        def.setFieldKey(key);
        def.setFieldLabel("标签");
        def.setFieldType(type);
        def.setRequired(true);
        return def;
    }

    private Agent agent(Long id) {
        Agent agent = new Agent();
        agent.setId(id);
        agent.setAgentName("工具");
        agent.setStatus("0");
        return agent;
    }

    private PortalAgentExt ext(Long agentId, Long extId) {
        PortalAgentExt ext = new PortalAgentExt();
        ext.setId(extId);
        ext.setAgentId(agentId);
        ext.setSlug("slug-" + agentId);
        ext.setPublishStatus("0");
        ext.setHeatScore(0);
        return ext;
    }

    // ---------------- R-01-03 RO-03 接入模式 B（03 §13.6） ----------------

    private PortalAdminBo.AgentSave modeB() {
        PortalAdminBo.AgentSave bo = valid();
        bo.setAccessMode("1");
        bo.setPlatformAppCode("app-12345678");
        bo.setProviderCode("qianwen");
        bo.setTimeoutSeconds(45);
        return bo;
    }

    private PortalAdminVo.ProviderRef qianwenProvider(String status) {
        PortalAdminVo.ProviderRef provider = new PortalAdminVo.ProviderRef();
        provider.setId(5L);
        provider.setCode("qianwen");
        provider.setStatus(status);
        return provider;
    }

    @Test
    void accessModeAndTimeoutBoundsValidated() {
        PortalAdminBo.AgentSave badMode = valid();
        badMode.setAccessMode("2");
        assertEquals("接入模式不合法", assertThrows(ServiceException.class, () -> service.save(badMode)).getMessage());

        PortalAdminBo.AgentSave lowTimeout = valid();
        lowTimeout.setTimeoutSeconds(29);
        assertEquals("超时秒数超出范围（30-600）",
            assertThrows(ServiceException.class, () -> service.save(lowTimeout)).getMessage());

        PortalAdminBo.AgentSave highTimeout = valid();
        highTimeout.setTimeoutSeconds(601);
        assertEquals("超时秒数超出范围（30-600）",
            assertThrows(ServiceException.class, () -> service.save(highTimeout)).getMessage());
    }

    @Test
    void modeBRequiresPlatformAppCodeFormatAndQianwenProvider() {
        PortalAdminBo.AgentSave noAppCode = modeB();
        noAppCode.setPlatformAppCode("  ");
        assertEquals("平台应用编码不能为空",
            assertThrows(ServiceException.class, () -> service.save(noAppCode)).getMessage());

        PortalAdminBo.AgentSave badAppCode = modeB();
        badAppCode.setPlatformAppCode("short");
        assertEquals("平台应用编码格式不正确",
            assertThrows(ServiceException.class, () -> service.save(badAppCode)).getMessage());

        PortalAdminBo.AgentSave badAppCode2 = modeB();
        badAppCode2.setPlatformAppCode("has space 123");
        assertEquals("平台应用编码格式不正确",
            assertThrows(ServiceException.class, () -> service.save(badAppCode2)).getMessage());

        PortalAdminBo.AgentSave otherProvider = modeB();
        otherProvider.setProviderCode("bailian");
        assertEquals("百炼应用模式仅支持阿里云百炼供应商",
            assertThrows(ServiceException.class, () -> service.save(otherProvider)).getMessage());

        PortalAdminBo.AgentSave noProvider = modeB();
        noProvider.setProviderCode(null);
        assertEquals("百炼应用模式仅支持阿里云百炼供应商",
            assertThrows(ServiceException.class, () -> service.save(noProvider)).getMessage());

        when(categoryMapper.selectOne(any())).thenReturn(enabledCategory());
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(null);
        assertEquals("百炼应用模式仅支持阿里云百炼供应商",
            assertThrows(ServiceException.class, () -> service.save(modeB())).getMessage());

        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("1"));
        assertEquals("百炼应用模式仅支持阿里云百炼供应商",
            assertThrows(ServiceException.class, () -> service.save(modeB())).getMessage());
        verify(agentMapper, never()).insert(any(Agent.class));
        verify(extMapper, never()).insert(any(PortalAgentExt.class));
    }

    @Test
    void modeBInsertUsesPlaceholderBindableModelAndPersistsExtMode() {
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(queryMapper.selectBindableChatModelId()).thenReturn(14L);
        when(agentMapper.insert(any(Agent.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, Agent.class).setId(20028L);
            return 1;
        });
        when(extMapper.selectOne(any())).thenReturn(null);
        when(extMapper.insert(any(PortalAgentExt.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalAgentExt.class).setId(778L);
            return 1;
        });

        PortalAdminBo.AgentSave bo = modeB();
        bo.setSystemPrompt("不应落库");
        bo.setMcpToolIds(List.of("5001"));
        bo.setEnableThinking(true);
        Long id = service.save(bo);

        assertEquals(Long.valueOf(20028L), id);
        ArgumentCaptor<Agent> agentCaptor = ArgumentCaptor.forClass(Agent.class);
        verify(agentMapper).insert(agentCaptor.capture());
        Agent saved = agentCaptor.getValue();
        assertEquals(Long.valueOf(14L), saved.getModelId());
        assertEquals("0", saved.getEnableThinking());
        assertEquals(null, saved.getSystemPrompt());
        assertEquals("[]", saved.getMcpToolIds());
        assertEquals("[]", saved.getSkillNames());
        assertEquals("[]", saved.getKnowledgeIds());
        assertEquals("0", saved.getStatus());
        // B 模式不校验 A 模式模型/MCP 工具
        verify(queryMapper, never()).selectModelRefs(anyList());
        verify(queryMapper, never()).selectToolRefs(anyList());

        ArgumentCaptor<PortalAgentExt> extCaptor = ArgumentCaptor.forClass(PortalAgentExt.class);
        verify(extMapper).insert(extCaptor.capture());
        assertEquals("1", extCaptor.getValue().getAccessMode());
        assertEquals(Integer.valueOf(45), extCaptor.getValue().getTimeoutSeconds());
        assertEquals("app-12345678", extCaptor.getValue().getPlatformAppCode());
        verify(cacheEvictor).agent();
    }

    @Test
    void modeBInsertPrefersSubmittedModelAndFailsWhenNoBindableModel() {
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(queryMapper.selectBindableChatModelId()).thenReturn(null);

        PortalAdminBo.AgentSave noModel = modeB();
        noModel.setModelId(null);
        noModel.setPublishStatus("1");
        assertEquals("请选择对话模型",
            assertThrows(ServiceException.class, () -> service.save(noModel)).getMessage());

        // 显式提交 modelId 时不查询默认占位模型
        when(agentMapper.insert(any(Agent.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, Agent.class).setId(20029L);
            return 1;
        });
        when(extMapper.selectOne(any())).thenReturn(ext(20029L, 779L));
        PortalAdminBo.AgentSave withModel = modeB();
        withModel.setModelId(33L);
        withModel.setPublishStatus("1");
        service.save(withModel);
        ArgumentCaptor<Agent> captor = ArgumentCaptor.forClass(Agent.class);
        verify(agentMapper).insert(captor.capture());
        assertEquals(Long.valueOf(33L), captor.getValue().getModelId());
        verify(queryMapper).selectBindableChatModelId();
    }

    @Test
    void modeBUpdateTouchesOnlyDisplayColumnsAndExtModeDefaultsTimeout() {
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(agentMapper.selectById(20005L)).thenReturn(agent(20005L));
        when(extMapper.selectOne(any())).thenReturn(ext(20005L, 10L));

        PortalAdminBo.AgentSave bo = modeB();
        bo.setId(20005L);
        bo.setPublishStatus("1");
        bo.setTimeoutSeconds(null);
        service.save(bo);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper<Agent>> agentWrapper =
            ArgumentCaptor.forClass(com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper.class);
        verify(agentMapper).update(isNull(), agentWrapper.capture());
        String agentSqlSet = agentWrapper.getValue().getSqlSet();
        assertTrue(agentSqlSet.contains("agent_name"));
        assertTrue(!agentSqlSet.contains("model_id"));
        assertTrue(!agentSqlSet.contains("system_prompt"));
        assertTrue(!agentSqlSet.contains("mcp_tool_ids"));
        assertTrue(!agentSqlSet.contains("enable_thinking"));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper<PortalAgentExt>> extWrapper =
            ArgumentCaptor.forClass(com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper.class);
        verify(extMapper).update(isNull(), extWrapper.capture());
        String extSqlSet = extWrapper.getValue().getSqlSet();
        assertTrue(extSqlSet.contains("access_mode"));
        assertTrue(extSqlSet.contains("timeout_seconds"));
        assertTrue(extSqlSet.contains("platform_app_code"));
        assertTrue(extWrapper.getValue().getParamNameValuePairs().containsValue(120));
        assertTrue(extWrapper.getValue().getParamNameValuePairs().containsValue("1"));
        assertTrue(extWrapper.getValue().getParamNameValuePairs().containsValue("app-12345678"));
    }

    @Test
    void modeAProviderCodeMustMatchModelProvider() {
        stubHappyPath();
        PortalAdminBo.AgentSave bo = valid();
        bo.setProviderCode("qianwen");
        assertEquals("所选模型与供应商不匹配",
            assertThrows(ServiceException.class, () -> service.save(bo)).getMessage());
        verify(agentMapper, never()).insert(any(Agent.class));
    }

    @Test
    void modeADefaultsPersistAccessModeAAndTimeout120() {
        stubHappyPath();
        when(agentMapper.insert(any(Agent.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, Agent.class).setId(20030L);
            return 1;
        });
        when(extMapper.selectOne(any())).thenReturn(null);
        when(extMapper.insert(any(PortalAgentExt.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, PortalAgentExt.class).setId(780L);
            return 1;
        });

        PortalAdminBo.AgentSave bo = valid();
        bo.setAccessMode(null);
        bo.setTimeoutSeconds(null);
        bo.setPlatformAppCode(null);
        service.save(bo);

        ArgumentCaptor<PortalAgentExt> extCaptor = ArgumentCaptor.forClass(PortalAgentExt.class);
        verify(extMapper).insert(extCaptor.capture());
        PortalAgentExt saved = extCaptor.getValue();
        assertEquals("0", saved.getAccessMode());
        assertEquals(Integer.valueOf(120), saved.getTimeoutSeconds());
        assertEquals(null, saved.getPlatformAppCode());
    }

    @Test
    void modeBUpdateWithoutFieldsPreservesExistingFields() {
        // DEF-RO-AGENTSAVE-FIELDSWIPE-01：B 态 PUT 不含 fields 时不得清洗既有表单字段
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(agentMapper.selectById(20005L)).thenReturn(agent(20005L));
        when(extMapper.selectOne(any())).thenReturn(ext(20005L, 10L));

        PortalAdminBo.AgentSave bo = modeB();
        bo.setId(20005L);
        bo.setPublishStatus("1");
        bo.setFields(null);
        service.save(bo);

        verify(fieldMapper, never()).purgeDeletedByAgent(anyLong());
        verify(fieldMapper, never()).delete(any());
        verify(fieldMapper, never()).insert(any(PortalAgentField.class));
        verify(cacheEvictor).agent();
    }

    @Test
    void modeBUpdateWithExplicitFieldsStillOverwrites() {
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(agentMapper.selectById(20005L)).thenReturn(agent(20005L));
        when(extMapper.selectOne(any())).thenReturn(ext(20005L, 10L));

        PortalAdminBo.AgentSave bo = modeB();
        bo.setId(20005L);
        bo.setPublishStatus("1");
        bo.setFields(List.of(field("prompt", "text")));
        service.save(bo);

        verify(fieldMapper).purgeDeletedByAgent(20005L);
        verify(fieldMapper).delete(any());
        verify(fieldMapper).insert(any(PortalAgentField.class));
    }

    @Test
    void modeBUpdateWithExplicitEmptyFieldsClearsExistingFields() {
        stubHappyPath();
        when(queryMapper.selectProviderRef(isNull(), eq("qianwen"))).thenReturn(qianwenProvider("0"));
        when(agentMapper.selectById(20005L)).thenReturn(agent(20005L));
        when(extMapper.selectOne(any())).thenReturn(ext(20005L, 10L));

        PortalAdminBo.AgentSave bo = modeB();
        bo.setId(20005L);
        bo.setPublishStatus("1");
        bo.setFields(List.of());
        service.save(bo);

        verify(fieldMapper).purgeDeletedByAgent(20005L);
        verify(fieldMapper).delete(any());
        verify(fieldMapper, never()).insert(any(PortalAgentField.class));
    }

    @Test
    void modeAUpdateWithoutFieldsPreservesExistingFields() {
        stubHappyPath();
        when(agentMapper.selectById(1L)).thenReturn(agent(1L));
        when(extMapper.selectOne(any())).thenReturn(ext(1L, 9L));

        PortalAdminBo.AgentSave bo = valid();
        bo.setId(1L);
        bo.setPublishStatus("1");
        bo.setFields(null);
        service.save(bo);

        verify(fieldMapper, never()).purgeDeletedByAgent(anyLong());
        verify(fieldMapper, never()).delete(any());
        verify(fieldMapper, never()).insert(any(PortalAgentField.class));
    }

    @Test
    void listPassesAccessModeFilterAndEchoesFields() {
        PortalAdminVo.AgentRow row = new PortalAdminVo.AgentRow();
        row.setId("20001");
        row.setAgentName("工具");
        row.setAccessMode("1");
        row.setTimeoutSeconds(300);
        row.setMcpToolIdsRaw("[]");
        when(queryMapper.selectAgentList(any(), isNull(), isNull(), isNull(), isNull(), eq("1")))
            .thenReturn(List.of(row));
        when(queryMapper.selectInvocationCountByAgent()).thenReturn(List.of());

        org.ruoyi.common.mybatis.core.page.TableDataInfo<PortalAdminVo.AgentRow> page =
            service.list(null, null, null, null, " 1 ", new org.ruoyi.common.mybatis.core.page.PageQuery(1, 10));

        assertEquals(1, page.getRows().size());
        assertEquals("1", page.getRows().get(0).getAccessMode());
        assertEquals(Integer.valueOf(300), page.getRows().get(0).getTimeoutSeconds());
        verify(queryMapper).selectAgentList(any(), isNull(), isNull(), isNull(), isNull(), eq("1"));
    }
}
