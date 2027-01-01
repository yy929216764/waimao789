<script setup lang="ts">
import { computed, reactive } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { showToast } from '../components/toast'
import { ADMIN_NAV_GROUPS, PAGE_META } from '../router/routes'

const route = useRoute()

/** 分组折叠状态（默认全部展开） */
const collapsed = reactive<Record<string, boolean>>({})

const pageKey = computed(() => String(route.meta.pageKey ?? ''))
const pageTitle = computed(() => String(route.meta.title ?? '运营管理后台'))
const pageSubtitle = computed(() => String(route.meta.subtitle ?? ''))
/** 仅 20 个业务页参与侧栏高亮；/403 等辅助页不高亮 */
const activeKey = computed(() => (PAGE_META[pageKey.value] ? pageKey.value : ''))

const portalUrl = import.meta.env.VITE_PORTAL_URL || 'http://127.0.0.1:5173'

function toggleGroup(key: string): void {
  collapsed[key] = !collapsed[key]
}

function notifyPending(feature: string): void {
  showToast(`${feature}：骨架占位，待 WP-07 实现`, 'info')
}
</script>

<template>
  <div class="admin-shell">
    <a class="skip-link" href="#admin-main">跳到主要内容</a>

    <aside class="admin-side" aria-label="后台侧栏">
      <div class="admin-brand">
        <span class="brand-mark" aria-hidden="true"><AppIcon name="compass" :size="20" /></span>
        <span class="brand-word">
          <span class="brand-name">EZTRAVIA</span>
          <span class="brand-sub">跨境服务门户</span>
        </span>
        <span class="brand-tag">管理后台</span>
      </div>

      <nav class="side-scroll" aria-label="后台导航">
        <div
          v-for="group in ADMIN_NAV_GROUPS"
          :key="group.key"
          class="side-group"
          :class="{ collapsed: collapsed[group.key] }"
        >
          <button
            type="button"
            class="side-group-head"
            :aria-expanded="!collapsed[group.key]"
            :aria-controls="`nav-group-${group.key}`"
            @click="toggleGroup(group.key)"
          >
            <span>{{ group.label }}</span>
            <span class="side-group-arrow" aria-hidden="true"><AppIcon name="chevronDown" :size="14" /></span>
          </button>
          <ul :id="`nav-group-${group.key}`" class="side-nav">
            <li v-for="page in group.items" :key="page.key">
              <RouterLink :to="page.path" class="side-link" :class="{ active: activeKey === page.key }">
                <AppIcon :name="page.icon" :size="15" />
                <span>{{ page.title }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>

      <div class="side-foot">
        <a class="side-foot-btn" :href="portalUrl" target="_blank" rel="noopener noreferrer">
          <AppIcon name="externalLink" :size="16" />
          查看前台站点
        </a>
        <button type="button" class="side-foot-btn" @click="notifyPending('重置演示数据')">
          <AppIcon name="refresh" :size="16" />
          重置演示数据
        </button>
        <div class="side-admin">
          <span class="avatar" aria-hidden="true">管</span>
          <div class="side-admin-info">
            <b>管理员</b>
            <span>默认租户</span>
          </div>
          <button
            type="button"
            class="icon-btn"
            title="退出登录（骨架占位）"
            aria-label="退出登录（骨架占位）"
            @click="notifyPending('退出登录')"
          >
            <AppIcon name="logout" :size="16" />
          </button>
        </div>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="topbar-left">
          <span class="topbar-title">{{ pageTitle }}</span>
          <template v-if="pageSubtitle">
            <span class="topbar-sep" aria-hidden="true">/</span>
            <span class="topbar-sub">{{ pageSubtitle }}</span>
          </template>
        </div>
        <div class="topbar-right">
          <span class="topbar-chip" title="租户显示占位（待 WP-07 对接当前登录租户）">
            <AppIcon name="store" :size="14" />
            <span>默认租户 · 000000</span>
          </span>
          <div class="topbar-admin">
            <span class="avatar" aria-hidden="true">管</span>
            <span class="admin-name">管理员</span>
          </div>
        </div>
      </header>

      <main id="admin-main" class="admin-content" tabindex="-1">
        <RouterView />
      </main>
    </div>
  </div>
</template>
