/**
 * 账户接口 /auth/portal/**（契约 §4）
 * register / login 免登录；其余需门户令牌。
 */
import { http } from './http'
import type { PageQuery } from './http'
import type { InvocationRow, LedgerRow, MeVo, PortalLoginVo, QuotaRow } from './types'

export function register(email: string, password: string): Promise<PortalLoginVo> {
  return http.post<PortalLoginVo>('/auth/portal/register', { email, password }, { skipAuth: true })
}

export function login(email: string, password: string): Promise<PortalLoginVo> {
  return http.post<PortalLoginVo>('/auth/portal/login', { email, password }, { skipAuth: true })
}

export function logout(): Promise<void> {
  return http.post<void>('/auth/portal/logout')
}

export function fetchMe(): Promise<MeVo> {
  return http.get<MeVo>('/auth/portal/me')
}

export function updateNickname(nickname: string): Promise<void> {
  return http.put<void>('/auth/portal/me', { nickname })
}

export function fetchLedger(params: { changeType?: string } & PageQuery = {}): Promise<{ rows: LedgerRow[]; total: number }> {
  return http.getTable<LedgerRow>('/auth/portal/me/ledger', { query: { ...params } })
}

export function fetchMyInvocations(params: { status?: string } & PageQuery = {}): Promise<{ rows: InvocationRow[]; total: number }> {
  return http.getTable<InvocationRow>('/auth/portal/me/invocations', { query: { ...params } })
}

export function fetchMyQuotas(): Promise<QuotaRow[]> {
  return http.get<QuotaRow[]>('/auth/portal/me/quotas')
}