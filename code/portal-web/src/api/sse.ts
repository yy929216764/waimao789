/**
 * SSE 调用客户端（契约 §5.2）：
 * - fetch + ReadableStream 解析（EventSource 不支持自定义鉴权头；令牌绝不放 URL）
 * - 按响应 Content-Type 分流：text/event-stream → SSE 解析；application/json → R 分支（前置校验 / 幂等）
 * - 事件 meta / content / done / error；`: keepalive` 注释行忽略；done/error 后关闭
 * - content.delta 顺序拼接，兼容一期全文推送与后续流式
 */
import { useAuthStore } from '@/stores/auth'

import { API_BASE_URL, ApiError, buildAuthHeaders, normalizeError } from './http'
import type {
  InvokeBody,
  InvokeHandlers,
  SseContentEvent,
  SseDoneEvent,
  SseErrorEvent,
  SseMetaEvent,
} from './types'

interface SseEvent {
  name: string
  data: string
}

/** 解析单个事件块（event: / data: 行；忽略 : 注释与空行） */
function parseChunk(chunk: string): SseEvent | null {
  let name = 'message'
  const dataLines: string[] = []
  for (const line of chunk.split('\n')) {
    if (line.startsWith(':')) continue
    if (line.startsWith('event:')) {
      name = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart())
    }
  }
  if (dataLines.length === 0) return null
  return { name, data: dataLines.join('\n') }
}

function dispatch(event: SseEvent, handlers: InvokeHandlers): boolean {
  try {
    if (event.name === 'meta') {
      handlers.onMeta?.(JSON.parse(event.data) as SseMetaEvent)
    } else if (event.name === 'content') {
      handlers.onContent?.(JSON.parse(event.data) as SseContentEvent)
    } else if (event.name === 'done') {
      handlers.onDone?.(JSON.parse(event.data) as SseDoneEvent)
      return true
    } else if (event.name === 'error') {
      handlers.onError?.(JSON.parse(event.data) as SseErrorEvent)
      return true
    }
  } catch {
    // 单事件解析失败不中断流；终态缺失时由调用方以 GET invocations/{id} 兜底
  }
  return false
}

/** 普通 JSON R 分支（前置校验失败 / requestNo 幂等，契约 §5.2 / §5.4） */
async function handleJsonResponse(response: Response): Promise<void> {
  const auth = useAuthStore()
  let parsed: { code: number; msg: string; data?: unknown }
  try {
    parsed = (await response.json()) as { code: number; msg: string; data?: unknown }
  } catch (error) {
    throw new ApiError('parse', '响应数据解析失败', { raw: error })
  }
  if (parsed.code === 200) return
  if (parsed.code === 401) {
    auth.onUnauthorized()
    throw new ApiError('unauthorized', parsed.msg || '登录状态已过期，请重新登录', { code: 401, raw: parsed, data: parsed.data })
  }
  if (parsed.code === 403) {
    throw new ApiError('forbidden', parsed.msg || '无权查看该结果', { code: 403, raw: parsed, data: parsed.data })
  }
  throw new ApiError('business', parsed.msg || '服务开小差了，请稍后重试', { code: parsed.code, raw: parsed, data: parsed.data })
}

export async function invokeViaSse(body: InvokeBody, handlers: InvokeHandlers, signal?: AbortSignal): Promise<void> {
  const auth = useAuthStore()
  const headers = buildAuthHeaders()
  headers.set('Accept', 'text/event-stream')
  headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/portal/tool/invoke`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    throw normalizeError(error)
  }

  if (response.status === 401) {
    auth.onUnauthorized()
    throw new ApiError('unauthorized', '登录状态已过期，请重新登录', { status: 401 })
  }
  if (!response.ok) {
    throw new ApiError('http', '服务暂时不可用，请稍后重试', { status: response.status })
  }

  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('text/event-stream')) {
    await handleJsonResponse(response)
    return
  }

  if (!response.body) {
    throw new ApiError('network', '当前浏览器不支持流式响应')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let sep = buffer.indexOf('\n\n')
      while (sep >= 0) {
        const chunk = buffer.slice(0, sep)
        buffer = buffer.slice(sep + 2)
        const event = parseChunk(chunk)
        if (event && dispatch(event, handlers)) {
          return
        }
        sep = buffer.indexOf('\n\n')
      }
    }
  } catch (error) {
    if (signal?.aborted) throw normalizeError(error)
    throw normalizeError(error)
  } finally {
    void reader.cancel().catch(() => undefined)
  }
  // 流结束但未收到终态事件：以查询接口兜底（契约 §5.5）
  throw new ApiError('network', '连接中断，结果以调用记录为准')
}