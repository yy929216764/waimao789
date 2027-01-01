import { reactive, readonly } from 'vue'

/**
 * 会话状态占位（WP-07a 骨架）：
 * - 仅保存 token 与 clientId（请求头 Authorization: Bearer <token> 与 clientid 的来源）
 * - 真实登录 / 刷新 / 登出流程由 WP-07 登录页与 /auth/login 对接后调用 setSession / clearSession
 */
const TOKEN_KEY = 'admin-web.token'
const CLIENT_ID_KEY = 'admin-web.clientid'

function readStorage(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (value) window.localStorage.setItem(key, value)
    else window.localStorage.removeItem(key)
  } catch {
    /* 隐私模式 / 存储被禁用时忽略，仅保留内存态 */
  }
}

const state = reactive({
  token: readStorage(TOKEN_KEY),
  clientId: readStorage(CLIENT_ID_KEY),
})

export const authState = readonly(state)

export function getToken(): string {
  return state.token
}

export function getClientId(): string {
  return state.clientId
}

export interface Session {
  /** /auth/login 返回的 access_token（LoginVo.access_token） */
  token: string
  /** 登录使用的 clientId（LoginVo.client_id），需与令牌内 clientid 一致 */
  clientId: string
}

export function setSession(session: Session): void {
  state.token = session.token
  state.clientId = session.clientId
  writeStorage(TOKEN_KEY, session.token)
  writeStorage(CLIENT_ID_KEY, session.clientId)
}

export function clearSession(): void {
  state.token = ''
  state.clientId = ''
  writeStorage(TOKEN_KEY, '')
  writeStorage(CLIENT_ID_KEY, '')
}
