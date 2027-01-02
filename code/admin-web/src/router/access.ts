import { hasPerm } from '../stores/auth'
import { canAccessPage } from '../stores/session'
import { ADMIN_PAGES } from './routes'

/**
 * 页面访问回退权限（契约 docs/contracts/03-api-admin.md §8）
 * 首选 getRouters 菜单对齐；仅当路由菜单为空时使用此映射。
 */
export const PAGE_PERMS: Record<string, string> = {
  dashboard: 'portal:dashboard:view',
  categories: 'portal:category:list',
  navs: 'portal:nav:list',
  contents: 'portal:article:list',
  courses: 'portal:course:list',
  items: 'portal:agent:list',
  providers: 'system:provider:list',
  models: 'system:model:list',
  mcp: 'mcp:tool:list',
  users: 'portal:user:list',
  rules: 'portal:rule:list',
  invocations: 'portal:invocation:list',
  depts: 'system:dept:list',
  roles: 'system:role:list',
  menus: 'system:menu:list',
  tenants: 'system:tenant:list',
  dict: 'system:dict:list',
  configs: 'system:config:list',
  oss: 'system:ossConfig:list',
  loginlogs: 'monitor:logininfor:list',
  logs: 'monitor:operlog:list',
}

export function fallbackPageAccess(pageKey: string): boolean {
  return hasPerm(PAGE_PERMS[pageKey])
}

/** 当前账号可访问的页面清单（侧栏与默认首页共用） */
export function accessiblePages() {
  return ADMIN_PAGES.filter((page) => canAccessPage(page.key, fallbackPageAccess(page.key)))
}
