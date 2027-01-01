<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

interface TabItem {
  label: string
  to: string
  match: (path: string) => boolean
  icon: 'home' | 'navs' | 'tools' | 'contents' | 'me'
}

const tabs: TabItem[] = [
  { label: '首页', to: '/', icon: 'home', match: (path) => path === '/' },
  { label: '资源', to: '/navs', icon: 'navs', match: (path) => path === '/navs' },
  {
    label: 'AI 工具',
    to: '/items',
    icon: 'tools',
    match: (path) =>
      path === '/items' || path.startsWith('/item/') || path.startsWith('/tool/') || path.startsWith('/result/'),
  },
  {
    // 原型口径：资讯 Tab 在资讯与公开课程下均高亮
    label: '资讯',
    to: '/contents',
    icon: 'contents',
    match: (path) =>
      path === '/contents' ||
      path.startsWith('/content/') ||
      path === '/courses' ||
      path.startsWith('/course/'),
  },
  { label: '我的', to: '/me', icon: 'me', match: (path) => path === '/me' || path.startsWith('/me/') },
]
</script>

<template>
  <nav class="mobile-tabbar" aria-label="移动端主导航">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="tab-item"
      :class="{ active: tab.match(route.path) }"
      :aria-current="tab.match(route.path) ? 'page' : undefined"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <template v-if="tab.icon === 'home'">
          <path d="m4 11 8-7 8 7" />
          <path d="M6 9.5V20h12V9.5" />
        </template>
        <template v-else-if="tab.icon === 'navs'">
          <rect x="4" y="4" width="7" height="7" rx="2" />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </template>
        <template v-else-if="tab.icon === 'tools'">
          <path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9z" />
          <path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
        </template>
        <template v-else-if="tab.icon === 'contents'">
          <path d="M6 3.5h9l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" />
          <path d="M15 3.5v4h4M9 12h7M9 16h7" />
        </template>
        <template v-else>
          <circle cx="12" cy="8.2" r="3.7" />
          <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
        </template>
      </svg>
      <span>{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.mobile-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 70;
  display: none;
  grid-template-columns: repeat(5, 1fr);
  height: calc(62px + env(safe-area-inset-bottom, 0px));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid var(--line);
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  color: var(--muted);
  text-decoration: none;
  font-size: 11px;
  transition: color var(--dur-header) ease;
}

.tab-item svg {
  width: 21px;
  height: 21px;
}

.tab-item.active {
  color: var(--brand);
}

@media (max-width: 980px) {
  .mobile-tabbar {
    display: grid;
  }
}
</style>
