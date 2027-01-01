import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const TOKEN_STORAGE_KEY = 'portal_token'
const CLIENT_STORAGE_KEY = 'portal_clientid'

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

/**
 * 登录态占位 Store（WP-08a 工程骨架）
 * - 仅负责令牌 / clientid 的内存态与本地持久化，不接真实登录接口；
 *   真实登录 / 注册 / 退出待契约冻结后在 WP-08 接入 /auth/portal/**（docs/contracts/02-api-portal.md）。
 * - src/api/http.ts 通过本 store 读取请求头：
 *     Authorization: Bearer <token>（sa-token.token-name=Authorization，token-prefix=Bearer）
 *     clientid: <clientId>（LoginHelper.CLIENT_KEY = "clientid"）
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref(readStorage(TOKEN_STORAGE_KEY))
  const clientId = ref(readStorage(CLIENT_STORAGE_KEY) || import.meta.env.VITE_PORTAL_CLIENT_ID || '')

  const isLoggedIn = computed(() => token.value.length > 0)

  function setSession(nextToken: string, nextClientId?: string): void {
    token.value = nextToken
    writeStorage(TOKEN_STORAGE_KEY, nextToken)
    if (nextClientId !== undefined) {
      clientId.value = nextClientId
      writeStorage(CLIENT_STORAGE_KEY, nextClientId)
    }
  }

  function clearSession(): void {
    token.value = ''
    writeStorage(TOKEN_STORAGE_KEY, '')
  }

  /** 401 统一处理骨架：清理本地登录态；WP-08 在此接入「当前页弹登录弹窗 + redirect 回跳」 */
  function onUnauthorized(): void {
    clearSession()
  }

  return { token, clientId, isLoggedIn, setSession, clearSession, onUnauthorized }
})
