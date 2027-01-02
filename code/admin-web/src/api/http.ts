import { showToast } from '../components/toast'
import { clearSession, getClientId, getToken } from '../stores/auth'
import { isMockEnabled, mockDownload, mockRequest } from './mock'

/**
 * 请求层占位（WP-07a 骨架）
 *
 * 请求头口径（实测自基线 code/ruoyi-ai）：
 * - Authorization: Bearer <token>
 *     来源：application.yml `sa-token.token-name: Authorization`
 *         ＋ common-satoken.yml `token-prefix: "Bearer"`
 * - clientid: <clientId>
 *     来源：LoginHelper.CLIENT_KEY = "clientid"；SecurityConfig 校验请求头/参数 clientid 与令牌内一致
 *
 * 响应口径：R<T> = { code, msg, data }（code=200 成功）；分页 TableDataInfo = { code, msg, rows, total }
 */
export const AUTH_HEADER = 'Authorization'
export const AUTH_SCHEME = 'Bearer'
export const CLIENT_ID_HEADER = 'clientid'

/** 接口前缀：默认 /api，dev 由 Vite 代理重写到 http://127.0.0.1:6039 并去掉 /api 前缀 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

const SUCCESS_CODE = 200

export interface ApiResult<T = unknown> {
  code: number
  msg: string
  data?: T
}

export interface TableResult<T = unknown> {
  code: number
  msg: string
  rows: T[]
  total: number
}

export class ApiError extends Error {
  readonly status: number
  readonly code: number

  constructor(message: string, status: number, code: number = status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/** HTTP / R 状态码 → 默认错误文案（后端 R.msg 缺失时兜底） */
const ERROR_STATUS_TEXT: Record<number, string> = {
  400: '请求参数有误',
  401: '登录已失效，请重新登录',
  403: '当前账号无权执行该操作',
  404: '请求的资源不存在',
  429: '操作过于频繁，请稍后再试',
  500: '服务暂时不可用，请稍后重试',
}

/** 统一错误文案映射：优先后端 R.msg，缺省按状态码兜底 */
export function mapErrorToMessage(status: number, payload?: Partial<ApiResult>): string {
  const msg = typeof payload?.msg === 'string' ? payload.msg.trim() : ''
  if (msg) return msg
  return ERROR_STATUS_TEXT[status] ?? `请求失败（${status}）`
}

/**
 * 大整数安全的 JSON 解析。
 * 契约 02 §1.1 / 03 §1：所有 `Long` 型 ID（`id`/`userId`/`agentId`/`modelId`/`invocationId` 等）
 * FE 一律按字符串处理。后端全局 `BigNumberSerializer` 已把超出 JS MAX_SAFE_INTEGER 的 Long 转字符串，
 * 此处再兜一道：把 JSON 里 16 位及以上的裸整数字面量先加引号再 parse，杜绝任何绕过序列化器导致的精度丢失。
 * 只命中「裸整数值」，不影响字符串内的数字、小数、13 位时间戳。
 */
const BIG_INT_LITERAL = /([:,[]\s*)(-?\d{16,})(\s*[,\]}])/g
export function parseJsonSafe<T = unknown>(text: string): T {
  return JSON.parse(text.replace(BIG_INT_LITERAL, '$1"$2"$3')) as T
}

export interface AuthHandlers {
  onUnauthorized?: (error: ApiError) => void
  onForbidden?: (error: ApiError) => void
}

const defaultHandlers: Required<AuthHandlers> = {
  onUnauthorized: (error) => {
    clearSession()
    showToast(error.message, 'error')
  },
  onForbidden: (error) => {
    showToast(error.message, 'error')
  },
}

let authHandlers: Required<AuthHandlers> = { ...defaultHandlers }

