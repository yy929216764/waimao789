<script setup lang="ts">
/**
 * 面包屑（docs/ui/03「面包屑与页头」+ 原型 app.js:446-452 crumbsHtml）。
 * 类名统一为 `.crumbs`（复数），单数 `.crumb` 系实现自创名 → UI-R1.2-06。
 */
import BaseIcon from '@/components/base/BaseIcon.vue'

/** 末项不给 `to` 即当前页（渲染 `.current` + `aria-current="page"`） */
defineProps<{ items: { label: string; to?: string }[] }>()
</script>

<template>
  <nav class="crumbs" aria-label="面包屑">
    <template v-for="(item, idx) in items" :key="`${idx}-${item.label}`">
      <span v-if="idx > 0" class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
      <!-- 祖先项按定义不是当前页，抑制 vue-router 的 aria-current 注入（isExactActive 不比 query，带 query 的同路径祖先会误亮）；末项保留默认语义——末项给了 `to` 时它可能就是当前页（如 ContentsView 无频道名时） -->
      <RouterLink v-if="item.to" :to="item.to" :aria-current-value="idx === items.length - 1 ? 'page' : 'false'">{{ item.label }}</RouterLink>
      <span v-else class="current" aria-current="page">{{ item.label }}</span>
    </template>
  </nav>
</template>

<style scoped>
.crumbs {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--muted);
  margin-bottom: 18px;
}

.crumbs a {
  color: var(--muted);
  text-decoration: none;
  transition: color 0.15s ease;
}

.crumbs a:hover {
  color: var(--brand);
}

.crumbs .sep {
  color: var(--muted-2);
  display: inline-flex;
}

.crumbs .current {
  color: var(--ink-2);
  font-weight: 550;
}
</style>
