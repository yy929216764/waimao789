import { useAuthStore } from '@/stores/auth'

/** 后端统一响应体 R<T>（code/ruoyi-ai .../common/core/domain/R.java：code / msg / data；成功 code=200） */
export interface ApiResult<T = unknown> {
  code: number
  msg: string
  data: T
}

/** 后端分页请求参数 PageQuery（pageNum / pageSize / orderByColumn / isAsc） */
export interface PageQuery {
  pageNum?: number
  pageSize?: number
  orderByColumn?: string
  isAsc?: 'asc' | 'desc'
}

/** 后端分页响应体 TableDataInfo<T>（code / msg / rows / total） */
export interface TableData<T = unknown> {
  code: number
  msg: string
  rows: T[]
  total: number
}

export type ApiErrorKind = 'network' | 'timeout' | 'unauthorized' | 'forbidden' | 'http' | 'business' | 'parse'

/** 统一错误映射结果（所有失败路径归一为该结构，便于页面按 02-page-states.md 呈现失败态） */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly code?: number
  readonly raw?: unknown
  /** 业务失败时后端附带的 data（如 shortagePoints / invocationId / status，契约 §1.3 / §5.4） */
  readonly data?: unknown

  constructor(
    kind: ApiErrorKind,
    message: string,
    meta: { status?: number; code?: number; raw?: unknown; data?: unknown } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = meta.status
    this.code = meta.code
    this.raw = meta.raw
    this.data = meta.data
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** 附加到 URL 的查询参数（undefined / null / 空串自动忽略） */
  query?: Record<string, unknown>
  /** JSON 请求体；FormData 等透传 */
  body?: unknown
  /** 跳过自动附加 Authorization / clientid 请求头（公开只读接口可选） */
  skipAuth?: boolean
  /** 超时毫秒数，默认 20s；SSE 等长连接请显式调大或传 0 关闭 */
  timeoutMs?: number
}

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/prod-api').replace(/\/+$/, '')

/**
 * Mock 开关（WP-08 步骤 1）：
 * - 显式 VITE_USE_MOCK=true/false 优先；
 * - 未显式配置时开发态默认开启（后端未就绪期），生产构建默认关闭。
 * mock 仅模拟契约冻结结构（src/api/mock/），联调置 VITE_USE_MOCK=false 即切真。
 */
export const MOCK_ENABLED =
  (import.meta.env.VITE_USE_MOCK ?? (import.meta.env.DEV ? 'true' : 'false')) === 'true'

const DEFAULT_TIMEOUT_MS = 20_000

/** HTTP 状态兜底文案（业务失败一律优先后端 msg；401 文案为契约 §1.3 固定口径） */
function messageByStatus(status: number): string {
  switch (status) {
    case 400:
      return '请求参数有误'
    case 401:
      return '登录状态已过期，请重新登录'
    case 403:
      return '无权查看该结果'
    case 404:
      return '请求的资源不存在'
    case 405:
      return '请求方式不支持'
    case 408:
    case 504:
      return '请求超时，请稍后重试'
    case 500:
      return '服务开小差了，请稍后重试'
    default:
      return status >= 500 ? '服务暂时不可用，请稍后重试' : '请求失败，请稍后重试'
  }
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  if (!query) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value))
    }
  }
  const qs = search.toString()
  if (!qs) return url
  return `${url}${url.includes('?') ? '&' : '?'}${qs}`
}

/** 统一错误兜底：任意未知异常归一为 ApiError */
export function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError('timeout', '请求超时，请稍后重试')
  }
  if (error instanceof TypeError) {
    return new ApiError('network', '网络异常，请检查网络连接后重试')
  }
  return new ApiError('network', '请求失败，请稍后重试', { raw: error })
}

export function buildAuthHeaders(skipAuth = false): Headers {
  const headers = new Headers()
  if (!skipAuth) {
    const auth = useAuthStore()
    if (auth.token) headers.set('Authorization', `Bearer ${auth.token}`)
    if (auth.clientId) headers.set('clientid', auth.clientId)
  }
  return headers
}

