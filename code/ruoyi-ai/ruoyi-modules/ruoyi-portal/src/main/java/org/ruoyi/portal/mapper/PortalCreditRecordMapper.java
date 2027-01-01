package org.ruoyi.portal.mapper;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.ruoyi.common.mybatis.core.mapper.BaseMapperPlus;
import org.ruoyi.portal.domain.PortalCreditRecord;
import org.ruoyi.portal.vo.PortalLedgerVo;

/**
 * 门户积分流水（账本只增，01 §4.4）
 */
public interface PortalCreditRecordMapper extends BaseMapperPlus<PortalCreditRecord, PortalCreditRecord> {

    @Select("""
        <script>
        select r.id, r.change_type, r.points, r.balance_after, r.reason, r.invocation_id, r.agent_id,
               a.agent_name, r.create_time
        from portal_credit_record r
        left join agent_info a on a.id = r.agent_id
        where r.user_id = #{userId}
        <if test="changeType != null and changeType != ''">
            and r.change_type = #{changeType}
        </if>
        order by r.create_time desc, r.id desc
        </script>
        """)
    IPage<PortalLedgerVo> selectLedgerPage(Page<PortalLedgerVo> page, @Param("userId") Long userId,
                                           @Param("changeType") String changeType);

    /**
     * 非调用类流水幂等校验用：某类型当日是否已入账（uk_biz 对 invocation_id=NULL 不去重，故需显式判定）。
     */
    @Select("select count(1) from portal_credit_record where user_id = #{userId} and change_type = #{changeType}"
        + " and create_time >= #{dayStart}")
    long countByTypeSince(@Param("userId") Long userId, @Param("changeType") String changeType,
                          @Param("dayStart") java.util.Date dayStart);

    /**
     * 累计入账 / 累计出账核对（03 §6.3 对账用）
     */
    @Select("select coalesce(sum(points), 0) from portal_credit_record where user_id = #{userId} and points > 0")
    int sumEarned(@Param("userId") Long userId);

    @Select("select coalesce(sum(-points), 0) from portal_credit_record where user_id = #{userId} and points < 0")
    int sumUsed(@Param("userId") Long userId);

    /**
     * 后台流水列表（03 §6.3 record/list）：operatorName 仅 admin_adjust 解析后台账号昵称
     */
    @Select("""
        <script>
        select r.id, r.user_id, r.change_type, r.points, r.balance_after, r.reason, r.invocation_id, r.agent_id,
               a.agent_name, coalesce(u.login_email, u.user_name) as email, u.nick_name as nickname,
               case when r.change_type = 'admin_adjust' then op.nick_name else null end as operator_name,
               r.create_time
        from portal_credit_record r
        left join agent_info a on a.id = r.agent_id
        left join sys_user u on u.user_id = r.user_id
        left join sys_user op on op.user_id = r.create_by
        <where>
            <if test="userId != null">and r.user_id = #{userId}</if>
            <if test="email != null and email != ''">
                and (coalesce(u.login_email, u.user_name) like concat('%', #{email}, '%')
                     or u.user_name like concat('%', #{email}, '%'))
            </if>
            <if test="changeType != null and changeType != ''">and r.change_type = #{changeType}</if>
            <if test="invocationId != null">and r.invocation_id = #{invocationId}</if>
            <if test="beginTime != null and beginTime != ''">and r.create_time &gt;= #{beginTime}</if>
            <if test="endTime != null and endTime != ''">and r.create_time &lt;= concat(#{endTime}, ' 23:59:59')</if>
        </where>
        order by r.create_time desc, r.id desc
        </script>
        """)
    IPage<org.ruoyi.portal.vo.PortalAdminRecordVo> selectAdminRecordPage(
        Page<org.ruoyi.portal.vo.PortalAdminRecordVo> page, @Param("userId") Long userId,
        @Param("email") String email, @Param("changeType") String changeType,
        @Param("invocationId") Long invocationId, @Param("beginTime") String beginTime,
        @Param("endTime") String endTime);

    /** 某次调用的扣费/退回流水（03 §6.4 详情 records） */
    @Select("""
        select r.id, r.user_id, r.change_type, r.points, r.balance_after, r.reason, r.invocation_id, r.agent_id,
               a.agent_name, r.create_time
        from portal_credit_record r
        left join agent_info a on a.id = r.agent_id
        where r.invocation_id = #{invocationId}
        order by r.create_time asc, r.id asc
        """)
    java.util.List<org.ruoyi.portal.vo.PortalAdminRecordVo> selectByInvocation(@Param("invocationId") Long invocationId);
}
