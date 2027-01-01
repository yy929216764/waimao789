package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.common.mybatis.core.mapper.BaseMapperPlus;
import org.ruoyi.portal.domain.PortalInvocation;
import org.ruoyi.portal.vo.PortalInvocationVo;

/**
 * 门户调用记录（01 §4.6）
 */
public interface PortalInvocationMapper extends BaseMapperPlus<PortalInvocation, PortalInvocation> {

    @Select("""
        <script>
        select i.id, i.agent_id, i.agent_name, e.slug as agent_slug, i.output_format, i.status,
               i.cost_points, i.cost_quota, i.refund_flag as refund_flag_code, i.duration_ms,
               i.fail_reason, i.create_time, i.update_time as finish_time
        from portal_invocation i
        left join portal_agent_ext e on e.agent_id = i.agent_id and e.del_flag = '0'
        where i.user_id = #{userId} and i.del_flag = '0'
        <if test="status != null and status != ''">
            and i.status = #{status}
        </if>
        order by i.create_time desc, i.id desc
        </script>
        """)
    IPage<PortalInvocationVo> selectInvocationPage(Page<PortalInvocationVo> page, @Param("userId") Long userId,
                                                   @Param("status") String status);

    @Select("select count(1) from portal_invocation where user_id = #{userId} and del_flag = '0'")
    long countByUser(@Param("userId") Long userId);

    /** 超时补偿扫描（02 §5.3）：status='0' 且创建时间超过 timeout+60s */
    @Select("select * from portal_invocation where status = '0' and del_flag = '0' and create_time < #{deadline}")
    java.util.List<PortalInvocation> selectTimeoutCandidates(@Param("deadline") java.util.Date deadline);
}
