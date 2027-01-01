package org.ruoyi.portal.facade;

import com.baomidou.mybatisplus.core.conditions.Wrapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.ruoyi.chat.domain.Agent;
import org.ruoyi.chat.domain.ChatProvider;
import org.ruoyi.chat.domain.McpTool;
import org.ruoyi.chat.domain.dto.PortalRefCounter;
import org.ruoyi.chat.mapper.ChatModelMapper;
import org.ruoyi.chat.mapper.ChatProviderMapper;
import org.ruoyi.chat.mapper.McpToolMapper;
import org.ruoyi.chat.mapper.PortalRefMapper;
import org.ruoyi.chat.mcp.service.core.LangChain4jMcpToolProviderService;
import org.ruoyi.chat.service.chat.impl.ChatModelServiceImpl;
import org.ruoyi.chat.service.chat.impl.ChatProviderServiceImpl;
import org.ruoyi.chat.service.mcp.impl.McpToolServiceImpl;
import org.ruoyi.common.chat.domain.bo.chat.ChatModelBo;
import org.ruoyi.common.chat.domain.vo.chat.ChatModelVo;
import org.ruoyi.common.chat.entity.chat.ChatModel;
import org.ruoyi.chat.domain.vo.chat.ChatProviderVo;
import org.ruoyi.common.chat.service.chat.IChatModelService;
import org.ruoyi.chat.service.chat.IChatProviderService;
import org.ruoyi.common.core.exception.ServiceException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 03-api-admin §7 / §10 基线门面补丁回归：模型 status/maxOutput 落列、引用计数出参与删除守卫。
 * 这些用例原本因基线 ruoyi-chat 使用 Java 21 的 List.getFirst() 在 JDK 17 下无法编译而放在本模块；
 * 该阻塞已由 issue #32（`f2ef758`，getFirst() → get(0)）解除，此处仅保留用例归属，不再构成绕行理由。
 */
import org.junit.jupiter.api.Tag;

@Tag("dev")
class PortalFacadeGuardTest {

    private final ChatModelMapper modelMapper = mock(ChatModelMapper.class);
    private final IChatProviderService providerService = mock(IChatProviderService.class);
    private final PortalRefMapper refMapper = mock(PortalRefMapper.class);

    private ChatModelServiceImpl modelService() {
        ChatModelServiceImpl service = new ChatModelServiceImpl(modelMapper, providerService);
        ReflectionTestUtils.setField(service, "portalRefMapper", refMapper);
        return service;
    }

    @Test
    void modelSavePersistsStatusAndMaxOutput() {
        ChatModelBo bo = new ChatModelBo();
        bo.setCategory("chat");
        bo.setModelName("qwen-plus");
        bo.setProviderCode("bailian");
        bo.setStatus("1");
        bo.setMaxOutput(8192);
        when(modelMapper.insert(any(ChatModel.class))).thenAnswer(invocation -> {
            invocation.getArgument(0, ChatModel.class).setId(14L);
            return 1;
        });

        modelService().insertByBo(bo);

        ArgumentCaptor<ChatModel> captor = ArgumentCaptor.forClass(ChatModel.class);
        verify(modelMapper).insert(captor.capture());
        assertEquals("1", captor.getValue().getStatus());
        assertEquals(8192, captor.getValue().getMaxOutput());
        verify(providerService).requireEnabled("bailian");
    }

    @Test
    void modelDeleteGuardBlocksBoundAgents() {
        when(refMapper.countAgentsByModelId(14L)).thenReturn(2);
        ServiceException error = assertThrows(ServiceException.class,
            () -> modelService().deleteWithValidByIds(List.of(14L), true));
        assertEquals("该模型已被 2 个智能体绑定，不可删除", error.getMessage());
        verify(modelMapper, never()).deleteByIds(anyCollection());
    }

    @Test
    void modelDeleteAllowedWhenUnbound() {
        when(refMapper.countAgentsByModelId(14L)).thenReturn(0);
        when(modelMapper.deleteByIds(List.of(14L))).thenReturn(1);
        assertEquals(Boolean.TRUE, modelService().deleteWithValidByIds(List.of(14L), true));
    }

