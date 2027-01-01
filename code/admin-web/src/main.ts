import { createApp } from 'vue'
import { ElLoading } from 'element-plus'
import 'element-plus/es/components/loading/style/css'
import App from './App.vue'
import router from './router'
import { setAuthHandlers } from './api/http'
import { showToast } from './components/toast'
import { clearSession } from './stores/auth'
import './styles/tokens.css'
import './styles/admin.css'

setAuthHandlers({
  onUnauthorized: (error) => {
    clearSession()
    showToast(error.message || '登录已失效，请重新登录', 'error')
    const current = router.currentRoute.value
    if (current.path !== '/login') {
      const redirect = current.fullPath && current.fullPath !== '/' ? current.fullPath : undefined
      void router.replace({ path: '/login', query: redirect ? { redirect } : {} })
    }
  },
  onForbidden: (error) => {
    showToast(error.message || '当前账号无权执行该操作', 'error')
  },
})

createApp(App).use(router).use(ElLoading).mount('#app')
