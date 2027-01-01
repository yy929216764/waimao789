package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.common.mybatis.core.mapper.BaseMapperPlus;
import org.ruoyi.portal.domain.PortalFreeQuota;
import org.ruoyi.portal.vo.PortalQuotaVo;

import java.util.List;

/**
 * 门户免费额度（01 §4.5，惰性周期重置见 02 §4.8）
 */
public interface PortalFreeQuotaMapper extends BaseMapperPlus<PortalFreeQuota, PortalFreeQuota> {

    /**
     * 用户全部额度行（含智能体展示信息与配置口径），服务层按当前周期过滤并做惰性重置。
     */
    @Select("""
        select q.id as quota_id, q.agent_id, a.agent_name, e.slug as agent_slug, q.quota_type, q.period,
               q.total_count, q.used_count, q.refund_count, e.quota_count as config_quota_count,
               e.publish_status
        from portal_free_quota q
        join portal_agent_ext e on e.agent_id = q.agent_id and e.del_flag = '0'
        join agent_info a on a.id = q.agent_id
        where q.user_id = #{userId}
        order by q.used_count desc, q.id desc
        """)
    List<PortalQuotaVo> selectQuotaRows(@Param("userId") Long userId);

    @Select("select * from portal_free_quota where user_id = #{userId} and agent_id = #{agentId} and period = #{period} limit 1")
    PortalFreeQuota selectByUserAgentPeriod(@Param("userId") Long userId, @Param("agentId") Long agentId,
                                            @Param("period") String period);
}
