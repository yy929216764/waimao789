package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.ruoyi.portal.domain.PortalAgentExt;

/**
 * 门户智能体扩展配置 Mapper
 */
@Mapper
public interface PortalAgentExtMapper extends BaseMapper<PortalAgentExt> {

    /** 清理同 slug / 同 agentId 的历史逻辑删除行，避免 uk_slug、uk_agent 冲突 */
    @Delete("""
        delete from portal_agent_ext
        where del_flag = '2' and (slug = #{slug} or agent_id = #{agentId})
        """)
    int purgeDeleted(@Param("slug") String slug, @Param("agentId") Long agentId);

}
