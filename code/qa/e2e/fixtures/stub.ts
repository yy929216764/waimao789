import type { Route } from '@playwright/test';

/**
 * 结果详情桩（C 域取证用）。
 * 字段严格取门户消费端实形 `code/portal-web/src/api/types.ts:325–349`（InvocationRow + InvocationDetail），
 * 而不是按契约文档字段名猜——首轮我就因写成 `invocationId/content/refunded` 被 `stores/invoke.ts:151 adopt()`
 * 判成 `sessionMatches=false`，页面停在「生成中」，差点误报成前端缺陷（实际是我 harness 不同源）。
 * 终态映射：`status:'1'` → phase=done + resultContent；`'0'` → generating；其他 → error + failReason。
 */
export function invocationDetail(id: string, content: string, outputFormat: '0' | '1') {
  return {
    code: 200,
    msg: '操作成功',
    data: {
      id,
      agentId: '20001',
      agentName: 'QA 沙箱用例',
      agentSlug: 'qa-sandbox-agent',
      outputFormat,
      status: '1',
      statusLabel: '成功',
      costPoints: 0,
      costQuota: 1,
      refundFlag: false,
      durationMs: 1200,
      failReason: null,
      createTime: '2027-01-02 05:00:00',
      finishTime: '2027-01-02 05:00:02',
      requestNo: `qa-${id}`,
      inputValues: { 关键词: 'qa' },
      resultContent: content,
      totalTokens: 128,
      sessionId: null,
      messageId: null,
    },
  };
}

/** 拦截 `GET /portal/tool/invocations/{id}`，返回真实信封（零真调、零扣费、业务库无此行） */
export function stubInvocation(id: string, content: string, outputFormat: '0' | '1' = '1') {
  return (route: Route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(invocationDetail(id, content, outputFormat)) });
}