/** 覆盖 401/403 默认处理（WP-07 接入登录跳转与 /403 页时注入；传空对象可恢复默认） */
export function setAuthHandlers(handlers: AuthHandlers = {}): void {
  authHandlers = { ...defaultHandlers, ...handlers }
}

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, QueryValue>
  headers?: Record<string, string>
  /** 静默：不自动弹错误 Toast，由调用方自行处理 */
  silent?: boolean
  signal?: AbortSignal
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_BASE_URL}/${path.replace(/^\/+/, '')}`
  if (!query) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `${url}?${qs}` : url
}

function buildHeaders(hasBody: boolean, extra?: Record<string, string>): Headers {
  const headers = new Headers(extra)
  if (hasBody && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set(AUTH_HEADER, `${AUTH_SCHEME} ${token}`)
  const clientId = getClientId()
  if (clientId) headers.set(CLIENT_ID_HEADER, clientId)
  return headers
}

function notifyAuthError(status: number, error: ApiError): boolean {
  if (status === 401) {
    authHandlers.onUnauthorized(error)
    return true
  }
  if (status === 403) {
    authHandlers.onForbidden(error)
    return true
  }
  return false
}

/**
 * 发起请求并返回完整响应体（R<T> 或 TableDataInfo<T>）。
 * 失败时：按 401/403 交给 authHandlers，其余弹错误 Toast 并抛出 ApiError。
 */
export async function request<T = ApiResult<unknown>>(path: string, options: RequestOptions = {}): Promise<T> {
  if (isMockEnabled()) return mockRequest<T>(path, options)
  const { method = 'GET', body, query, headers: extraHeaders, silent = false, signal } = options

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: buildHeaders(body !== undefined, extraHeaders),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    const error = new ApiError('网络异常，请检查后端服务是否可用', 0, 0)
    if (!silent) showToast(error.message, 'error')
    throw error
  }

  let payload: (ApiResult<T> & Partial<TableResult<unknown>>) | null = null
  try {
    const text = await response.text()
    payload = text ? parseJsonSafe<ApiResult<T> & Partial<TableResult<unknown>>>(text) : null
  } catch {
    payload = null
  }

  // 1) HTTP 层 401/403（Sa-Token 拦截 / 网关拒绝）
  if (response.status === 401 || response.status === 403) {
    const error = new ApiError(mapErrorToMessage(response.status, payload ?? undefined), response.status, payload?.code ?? response.status)
    notifyAuthError(response.status, error)
    throw error
  }

  // 2) 其他非 2xx
  if (!response.ok) {
    const error = new ApiError(
      mapErrorToMessage(response.status, payload ?? undefined),
      response.status,
      payload?.code ?? response.status,
    )
    if (!silent) showToast(error.message, 'error')
    throw error
  }

  if (!payload || typeof payload.code !== 'number') {
    const error = new ApiError('响应解析失败，请确认接口返回 R<T> 结构', response.status, response.status)
    if (!silent) showToast(error.message, 'error')
    throw error
  }

  // 3) 业务层 R.code != 200（基线 R.fail / 参数校验 / 无权限等）
  if (payload.code !== SUCCESS_CODE) {
    const error = new ApiError(mapErrorToMessage(payload.code, payload), response.status, payload.code)
    if (!notifyAuthError(payload.code, error) && !silent) showToast(error.message, 'error')
    throw error
  }

  return payload as T
}

export const http = {
  get: <T = ApiResult<unknown>>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T = ApiResult<unknown>>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T = ApiResult<unknown>>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  del: <T = ApiResult<unknown>>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
}

/**
 * multipart 上传（契约 v1.1 §13.2 POST /portal/admin/media/upload）。
 * 真实模式走 FormData（浏览器自动带 boundary）；Mock 模式按文件元信息分发。
 * 错误处理与 request() 同口径：401/403 交 authHandlers，R.code≠200 抛 ApiError 并弹错。
 */
export interface UploadMeta {
  fileName: string
  size: number
  bizType?: string
}

export async function uploadFile<T = ApiResult<unknown>>(path: string, form: FormData, meta: UploadMeta, options: { silent?: boolean } = {}): Promise<T> {
  if (isMockEnabled()) return mockRequest<T>(path, { method: 'POST', body: { ...meta } })
  const { silent = false } = options
  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      method: 'POST',
      headers: buildHeaders(false),
      body: form,
    })
  } catch {
    const error = new ApiError('网络异常，请检查后端服务是否可用', 0, 0)
    if (!silent) showToast(error.message, 'error')
    throw error
  }
  let payload: ApiResult<T> | null = null
  try {
    const text = await response.text()
    payload = text ? parseJsonSafe<ApiResult<T>>(text) : null
  } catch {
    payload = null
  }
  if (response.status === 401 || response.status === 403) {
    const error = new ApiError(mapErrorToMessage(response.status, payload ?? undefined), response.status, payload?.code ?? response.status)
    notifyAuthError(response.status, error)
    throw error
  }
  if (!response.ok || !payload || typeof payload.code !== 'number') {
    const error = new ApiError(mapErrorToMessage(response.status, payload ?? undefined), response.status, payload?.code ?? response.status)
    if (!silent) showToast(error.message, 'error')
    throw error
  }
  if (payload.code !== SUCCESS_CODE) {
    const error = new ApiError(mapErrorToMessage(payload.code, payload), response.status, payload.code)
    if (!notifyAuthError(payload.code, error) && !silent) showToast(error.message, 'error')
    throw error
  }
  return payload as T
}

/**
 * 文件导出（POST /export 系列）：后端返回 Excel/CSV 流，失败时返回 R<T> JSON。
 * 统一走鉴权头；失败按 R.msg 弹错并抛出。
 */
export async function downloadFile(path: string, body: unknown, fallbackName: string): Promise<void> {
  if (isMockEnabled()) {
    mockDownload(fallbackName)
    return
  }
  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify(body ?? {}),
    })
  } catch {
    const error = new ApiError('网络异常，请检查后端服务是否可用', 0, 0)
    showToast(error.message, 'error')
    throw error
  }

  const contentType = response.headers.get('content-type') || ''

  if (response.status === 401 || response.status === 403) {
    let payload: Partial<ApiResult> | undefined
    try {
      payload = (await response.json()) as Partial<ApiResult>
    } catch {
      payload = undefined
    }
    const error = new ApiError(mapErrorToMessage(response.status, payload), response.status, payload?.code ?? response.status)
    notifyAuthError(response.status, error)
    throw error
  }

  if (!response.ok || contentType.includes('application/json')) {
    let payload: Partial<ApiResult> | null = null
    try {
      payload = (await response.json()) as Partial<ApiResult>
    } catch {
      payload = null
    }
    if (response.ok && payload && payload.code === SUCCESS_CODE) {
      showToast(typeof payload.msg === 'string' && payload.msg ? payload.msg : '导出完成', 'success')
      return
    }
    const error = new ApiError(
      mapErrorToMessage(payload?.code && payload.code !== SUCCESS_CODE ? payload.code : response.status, payload ?? undefined),
      response.status,
      payload?.code ?? response.status,
    )
    if (!notifyAuthError(response.status, error)) showToast(error.message, 'error')
    throw error
  }

  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') || ''
  let filename = fallbackName
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition)
  if (utf8Match) {
    try {
      filename = decodeURIComponent(utf8Match[1])
    } catch {
      /* 保留兜底文件名 */
    }
  } else if (plainMatch) {
    filename = plainMatch[1]
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  showToast('导出已开始', 'success')
}
