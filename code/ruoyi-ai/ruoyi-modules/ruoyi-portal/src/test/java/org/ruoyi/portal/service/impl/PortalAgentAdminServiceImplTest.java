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
}
