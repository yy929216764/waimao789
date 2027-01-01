<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { login, register } from '@/api/auth'
import { ApiError } from '@/api/http'
import AppModal from '@/components/base/AppModal.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import type { AuthTab } from '@/stores/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,32}$/
const DUP_EMAIL_MSG = '该邮箱已注册，请直接登录'

const ui = useUiStore()
const auth = useAuthStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const agree = ref(false)
const showPassword = ref(false)
const submitting = ref(false)
/** 注册成功后展示的赠送积分（docs/ui/02 §2.1） */
const giftPoints = ref<number | null>(null)

const errors = reactive({ email: '', password: '', agree: '', form: '' })

function clearErrors(): void {
  errors.email = ''
  errors.password = ''
  errors.agree = ''
  errors.form = ''
}

watch(
  () => ui.authModal.open,
  (open) => {
    if (open) {
      clearErrors()
      password.value = ''
      giftPoints.value = null
      submitting.value = false
    }
  },
)

function tab(): AuthTab {
  return ui.authModal.tab
}

function switchTab(next: AuthTab): void {
  ui.authModal.tab = next
  clearErrors()
}

function validate(): boolean {
  clearErrors()
  let ok = true
  if (!EMAIL_RE.test(email.value.trim())) {
    errors.email = '请输入正确的邮箱地址'
    ok = false
  }
  if (!PASSWORD_RE.test(password.value)) {
    errors.password = '密码长度需 8-32 位，且同时包含字母和数字'
    ok = false
  }
  if (tab() === 'register' && !agree.value) {
    errors.agree = '请先阅读并同意用户协议与隐私政策'
    ok = false
  }
  return ok
}

/** 成功收尾：关闭弹窗；redirect 与当前页不同则回跳，否则留在当前页保留草稿 */
function finish(): void {
  const redirect = ui.authModal.redirect
  giftPoints.value = null
  ui.closeAuth()
  if (redirect && redirect !== router.currentRoute.value.fullPath) {
    void router.replace(redirect)
  }
}

function onClose(): void {
  if (giftPoints.value !== null) {
    finish()
    return
  }
  ui.closeAuth()
}

