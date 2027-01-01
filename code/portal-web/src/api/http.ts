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

  constructor(kind: ApiErrorKind, message: string, meta: { status?: number; code?: number; raw?: unknown } = {}) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = meta.status
    this.code = meta.code
    this.raw = meta.raw
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** 附加到 URL 的查询参数（undefined / null 自动忽略） */
  query?: Record<string, string | number | boolean | undefined | null>
  /** JSON 请求体；FormData 等透传 */
  body?: unknown
  /** 跳过自动附加 Authorization / clientid 请求头（公开只读接口可选） */
  skipAuth?: boolean
  /** 超时毫秒数，默认 20s；SSE 等长连接请显式调大或传 0 关闭 */
  timeoutMs?: number
}

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/prod-api').replace(/\/+$/, '')

const DEFAULT_TIMEOUT_MS = 20_000

/** 业务码 / HTTP 状态 → 用户可读文案（不新造错误码体系：仅对基线既有语义做文案映射） */
function messageByStatus(status: number): string {
  switch (status) {
    case 400:
      return '请求参数有误'
    case 401:
      return '登录状态已失效，请重新登录'
    case 403:
      return '当前账号无权访问该资源'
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

/**
 * 统一请求函数（WP-08a 占位封装，不接真实登录）
 * - baseURL：读取环境变量 VITE_API_BASE_URL（默认 /prod-api）
 * - 请求头：Authorization: Bearer <token>、clientid: <clientId>（值来自 auth store）
 * - 响应：解包 R<T>，code !== 200 归一为 ApiError('business')；401 / 403 单独归类
 */
export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { query, body, skipAuth = false, timeoutMs = DEFAULT_TIMEOUT_MS, headers: rawHeaders, ...init } = options
  const auth = useAuthStore()

  const headers = new Headers(rawHeaders)
  if (!skipAuth) {
    if (auth.token) headers.set('Authorization', `Bearer ${auth.token}`)
    if (auth.clientId) headers.set('clientid', auth.clientId)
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
  if (response.status === 403) {
    throw new ApiError('forbidden', messageByStatus(403), { status: 403 })
  }
  if (!response.ok) {
    throw new ApiError('http', messageByStatus(response.status), { status: response.status })
  }

  let parsed: ApiResult<T>
  try {
    parsed = (await response.json()) as ApiResult<T>
  } catch (error) {
    throw new ApiError('parse', '响应数据解析失败', { raw: error })
  }

  if (parsed.code === 401) {
    auth.onUnauthorized()
    throw new ApiError('unauthorized', parsed.msg || messageByStatus(401), { code: parsed.code, raw: parsed })
  }
  if (parsed.code === 403) {
    throw new ApiError('forbidden', parsed.msg || messageByStatus(403), { code: parsed.code, raw: parsed })
  }
  if (parsed.code !== 200) {
    throw new ApiError('business', parsed.msg || messageByStatus(500), { code: parsed.code, raw: parsed })
  }
  return parsed.data
}

/** 常用方法封装（get / post / put / del） */
export const http = {
  get<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'GET' })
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
