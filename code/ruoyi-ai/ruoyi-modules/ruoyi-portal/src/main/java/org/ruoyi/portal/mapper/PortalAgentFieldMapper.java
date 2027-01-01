package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.ruoyi.portal.domain.PortalAgentField;

/**
 * 门户智能体输入字段 Mapper（整体覆盖保存）
 */
@Mapper
public interface PortalAgentFieldMapper extends BaseMapper<PortalAgentField> {

    /**
     * 覆盖保存前清理该智能体的历史逻辑删除行。
     * uk_agent_key(agent_id, field_key, del_flag) 会把重复的 del_flag='2' 视为冲突。
     */
    @Delete("delete from portal_agent_field where agent_id = #{agentId} and del_flag = '2'")
    int purgeDeletedByAgent(@Param("agentId") Long agentId);

}
