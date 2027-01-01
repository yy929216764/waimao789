<script setup lang="ts">
defineProps<{
  title: string
  routePattern: string
}>()
</script>

<template>
  <section class="container placeholder-page">
    <p class="eyebrow">{{ routePattern }}</p>
    <h1>{{ title }}</h1>
    <div class="placeholder-panel" role="status">
      <span class="pill">骨架占位，待 WP-08 实现</span>
      <div class="skeleton-lines" aria-hidden="true">
        <span class="skeleton" style="width: 38%" />
        <span class="skeleton" style="width: 72%" />
        <span class="skeleton" style="width: 56%" />
      </div>
      <p class="hint">
        本页为 WP-08a 工程骨架占位：路由、壳层与设计变量已就绪，页面结构与交互待契约冻结后在 WP-08 实现。
      </p>
    </div>
  </section>
</template>

<style scoped>
.placeholder-page {
  padding-top: 20px;
}

.eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted-2);
  letter-spacing: 0.04em;
}

h1 {
  margin: 8px 0 24px;
  font-size: 32px;
}

.placeholder-panel {
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.skeleton-lines {
  display: grid;
  gap: 12px;
  margin: 20px 0;
}

.skeleton-lines .skeleton {
  height: 14px;
}

.hint {
  font-size: 13.5px;
  color: var(--muted);
}

@media (max-width: 640px) {
  h1 {
    font-size: 26px;
  }

  .placeholder-panel {
    padding: 20px;
  }
}
</style>
