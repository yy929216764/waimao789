import type { IconName } from '../components/icons'

/**
 * 后台导航与页面元信息（单一来源）
 * 口径：docs/ui/04-visual-review-checklist.md §3（5 分组 20 页）与 docs/02 §5.1
 */
export interface AdminPageMeta {
  key: string
  path: string
  title: string
  subtitle: string
  icon: IconName
}

export interface AdminNavGroup {
  key: string
  label: string
  items: AdminPageMeta[]
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    key: 'work',
    label: '工作台',
    items: [{ key: 'dashboard', path: '/dashboard', title: '运营概览', subtitle: '平台运行状态与近期动态', icon: 'dashboard' }],
  },
  {
    key: 'portal',
    label: '门户内容',
    items: [
      { key: 'categories', path: '/categories', title: '分类管理', subtitle: '维护场景分类、排序与启用状态', icon: 'tag' },
      { key: 'navs', path: '/navs', title: '资源导航', subtitle: '维护资源导航收录的常用站点、分类、热度与上下架', icon: 'compass' },
      { key: 'contents', path: '/contents', title: '资讯内容', subtitle: '维护资讯、政策、全球市场频道的文章、来源与上下架', icon: 'megaphone' },
      { key: 'courses', path: '/courses', title: '公开课程', subtitle: '维护公开课程的基础展示信息与上下架', icon: 'video' },
    ],
  },
  {
    key: 'ai',
    label: 'AI 能力',
    items: [
      { key: 'items', path: '/items', title: 'AI 工具管理', subtitle: '智能体上下架、定价、免费额度、输入字段与模型接入', icon: 'grid' },
      { key: 'providers', path: '/providers', title: '模型供应商', subtitle: 'AI 接入渠道、网关地址与密钥状态', icon: 'route' },
      { key: 'models', path: '/models', title: '模型管理', subtitle: '对话 / 向量 / 重排序 / 图像 / 视频 / 语音模型', icon: 'zap' },
      { key: 'mcp', path: '/mcp', title: 'MCP 工具', subtitle: '智能体可引用的外部工具服务', icon: 'activity' },
    ],
  },
  {
    key: 'billing',
    label: '用户与计费',
    items: [
      { key: 'users', path: '/users', title: '用户管理', subtitle: '门户用户与后台账号、部门角色与积分', icon: 'users' },
      { key: 'rules', path: '/rules', title: '积分规则', subtitle: '配置注册赠送、每日登录赠送与前台公告', icon: 'sliders' },
      { key: 'invocations', path: '/invocations', title: '调用记录', subtitle: '跨用户查询 AI 工具调用明细', icon: 'history' },
    ],
  },
  {
    key: 'system',
    label: '系统管理',
    items: [
      { key: 'depts', path: '/depts', title: '组织架构', subtitle: '部门层级、负责人与启用状态', icon: 'depts' },
      { key: 'roles', path: '/roles', title: '角色权限', subtitle: '角色菜单权限与数据范围', icon: 'shieldCheck' },
      { key: 'menus', path: '/menus', title: '菜单权限', subtitle: '目录、菜单与按钮级权限标识', icon: 'layers' },
      { key: 'tenants', path: '/tenants', title: '企业管理', subtitle: '企业租户、套餐与账号配额', icon: 'store' },
      { key: 'dict', path: '/dict', title: '字典管理', subtitle: '系统字典类型与字典数据', icon: 'doc' },
      { key: 'configs', path: '/configs', title: '参数设置', subtitle: '门户与平台运行参数', icon: 'settings' },
      { key: 'oss', path: '/oss', title: '媒体存储（OSS）', subtitle: '对象存储配置与媒体上传参数（密钥不回显）', icon: 'cloud' },
      { key: 'loginlogs', path: '/loginlogs', title: '登录日志', subtitle: '前后台登录、退出与注册记录', icon: 'lock' },
      { key: 'logs', path: '/logs', title: '审计日志', subtitle: '后台关键操作留痕', icon: 'clock' },
    ],
  },
]

export const ADMIN_PAGES: AdminPageMeta[] = ADMIN_NAV_GROUPS.flatMap((group) => group.items)

export const PAGE_META: Record<string, AdminPageMeta> = Object.fromEntries(ADMIN_PAGES.map((page) => [page.key, page]))
