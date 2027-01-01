import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 页面标题（写入 document.title，同时作为占位页标题来源） */
    title?: string
    /** 未登录即在当前页弹登录弹窗的门禁页（docs/ui/02 §1 P-游客引导） */
    portalAuthGate?: boolean
  }
}

/**
 * 路由骨架（WP-08a）
 * 路径口径：docs/02 §4 / docs/ui/04 §2（前台 12 路由 + /me 子页 + /login、/register 兼容入口）
 * 全部为占位组件，业务页面待 WP-08 实现。
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/navs',
    name: 'navs',
    component: () => import('@/pages/NavsView.vue'),
    meta: { title: '资源导航' },
  },
  {
    path: '/items',
    name: 'items',
    component: () => import('@/pages/ItemsView.vue'),
    meta: { title: 'AI 工具' },
  },
  {
    path: '/item/:slug',
    name: 'item-detail',
    component: () => import('@/pages/ItemDetailView.vue'),
    meta: { title: 'AI 智能体详情' },
  },
  {
    path: '/tool/:code',
    name: 'tool-detail',
    component: () => import('@/pages/ToolDetailView.vue'),
    meta: { title: '工具箱工具详情' },
  },
  {
    path: '/result/:id',
    name: 'result',
    component: () => import('@/pages/ResultView.vue'),
    meta: { title: '调用结果' },
  },
  {
    path: '/contents',
    name: 'contents',
    component: () => import('@/pages/ContentsView.vue'),
    meta: { title: '资讯' },
  },
  {
    path: '/content/:id',
    name: 'content-detail',
    component: () => import('@/pages/ContentDetailView.vue'),
    meta: { title: '资讯详情' },
  },
  {
    path: '/courses',
    name: 'courses',
    component: () => import('@/pages/CoursesView.vue'),
    meta: { title: '公开课程' },
  },
  {
    path: '/course/:id',
    name: 'course-detail',
    component: () => import('@/pages/CourseDetailView.vue'),
    meta: { title: '课程详情' },
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('@/pages/SearchView.vue'),
    meta: { title: '全局搜索' },
  },
  {
    path: '/me',
    name: 'me',
    component: () => import('@/pages/MeView.vue'),
    meta: { title: '个人中心', portalAuthGate: true },
  },
  {
    path: '/me/points',
    name: 'me-points',
    component: () => import('@/pages/MePointsView.vue'),
    meta: { title: '积分明细', portalAuthGate: true },
  },
  {
    path: '/me/records',
    name: 'me-records',
    component: () => import('@/pages/MeRecordsView.vue'),
    meta: { title: '调用记录', portalAuthGate: true },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/LoginView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/pages/RegisterView.vue'),
    meta: { title: '注册' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundView.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

const SITE_TITLE = '易运盈 EZTRAVIA 跨境服务门户'

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${SITE_TITLE}` : SITE_TITLE
})

export default router
