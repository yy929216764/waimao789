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
}
