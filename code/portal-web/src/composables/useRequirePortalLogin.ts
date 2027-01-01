import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

/**
 * 个人中心三页共用的登录门禁（docs/ui/02 §#/me：未登录＝当前页弹登录弹窗 + 记录 redirect 回跳，不整页跳转）。
 * 返回 canView（是否已登录可取数）；调用方在 canView 由 false→true 时自行加载数据。
 */
export function useRequirePortalLogin(): { canView: { value: boolean } } {
  const auth = useAuthStore()
  const ui = useUiStore()
  const route = useRoute()

  const canView = computed(() => auth.isLoggedIn)

  function ensure(): void {
    if (canView.value) return
    if (!ui.authModal.open) ui.openAuth('login', route.fullPath)
  }

  onMounted(ensure)
  watch(canView, (ok) => {
    if (!ok) ensure()
  })

  return { canView }
}
