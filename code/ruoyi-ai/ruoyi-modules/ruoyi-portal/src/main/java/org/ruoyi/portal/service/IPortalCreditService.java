package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.domain.PortalCreditAccount;
import org.ruoyi.portal.vo.PortalLedgerVo;
import org.ruoyi.portal.vo.PortalQuotaVo;

import java.util.List;

/**
 * 门户积分账户 / 流水 / 免费额度（契约 02 §4.4/§4.6/§4.8，账本口径 01 §4.3–§4.5）
 */
public interface IPortalCreditService {

    /**
     * 开户（幂等：已存在直接返回）
     */
    PortalCreditAccount ensureAccount(Long userId, Long deptId);

    PortalCreditAccount getAccount(Long userId);

    /**
     * 注册赠送（每用户仅一条，幂等）
     *
     * @return 实际发放积分，0 表示开关关闭或已发放
     */
    int grantRegisterGift(Long userId, Long deptId);

    /**
     * 每日登录赠送（当日仅一条，Redis 标记 + 流水双保险）
     *
     * @return 实际发放积分，0 表示开关关闭或当日已发放
     */
    int grantDailyGift(Long userId);

    /**
     * 当前有效周期内的额度行（含每日周期惰性新建当期行），按剩余降序
     */
    List<PortalQuotaVo> listCurrentQuotas(Long userId);

    /**
     * 入账 / 出账（正数入账、负数出账），乐观锁冲突重试；成功同时写一条只增流水。
     *
     * @return 是否成功（余额不足或重试超限返回 false）
     */
    boolean changePoints(Long userId, int delta, String changeType, String reason, Long agentId, Long invocationId);

    /**
     * 同 {@link #changePoints}，但可指定流水 {@code create_by}（后台调账传后台账号，03 §6.3）。
     *
     * @return 成功返回新流水主键，失败返回 null
     */
    Long changePointsAsOperator(Long userId, int delta, String changeType, String reason, Long agentId,
                                Long invocationId, Long operatorId);

    TableDataInfo<PortalLedgerVo> ledgerPage(Long userId, String changeType, Integer pageNum, Integer pageSize);

}
