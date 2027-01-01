package org.ruoyi.portal.billing;

import lombok.RequiredArgsConstructor;
import org.ruoyi.portal.constant.PortalConstants;
import org.ruoyi.portal.domain.PortalAgentContext;
import org.ruoyi.portal.domain.PortalInvocation;
import org.ruoyi.portal.mapper.PortalFreeQuotaMapper;
import org.ruoyi.portal.mapper.PortalInvocationMapper;
import org.ruoyi.portal.service.IPortalCreditService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.Objects;

/**
 * 两段式计费事务（02 §5.4 第 3 点、docs/05 §7）：
 * 段一 = 建调用记录 + 扣额度/扣积分；段二 = 终态改写 + 全额退回。
 * 终态改写带 {@code status='0'} 条件，保证同一调用最多一扣一退。
 */
@Service
@RequiredArgsConstructor
public class PortalInvokeTx {

    private final PortalInvocationMapper invocationMapper;
    private final PortalFreeQuotaMapper freeQuotaMapper;
    private final IPortalCreditService creditService;

    /**
     * 段一：插入调用中记录并扣费，任一步失败整体回滚（不留悬挂记录）
     *
     * @param quotaId 抵扣的额度行主键，未抵扣额度传 null
     */
    @Transactional(rollbackFor = Exception.class)
    public PortalInvocation createAndCharge(Long userId, Long deptId, PortalAgentContext ctx, String requestNo,
                                            String inputJson, String clientIp, int costPoints, Long quotaId,
                                            int costQuota) {
        PortalInvocation invocation = new PortalInvocation();
        invocation.setRequestNo(requestNo);
        invocation.setUserId(userId);
        invocation.setAgentId(ctx.getAgentId());
        invocation.setAgentName(ctx.getAgentName());
        invocation.setInputJson(inputJson);
        invocation.setOutputFormat(ctx.getOutputFormat());
        invocation.setStatus("0");
        invocation.setCostPoints(costPoints);
        invocation.setCostQuota(costQuota);
        invocation.setRefundFlag("0");
        invocation.setClientIp(clientIp);
        invocation.setCreateBy(userId);
        invocation.setCreateDept(deptId);
        invocation.setCreateTime(new Date());
        invocationMapper.insert(invocation);

        if (costQuota > 0) {
            if (freeQuotaMapper.consumeQuota(quotaId) != 1) {
                // 并发下额度已被别处扣完：回滚记录，调用方按积分或不足处理
                throw new PortalQuotaRaceException();
            }
        }
        if (costPoints > 0) {
            boolean ok = creditService.changePoints(userId, -costPoints, "invoke",
                "调用扣减：" + ctx.getAgentName(), ctx.getAgentId(), invocation.getId());
            if (!ok) {
                throw new PortalQuotaRaceException();
            }
        }
        return invocation;
    }

    /**
     * 段二（成功）：写终态与结果正文
     *
     * @return 是否由本次调用改写终态（false 表示已被取消/补偿改写）
     */
    @Transactional(rollbackFor = Exception.class)
    public boolean succeed(Long invocationId, String resultContent, Integer totalTokens, Integer durationMs,
                           Long sessionId, Long messageId) {
        return invocationMapper.markSuccess(invocationId, resultContent, totalTokens, durationMs, sessionId,
            messageId) == 1;
    }

    /**
     * 段二（失败/超时/取消/补偿）：置终态 + 全额退回积分与额度
     */
    @Transactional(rollbackFor = Exception.class)
    public boolean refundAndFail(PortalInvocation invocation, String status, String failReason, Integer durationMs,
                                 String refundReason) {
        int rows = invocationMapper.markRefunded(invocation.getId(), status, failReason, durationMs);
        if (rows != 1) {
            return false;
        }
        int costPoints = Objects.isNull(invocation.getCostPoints()) ? 0 : invocation.getCostPoints();
        if (costPoints > 0) {
            creditService.changePoints(invocation.getUserId(), costPoints, "refund", refundReason,
                invocation.getAgentId(), invocation.getId());
        }
        int costQuota = Objects.isNull(invocation.getCostQuota()) ? 0 : invocation.getCostQuota();
        if (costQuota > 0) {
            // 记录未落 quotaType，按「当日行 → 总量 ALL 行」顺序定位，命中即退
            PortalQuotaKey key = quotaKeyOf(invocation);
            var row = freeQuotaMapper.selectByUserAgentPeriod(key.userId(), key.agentId(), key.period());
            if (row == null) {
                row = freeQuotaMapper.selectByUserAgentPeriod(key.userId(), key.agentId(),
                    PortalConstants.QUOTA_PERIOD_ALL);
            }
            if (row != null) {
                freeQuotaMapper.refundQuota(row.getId());
            }
        }
        return true;
    }

    /**
     * 退回定位额度行：每日型按记录创建日，总量型固定 ALL
     */
    private static PortalQuotaKey quotaKeyOf(PortalInvocation invocation) {
        Date created = invocation.getCreateTime() == null ? new Date() : invocation.getCreateTime();
        LocalDate day = created.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
        return new PortalQuotaKey(invocation.getUserId(), invocation.getAgentId(),
            day.format(DateTimeFormatter.ofPattern(PortalConstants.QUOTA_PERIOD_DATE_PATTERN)));
    }

    /** 额度行定位键 */
    public record PortalQuotaKey(Long userId, Long agentId, String period) {
    }

    /**
     * 并发扣减失败（额度或余额被其他请求抢先），调用方回滚后按不足重试
     */
    public static class PortalQuotaRaceException extends RuntimeException {
        private static final long serialVersionUID = 1L;
    }

}
