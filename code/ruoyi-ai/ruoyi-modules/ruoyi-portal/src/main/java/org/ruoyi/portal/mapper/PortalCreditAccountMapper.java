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
}
