import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

import type { LegalType } from '@/api/types'

export interface ToastItem {
  id: number
  msg: string
  kind: 'success' | 'fail'
}

export type AuthTab = 'login' | 'register'

/**
 * 全局 UI 状态：Toast、登录/注册弹窗（当前页弹出 + redirect 回跳）、协议二级弹窗。
 * 口径：docs/ui/02 §1 / §2.1、docs/ui/03 §1 / §3。
 */
export const useUiStore = defineStore('ui', () => {
  const toasts = ref<ToastItem[]>([])
  let toastSeq = 0

  function toast(msg: string, kind: ToastItem['kind'] = 'success'): void {
    toastSeq += 1
    const id = toastSeq
    toasts.value.push({ id, msg, kind })
    window.setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, 2600)
  }

  const authModal = reactive({
    open: false,
    tab: 'login' as AuthTab,
    /** 登录成功后的回跳地址（hash 路由 fullPath）；空串表示留在当前页 */
    redirect: '',
  })

  /** 当前页弹出登录/注册弹窗（不整页跳转，docs/ui/02 §2） */
  function openAuth(tab: AuthTab = 'login', redirect = ''): void {
    authModal.tab = tab
    authModal.redirect = redirect
    authModal.open = true
  }

  function closeAuth(): void {
    authModal.open = false
  }

  const legalModal = reactive({
    open: false,
    type: 'user-agreement' as LegalType,
  })

  function openLegal(type: LegalType): void {
    legalModal.type = type
    legalModal.open = true
  }

  function closeLegal(): void {
    legalModal.open = false
  }

  return { toasts, toast, authModal, openAuth, closeAuth, legalModal, openLegal, closeLegal }
})