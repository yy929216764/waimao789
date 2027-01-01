package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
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

    /** 不限额度（quota_type=2）下的历史抵扣次数统计（02 §4.8） */
    @Select("select count(1) from portal_invocation where user_id = #{userId} and agent_id = #{agentId}"
        + " and del_flag = '0' and status in ('0','1')")
    long countQuotaUsed(@Param("userId") Long userId, @Param("agentId") Long agentId);

    /** 超时补偿扫描（02 §5.3）：status='0' 且创建时间超过 timeout+60s */
    @Select("select * from portal_invocation where status = '0' and del_flag = '0' and create_time < #{deadline}")
    java.util.List<PortalInvocation> selectTimeoutCandidates(@Param("deadline") java.util.Date deadline);

    @Select("select * from portal_invocation where request_no = #{requestNo} and del_flag = '0' limit 1")
    PortalInvocation selectByRequestNo(@Param("requestNo") String requestNo);

    @Select("select * from portal_invocation where id = #{id} and del_flag = '0' limit 1")
    PortalInvocation selectActiveById(@Param("id") Long id);

    /**
     * 后台调用记录列表（03 §6.4 list），默认 create_time desc
     */
    @Select("""
        <script>
        select i.id, i.request_no, i.user_id, u.nick_name as user_nickname,
               coalesce(u.login_email, u.user_name) as user_email,
               i.agent_id, i.agent_name, i.output_format, i.status, i.cost_points, i.cost_quota,
               case when i.refund_flag = '1' then 1 else 0 end as refund_flag,
               i.duration_ms, i.fail_reason, i.create_time, i.update_time as finish_time
        from portal_invocation i
        left join sys_user u on u.user_id = i.user_id
        <where>
            i.del_flag = '0'
            <if test="userId != null">and i.user_id = #{userId}</if>
            <if test="agentId != null">and i.agent_id = #{agentId}</if>
            <if test="email != null and email != ''">
                and (coalesce(u.login_email, u.user_name) like concat('%', #{email}, '%'))
            </if>
            <if test="agentName != null and agentName != ''">and i.agent_name like concat('%', #{agentName}, '%')</if>
            <if test="status != null and status != ''">and i.status = #{status}</if>
            <if test="outputFormat != null and outputFormat != ''">and i.output_format = #{outputFormat}</if>
            <if test="requestNo != null and requestNo != ''">and i.request_no = #{requestNo}</if>
            <if test="keyword != null and keyword != ''">
                and (i.request_no like concat('%', #{keyword}, '%')
                     or i.agent_name like concat('%', #{keyword}, '%')
                     or i.input_json like concat('%', #{keyword}, '%')
                     or u.login_email like concat('%', #{keyword}, '%')
                     or u.user_name like concat('%', #{keyword}, '%')
                     or u.nick_name like concat('%', #{keyword}, '%'))
            </if>
            <if test="beginTime != null and beginTime != ''">and i.create_time &gt;= #{beginTime}</if>
            <if test="endTime != null and endTime != ''">and i.create_time &lt;= concat(#{endTime}, ' 23:59:59')</if>
        </where>
        order by i.create_time desc, i.id desc
        </script>
        """)
    IPage<org.ruoyi.portal.vo.PortalAdminInvocationVo> selectAdminPage(
        Page<org.ruoyi.portal.vo.PortalAdminInvocationVo> page, @Param("userId") Long userId,
        @Param("email") String email, @Param("agentId") Long agentId, @Param("agentName") String agentName,
        @Param("status") String status, @Param("outputFormat") String outputFormat,
        @Param("requestNo") String requestNo, @Param("keyword") String keyword,
        @Param("beginTime") String beginTime, @Param("endTime") String endTime);

    /**
     * 终态改写：仅当仍为「调用中」才生效，天然保证一次调用最多一扣一退。
     */
    @Update("update portal_invocation set status = '1', result_content = #{resultContent}, total_tokens = #{totalTokens},"
        + " duration_ms = #{durationMs}, session_id = #{sessionId}, message_id = #{messageId}, update_time = now()"
        + " where id = #{id} and status = '0'")
    int markSuccess(@Param("id") Long id, @Param("resultContent") String resultContent,
                    @Param("totalTokens") Integer totalTokens, @Param("durationMs") Integer durationMs,
                    @Param("sessionId") Long sessionId, @Param("messageId") Long messageId);

    @Update("update portal_invocation set status = #{status}, fail_reason = #{failReason}, refund_flag = '1',"
        + " duration_ms = #{durationMs}, result_content = null, update_time = now()"
        + " where id = #{id} and status = '0'")
    int markRefunded(@Param("id") Long id, @Param("status") String status, @Param("failReason") String failReason,
                     @Param("durationMs") Integer durationMs);
}
