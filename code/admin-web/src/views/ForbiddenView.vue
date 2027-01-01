<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
</script>

<template>
  <section class="placeholder-page" aria-labelledby="forbidden-title">
    <div class="placeholder-card placeholder-card--center">
      <span class="placeholder-icon" aria-hidden="true"><AppIcon name="shieldOff" :size="26" /></span>
      <h1 id="forbidden-title" class="forbidden-title">403 · 无权限访问</h1>
      <p>当前账号没有访问该页面的权限，请联系管理员分配菜单或角色权限后重试。</p>
      <RouterLink class="btn btn-primary" to="/dashboard">
        <AppIcon name="arrowLeft" :size="16" />
        返回工作台
      </RouterLink>
    </div>
  </section>
</template>
