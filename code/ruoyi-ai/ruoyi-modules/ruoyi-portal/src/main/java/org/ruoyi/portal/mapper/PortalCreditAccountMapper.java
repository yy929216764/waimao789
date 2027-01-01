package org.ruoyi.portal.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import org.ruoyi.common.mybatis.core.mapper.BaseMapperPlus;
import org.ruoyi.portal.domain.PortalCreditAccount;

/**
 * 门户积分账户（01 §4.3：points 禁止为负，version 乐观锁）
 */
public interface PortalCreditAccountMapper extends BaseMapperPlus<PortalCreditAccount, PortalCreditAccount> {

    /**
     * 乐观锁变动余额：`points + delta >= 0` 由 SQL 条件保证，返回 0 表示版本冲突或余额不足，调用方需重试。
     *
     * @param earned 计入 total_earned 的正向增量（退款/赠送传正值，扣减传 0）
     * @param used   计入 total_used 的正向消耗量（扣减传正值，入账传 0）
     */
    @Update("update portal_credit_account set points = points + #{delta}, total_earned = total_earned + #{earned},"
        + " total_used = total_used + #{used}, version = version + 1, last_change_time = now(), update_time = now()"
        + " where user_id = #{userId} and version = #{version} and points + #{delta} >= 0")
    int changePoints(@Param("userId") Long userId, @Param("delta") int delta, @Param("earned") int earned,
                     @Param("used") int used, @Param("version") int version);

    @Select("select * from portal_credit_account where user_id = #{userId} limit 1")
    PortalCreditAccount selectByUserId(@Param("userId") Long userId);

    /**
     * 后台积分账户列表（03 §6.3 account/list），仅门户用户
     */
    @Select("""
        <script>
        select a.user_id, coalesce(u.login_email, u.user_name) as email, u.nick_name as nickname,
               a.points, a.total_earned, a.total_used, a.last_change_time, a.version
        from portal_credit_account a
        join sys_user u on u.user_id = a.user_id and u.user_type = 'app_user' and u.del_flag = '0'
        <where>
            <if test="email != null and email != ''">
                and (u.login_email like concat('%', #{email}, '%') or u.user_name like concat('%', #{email}, '%'))
            </if>
            <if test="nickname != null and nickname != ''">
                and u.nick_name like concat('%', #{nickname}, '%')
            </if>
        </where>
        order by a.last_change_time desc, a.user_id desc
        </script>
        """)
    com.baomidou.mybatisplus.core.metadata.IPage<org.ruoyi.portal.vo.PortalAdminAccountVo> selectAdminAccountPage(
        com.baomidou.mybatisplus.extension.plugins.pagination.Page<org.ruoyi.portal.vo.PortalAdminAccountVo> page,
        @Param("email") String email, @Param("nickname") String nickname);

    /**
     * 对账原始行（03 §6.3 reconcile）：账户余额与流水累计一次性取出，避免逐用户 N+1
     */
    @Select("""
        select a.user_id, coalesce(u.login_email, u.user_name) as email, u.nick_name as nickname,
               a.points, a.total_earned, a.total_used,
               coalesce(l.ledger_sum, 0) as ledger_sum, coalesce(l.ledger_earned, 0) as ledger_earned,
               coalesce(l.ledger_used, 0) as ledger_used
        from portal_credit_account a
        left join sys_user u on u.user_id = a.user_id
        left join (select user_id, sum(points) ledger_sum,
                          sum(case when points > 0 then points else 0 end) ledger_earned,
                          sum(case when points < 0 then -points else 0 end) ledger_used
                   from portal_credit_record group by user_id) l on l.user_id = a.user_id
        """)
    java.util.List<org.ruoyi.portal.vo.PortalAccountAuditVo> selectAccountAuditRows();
}
