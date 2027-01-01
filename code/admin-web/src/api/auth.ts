import { http } from './http'
import type { LoginBody, LoginVo, R, RouterMenuVo, UserInfoVo } from './types'

/** 后台默认 clientId（基线种子 pc 客户端，公开标识非密钥；可用 VITE_ADMIN_CLIENT_ID 覆盖） */
export const ADMIN_CLIENT_ID = import.meta.env.VITE_ADMIN_CLIENT_ID || 'e5cd7e4891bf95d1d19206ce24a7b32e'
/** 默认租户编码（基线默认租户） */
export const DEFAULT_TENANT_ID = '000000'

export async function loginApi(payload: Omit<LoginBody, 'clientId' | 'grantType' | 'tenantId'> & { tenantId?: string }): Promise<LoginVo> {
  const clientId = ADMIN_CLIENT_ID
  const body: LoginBody = {
    clientId,
    grantType: 'password',
    username: payload.username,
    password: payload.password,
    tenantId: payload.tenantId || DEFAULT_TENANT_ID,
  }
  const res = await http.post<R<LoginVo>>('auth/login', body, {
    headers: { clientid: clientId },
    silent: true,
  })
  return res.data as LoginVo
}

export async function logoutApi(): Promise<void> {
  try {
    await http.post('auth/logout', undefined, { silent: true })
  } catch {
    /* 登出失败不阻塞本地会话清理 */
  }
}

export async function getUserInfoApi(): Promise<UserInfoVo> {
  const res = await http.get<R<UserInfoVo>>('system/user/getInfo', { silent: true })
  const data = (res.data ?? {}) as Partial<UserInfoVo>
  return {
    user: data.user as UserInfoVo['user'],
    permissions: Array.isArray(data.permissions) ? data.permissions : [],
    roles: Array.isArray(data.roles) ? data.roles : [],
  }
}

export async function getRoutersApi(): Promise<RouterMenuVo[]> {
  try {
    const res = await http.get<R<RouterMenuVo[]>>('system/menu/getRouters', { silent: true })
    return Array.isArray(res.data) ? (res.data as RouterMenuVo[]) : []
  } catch {
    return []
  }
}
