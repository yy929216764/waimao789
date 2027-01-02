package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.portal.domain.PortalAgentContext;
import org.ruoyi.portal.domain.PortalAgentFieldDef;
import org.ruoyi.portal.domain.PortalModelRoute;

import java.util.List;

/**
 * 调用侧智能体配置读取（agent_info 不含 del_flag，删除口径为 ext.del_flag='2' + agent_info.status='1'）
 */
public interface PortalAgentMapper {

    @Select("""
        select a.id as agent_id, a.agent_name, a.status as agent_status,
               e.slug, e.category_code, e.publish_status, e.del_flag as ext_del_flag,
               e.output_format, e.points_per_call, e.quota_type, e.quota_count,
               e.access_mode, e.timeout_seconds, e.platform_app_code,
               case when e.category_code is null or e.category_code = '' then '0'
                    else ifnull((select c.status from portal_nav_category c
                                 where c.category_code = e.category_code and c.del_flag = '0' limit 1), '1')
                   end as category_status
        from agent_info a
        join portal_agent_ext e on e.agent_id = a.id and e.del_flag = '0'
        where a.id = #{agentId}
        limit 1
        """)
    PortalAgentContext selectAgentContext(@Param("agentId") Long agentId);

    @Select("""
        select field_key, field_label, field_type, required, options_json, min_value, max_value, sort_order
        from portal_agent_field
        where agent_id = #{agentId} and del_flag = '0'
        order by sort_order, id
        """)
    List<PortalAgentFieldDef> selectFieldDefs(@Param("agentId") Long agentId);

    /**
     * 真实调用路由（07 口径：agent_info.model_id → chat_model，custom_api 走 compatible-mode 网关）。
     * api_key 只在服务层与请求头内使用，禁止进入日志与响应。
     */
    @Select("""
        select m.api_host, m.api_key, m.provider_code, m.model_name, m.max_output, a.enable_thinking
        from agent_info a
        join chat_model m on m.id = a.model_id and m.status = '0'
        where a.id = #{agentId}
        limit 1
        """)
    PortalModelRoute selectModelRoute(@Param("agentId") Long agentId);

    /** 供应商是否存在且启用（B 模式保存/调用校验；chat_provider.status='0' 为启用） */
    @Select("select count(1) from chat_provider where provider_code = #{providerCode} and status = '0'")
    long countEnabledProvider(@Param("providerCode") String providerCode);

    /** B 模式 Key 回退：同供应商（qianwen）任一启用对话模型的 api_key（02 §9.5） */
    @Select("""
        select m.api_key from chat_model m
        where m.provider_code = 'qianwen' and m.status = '0' and m.category = 'chat'
          and m.api_key is not null and m.api_key <> ''
        order by m.id asc
        limit 1
        """)
    String selectQianwenApiKey();
}
