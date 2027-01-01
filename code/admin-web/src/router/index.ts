import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import type { Component } from 'vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import { ADMIN_PAGES } from './routes'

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
import LoginLogsView from '../views/LoginLogsView.vue'
import LogsView from '../views/LogsView.vue'
import ForbiddenView from '../views/ForbiddenView.vue'

/** 页面 key → 占位视图组件（WP-07 实现业务页面时逐页替换） */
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
  loginlogs: LoginLogsView,
  logs: LogsView,
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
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
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : ''
  document.title = title ? `${title} · 运营管理后台` : '运营管理后台 · EZTRAVIA 跨境服务门户'
})

export default router
