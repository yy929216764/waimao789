<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

/**
 * 通用弹窗壳（docs/ui/03 §1）：
 * 遮罩 rgba(8,13,25,.48)+blur6；radius 22；关闭钮 / 遮罩 / Esc 三方式；
 * role=dialog aria-modal；焦点管理（打开聚焦面板、关闭还原）；body 滚动锁。
 * drawerOnMobile：≤560px 变底部抽屉（登录注册弹窗口径，docs/ui/02 §2.1）。
 */
const props = withDefaults(
  defineProps<{
    open: boolean
    /** 面板宽度 px（默认 520，宽版 720） */
    width?: number
    ariaLabel: string
    drawerOnMobile?: boolean
    showClose?: boolean
  }>(),
  { width: 520, drawerOnMobile: false, showClose: true },
)

const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
let lastFocused: HTMLElement | null = null

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.stopPropagation()
    emit('close')
    return
  }
  if (event.key === 'Tab' && panel.value) {
    const focusables = panel.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      lastFocused = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', onKeydown, true)
      await nextTick()
      panel.value?.focus()
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeydown, true)
      lastFocused?.focus?.()
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown, true)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
        <div
          ref="panel"
          class="modal-panel"
          :class="{ 'drawer-mobile': drawerOnMobile }"
          :style="{ '--modal-w': `${width}px` }"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel"
          tabindex="-1"
        >
          <button v-if="showClose" type="button" class="modal-close" aria-label="关闭" @click="emit('close')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: var(--mask);
  backdrop-filter: var(--mask-blur);
  -webkit-backdrop-filter: var(--mask-blur);
}

.modal-panel {
  position: relative;
  width: min(var(--modal-w), 100%);
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  border-radius: var(--modal-radius);
  background: var(--surface);
  padding: 26px;
  box-shadow: var(--shadow-md);
  outline: none;
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--muted);
  cursor: pointer;
  transition: color .16s ease, border-color .16s ease;
}

.modal-close:hover {
  color: var(--ink);
  border-color: var(--line-strong);
}

.modal-enter-active {
  transition: opacity var(--dur-modal) var(--ease-modal);
}
.modal-enter-active .modal-panel {
  transition: transform var(--dur-modal) var(--ease-modal), opacity var(--dur-modal) var(--ease-modal);
}
.modal-leave-active {
  transition: opacity .2s ease;
}
.modal-enter-from {
  opacity: 0;
}
.modal-enter-from .modal-panel {
  transform: translateY(14px) scale(.98);
  opacity: 0;
}
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 560px) {
  .modal-backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .modal-panel.drawer-mobile {
    width: 100%;
    max-height: 92vh;
    border-radius: 24px 24px 0 0;
    padding: 22px 18px calc(22px + env(safe-area-inset-bottom, 0px));
  }

  .modal-enter-from .modal-panel.drawer-mobile {
    transform: translateY(100%);
    opacity: 1;
  }
}
</style>