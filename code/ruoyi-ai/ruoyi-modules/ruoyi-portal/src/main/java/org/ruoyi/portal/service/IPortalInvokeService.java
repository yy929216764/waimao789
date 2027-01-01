package org.ruoyi.portal.service;

import org.ruoyi.portal.bo.PortalInvokeBody;
import org.ruoyi.portal.vo.PortalInvocationDetailVo;
import org.ruoyi.portal.vo.PortalQuoteVo;

/**
 * 门户工具调用与计费（契约 02 §5、docs/05 §7）
 */
public interface IPortalInvokeService {

    /**
     * 调用前报价（02 §5.1）
     */
    PortalQuoteVo quote(Long userId, Long agentId);

    /**
     * 调用智能体（02 §5.2）。
     *
     * @return 前置校验不通过返回普通 JSON {@code R}（HTTP 200，不开 SSE）；通过返回 SSE 流
     */
    Object invoke(Long userId, PortalInvokeBody body);

    /**
     * 调用结果（02 §5.5），仅本人
     */
    PortalInvocationDetailVo detail(Long userId, Long invocationId);

    /**
     * 取消生成中调用（02 §5.6），仅本人且 status='0'
     */
    void cancel(Long userId, Long invocationId);

    /**
     * 超时补偿扫描（02 §5.3）：返回被补偿的记录数
     */
    int compensateTimeouts();

    /**
     * 手动超时补偿并回报计数（03 §6.4 reconcile/timeout）
     *
     * @return {@code { scanned, failedCount, timeoutCount }}；scanned = failedCount + timeoutCount
     */
    java.util.Map<String, Object> compensateTimeoutsReport();

    /**
     * 入参快照 JSON 反序列化（供后台详情复用，03 §6.4 inputValues）
     */
    java.util.Map<String, Object> parseInputValues(String inputJson);

}
