<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import AppIcon from '../components/AppIcon.vue'
import { showToast } from '../components/toast'
import { loginWithPassword } from '../stores/session'

const route = useRoute()
const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 5, max: 30, message: '密码长度 5–30 位', trigger: 'blur' },
  ],
}

async function onSubmit(): Promise<void> {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await loginWithPassword(form.username.trim(), form.password)
    showToast('登录成功', 'success')
    const raw = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    const redirect = raw.startsWith('/') && !raw.startsWith('/login') ? raw : '/'
    await router.replace(redirect)
  } catch (e) {
    showToast(e instanceof Error ? e.message : '登录失败，请稍后重试', 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <main class="login-card" aria-labelledby="login-title">
      <div class="login-brand">
        <span class="brand-mark" aria-hidden="true"><AppIcon name="compass" :size="20" /></span>
        <span class="brand-word">
          <span class="brand-name">EZTRAVIA</span>
          <span class="brand-sub">跨境服务门户 · 管理后台</span>
        </span>
      </div>
      <h1 id="login-title">登录运营管理后台</h1>
      <p class="login-lead">使用后台账号登录；门户前台账号与后台账号相互隔离。</p>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="onSubmit">
        <el-form-item label="账号" prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入后台账号"
            size="large"
            autocomplete="username"
            :disabled="loading"
            aria-label="后台账号"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入登录密码"
            size="large"
            show-password
            autocomplete="current-password"
            :disabled="loading"
            aria-label="登录密码"
            @keyup.enter="onSubmit"
          />
        </el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" @click="onSubmit">
          {{ loading ? '登录中…' : '登录' }}
        </el-button>
      </el-form>

      <p class="login-foot">
        登录即表示同意后台账号使用规范。若忘记密码，请联系超级管理员在「用户管理」中重置；连续登录失败可能导致账号被锁定（可在登录日志中解锁）。
      </p>
    </main>
  </div>
</template>
