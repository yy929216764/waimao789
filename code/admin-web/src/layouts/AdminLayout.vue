<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { showToast } from '../components/toast'
import { ADMIN_NAV_GROUPS, PAGE_META } from '../router/routes'
import { accessiblePages } from '../router/access'
import { authState, hasPerm, isSuperAdmin } from '../stores/auth'
import { logout } from '../stores/session'
import { resetDemoData } from '../api/portal'
import { confirmAction } from '../utils/confirm'

const route = useRoute()
const router = useRouter()

/** 分组折叠状态（默认全部展开） */
const collapsed = reactive<Record<string, boolean>>({})
const resetting = ref(false)

const allowedKeys = computed(() => new Set(accessiblePages().map((p) => p.key)))
const navGroups = computed(() =>
  ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowedKeys.value.has(item.key)),
  })).filter((group) => group.items.length > 0),
)

const pageKey = computed(() => String(route.meta.pageKey ?? ''))
const pageTitle = computed(() => String(route.meta.title ?? '运营管理后台'))
const pageSubtitle = computed(() => String(route.meta.subtitle ?? ''))
/** 仅 20 个业务页参与侧栏高亮；/403 等辅助页不高亮 */
const activeKey = computed(() => (PAGE_META[pageKey.value] ? pageKey.value : ''))

const portalUrl = import.meta.env.VITE_PORTAL_URL || 'http://127.0.0.1:5173'

const userName = computed(() => authState.user?.nickName || authState.user?.userName || '管理员')
const userInitial = computed(() => userName.value.slice(0, 1))
const tenantId = computed(() => authState.user?.tenantId || '000000')
const roleLabel = computed(() => {
  if (isSuperAdmin()) return '超级管理员'
  if (authState.roles.length) return authState.roles[0]
  return '后台账号'
})
const canResetDemo = computed(() => hasPerm('portal:demo:reset'))

function toggleGroup(key: string): void {
  collapsed[key] = !collapsed[key]
}

async function onResetDemo(): Promise<void> {
  if (resetting.value) return
  const confirmed = await confirmAction(
    '重置将覆盖当前全部演示数据，并恢复为初始种子数据（分类 8 / AI 智能体 26 / 站点 44 / 资讯 12 / 课程 6 等）。该操作仅限开发与测试环境，是否继续？',
    { title: '重置演示数据', danger: true, confirmText: '确认重置' },
  )
  if (!confirmed) return
  resetting.value = true
  try {
    const res = await resetDemoData()
    const countText = Object.values(res?.counts || {})
      .filter((n) => typeof n === 'number')
      .reduce((a, b) => a + b, 0)
    showToast(`演示数据已重置${countText ? `（共 ${countText} 条基础记录）` : ''}`, 'success', 3000)
    window.location.reload()
  } catch {
    /* 错误 Toast 由请求层统一弹出 */
  } finally {
    resetting.value = false
  }
}

async function onLogout(): Promise<void> {
  const confirmed = await confirmAction('退出后将清除当前登录会话，是否退出登录？', { title: '退出登录', confirmText: '退出登录' })
  if (!confirmed) return
  await logout()
  showToast('已退出登录', 'success')
  void router.replace('/login')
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
          v-for="group in navGroups"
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
        <button v-if="canResetDemo" type="button" class="side-foot-btn" :disabled="resetting" @click="onResetDemo">
          <AppIcon name="refresh" :size="16" />
          {{ resetting ? '重置中…' : '重置演示数据' }}
        </button>
        <div class="side-admin">
          <span class="avatar" aria-hidden="true">{{ userInitial }}</span>
          <div class="side-admin-info">
            <b :title="userName">{{ userName }}</b>
            <span :title="`${roleLabel} · 租户 ${tenantId}`">{{ roleLabel }}</span>
          </div>
          <button type="button" class="icon-btn" title="退出登录" aria-label="退出登录" @click="onLogout">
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
          <span class="topbar-chip" :title="`当前租户编码：${tenantId}`">
            <AppIcon name="store" :size="14" />
            <span>当前租户 · {{ tenantId }}</span>
          </span>
          <div class="topbar-admin">
            <span class="avatar" aria-hidden="true">{{ userInitial }}</span>
            <span class="admin-name">{{ userName }}</span>
          </div>
        </div>
      </header>

      <main id="admin-main" class="admin-content" tabindex="-1">
        <RouterView />
      </main>
    </div>
  </div>
</template>
