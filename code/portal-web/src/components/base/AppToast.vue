<script setup lang="ts">
import { useUiStore } from '@/stores/ui'
import BaseIcon from '@/components/base/BaseIcon.vue'

const ui = useUiStore()
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="item in ui.toasts" :key="item.id" class="toast" :class="`toast-${item.kind}`" role="status">
          <BaseIcon :name="item.kind === 'success' ? 'check-circle' : 'x-circle'" :size="16" />
          <span>{{ item.msg }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 140;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  pointer-events: none;
}

.toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 16px;
  border-radius: 13px;
  background: var(--toast-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #fff;
  font-size: 13.5px;
  font-weight: 500;
  max-width: min(560px, calc(100vw - 32px));
}

.toast-success svg {
  color: var(--toast-success);
}

.toast-fail svg {
  color: var(--toast-fail);
}

.toast-enter-active {
  transition: opacity var(--dur-toast) ease, transform var(--dur-toast) ease;
}
.toast-leave-active {
  transition: opacity .25s ease, transform .25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 980px) {
  .toast-stack {
    bottom: 84px;
  }
}
</style>