    @Test
    void modelDetailFillsAgentCount() {
        ChatModelVo vo = new ChatModelVo();
        vo.setId(14L);
        when(modelMapper.selectVoById(14L)).thenReturn(vo);
        PortalRefCounter counter = new PortalRefCounter();
        counter.setId(14L);
        counter.setTotal(3);
        when(refMapper.countAgentsByModel()).thenReturn(List.of(counter));

        assertEquals(3, modelService().queryById(14L).getAgentCount());
    }

    @Test
    void providerCountsAndDeleteGuard() {
        ChatProviderMapper providerMapper = mock(ChatProviderMapper.class);
        PortalRefMapper counts = mock(PortalRefMapper.class);
        ChatProviderServiceImpl service = new ChatProviderServiceImpl(providerMapper);
        ReflectionTestUtils.setField(service, "portalRefMapper", counts);

        ChatProvider provider = new ChatProvider();
        provider.setId(3L);
        provider.setProviderCode("bailian");
        when(providerMapper.selectById(3L)).thenReturn(provider);
        ChatProviderVo vo = new ChatProviderVo();
        vo.setId(3L);
        vo.setProviderCode("bailian");
        when(providerMapper.selectVoById(3L)).thenReturn(vo);
        PortalRefCounter models = new PortalRefCounter();
        models.setCode("bailian");
        models.setTotal(8);
        PortalRefCounter agents = new PortalRefCounter();
        agents.setCode("bailian");
        agents.setTotal(5);
        when(counts.countModelsByProvider()).thenReturn(List.of(models));
        when(counts.countAgentsByProvider()).thenReturn(List.of(agents));

        ChatProviderVo detail = service.queryById(3L);
        assertEquals(8, detail.getModelCount());
        assertEquals(5, detail.getAgentCount());

        when(counts.countModelsByProviderCode("bailian")).thenReturn(8);
        when(counts.countAgentsByProviderCode("bailian")).thenReturn(5);
        ServiceException error = assertThrows(ServiceException.class,
            () -> service.deleteWithValidByIds(List.of(3L), true));
        assertEquals("该供应商下存在 8 个模型、5 个智能体，不可删除", error.getMessage());
        verify(providerMapper, never()).deleteByIds(anyCollection());
    }

    @Test
    void mcpToolDeleteGuardBlocksAgentReferences() {
        McpToolMapper toolMapper = mock(McpToolMapper.class);
        LangChain4jMcpToolProviderService refresh = mock(LangChain4jMcpToolProviderService.class);
        PortalRefMapper counts = mock(PortalRefMapper.class);
        McpToolServiceImpl service = new McpToolServiceImpl(toolMapper, refresh, mock(org.ruoyi.chat.mcp.service.core.BuiltinToolRegistry.class));
        ReflectionTestUtils.setField(service, "portalRefMapper", counts);

        McpTool tool = new McpTool();
        tool.setId(5001L);
        tool.setType("REMOTE");
        when(toolMapper.selectById(5001L)).thenReturn(tool);
        when(counts.countAgentsByToolId(5001L)).thenReturn(1);

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.deleteByIds(List.of(5001L)));
        assertEquals("该 MCP 工具已被 1 个智能体引用，不可删除", error.getMessage());
        verify(toolMapper, never()).deleteBatchIds(any());
        verify(refresh, never()).refreshClient(any());
    }

    @Test
    void agentEntityStillUsableWithoutPortalRefMapper() {
        // 基线单测按 2 参构造且无 Spring 上下文，字段注入为 null 时不得抛异常
        ChatModelServiceImpl service = new ChatModelServiceImpl(modelMapper, providerService);
        ChatModelVo vo = new ChatModelVo();
        vo.setId(14L);
        when(modelMapper.selectVoById(14L)).thenReturn(vo);
        when(modelMapper.deleteByIds(List.of(14L))).thenReturn(1);
        assertEquals(14L, service.queryById(14L).getId());
        assertEquals(Boolean.TRUE, service.deleteWithValidByIds(List.of(14L), true));
    }
}
