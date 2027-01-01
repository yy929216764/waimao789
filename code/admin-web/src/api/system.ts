import { downloadFile } from './http'
import { delData, getData, getTable, postData, putData, type Query } from './helpers'
import type {
  ConfigForm,
  ConfigRow,
  DeptForm,
  DeptRow,
  DictDataForm,
  DictDataRow,
  DictTypeForm,
  DictTypeRow,
  LoginLogRow,
  MenuForm,
  MenuRow,
  OperLogRow,
  RoleForm,
  RoleRow,
  SysUserVo,
  TenantForm,
  TenantPackageForm,
  TenantPackageRow,
  TenantRow,
} from './types'

/* ---------- 账号（后台账号：基线 /system/user，userType=sys_user） ---------- */
export const getSysUserList = (query: Query) => getTable<SysUserVo>('system/user/list', { ...query, userType: 'sys_user' })
export const getSysUser = (userId: number) => getData<SysUserVo>(`system/user/${userId}`)
export const createSysUser = (body: Record<string, unknown>) => postData('system/user', body)
export const updateSysUser = (body: Record<string, unknown>) => putData('system/user', body)
export const deleteSysUser = (ids: Array<number | string>) => delData(`system/user/${ids.join(',')}`)
export const resetSysUserPwd = (userId: number, password: string) => putData('system/user/resetPwd', { userId, password })
export const changeSysUserStatus = (userId: number, status: string) => putData('system/user/changeStatus', { userId, status })
export const getSysUserAuthRole = (userId: number) =>
  getData<{ user: SysUserVo; roles: Array<RoleRow & { flag?: boolean }> }>(`system/user/authRole/${userId}`)
export const updateSysUserAuthRole = (userId: number, roleIds: number[]) => putData('system/user/authRole', { userId, roleIds })
export interface DeptTreeNode {
  id: number
  label: string
  children?: DeptTreeNode[]
}
export const getSysUserDeptTree = () => getData<DeptTreeNode[]>('system/user/deptTree')

/* ---------- 组织架构 ---------- */
export const getDeptList = (query?: Query) => getData<DeptRow[]>('system/dept/list', query)
export const getDept = (deptId: number) => getData<DeptRow>(`system/dept/${deptId}`)
export const getDeptExclude = (deptId: number) => getData<DeptRow[]>(`system/dept/list/exclude/${deptId}`)
export const getDeptOptions = () => getData<DeptRow[]>('system/dept/optionselect')
export const createDept = (body: DeptForm) => postData('system/dept', body)
export const updateDept = (body: DeptForm) => putData('system/dept', body)
export const deleteDept = (deptId: number) => delData(`system/dept/${deptId}`)

/* ---------- 角色 ---------- */
export const getRoleList = (query: Query) => getTable<RoleRow>('system/role/list', query)
export const getRole = (roleId: number) => getData<RoleRow>(`system/role/${roleId}`)
export const getRoleOptions = () => getData<RoleRow[]>('system/role/optionselect')
export const createRole = (body: RoleForm) => postData('system/role', body)
export const updateRole = (body: RoleForm) => putData('system/role', body)
export const deleteRole = (ids: Array<number | string>) => delData(`system/role/${ids.join(',')}`)
export const changeRoleStatus = (roleId: number, status: string) => putData('system/role/changeStatus', { roleId, status })
export const updateRoleDataScope = (body: Record<string, unknown>) => putData('system/role/dataScope', body)
export const getRoleMenuTree = (roleId: number) =>
  getData<{ menus: MenuRow[]; checkedKeys: number[] }>(`system/menu/roleMenuTreeselect/${roleId}`)
export const getRoleDeptTree = (roleId: number) => getData<{ depts: DeptRow[]; checkedKeys: number[] }>(`system/role/deptTree/${roleId}`)
export const getAuthUserAllocated = (query: Query) => getTable<SysUserVo>('system/role/authUser/allocatedList', query)
export const getAuthUserUnallocated = (query: Query) => getTable<SysUserVo>('system/role/authUser/unallocatedList', query)
export const cancelAuthUser = (userId: number, roleId: number) => putData('system/role/authUser/cancel', { userId, roleId })
export const cancelAuthUserAll = (roleId: number, userIds: Array<number | string>) =>
  putData(`system/role/authUser/cancelAll?roleId=${roleId}&userIds=${userIds.join(',')}`, undefined)
export const selectAuthUserAll = (roleId: number, userIds: Array<number | string>) =>
  putData(`system/role/authUser/selectAll?roleId=${roleId}&userIds=${userIds.join(',')}`, undefined)

