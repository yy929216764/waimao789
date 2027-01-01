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

const route = useRoute()
const drawerOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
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
