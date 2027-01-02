import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import type { Component } from 'vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import { ADMIN_PAGES } from './routes'
import { accessiblePages, fallbackPageAccess } from './access'
import { clearSession, getToken, hasPerm } from '../stores/auth'
import { canAccessPage, ensureLoaded } from '../stores/session'

import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import CategoriesView from '../views/CategoriesView.vue'
import NavsView from '../views/NavsView.vue'
import ContentsView from '../views/ContentsView.vue'
import CoursesView from '../views/CoursesView.vue'
import ItemsView from '../views/ItemsView.vue'
import ProvidersView from '../views/ProvidersView.vue'
import ModelsView from '../views/ModelsView.vue'
import McpView from '../views/McpView.vue'
import UsersView from '../views/UsersView.vue'
import RulesView from '../views/RulesView.vue'
import InvocationsView from '../views/InvocationsView.vue'
import DeptsView from '../views/DeptsView.vue'
import RolesView from '../views/RolesView.vue'
import MenusView from '../views/MenusView.vue'
import TenantsView from '../views/TenantsView.vue'
import DictView from '../views/DictView.vue'
import ConfigsView from '../views/ConfigsView.vue'
import OssView from '../views/OssView.vue'
import LoginLogsView from '../views/LoginLogsView.vue'
import LogsView from '../views/LogsView.vue'
import ForbiddenView from '../views/ForbiddenView.vue'

/** 页面 key → 业务视图组件 */
const PAGE_VIEWS: Record<string, Component> = {
  dashboard: DashboardView,
  categories: CategoriesView,
  navs: NavsView,
  contents: ContentsView,
  courses: CoursesView,
  items: ItemsView,
  providers: ProvidersView,
  models: ModelsView,
  mcp: McpView,
  users: UsersView,
  rules: RulesView,
  invocations: InvocationsView,
  depts: DeptsView,
  roles: RolesView,
  menus: MenusView,
  tenants: TenantsView,
  dict: DictView,
  configs: ConfigsView,
  oss: OssView,
  loginlogs: LoginLogsView,
  logs: LogsView,
}

function firstAccessiblePath(): string {
  const pages = accessiblePages()
  return pages[0]?.path || '/403'
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: '登录', public: true },
  },
  {
    path: '/',
    component: AdminLayout,
    redirect: () => firstAccessiblePath(),
    children: [
      ...ADMIN_PAGES.map((page): RouteRecordRaw => {
        const component = PAGE_VIEWS[page.key]
        if (!component) throw new Error(`[router] 缺少页面视图组件：${page.key}`)
        return {
          path: page.path,
          name: page.key,
          component,
          meta: { pageKey: page.key, title: page.title, subtitle: page.subtitle },
        }
      }),
      {
        path: '/403',
        name: 'forbidden',
        component: ForbiddenView,
        meta: { pageKey: 'forbidden', title: '无权限访问', subtitle: '当前账号无权访问该页面' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const token = getToken()
  if (to.path === '/login') {
    return token ? { path: '/' } : true
  }
  if (!token) {
    const redirect = to.fullPath && to.fullPath !== '/' ? to.fullPath : undefined
    return { path: '/login', query: redirect ? { redirect } : {} }
  }
  try {
    await ensureLoaded()
  } catch {
    clearSession()
    const redirect = to.fullPath && to.fullPath !== '/' ? to.fullPath : undefined
    return { path: '/login', query: redirect ? { redirect } : {} }
  }
  const key = typeof to.meta.pageKey === 'string' ? to.meta.pageKey : ''
  if (key && key !== 'forbidden' && !canAccessPage(key, fallbackPageAccess(key))) {
    return { path: '/403' }
  }
  return true
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : ''
  document.title = title ? `${title} · 运营管理后台` : '运营管理后台 · EZTRAVIA 跨境服务门户'
})

export { hasPerm }
export default router