/* ---------- 菜单 ---------- */
export const getMenuList = (query?: Query) => getData<MenuRow[]>('system/menu/list', query)
export const getMenu = (menuId: number) => getData<MenuRow>(`system/menu/${menuId}`)
export const createMenu = (body: MenuForm) => postData('system/menu', body)
export const updateMenu = (body: MenuForm) => putData('system/menu', body)
export const deleteMenu = (menuId: number) => delData(`system/menu/${menuId}`)
export const getMenuTreeSelect = () =>
  getData<Array<{ id: number; label: string; children?: unknown[] }>>('system/menu/treeselect')
export const getTenantPackageMenuTree = (packageId: number) =>
  getData<{ menus: MenuRow[]; checkedKeys: number[] }>(`system/menu/tenantPackageMenuTreeselect/${packageId}`)

/* ---------- 企业租户与套餐 ---------- */
export const getTenantList = (query: Query) => getTable<TenantRow>('system/tenant/list', query)
export const getTenant = (id: number) => getData<TenantRow>(`system/tenant/${id}`)
export const createTenant = (body: TenantForm) => postData('system/tenant', body)
export const updateTenant = (body: TenantForm) => putData('system/tenant', body)
export const deleteTenant = (ids: Array<number | string>) => delData(`system/tenant/${ids.join(',')}`)
export const changeTenantStatus = (id: number, status: string) => putData('system/tenant/changeStatus', { id, status })

export const getTenantPackageList = (query: Query) => getTable<TenantPackageRow>('system/tenant/package/list', query)
export const getTenantPackage = (packageId: number) => getData<TenantPackageRow>(`system/tenant/package/${packageId}`)
export const getTenantPackageSelectList = () => getData<TenantPackageRow[]>('system/tenant/package/selectList')
export const createTenantPackage = (body: TenantPackageForm) => postData('system/tenant/package', body)
export const updateTenantPackage = (body: TenantPackageForm) => putData('system/tenant/package', body)
export const deleteTenantPackage = (ids: Array<number | string>) => delData(`system/tenant/package/${ids.join(',')}`)
export const changeTenantPackageStatus = (packageId: number, status: string) =>
  putData('system/tenant/package/changeStatus', { packageId, status })

/* ---------- 字典 ---------- */
export const getDictTypeList = (query: Query) => getTable<DictTypeRow>('system/dict/type/list', query)
export const getDictType = (dictId: number) => getData<DictTypeRow>(`system/dict/type/${dictId}`)
export const createDictType = (body: DictTypeForm) => postData('system/dict/type', body)
export const updateDictType = (body: DictTypeForm) => putData('system/dict/type', body)
export const deleteDictType = (ids: Array<number | string>) => delData(`system/dict/type/${ids.join(',')}`)
export const refreshDictTypeCache = () => delData('system/dict/type/refreshCache')

export const getDictDataList = (query: Query) => getTable<DictDataRow>('system/dict/data/list', query)
export const getDictData = (dictCode: number) => getData<DictDataRow>(`system/dict/data/${dictCode}`)
export const createDictData = (body: DictDataForm) => postData('system/dict/data', body)
export const updateDictData = (body: DictDataForm) => putData('system/dict/data', body)
export const deleteDictData = (ids: Array<number | string>) => delData(`system/dict/data/${ids.join(',')}`)

/* ---------- 参数 ---------- */
export const getConfigList = (query: Query) => getTable<ConfigRow>('system/config/list', query)
export const getConfig = (configId: number) => getData<ConfigRow>(`system/config/${configId}`)
export const getConfigValue = (configKey: string) => getData<string>(`system/config/configKey/${encodeURIComponent(configKey)}`)
export const createConfig = (body: ConfigForm) => postData('system/config', body)
export const updateConfig = (body: ConfigForm) => putData('system/config', body)
export const deleteConfig = (ids: Array<number | string>) => delData(`system/config/${ids.join(',')}`)
export const refreshConfigCache = () => delData('system/config/refreshCache')

/* ---------- 日志 ---------- */
export const getLoginLogList = (query: Query) => getTable<LoginLogRow>('monitor/logininfor/list', query)
export const deleteLoginLogs = (ids: Array<number | string>) => delData(`monitor/logininfor/${ids.join(',')}`)
export const cleanLoginLogs = () => delData('monitor/logininfor/clean')
export const unlockAccount = (userName: string) => getData<unknown>(`monitor/logininfor/unlock/${encodeURIComponent(userName)}`)
export const exportLoginLogs = (query: Query) => downloadFile('monitor/logininfor/export', query, '登录日志.xlsx')

export const getOperLogList = (query: Query) => getTable<OperLogRow>('monitor/operlog/list', query)
export const deleteOperLogs = (ids: Array<number | string>) => delData(`monitor/operlog/${ids.join(',')}`)
export const cleanOperLogs = () => delData('monitor/operlog/clean')
export const exportOperLogs = (query: Query) => downloadFile('monitor/operlog/export', query, '审计日志.xlsx')
