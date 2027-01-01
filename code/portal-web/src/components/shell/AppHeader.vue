<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { PRIMARY_NAV } from './navigation'

defineProps<{ drawerOpen: boolean }>()
const emit = defineEmits<{ 'toggle-drawer': [] }>()

const route = useRoute()
const router = useRouter()
const scrolled = ref(false)

function onScroll(): void {
  scrolled.value = window.scrollY > 6
}

function onKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    void router.push('/search')
  }
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="app-header" :class="{ scrolled }">
    <div class="header-inner container">
      <RouterLink to="/" class="brand" aria-label="易运盈 EZTRAVIA 首页">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="8.6" />
            <path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span class="brand-word">
          <strong>EZTRAVIA</strong>
          <small>跨境服务门户</small>
        </span>
      </RouterLink>

      <nav class="nav-track" aria-label="主导航">
        <RouterLink
          v-for="item in PRIMARY_NAV"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :class="{ active: item.match(route.path) }"
          :aria-current="item.match(route.path) ? 'page' : undefined"
        >
          <svg
            v-if="item.label === 'AI 工具'"
            class="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9z" />
            <path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
          </svg>
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="header-actions">
        <RouterLink to="/search" class="header-search" aria-label="搜索全站内容（Ctrl+K）">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.4-4.4" />
          </svg>
          <span>搜索全站内容</span>
          <kbd>Ctrl K</kbd>
        </RouterLink>
        <RouterLink to="/login" class="btn btn-dark btn-account">登录 / 注册</RouterLink>
      </div>

      <button
        type="button"
        class="menu-btn"
        :aria-expanded="drawerOpen"
        aria-label="打开站点菜单"
        @click="emit('toggle-drawer')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 60;
  height: var(--header-h);
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
  transition: box-shadow var(--dur-header) ease;
}

.app-header.scrolled {
  box-shadow: 0 12px 26px -20px rgba(10, 16, 32, 0.3);
}

.header-inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: 100%;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-self: start;
  text-decoration: none;
  color: var(--ink);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--brand-grad);
  color: #fff;
  box-shadow: var(--shadow-brand);
}

.brand-mark svg {
  width: 22px;
  height: 22px;
}

.brand-word {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-word strong {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.brand-word small {
  font-size: 12px;
  color: var(--muted);
}

.nav-track {
  display: flex;
  gap: 3px;
  padding: 5px;
  border-radius: 14px;
  background: var(--nav-track-bg);
  box-shadow: inset 0 0 0 1px var(--line);
}

.nav-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 21px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  text-decoration: none;
  white-space: nowrap;
  transition:
    background var(--dur-header) ease,
    color var(--dur-header) ease,
    box-shadow var(--dur-header) ease;
}

.nav-item:hover {
  color: var(--ink);
}

.nav-item.active {
  background: var(--surface);
  color: var(--ink);
  box-shadow:
    0 1px 2px rgba(10, 16, 32, 0.05),
    0 6px 14px -8px rgba(10, 16, 32, 0.14);
}

.nav-icon {
  width: 15px;
  height: 15px;
  color: var(--brand);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-self: end;
}

.header-search {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--muted);
  font-size: 13.5px;
  text-decoration: none;
  transition:
    border-color var(--dur-header) ease,
    color var(--dur-header) ease;
}

.header-search:hover {
  border-color: var(--line-strong);
  color: var(--ink-2);
}

.header-search svg {
  width: 16px;
  height: 16px;
}

.header-search kbd {
  padding: 2px 6px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--surface-2);
  font-family: var(--font-sans);
  font-size: 11px;
  color: var(--muted-2);
}

.btn-account {
  height: 40px;
}

.menu-btn {
  display: none;
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--ink-2);
  cursor: pointer;
}

.menu-btn svg {
  width: 20px;
  height: 20px;
}

@media (max-width: 1320px) {
  .nav-item {
    padding: 7px 15px;
    font-size: 13.5px;
  }
}

@media (max-width: 980px) {
  .header-inner {
    display: flex;
    justify-content: space-between;
  }

  .nav-track,
  .header-actions {
    display: none;
  }

  .menu-btn {
    display: inline-flex;
  }
}

@media (max-width: 640px) {
  .brand-word small {
    display: none;
  }
}
</style>
