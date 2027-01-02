<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import AppFooter from '@/components/shell/AppFooter.vue'
import AppHeader from '@/components/shell/AppHeader.vue'
import MobileDrawer from '@/components/shell/MobileDrawer.vue'
import MobileTabBar from '@/components/shell/MobileTabBar.vue'
import AuthModal from '@/components/auth/AuthModal.vue'
import LegalModal from '@/components/auth/LegalModal.vue'
import AppToast from '@/components/base/AppToast.vue'
import { useUiStore } from '@/stores/ui'
import { ensureMediaPolicy } from '@/utils/media'

// §9.6 全局：启动即预热媒体白名单策略（幂等、失败回退内置默认值，不阻塞首屏）
void ensureMediaPolicy()

const route = useRoute()
const ui = useUiStore()
const drawerOpen = ref(false)

// 路由变更即清理浮层：drawer 与登录弹窗同处理（UI-R1.1-03，PM V3.51 升 P1）。
// 门禁页（/me*）例外——目标页自身要弹登录，关掉会闪；redirect 与已填邮箱由 store / 组件态保留。
watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
    if (ui.authModal.open && !route.meta.portalAuthGate) ui.closeAuth()
  },
)

function toggleDrawer(): void {
  drawerOpen.value = !drawerOpen.value
}
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">跳到主要内容</a>
    <AppHeader :drawer-open="drawerOpen" @toggle-drawer="toggleDrawer" />
    <main id="main-content" class="app-main" tabindex="-1">
      <RouterView />
    </main>
    <AppFooter />
    <MobileTabBar />
    <MobileDrawer :open="drawerOpen" @close="drawerOpen = false" />
    <AuthModal />
    <LegalModal />
    <AppToast />
  </div>
</template>
