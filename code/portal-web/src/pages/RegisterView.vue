<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

/**
 * /register 兼容入口（docs/ui/02 §2）：不渲染整页表单，
 * 自动替换为目标页并在当前页弹出注册弹窗，成功后按 redirect 回跳。
 */
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

const raw = route.query.redirect
const target = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'

if (!auth.isLoggedIn) {
  ui.openAuth('register', target === '/' ? '' : target)
}
void router.replace(target)
</script>

<template>
  <div aria-hidden="true"></div>
</template>