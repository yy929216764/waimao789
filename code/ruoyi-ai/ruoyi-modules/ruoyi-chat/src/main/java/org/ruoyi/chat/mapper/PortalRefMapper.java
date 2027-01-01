package org.ruoyi.chat.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.chat.domain.dto.PortalRefCounter;

import java.util.List;

/**
 * 门户（portal_agent_ext）对基线模型 / 供应商 / MCP 工具的引用计数
 * <p>
 * 03-api-admin §10 基线最小扩展：模型管理补 `agentCount`、供应商管理补 `modelCount`/`agentCount`，
 * 均为实时 count 不落库；口径固定为「对应 portal_agent_ext.del_flag='0'」，含草稿与下架智能体。
 * 本接口只读，不改动基线任何既有成功路径。
 */
@Mapper
public interface PortalRefMapper {

    /** 每个模型被门户智能体绑定数（agent_info.model_id 维度） */
    @Select("""
        select a.model_id as id, count(1) as total
        from agent_info a
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        where a.model_id is not null
        group by a.model_id
        """)
    List<PortalRefCounter> countAgentsByModel();

    /** 每个供应商被门户智能体绑定数（沿 agent_info → chat_model.provider_code） */
    @Select("""
        select m.provider_code as code, count(1) as total
        from agent_info a
        join chat_model m on m.id = a.model_id
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        group by m.provider_code
        """)
    List<PortalRefCounter> countAgentsByProvider();

    /** 每个供应商下的模型数（chat_model 无 del_flag，按行数） */
    @Select("""
        select provider_code as code, count(1) as total
        from chat_model
        group by provider_code
        """)
    List<PortalRefCounter> countModelsByProvider();

    /** 单模型绑定的门户智能体数（删除守卫） */
    @Select("""
        select count(1)
        from agent_info a
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        where a.model_id = #{modelId}
        """)
    int countAgentsByModelId(@Param("modelId") Long modelId);

    /** 单供应商下的模型数（删除守卫） */
    @Select("select count(1) from chat_model where provider_code = #{providerCode}")
    int countModelsByProviderCode(@Param("providerCode") String providerCode);

    /** 单供应商模型被门户智能体绑定的数量（删除守卫） */
    @Select("""
        select count(1)
        from agent_info a
        join chat_model m on m.id = a.model_id
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        where m.provider_code = #{providerCode}
        """)
    int countAgentsByProviderCode(@Param("providerCode") String providerCode);

    /**
     * 引用某 MCP 工具的门户智能体数（删除守卫）。
     * agent_info.mcp_tool_ids 为 JSON 数组列，历史数据存在 [5001] 与 ["5001"] 两种形态，故双形态匹配。
     */
    @Select("""
        select count(1)
        from agent_info a
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        where JSON_VALID(a.mcp_tool_ids)
          and (JSON_CONTAINS(a.mcp_tool_ids, JSON_QUOTE(CAST(#{toolId} AS CHAR)))
            or JSON_CONTAINS(a.mcp_tool_ids, CAST(#{toolId} AS JSON)))
        """)
    int countAgentsByToolId(@Param("toolId") Long toolId);
}