type RawBody<T> = ApiResult<T> & Partial<TableData<T>>

/**
 * 统一请求核心：解包 R<T> / TableDataInfo，code !== 200 归一为 ApiError。
 * 401 → 清会话并触发「当前页登录弹窗 + redirect」（auth.onUnauthorized）。
 * 错误文案优先取后端 msg（契约 §1.3 固定文案由后端下发）。
 */
async function send<T>(path: string, options: RequestOptions = {}): Promise<RawBody<T>> {
  const { query, body, skipAuth = false, timeoutMs = DEFAULT_TIMEOUT_MS, headers: rawHeaders, ...init } = options
  const auth = useAuthStore()

  const headers = buildAuthHeaders(skipAuth)
  if (rawHeaders) {
    new Headers(rawHeaders).forEach((value, key) => headers.set(key, value))
  }

  let payload: BodyInit | undefined
  if (body !== undefined && body !== null) {
    if (body instanceof FormData || body instanceof Blob || typeof body === 'string') {
      payload = body
    } else {
      headers.set('Content-Type', 'application/json')
      payload = JSON.stringify(body)
    }
  }

  let parsed: RawBody<T>
  if (MOCK_ENABLED) {
    const { mockRequest } = await import('./mock')
    try {
      parsed = (await mockRequest(path, { ...options, headers })) as RawBody<T>
    } catch (error) {
      const err = normalizeError(error)
      if (err.kind === 'unauthorized') auth.onUnauthorized()
      throw err
    }
  } else {
    const controller = new AbortController()
    const timer = timeoutMs > 0 ? window.setTimeout(() => controller.abort(), timeoutMs) : undefined
    let response: Response
    try {
      response = await fetch(buildUrl(path, query), {
        ...init,
        headers,
        body: payload,
        signal: controller.signal,
      })
    } catch (error) {
      throw normalizeError(error)
    } finally {
      if (timer !== undefined) window.clearTimeout(timer)
    }

    if (response.status === 401) {
      auth.onUnauthorized()
      throw new ApiError('unauthorized', messageByStatus(401), { status: 401 })
    }
    if (!response.ok) {
      const kind: ApiErrorKind = response.status === 403 ? 'forbidden' : 'http'
      throw new ApiError(kind, messageByStatus(response.status), { status: response.status })
    }
    try {
      parsed = (await response.json()) as RawBody<T>
    } catch (error) {
      throw new ApiError('parse', '响应数据解析失败', { raw: error })
    }
  }

  if (parsed.code === 401) {
    auth.onUnauthorized()
    throw new ApiError('unauthorized', parsed.msg || messageByStatus(401), { code: parsed.code, raw: parsed, data: parsed.data })
  }
  if (parsed.code === 403) {
    throw new ApiError('forbidden', parsed.msg || messageByStatus(403), { code: parsed.code, raw: parsed, data: parsed.data })
  }
  if (parsed.code !== 200) {
    throw new ApiError('business', parsed.msg || messageByStatus(500), { code: parsed.code, raw: parsed, data: parsed.data })
  }
  return parsed
}

/** R<T> 请求：返回 data */
export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const parsed = await send<T>(path, options)
  return parsed.data
}

/** TableDataInfo 请求：返回 { rows, total } */
export async function requestTable<T = unknown>(path: string, options: RequestOptions = {}): Promise<{ rows: T[]; total: number }> {
  const parsed = await send<T>(path, options)
  return { rows: parsed.rows ?? [], total: parsed.total ?? 0 }
}

/** 常用方法封装（get / post / put / del；列表接口用 getTable） */
export const http = {
  get<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'GET' })
  },
  getTable<T = unknown>(path: string, options?: RequestOptions): Promise<{ rows: T[]; total: number }> {
    return requestTable<T>(path, { ...options, method: 'GET' })
  },
  post<T = unknown>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'POST', body })
  },
  put<T = unknown>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'PUT', body })
  },
  del<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'DELETE' })
  },
}