async function submit(): Promise<void> {
  if (submitting.value || !validate()) return
  submitting.value = true
  const mail = email.value.trim()
  try {
    if (tab() === 'login') {
      const vo = await login(mail, password.value)
      auth.applyLogin(vo)
      ui.toast(`欢迎回来，${vo.nickname}`)
      finish()
    } else {
      const vo = await register(mail, password.value)
      auth.applyLogin(vo)
      giftPoints.value = vo.giftPoints
    }
  } catch (error) {
    const msg = error instanceof ApiError ? error.message : '网络异常，请稍后再试'
    if (tab() === 'register' && msg === DUP_EMAIL_MSG) {
      // 重复邮箱：自动切登录 Tab 并保留已填邮箱（docs/ui/02 §2.1）
      ui.authModal.tab = 'login'
      clearErrors()
      errors.form = DUP_EMAIL_MSG
    } else {
      errors.form = msg
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AppModal
    :open="ui.authModal.open"
    :width="520"
    :ariaLabel="tab() === 'login' ? '登录' : '注册'"
    drawer-on-mobile
    @close="onClose"
  >
    <!-- 注册成功：展示赠送积分，登录态已生效 -->
    <div v-if="giftPoints !== null" class="auth-success">
      <span class="success-mark" aria-hidden="true">
        <BaseIcon name="check-circle" :size="30" />
      </span>
      <h2>注册成功</h2>
      <p class="gift-line">
        已赠送 <strong>{{ giftPoints }}</strong> 积分，可直接调用 AI 工具
      </p>
      <button type="button" class="btn btn-primary auth-submit" @click="finish">立即开始使用</button>
    </div>

    <template v-else>
      <div class="auth-head">
        <span class="auth-logo" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="8.6" />
            <path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <h2>{{ tab() === 'login' ? '欢迎回来' : '创建账号' }}</h2>
        <p>{{ tab() === 'login' ? '登录后即可调用 AI 工具、查看调用结果' : '注册即赠积分，开启跨境增长工具箱' }}</p>
      </div>

      <div class="auth-tabs" role="tablist" aria-label="登录或注册">
        <button
          type="button"
          role="tab"
          :aria-selected="tab() === 'login'"
          :class="{ active: tab() === 'login' }"
          @click="switchTab('login')"
        >
          登录
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="tab() === 'register'"
          :class="{ active: tab() === 'register' }"
          @click="switchTab('register')"
        >
          注册
        </button>
      </div>

      <form class="auth-form" novalidate @submit.prevent="submit">
        <div class="field">
          <label for="auth-email">邮箱</label>
          <input
            id="auth-email"
            v-model="email"
            class="input"
            :class="{ error: errors.email }"
            type="email"
            autocomplete="email"
            placeholder="name@example.com"
            :aria-invalid="errors.email ? 'true' : undefined"
            :aria-describedby="errors.email ? 'auth-email-error' : undefined"
          />
          <p v-if="errors.email" id="auth-email-error" class="field-error">{{ errors.email }}</p>
        </div>

        <div class="field">
          <label for="auth-password">密码</label>
          <div class="password-wrap">
            <input
              id="auth-password"
              v-model="password"
              class="input"
              :class="{ error: errors.password }"
              :type="showPassword ? 'text' : 'password'"
              :autocomplete="tab() === 'login' ? 'current-password' : 'new-password'"
              placeholder="8-32 位，含字母和数字"
              :aria-invalid="errors.password ? 'true' : undefined"
              :aria-describedby="errors.password ? 'auth-password-error' : undefined"
            />
            <button
              type="button"
              class="eye-btn"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              @click="showPassword = !showPassword"
            >
              <BaseIcon name="eye" :size="16" />
            </button>
          </div>
          <p v-if="errors.password" id="auth-password-error" class="field-error">{{ errors.password }}</p>
        </div>

        <div v-if="tab() === 'register'" class="field">
          <label class="agree-row" :class="{ error: errors.agree }">
            <input v-model="agree" type="checkbox" />
            <span>
              我已阅读并同意
              <button type="button" class="legal-link" @click.prevent="ui.openLegal('user-agreement')">《用户协议》</button>
              与
              <button type="button" class="legal-link" @click.prevent="ui.openLegal('privacy')">《隐私政策》</button>
            </span>
          </label>
          <p v-if="errors.agree" class="field-error">{{ errors.agree }}</p>
        </div>

        <p v-if="errors.form" class="form-error" role="alert">
          <BaseIcon name="alert" :size="15" />
          {{ errors.form }}
        </p>

        <button type="submit" class="btn btn-primary auth-submit" :disabled="submitting">
          <span v-if="submitting" class="spinner" aria-hidden="true"></span>
          {{ submitting ? '提交中…' : tab() === 'login' ? '登录' : '注册并领取积分' }}
        </button>
      </form>

      <p class="auth-foot">
        <button type="button" class="legal-link" @click="ui.openLegal('help')">遇到问题？查看帮助</button>
      </p>
    </template>
  </AppModal>
</template>

<style scoped>
.auth-head {
  text-align: center;
  padding: 6px 0 18px;
}

.auth-logo {
  display: inline-grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--brand-grad);
  color: #fff;
  box-shadow: var(--shadow-brand);
}

.auth-head h2 {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 750;
}

.auth-head p {
  margin-top: 5px;
  font-size: 13px;
  color: var(--muted);
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: var(--nav-track-bg);
  box-shadow: inset 0 0 0 1px var(--line);
}

.auth-tabs button {
  padding: 9px 0;
  border: none;
  border-radius: 9px;
  background: transparent;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  cursor: pointer;
  transition: background .18s ease, color .18s ease;
}

.auth-tabs button.active {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(10, 16, 32, 0.05), 0 6px 14px -8px rgba(10, 16, 32, 0.14);
}

.auth-form {
  margin-top: 18px;
  display: grid;
  gap: 14px;
}

.field label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
}

.input {
  width: 100%;
  height: var(--input-h);
  padding: 0 14px;
  border: 1px solid var(--line-strong);
  border-radius: var(--input-radius);
  background: var(--surface);
  font-size: 14px;
  color: var(--ink);
  transition: border-color .16s ease, box-shadow .16s ease;
}

.input:focus {
  outline: none;
  border-color: var(--brand);
  box-shadow: var(--focus-ring);
}

.input.error {
  border-color: var(--danger);
  box-shadow: var(--error-ring);
}

.password-wrap {
  position: relative;
}

.password-wrap .input {
  padding-right: 44px;
}

.eye-btn {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.eye-btn:hover {
  color: var(--ink-2);
}

.field-error {
  margin-top: 5px;
  font-size: 12.5px;
  color: var(--danger);
}

.agree-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: var(--ink-2);
  cursor: pointer;
}

.agree-row input {
  margin-top: 2px;
  width: 16px;
  height: 16px;
  accent-color: var(--brand);
}

.agree-row.error span {
  color: var(--danger);
}

.legal-link {
  border: none;
  background: none;
  padding: 0;
  font-size: inherit;
  color: var(--brand);
  cursor: pointer;
}

.legal-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.form-error {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 13px;
}

.auth-submit {
  width: 100%;
  height: 46px;
  font-size: 15px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: auth-spin 0.8s linear infinite;
}

@keyframes auth-spin {
  to {
    transform: rotate(360deg);
  }
}

.auth-foot {
  margin-top: 16px;
  text-align: center;
  font-size: 13px;
  color: var(--muted);
}

.auth-success {
  padding: 18px 0 6px;
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 10px;
}

.success-mark {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--success-soft);
  color: var(--success);
}

.auth-success h2 {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 750;
}

.gift-line {
  font-size: 14px;
  color: var(--ink-2);
}

.gift-line strong {
  font-family: var(--font-display);
  font-size: 20px;
  color: var(--brand);
}

.auth-success .auth-submit {
  margin-top: 10px;
}
</style>