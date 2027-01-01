<script setup lang="ts">
/**
 * 未匹配路由（UI-R1.2-05，PM 升 P1）：按冻结原型 app.js:3049 落 `.fail-state` 终态。
 * 不再复用 WP-08a 的 PagePlaceholder——它把施工话术与常驻骨架渲染给终端用户。
 */
import BaseIcon from '@/components/base/BaseIcon.vue'
</script>

<template>
  <section class="container not-found">
    <div class="fail-state">
      <span class="fail-ico" aria-hidden="true"><BaseIcon name="compass" :size="26" /></span>
      <h2>页面不存在</h2>
      <p>你访问的页面可能已被移动或删除，回到首页继续探索吧。</p>
      <div class="fail-actions">
        <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
        <RouterLink to="/navs" class="btn btn-ghost">逛逛资源导航</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  padding: 56px 0;
}

.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 22px;
  padding: 48px 28px;
}

.fail-ico {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  margin-bottom: 14px;
}

.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  color: var(--ink);
  margin: 0 0 6px;
}

.fail-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 20px;
}

.fail-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
</style>
