package org.ruoyi.portal.service;

import org.ruoyi.common.mybatis.core.page.TableDataInfo;
import org.ruoyi.portal.bo.PortalAdminAdjustBody;
import org.ruoyi.portal.bo.PortalAdminRuleBody;
import org.ruoyi.portal.vo.PortalAdminAccountVo;
import org.ruoyi.portal.vo.PortalAdminInvocationDetailVo;
import org.ruoyi.portal.vo.PortalAdminInvocationVo;
import org.ruoyi.portal.vo.PortalAdminRecordVo;
import org.ruoyi.portal.vo.PortalAdminRuleVo;
import org.ruoyi.portal.vo.PortalReconcileVo;

import java.util.List;
import java.util.Map;

/**
 * 后台用户与计费（契约 03 §6.2/§6.3/§6.4）
 */
public interface IPortalAdminBillingService {

    PortalAdminRuleVo ruleDetail();

    void ruleUpdate(PortalAdminRuleBody body);

    TableDataInfo<PortalAdminAccountVo> accountPage(String email, String nickname, Integer pageNum, Integer pageSize);

    /**
     * 后台调账（03 §6.3 adjust）
     *
     * @return {@code { userId, points(调整后余额), recordId }}
     */
    Map<String, Object> adjust(PortalAdminAdjustBody body, Long operatorId);

    TableDataInfo<PortalAdminRecordVo> recordPage(Long userId, String email, String changeType, Long invocationId,
                                                  String beginTime, String endTime, Integer pageNum, Integer pageSize);

    List<PortalAdminRecordVo> recordExportList(Long userId, String email, String changeType, Long invocationId,
                                               String beginTime, String endTime);

    TableDataInfo<PortalAdminInvocationVo> invocationPage(Long userId, String email, Long agentId, String agentName,
                                                          String status, String outputFormat, String requestNo,
                                                          String keyword, String beginTime, String endTime,
                                                          Integer pageNum, Integer pageSize);

    List<PortalAdminInvocationVo> invocationExportList(Long userId, String email, Long agentId, String agentName,
                                                        String status, String outputFormat, String requestNo,
                                                        String keyword, String beginTime, String endTime);

    PortalAdminInvocationDetailVo invocationDetail(Long invocationId);

    PortalReconcileVo reconcile();

    /** 导出用异常行（无异常 → 500 无异常数据） */
    List<PortalReconcileVo.Anomaly> reconcileAnomaliesForExport();

    /**
     * 手动触发超时补偿（03 §6.4 reconcile/timeout）
     *
     * @return {@code { scanned, failedCount, timeoutCount }}
     */
    Map<String, Object> reconcileTimeout();
}
