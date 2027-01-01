package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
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

    /**
     * 抵扣一次免费额度（01 §4.5 口径）：消耗 {@code used_count+1}，{@code remaining = GREATEST(total_count - used_count, 0)}
     */
    @Update("update portal_free_quota set used_count = used_count + 1, update_time = now()"
        + " where id = #{id} and used_count < total_count")
    int consumeQuota(@Param("id") Long id);

    /**
     * 退回一次免费额度（02 §5.3 第 4 条）：{@code used_count-1} 且 {@code refund_count+1}
     */
    @Update("update portal_free_quota set used_count = used_count - 1, refund_count = refund_count + 1,"
        + " update_time = now() where id = #{id} and used_count > 0")
    int refundQuota(@Param("id") Long id);

    @Update("update portal_free_quota set total_count = #{totalCount}, update_time = now() where id = #{id}")
    int resetQuota(@Param("id") Long id, @Param("totalCount") Integer totalCount);

    /**
     * 对账扫描（03 §6.3）：额度行净用量应等于「抵扣次数 − 退回次数」，且不为负。
     * 每日行按调用创建日匹配周期，总量行匹配全部调用。
     */
    @Select("""
        select q.user_id, q.agent_id, q.period, q.total_count, q.used_count, q.refund_count,
               (select count(1) from portal_invocation i
                 where i.user_id = q.user_id and i.agent_id = q.agent_id and i.del_flag = '0' and i.cost_quota > 0
                   and (q.period = 'ALL' or date_format(i.create_time, '%Y%m%d') = q.period)) as charged_count,
               (select count(1) from portal_invocation i
                 where i.user_id = q.user_id and i.agent_id = q.agent_id and i.del_flag = '0' and i.cost_quota > 0
                   and i.refund_flag = '1'
                   and (q.period = 'ALL' or date_format(i.create_time, '%Y%m%d') = q.period)) as refunded_count
        from portal_free_quota q
        """)
    List<org.ruoyi.portal.vo.PortalQuotaAnomalyVo> selectQuotaAuditRows();
}
