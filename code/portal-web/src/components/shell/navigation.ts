/**
 * 壳层导航配置（WP-08a 骨架）
 * 口径：docs/02 §3.1 / docs/ui/03-components.md §2（五主导航与高亮归属）
 */
export interface NavItem {
  label: string
  to: string
  /** 高亮归属：该导航项覆盖的路径 */
  match: (path: string) => boolean
}

export const PRIMARY_NAV: NavItem[] = [
  {
    label: '首页',
    to: '/',
    match: (path) => path === '/',
  },
  {
    label: '资源导航',
    to: '/navs',
    match: (path) => path === '/navs',
  },
  {
    label: 'AI 工具',
    to: '/items',
    match: (path) =>
      path === '/items' || path.startsWith('/item/') || path.startsWith('/tool/') || path.startsWith('/result/'),
  },
  {
    label: '资讯',
    to: '/contents',
    match: (path) => path === '/contents' || path.startsWith('/content/'),
  },
  {
    label: '公开课程',
    to: '/courses',
    match: (path) => path === '/courses' || path.startsWith('/course/'),
  },
]
