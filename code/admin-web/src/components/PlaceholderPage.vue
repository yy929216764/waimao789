<script setup lang="ts">
defineProps<{
  title: string
  path: string
}>()
</script>

<template>
  <section class="placeholder-page" aria-labelledby="page-title">
    <header class="page-head">
      <h1 id="page-title">{{ title }}</h1>
      <code class="page-path">#{{ path }}</code>
    </header>
    <div class="placeholder-card">
      <span class="pill pill-brand">骨架占位</span>
      <p class="placeholder-lead">骨架占位，待 WP-07 实现</p>
      <p class="placeholder-note">
        本页为 WP-07a 工程骨架占位路由；业务页面、接口对接与加载 / 空态 / 失败 / 权限状态将在契约冻结后按 WP-07 实现（口径见 docs/ui/02-page-states.md §3）。
      </p>
    </div>
  </section>
</template>
