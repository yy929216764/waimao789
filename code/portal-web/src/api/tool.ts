/**
 * 工具调用接口 /portal/tool/**（契约 §5，必须登录）
 */
import { buildAuthHeaders, http, MOCK_ENABLED } from './http'
import { invokeViaSse } from './sse'
import type { InvocationDetail, InvokeBody, InvokeHandlers, QuoteVo } from './types'

export function fetchQuote(agentId: string): Promise<QuoteVo> {
  return http.get<QuoteVo>(`/portal/tool/agents/${agentId}/quote`)
}

/**
 * 调用智能体：mock 开关分流；真实环境 fetch + ReadableStream 消费 SSE。
 * 前置校验失败 / 幂等分支以 ApiError 抛出（对应普通 JSON R）。
 */
export async function invokeAgent(body: InvokeBody, handlers: InvokeHandlers, signal?: AbortSignal): Promise<void> {
  if (MOCK_ENABLED) {
    const { mockInvoke } = await import('./mock')
    return mockInvoke(body, handlers, { headers: buildAuthHeaders() }, signal)
  }
  return invokeViaSse(body, handlers, signal)
}

export function fetchInvocation(id: string): Promise<InvocationDetail> {
  return http.get<InvocationDetail>(`/portal/tool/invocations/${id}`)
}

export function cancelInvocation(id: string): Promise<void> {
  return http.post<void>(`/portal/tool/invocations/${id}/cancel`)
}