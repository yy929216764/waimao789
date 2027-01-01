import { reactive, readonly } from 'vue'
import type { SysUserVo } from '../api/types'

/**
 * 会话状态（WP-07）：
 * - 持久化 token 与 clientId（Authorization: Bearer <token> 与 clientid 请求头来源，与门户令牌隔离）
 * - 用户资料 / 权限集合 / 角色 / 路由菜单由 /system/user/getInfo 与 /system/menu/getRouters 加载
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
  user: null as SysUserVo | null,
  permissions: [] as string[],
  roles: [] as string[],
  routers: [] as Array<{ path?: string; component?: string; children?: unknown[] }>,
  loaded: false,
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

export function setUserInfo(user: SysUserVo, permissions: string[], roles: string[]): void {
  state.user = user
  state.permissions = permissions
  state.roles = roles
  state.loaded = true
}

export function setRouters(routers: Array<{ path?: string; component?: string; children?: unknown[] }>): void {
  state.routers = routers
}

export function clearSession(): void {
  state.token = ''
  state.clientId = ''
  state.user = null
  state.permissions = []
  state.roles = []
  state.routers = []
  state.loaded = false
  writeStorage(TOKEN_KEY, '')
  writeStorage(CLIENT_ID_KEY, '')
}

export function isSuperAdmin(): boolean {
  return state.permissions.includes('*:*:*') || state.roles.includes('superadmin')
}

/** 权限判断：超管放行；未加载完成时保守拒绝（路由守卫会先 ensureLoaded） */
export function hasPerm(perm?: string | string[]): boolean {
  if (!perm) return true
  if (isSuperAdmin()) return true
  const list = Array.isArray(perm) ? perm : [perm]
  return list.some((p) => state.permissions.includes(p))
}
