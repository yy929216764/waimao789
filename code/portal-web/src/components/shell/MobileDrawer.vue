<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { PRIMARY_NAV } from './navigation'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const closeBtn = ref<HTMLButtonElement | null>(null)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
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
          <nav class="drawer-nav" aria-label="站点导航">
            <RouterLink v-for="item in PRIMARY_NAV" :key="item.to" :to="item.to" @click="emit('close')">
              {{ item.label }}
            </RouterLink>
            <RouterLink to="/search" @click="emit('close')">全站搜索</RouterLink>
          </nav>
          <div class="drawer-account">
            <RouterLink to="/login" class="btn btn-dark" @click="emit('close')">登录 / 注册</RouterLink>
            <RouterLink to="/me" class="btn btn-ghost" @click="emit('close')">个人中心</RouterLink>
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
