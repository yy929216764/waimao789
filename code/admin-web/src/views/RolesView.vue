<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import type { FormInstance, FormRules, TreeInstance } from 'element-plus'
import {
  cancelAuthUser,
  cancelAuthUserAll,
  changeRoleStatus,
  createRole,
  deleteRole,
  getAuthUserAllocated,
  getAuthUserUnallocated,
  getDeptList,
  getMenuList,
  getRole,
  getRoleDeptTree,
  getRoleList,
  getRoleMenuTree,
  selectAuthUserAll,
  updateRole,
} from '../api/system'
import type { DeptRow, MenuRow, RoleForm, RoleRow, SysUserVo } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { dataScopeText, fmtDateTime } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } =
  useTable<RoleRow>(getRoleList)

const DATA_SCOPE_OPTIONS = [
  { value: '1', label: '全部数据' },
  { value: '2', label: '自定数据' },
  { value: '3', label: '本部门数据' },
  { value: '4', label: '本部门及以下数据' },
  { value: '5', label: '仅本人数据' },
]

/* ---------- 新增 / 编辑 ---------- */
interface RoleFormState extends RoleForm {
  menuIds: number[]
  deptIds: number[]
}
const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const treeRef = ref<TreeInstance>()
const deptTreeRef = ref<TreeInstance>()
const menuTreeLoading = ref(false)
const menus = ref<MenuRow[]>([])
const depts = ref<DeptRow[]>([])
const treeExpandAll = ref(true)
const treeKey = ref(0)
const allMenuIds = ref<number[]>([])

const form = reactive<RoleFormState>({
  roleId: undefined,
  roleName: '',
  roleKey: '',
  roleSort: 0,
  dataScope: '1',
  menuCheckStrictly: false,
  deptCheckStrictly: false,
  status: '0',
  remark: '',
  menuIds: [],
  deptIds: [],
})

