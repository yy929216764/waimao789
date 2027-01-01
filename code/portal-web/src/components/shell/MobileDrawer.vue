<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { logout } from '@/api/auth'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

import { PRIMARY_NAV } from './navigation'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const closeBtn = ref<HTMLButtonElement | null>(null)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
}

function openAuth(): void {
  emit('close')
  ui.openAuth('login')
}

async function doLogout(): Promise<void> {
  emit('close')
  try {
    await logout()
  } catch {
    // 服务端登出失败也清理本地会话
  }
  auth.clearSession()
  ui.toast('已退出登录')
  if (/^\/(me|result)(\/|$)/.test(route.path)) void router.push('/')
}

watch(
  () => props.open,
  async (open) => {
    document.body.style.overflow = open ? 'hidden' : ''
    if (open) {
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      closeBtn.value?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="drawer-root">
        <div class="drawer-mask" aria-hidden="true" @click="emit('close')" />
        <aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="站点菜单">
          <div class="drawer-head">
            <strong>菜单</strong>
            <button ref="closeBtn" type="button" class="drawer-close" aria-label="关闭菜单" @click="emit('close')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <RouterLink to="/search" class="drawer-search" @click="emit('close')">
            <BaseIcon name="search" :size="16" />
            <span>搜索全站内容</span>
          </RouterLink>
          <nav class="drawer-nav" aria-label="站点导航">
            <RouterLink v-for="item in PRIMARY_NAV" :key="item.to" :to="item.to" @click="emit('close')">
              {{ item.label }}
            </RouterLink>
          </nav>
          <div class="drawer-account">
            <template v-if="auth.isLoggedIn && auth.user">
              <RouterLink to="/me" class="drawer-user" @click="emit('close')">
                <span class="drawer-avatar" aria-hidden="true">
                  <img v-if="auth.user.avatar" :src="auth.user.avatar" alt="" />
                  <template v-else>{{ auth.user.nickname.slice(0, 1).toUpperCase() }}</template>
                </span>
                <span class="drawer-user-info">
                  <strong>{{ auth.user.nickname }}</strong>
                  <small>
                    <BaseIcon name="coins" :size="12" />
                    {{ auth.user.points.toLocaleString('zh-CN') }} 积分
                  </small>
                </span>
              </RouterLink>
              <div class="drawer-account-links">
                <RouterLink to="/me/points" @click="emit('close')">积分明细</RouterLink>
                <RouterLink to="/me/records" @click="emit('close')">调用记录</RouterLink>
              </div>
              <button type="button" class="btn btn-ghost" @click="doLogout">退出登录</button>
            </template>
            <template v-else>
              <button type="button" class="btn btn-dark" @click="openAuth">登录 / 注册</button>
              <p class="drawer-guest-hint">注册即赠积分，可调用 AI 工具</p>
            </template>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-root {
  position: fixed;
  inset: 0;
  z-index: 90;
}

.drawer-mask {
  position: absolute;
  inset: 0;
  background: var(--mask);
  backdrop-filter: var(--mask-blur);
  -webkit-backdrop-filter: var(--mask-blur);
}

.drawer-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(320px, 86vw);
  padding: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
}

.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.drawer-head strong {
  font-family: var(--font-display);
  font-size: 16px;
  letter-spacing: -0.01em;
}

.drawer-close {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--ink-2);
  cursor: pointer;
}

.drawer-close svg {
  width: 18px;
  height: 18px;
}

.drawer-search {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 42px;
  padding: 0 13px;
  margin-bottom: 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 13.5px;
  text-decoration: none;
}

.drawer-nav {
  display: grid;
  gap: 4px;
}

.drawer-nav a {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  color: var(--ink-2);
  text-decoration: none;
  transition:
    background var(--dur-header) ease,
    color var(--dur-header) ease;
}

.drawer-nav a:hover,
.drawer-nav a.router-link-active {
  background: var(--brand-softer);
  color: var(--brand);
}

.drawer-account {
  display: grid;
  gap: 10px;
  margin-top: auto;
  padding-top: 20px;
}

.drawer-account .btn {
  justify-content: center;
}

.drawer-user {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface-2);
  text-decoration: none;
  color: var(--ink);
}

.drawer-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--brand-grad);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  overflow: hidden;
  flex-shrink: 0;
}

.drawer-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.drawer-user-info {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.drawer-user-info strong {
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer-user-info small {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--warning);
  font-weight: 600;
}

.drawer-account-links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.drawer-account-links a {
  padding: 9px 0;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
  text-align: center;
  text-decoration: none;
}

.drawer-account-links a:hover {
  border-color: var(--line-strong);
  color: var(--ink);
}

.drawer-guest-hint {
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity var(--dur-modal) var(--ease-modal);
}

.drawer-enter-active .drawer-panel,
.drawer-leave-active .drawer-panel {
  transition: transform var(--dur-modal) var(--ease-modal);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .drawer-panel,
.drawer-leave-to .drawer-panel {
  transform: translateX(100%);
}
</style>
