import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { PortalLoginVo } from '@/api/types'
import router from '@/router'
import { useUiStore } from '@/stores/ui'

const TOKEN_STORAGE_KEY = 'portal_token'
const CLIENT_STORAGE_KEY = 'portal_clientid'
const USER_STORAGE_KEY = 'portal_user'

export interface PortalUser {
  userId: string
  email: string
  nickname: string
  avatar: string
  points: number
}

function readStorage(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (value) {
      window.localStorage.setItem(key, value)
    } else {
      window.localStorage.removeItem(key)
    }
  } catch {
    // 本地存储不可用（隐私模式等）时仅保留内存态
  }
}

function readUser(): PortalUser | null {
  try {
    const raw = readStorage(USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PortalUser) : null
  } catch {
    return null
  }
}

/**
 * 门户登录态 Store（WP-08）
 * - 令牌 / clientid / 用户摘要的内存态与本地持久化；
 * - 请求头口径：Authorization: Bearer <token> + clientid（src/api/http.ts 注入，绝不放 URL）；
 * - 401 统一处理：清会话 + 当前页弹登录弹窗并记录 redirect（契约 §1.3，不整页跳转）。
 * 登录 / 注册 / 退出接口调用由组件发起（src/api/auth.ts），结果经 applyLogin / clearSession 落库。
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref(readStorage(TOKEN_STORAGE_KEY))
  const clientId = ref(readStorage(CLIENT_STORAGE_KEY) || import.meta.env.VITE_PORTAL_CLIENT_ID || '')
  const user = ref<PortalUser | null>(readUser())

  const isLoggedIn = computed(() => token.value.length > 0)

  function setSession(nextToken: string, nextClientId?: string): void {
    token.value = nextToken
    writeStorage(TOKEN_STORAGE_KEY, nextToken)
    if (nextClientId !== undefined && nextClientId !== '') {
      clientId.value = nextClientId
      writeStorage(CLIENT_STORAGE_KEY, nextClientId)
    }
  }

  /** 登录 / 注册成功：写入令牌与用户摘要（PortalLoginVo，契约 §4.2） */
  function applyLogin(vo: PortalLoginVo): void {
    setSession(vo.access_token, vo.client_id)
    user.value = {
      userId: vo.userId,
      email: vo.email,
      nickname: vo.nickname,
      avatar: vo.avatar,
      // 联调实测（V3.42·乔峰）：登录信封数值字段运行时可能为字符串——Number 容错、不改数值语义
      points: Number(vo.points) || 0,
    }
    writeStorage(USER_STORAGE_KEY, JSON.stringify(user.value))
  }

  function updateUser(patch: Partial<PortalUser>): void {
    if (!user.value) return
    user.value = { ...user.value, ...patch }
    writeStorage(USER_STORAGE_KEY, JSON.stringify(user.value))
  }

  function clearSession(): void {
    token.value = ''
    user.value = null
    writeStorage(TOKEN_STORAGE_KEY, '')
    writeStorage(USER_STORAGE_KEY, '')
  }

  /** 401 统一处理：清会话 + 当前页弹登录弹窗 + redirect 回跳（不整页跳转） */
  function onUnauthorized(): void {
    const wasLoggedIn = isLoggedIn.value
    clearSession()
    const ui = useUiStore()
    if (!ui.authModal.open) {
      ui.openAuth('login', wasLoggedIn ? router.currentRoute.value.fullPath : '')
    }
  }

  return { token, clientId, user, isLoggedIn, setSession, applyLogin, updateUser, clearSession, onUnauthorized }
})