const rules: FormRules = {
  roleName: [
    { required: true, message: '请填写角色名称', trigger: 'blur' },
    { max: 30, message: '最多 30 个字符', trigger: 'blur' },
  ],
  roleKey: [
    { required: true, message: '请填写权限字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_:.-]{0,49}$/, message: '以字母开头，可含字母数字及 _ : . -，最多 50 位', trigger: 'blur' },
  ],
  roleSort: [{ type: 'number', min: 0, max: 9999, message: '显示排序 0–9999', trigger: 'blur' }],
}

function flattenMenus(nodes: MenuRow[], out: number[] = []): number[] {
  for (const n of nodes || []) {
    out.push(n.menuId)
    if (n.children && n.children.length) flattenMenus(n.children, out)
  }
  return out
}

async function loadMenuTreeForCreate(): Promise<void> {
  menuTreeLoading.value = true
  try {
    menus.value = (await getMenuList()) || []
    allMenuIds.value = flattenMenus(menus.value)
  } catch {
    menus.value = []
    allMenuIds.value = []
  } finally {
    menuTreeLoading.value = false
  }
}

async function loadDeptTree(roleId?: number): Promise<void> {
  try {
    if (roleId && dialogMode.value === 'edit') {
      const res = await getRoleDeptTree(roleId)
      depts.value = res?.depts || []
      deptCheckedKeys.value = res?.checkedKeys || []
    } else {
      depts.value = (await getDeptList()) || []
      deptCheckedKeys.value = []
    }
  } catch {
    depts.value = []
    deptCheckedKeys.value = []
  }
}
const deptCheckedKeys = ref<number[]>([])

function resetForm(): void {
  Object.assign(form, {
    roleId: undefined,
    roleName: '',
    roleKey: '',
    roleSort: 0,
    dataScope: '1',
    menuCheckStrictly: false,
    deptCheckStrictly: false,
    status: '0',
    remark: '',
    menuIds: [],
    deptIds: [],
  })
}

function setTreeChecked(keys: number[]): void {
  const tree = treeRef.value
  if (!tree) return
  const strict = form.menuCheckStrictly
  tree.setCheckedKeys([], false)
  if (strict) {
    for (const id of keys) tree.setChecked(id, true, false)
  } else {
    for (const id of keys) tree.setChecked(id, true, true)
  }
}

async function rekeyTree(): Promise<void> {
  const current = treeRef.value ? checkedMenuIds() : []
  treeKey.value += 1
  await nextTick()
  setTreeChecked(current)
  await nextTick()
  refreshMenuCount()
}

function onStrictChange(): void {
  void rekeyTree()
}
function toggleTreeExpand(): void {
  treeExpandAll.value = !treeExpandAll.value
  void rekeyTree()
}

async function openCreate(): Promise<void> {
  dialogMode.value = 'create'
  resetForm()
  dialogVisible.value = true
  formRef.value?.clearValidate()
  await loadMenuTreeForCreate()
  await loadDeptTree()
  treeKey.value += 1
  await nextTick()
  treeRef.value?.setCheckedKeys([])
  allPermCount.value = 0
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  resetForm()
  let detail: RoleRow = row
  try {
    detail = (await getRole(row.roleId)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    roleId: detail.roleId,
    roleName: detail.roleName || '',
    roleKey: detail.roleKey || '',
    roleSort: detail.roleSort ?? 0,
    dataScope: detail.dataScope || '1',
    menuCheckStrictly: Boolean(detail.menuCheckStrictly),
    deptCheckStrictly: Boolean(detail.deptCheckStrictly),
    status: detail.status ?? '0',
    remark: detail.remark || '',
    menuIds: [],
    deptIds: [],
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
  menuTreeLoading.value = true
  let checked: number[] = []
  try {
    const res = await getRoleMenuTree(row.roleId)
    menus.value = res?.menus || []
    checked = res?.checkedKeys || []
    allMenuIds.value = flattenMenus(menus.value)
  } catch {
    menus.value = []
    checked = []
    allMenuIds.value = []
  } finally {
    menuTreeLoading.value = false
  }
  await loadDeptTree(row.roleId)
  treeKey.value += 1
  await nextTick()
  setTreeChecked(checked)
  await nextTick()
  refreshMenuCount()
  if (deptCheckedKeys.value.length) deptTreeRef.value?.setCheckedKeys(deptCheckedKeys.value)
}

function checkedMenuIds(): number[] {
  const tree = treeRef.value
  if (!tree) return form.menuIds || []
  const checked = (tree.getCheckedKeys(false) as Array<number | string>).map(Number)
  if (form.menuCheckStrictly) return Array.from(new Set(checked))
  const half = (tree.getHalfCheckedKeys() as Array<number | string>).map(Number)
  return Array.from(new Set([...checked, ...half]))
}

function checkAllMenus(): void {
  treeRef.value?.setCheckedKeys(allMenuIds.value)
}
function clearAllMenus(): void {
  treeRef.value?.setCheckedKeys([])
}

const allPermCount = ref(0)
function refreshMenuCount(): void {
  allPermCount.value = checkedMenuIds().length
}
function isAllMenus(): boolean {
  return allMenuIds.value.length > 0 && allPermCount.value >= allMenuIds.value.length
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!allPermCount.value) refreshMenuCount()
  const menuIds = checkedMenuIds()
  const deptIds = form.dataScope === '2'
    ? Array.from(new Set(((deptTreeRef.value?.getCheckedKeys(false) as Array<number | string>) || []).map(Number)))
    : []
  saving.value = true
  try {
    const payload: RoleForm = {
      roleId: form.roleId,
      roleName: form.roleName.trim(),
      roleKey: form.roleKey.trim(),
      roleSort: form.roleSort ?? 0,
      dataScope: form.dataScope || '1',
      menuCheckStrictly: form.menuCheckStrictly,
      deptCheckStrictly: form.deptCheckStrictly,
      status: form.status || '0',
      remark: form.remark?.trim(),
      menuIds,
      deptIds,
    }
    if (dialogMode.value === 'create') await createRole(payload)
    else await updateRole(payload)
    showToast(dialogMode.value === 'create' ? '角色已新增' : '角色已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changeRoleStatus(row.roleId, enabled ? '0' : '1')
    showToast(enabled ? '角色已启用' : '角色已停用', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除角色「${row.roleName}」？已分配用户的角色不可删除。`, {
    title: '删除角色',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteRole([row.roleId])
    showToast('角色已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

/* ---------- 分配用户 ---------- */
const userDialogVisible = ref(false)
const userDialogRole = ref<RoleRow | null>(null)
const userTab = ref<'allocated' | 'unallocated'>('allocated')
const userLoading = ref(false)
const userError = ref('')
const allocated = reactive<{ rows: SysUserVo[]; total: number; pageNum: number; pageSize: number }>({
  rows: [],
  total: 0,
  pageNum: 1,
  pageSize: 10,
})
const unallocated = reactive<{ rows: SysUserVo[]; total: number; pageNum: number; pageSize: number }>({
  rows: [],
  total: 0,
  pageNum: 1,
  pageSize: 10,
})
const selectedAllocated = ref<SysUserVo[]>([])
const selectedUnallocated = ref<SysUserVo[]>([])

async function loadUsers(): Promise<void> {
  if (!userDialogRole.value) return
  userLoading.value = true
  userError.value = ''
  const roleId = userDialogRole.value.roleId
  try {
    if (userTab.value === 'allocated') {
      const res = await getAuthUserAllocated({ roleId, pageNum: allocated.pageNum, pageSize: allocated.pageSize })
      allocated.rows = res.rows || []
      allocated.total = res.total || 0
    } else {
      const res = await getAuthUserUnallocated({ roleId, pageNum: unallocated.pageNum, pageSize: unallocated.pageSize })
      unallocated.rows = res.rows || []
      unallocated.total = res.total || 0
    }
  } catch (e) {
    userError.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    userLoading.value = false
  }
}

function openUsers(row: any): void {
  userDialogRole.value = row
  userTab.value = 'allocated'
  allocated.pageNum = 1
  unallocated.pageNum = 1
  selectedAllocated.value = []
  selectedUnallocated.value = []
  userDialogVisible.value = true
  void loadUsers()
}

function switchUserTab(): void {
  userError.value = ''
  selectedAllocated.value = []
  selectedUnallocated.value = []
  void loadUsers()
}

async function onCancelAuthRow(row: any): Promise<void> {
  if (!userDialogRole.value) return
  const ok = await confirmAction(`确定取消用户「${row.nickName || row.userName}」的角色授权？`, {
    title: '取消授权',
    danger: true,
    confirmText: '取消授权',
  })
  if (!ok) return
  try {
    await cancelAuthUser(row.userId, userDialogRole.value.roleId)
    showToast('已取消授权', 'success')
    await loadUsers()
  } catch {
    /* 请求层提示 */
  }
}

async function onCancelAuthAll(): Promise<void> {
  if (!userDialogRole.value || !selectedAllocated.value.length) return
  const ok = await confirmAction(`确定取消所选 ${selectedAllocated.value.length} 个用户的角色授权？`, {
    title: '批量取消授权',
    danger: true,
    confirmText: '取消授权',
  })
  if (!ok) return
  try {
    await cancelAuthUserAll(userDialogRole.value.roleId, selectedAllocated.value.map((u) => u.userId))
    showToast('已批量取消授权', 'success')
    await loadUsers()
  } catch {
    /* 请求层提示 */
  }
}

async function onSelectAuthAll(): Promise<void> {
  if (!userDialogRole.value || !selectedUnallocated.value.length) return
  try {
    await selectAuthUserAll(userDialogRole.value.roleId, selectedUnallocated.value.map((u) => u.userId))
    showToast('已批量授权', 'success')
    await loadUsers()
  } catch {
    /* 请求层提示 */
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">角色权限</h1>
        <p class="page-head-sub">维护后台角色、菜单权限树与数据范围；已分配用户的角色不可删除或停用</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('system:role:add')" @click="openCreate">新增角色</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="角色名称">
          <el-input v-model="query.roleName" placeholder="角色名称" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="权限字符">
          <el-input v-model="query.roleKey" placeholder="权限字符，如 operator" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="正常" value="0" />
            <el-option label="停用" value="1" />
          </el-select>
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="reset">清空筛选</el-button>
        </div>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="角色名称" min-width="150">
            <template #default="{ row }">
              <span class="cell-title">{{ row.roleName }}</span>
              <span v-if="row.flag || row.roleKey === 'superadmin'" class="pill pill-brand" style="margin-left: 6px">内置</span>
            </template>
          </el-table-column>
          <el-table-column label="权限字符" min-width="130">
            <template #default="{ row }"><span class="mono">{{ row.roleKey }}</span></template>
          </el-table-column>
          <el-table-column label="数据范围" width="140" align="center">
            <template #default="{ row }">{{ dataScopeText(row.dataScope) }}</template>
          </el-table-column>
          <el-table-column label="菜单权限" width="110" align="center">
            <template #default="{ row }">
              <span class="pill pill-neutral">{{ row.menuCount ?? 0 }} 项</span>
            </template>
          </el-table-column>
          <el-table-column label="用户数" width="84" align="center">
            <template #default="{ row }">{{ row.userCount ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="排序" width="72" align="center">
            <template #default="{ row }">{{ row.roleSort ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:role:edit')"
                :aria-label="`切换角色 ${row.roleName} 状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="270" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:role:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="primary" :disabled="!hasPerm('system:role:edit')" @click="openEdit(row)">分配权限</el-button>
              <el-button link type="primary" :disabled="!hasPerm('system:role:edit')" @click="openUsers(row)">用户</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:role:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无角色数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个角色</span>
        <el-pagination
          :current-page="Number(query.pageNum)"
          :page-size="Number(query.pageSize)"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="sizes, prev, pager, next"
          background
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增角色' : '编辑角色'" width="760px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <div class="two-col">
          <el-form-item label="角色名称" prop="roleName">
            <el-input v-model="form.roleName" placeholder="如：运营管理员" maxlength="30" />
          </el-form-item>
          <el-form-item label="权限字符" prop="roleKey">
            <el-input v-model="form.roleKey" placeholder="如：operator" maxlength="50" :disabled="dialogMode === 'edit' && form.roleKey === 'superadmin'" />
          </el-form-item>
          <el-form-item label="显示排序" prop="roleSort">
            <el-input-number v-model="form.roleSort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="数据范围">
            <el-select v-model="form.dataScope" style="width: 100%">
              <el-option v-for="d in DATA_SCOPE_OPTIONS" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="菜单权限">
            <div class="field-row">
              <el-switch v-model="form.menuCheckStrictly" active-text="父子独立" inactive-text="父子联动" @change="onStrictChange" />
            </div>
          </el-form-item>
          <el-form-item label="角色状态">
            <el-radio-group v-model="form.status">
              <el-radio value="0">正常</el-radio>
              <el-radio value="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>

        <el-form-item v-if="form.dataScope === '2'" label="数据权限">
          <div style="width: 100%; max-height: 220px; overflow: auto; border: 1px solid var(--adm-border, #e4e7ed); border-radius: 8px; padding: 8px">
            <el-tree
              ref="deptTreeRef"
              :key="`dept-${treeKey}`"
              :data="depts"
              node-key="deptId"
              :props="{ label: 'deptName', children: 'children' }"
              show-checkbox
              default-expand-all
            />
            <div v-if="!depts.length" class="muted-text" style="padding: 8px">暂无部门数据</div>
          </div>
        </el-form-item>

        <el-form-item label="权限分配">
          <div style="width: 100%">
            <div class="field-row" style="margin-bottom: 8px; flex-wrap: wrap">
              <el-button size="small" @click="toggleTreeExpand">{{ treeExpandAll ? '折叠' : '展开' }}</el-button>
              <el-button size="small" @click="checkAllMenus">全选全部权限</el-button>
              <el-button size="small" @click="clearAllMenus">清空</el-button>
              <span v-if="isAllMenus()" class="pill pill-success">已选全部权限</span>
              <span v-else class="muted-text">已选 {{ allPermCount }} / {{ allMenuIds.length }} 项</span>
              <span v-if="form.menuCheckStrictly" class="pill pill-warning">父子独立</span>
            </div>
            <div v-loading="menuTreeLoading" style="max-height: 280px; overflow: auto; border: 1px solid var(--adm-border, #e4e7ed); border-radius: 8px; padding: 8px">
              <el-tree
                ref="treeRef"
                :key="`menu-${treeKey}`"
                :data="menus"
                node-key="menuId"
                :props="{ label: 'menuName', children: 'children' }"
                show-checkbox
                :check-strictly="form.menuCheckStrictly"
                :default-expand-all="treeExpandAll"
                @check="refreshMenuCount"
              />
              <div v-if="!menus.length && !menuTreeLoading" class="muted-text" style="padding: 8px">暂无菜单数据</div>
            </div>
            <div class="form-tip">提交时将展开为完整 menuIds 数组（含父级目录）；勾选全部节点即等价于「全部权限」，后端按逐项落库。</div>
          </div>
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="角色说明（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="userDialogVisible" :title="`角色用户 · ${userDialogRole?.roleName || ''}`" width="720px" class="adm-dialog">
      <el-tabs v-model="userTab" @tab-change="switchUserTab">
        <el-tab-pane label="已分配用户" name="allocated">
          <div class="field-row" style="margin-bottom: 10px">
            <el-button type="danger" plain size="small" :disabled="!selectedAllocated.length" @click="onCancelAuthAll">
              取消所选授权（{{ selectedAllocated.length }}）
            </el-button>
          </div>
          <div v-if="userError" class="notice-tip">
            加载失败：{{ userError }}
            <el-button link type="primary" @click="loadUsers">重试</el-button>
          </div>
          <el-table
            v-loading="userLoading"
            :data="allocated.rows"
            border
            size="small"
            class="admin-table"
            @selection-change="(v: any) => (selectedAllocated = v)"
          >
            <el-table-column type="selection" width="44" />
            <el-table-column label="用户名" prop="userName" min-width="120" />
            <el-table-column label="昵称" prop="nickName" min-width="120" />
            <el-table-column label="手机号" prop="phonenumber" min-width="120" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button link type="danger" @click="onCancelAuthRow(row)">取消授权</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <div class="muted-text" style="padding: 14px 0">暂无已分配用户</div>
            </template>
          </el-table>
          <div class="table-foot">
            <span>共 {{ allocated.total }} 人</span>
            <el-pagination
              v-model:current-page="allocated.pageNum"
              :page-size="allocated.pageSize"
              :total="allocated.total"
              layout="prev, pager, next"
              small
              @current-change="loadUsers"
            />
          </div>
        </el-tab-pane>
        <el-tab-pane label="未分配用户" name="unallocated">
          <div class="field-row" style="margin-bottom: 10px">
            <el-button type="primary" plain size="small" :disabled="!selectedUnallocated.length" @click="onSelectAuthAll">
              批量授权（{{ selectedUnallocated.length }}）
            </el-button>
          </div>
          <el-table
            v-loading="userLoading"
            :data="unallocated.rows"
            border
            size="small"
            class="admin-table"
            @selection-change="(v) => (selectedUnallocated = v)"
          >
            <el-table-column type="selection" width="44" />
            <el-table-column label="用户名" prop="userName" min-width="120" />
            <el-table-column label="昵称" prop="nickName" min-width="120" />
            <el-table-column label="手机号" prop="phonenumber" min-width="120" />
            <template #empty>
              <div class="muted-text" style="padding: 14px 0">暂无可分配用户</div>
            </template>
          </el-table>
          <div class="table-foot">
            <span>共 {{ unallocated.total }} 人</span>
            <el-pagination
              v-model:current-page="unallocated.pageNum"
              :page-size="unallocated.pageSize"
              :total="unallocated.total"
              layout="prev, pager, next"
              small
              @current-change="loadUsers"
            />
          </div>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <el-button @click="userDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </section>
</template>
