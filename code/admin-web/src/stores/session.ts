import { authState, clearSession, isSuperAdmin, setRouters, setSession, setUserInfo } from './auth'
import { ADMIN_CLIENT_ID, getRoutersApi, getUserInfoApi, loginApi, logoutApi } from '../api/auth'

/** 登录 / 会话信息加载 / 登出编排（与 http.ts 解耦，避免循环依赖） */
export async function loginWithPassword(username: string, password: string): Promise<void> {
  const vo = await loginApi({ username, password })
  if (!vo?.access_token) throw new Error('登录响应缺少 access_token')
  setSession({ token: vo.access_token, clientId: vo.client_id || ADMIN_CLIENT_ID })
  await loadSessionInfo()
}

export async function loadSessionInfo(): Promise<void> {
  const info = await getUserInfoApi()
  if (!info.user) throw new Error('获取登录用户信息失败')
  setUserInfo(info.user, info.permissions, info.roles)
  const routers = await getRoutersApi()
  setRouters(routers as Array<{ path?: string; component?: string; children?: unknown[] }>)
}

export async function ensureLoaded(): Promise<void> {
  if (authState.loaded) return
  if (!authState.token) throw new Error('未登录')
  await loadSessionInfo()
}

export async function logout(): Promise<void> {
  await logoutApi()
  clearSession()
}

function collectRouterKeys(list: Array<{ path?: string; component?: string; children?: unknown[] }>, keys: Set<string>): void {
  for (const item of list) {
    const path = (item.path || '').replace(/^\/+/, '').split('/')[0]
    if (path) keys.add(path)
    if (item.component) keys.add(String(item.component).replace(/^\/+/, ''))
    if (Array.isArray(item.children)) collectRouterKeys(item.children as Array<{ path?: string; component?: string; children?: unknown[] }>, keys)
  }
}

/**
 * 侧栏 / 路由访问控制：
 * 1) 超管放行；
 * 2) getRouters 返回菜单时，以菜单 path/component 对齐页面 key（契约 §8）；
 * 3) getRouters 为空（接口未实现 / Mock 异常）时回退 PAGE_PERMS 权限标识判断。
 */
export function canAccessPage(pageKey: string, fallback: boolean): boolean {
  if (isSuperAdmin()) return true
  if (authState.routers.length > 0) {
    const keys = new Set<string>()
    collectRouterKeys(authState.routers as Array<{ path?: string; component?: string; children?: unknown[] }>, keys)
    return keys.has(pageKey)
  }
  return fallback
}
