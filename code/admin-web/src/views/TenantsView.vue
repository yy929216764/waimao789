<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import type { FormInstance, FormRules, TreeInstance } from 'element-plus'
import {
  changeTenantPackageStatus,
  changeTenantStatus,
  createTenant,
  createTenantPackage,
  deleteTenant,
  deleteTenantPackage,
  getMenuList,
  getTenant,
  getTenantList,
  getTenantPackage,
  getTenantPackageList,
  getTenantPackageSelectList,
  updateTenant,
  updateTenantPackage,
} from '../api/system'
import type { MenuRow, TenantForm, TenantPackageForm, TenantPackageRow, TenantRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDate, fmtDateTime } from '../utils/format'

/* ==================== 企业租户 ==================== */
const {
  query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange,
} = useTable<TenantRow>(getTenantList)

const packageSelect = ref<TenantPackageRow[]>([])
async function loadPackageSelect(): Promise<void> {
  try {
    packageSelect.value = (await getTenantPackageSelectList()) || []
  } catch {
    packageSelect.value = []
  }
}

const tenantDialogVisible = ref(false)
const tenantDialogMode = ref<'create' | 'edit'>('create')
const tenantSaving = ref(false)
const tenantFormRef = ref<FormInstance>()
const tenantForm = reactive<TenantForm & { username: string; password: string }>({
  id: undefined,
  tenantId: '',
  companyName: '',
  contactUserName: '',
  contactPhone: '',
  packageId: undefined,
  accountCount: -1,
  expireTime: '',
  domain: '',
  address: '',
  intro: '',
  remark: '',
  username: '',
  password: '',
  status: '0',
})

const tenantRules: FormRules = {
  companyName: [
    { required: true, message: '请填写企业名称', trigger: 'blur' },
    { max: 100, message: '最多 100 个字符', trigger: 'blur' },
  ],
  tenantId: [
    {
      validator: (_r, value, cb) => {
        if (tenantDialogMode.value === 'edit') return cb()
        if (!value) return cb(new Error('请填写租户编号'))
        if (!/^\d{6}$/.test(String(value))) return cb(new Error('租户编号须为 6 位数字'))
        cb()
      },
      trigger: 'blur',
    },
  ],
  contactUserName: [{ required: true, message: '请填写联系人', trigger: 'blur' }],
  contactPhone: [{ pattern: /^[0-9+\-\s]{0,20}$/, message: '联系电话格式不正确', trigger: 'blur' }],
  packageId: [{ required: true, message: '请选择租户套餐', trigger: 'change' }],
  username: [
    {
      validator: (_r, value, cb) => {
        if (tenantDialogMode.value === 'edit') return cb()
        if (!value || !String(value).trim()) return cb(new Error('请填写租户管理员账号'))
        cb()
      },
      trigger: 'blur',
    },
  ],
  password: [
    {
      validator: (_r, value, cb) => {
        if (tenantDialogMode.value === 'edit') return cb()
        if (!value || String(value).length < 5) return cb(new Error('管理员密码至少 5 位'))
        cb()
      },
      trigger: 'blur',
    },
  ],
}

function isDefaultTenant(row: any): boolean {
  return row.tenantId === '000000'
}

function resetTenantForm(): void {
  Object.assign(tenantForm, {
    id: undefined,
    tenantId: '',
    companyName: '',
    contactUserName: '',
    contactPhone: '',
    packageId: undefined,
    accountCount: -1,
    expireTime: '',
    domain: '',
    address: '',
    intro: '',
    remark: '',
    username: '',
    password: '',
    status: '0',
  })
}

function openTenantCreate(): void {
  tenantDialogMode.value = 'create'
  resetTenantForm()
  void loadPackageSelect()
  tenantDialogVisible.value = true
  tenantFormRef.value?.clearValidate()
}

async function openTenantEdit(row: any): Promise<void> {
  tenantDialogMode.value = 'edit'
  resetTenantForm()
  let detail: TenantRow = row
  try {
    detail = (await getTenant(row.id)) || row
  } catch {
    detail = row
  }
  Object.assign(tenantForm, {
    id: detail.id,
    tenantId: detail.tenantId,
    companyName: detail.companyName || '',
    contactUserName: detail.contactUserName || '',
    contactPhone: detail.contactPhone || '',
    packageId: detail.packageId,
    accountCount: detail.accountCount ?? -1,
    expireTime: detail.expireTime || '',
    domain: detail.domain || '',
    address: detail.address || '',
    intro: detail.intro || '',
    remark: detail.remark || '',
    username: '',
    password: '',
    status: detail.status ?? '0',
  })
  void loadPackageSelect()
  tenantDialogVisible.value = true
  tenantFormRef.value?.clearValidate()
}

async function onTenantSubmit(): Promise<void> {
  if (tenantSaving.value) return
  const valid = await tenantFormRef.value?.validate().catch(() => false)
  if (!valid) return
  tenantSaving.value = true
  try {
    const payload: TenantForm = {
      id: tenantForm.id,
      tenantId: tenantForm.tenantId?.trim(),
      companyName: (tenantForm.companyName || '').trim(),
      contactUserName: tenantForm.contactUserName?.trim(),
      contactPhone: tenantForm.contactPhone?.trim(),
      packageId: tenantForm.packageId,
      accountCount: tenantForm.accountCount === null || tenantForm.accountCount === undefined ? -1 : tenantForm.accountCount,
      expireTime: tenantForm.expireTime || undefined,
      domain: tenantForm.domain?.trim(),
      address: tenantForm.address?.trim(),
      intro: tenantForm.intro?.trim(),
      remark: tenantForm.remark?.trim(),
      status: tenantForm.status || '0',
    }
    if (tenantDialogMode.value === 'create') {
      payload.username = tenantForm.username.trim()
      payload.password = tenantForm.password
      await createTenant(payload)
    } else {
      await updateTenant(payload)
    }
    showToast(tenantDialogMode.value === 'create' ? '租户已新增' : '租户已保存', 'success')
    tenantDialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    tenantSaving.value = false
  }
}

async function onTenantToggleStatus(row: any, enabled: boolean): Promise<void> {
  if (isDefaultTenant(row)) {
    showToast('默认租户不允许停用', 'error')
    return
  }
  try {
    await changeTenantStatus(row.id, enabled ? '0' : '1')
    showToast(enabled ? '租户已启用' : '租户已停用', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onTenantRenew(row: any): Promise<void> {
  const base = row.expireTime ? new Date(row.expireTime.replace(/-/g, '/')) : new Date()
  const now = new Date()
  const from = base.getTime() > now.getTime() ? base : now
  const next = new Date(from.getTime())
  next.setFullYear(next.getFullYear() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  const nextText = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())} ${pad(next.getHours())}:${pad(next.getMinutes())}:${pad(next.getSeconds())}`
  const ok = await confirmAction(
    `确定为企业「${row.companyName}」续期 1 年？到期时间将更新为 ${nextText}。`,
    { title: '租户续期', confirmText: '确认续期' },
  )
  if (!ok) return
  try {
    const detail = await getTenant(row.id)
    const payload: TenantForm = {
      id: detail.id,
      tenantId: detail.tenantId,
      companyName: detail.companyName,
      contactUserName: detail.contactUserName,
      contactPhone: detail.contactPhone,
      packageId: detail.packageId,
      accountCount: detail.accountCount ?? -1,
      expireTime: nextText,
      domain: detail.domain,
      address: detail.address,
      intro: detail.intro,
      remark: detail.remark,
      status: detail.status ?? '0',
    }
    await updateTenant(payload)
    showToast('租户已续期 1 年', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

async function onTenantDelete(row: any): Promise<void> {
  if (isDefaultTenant(row)) {
    showToast('默认租户不允许删除', 'error')
    return
  }
  const ok = await confirmAction(`确定删除企业「${row.companyName}」？删除后该租户下数据不可恢复。`, {
    title: '删除租户',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteTenant([row.id])
    showToast('租户已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

/* ==================== 租户套餐 ==================== */
const pkgTable = useTable<TenantPackageRow>(getTenantPackageList)
const {
  query: pkgQuery, rows: pkgRows, total: pkgTotal, loading: pkgLoading, loadError: pkgError,
  load: pkgLoad, search: pkgSearch, reset: pkgReset, onPageChange: pkgPageChange, onSizeChange: pkgSizeChange,
} = pkgTable

const pkgDialogVisible = ref(false)
const pkgDialogMode = ref<'create' | 'edit'>('create')
const pkgSaving = ref(false)
const pkgFormRef = ref<FormInstance>()
const pkgTreeRef = ref<TreeInstance>()
const pkgTreeKey = ref(0)
const pkgMenus = ref<MenuRow[]>([])
const pkgTreeLoading = ref(false)
const pkgForm = reactive<TenantPackageForm>({
  packageId: undefined,
  packageName: '',
  menuIds: [],
  remark: '',
  menuCheckStrictly: false,
  status: '0',
})

const pkgRules: FormRules = {
  packageName: [
    { required: true, message: '请填写套餐名称', trigger: 'blur' },
    { max: 50, message: '最多 50 个字符', trigger: 'blur' },
  ],
}

function normalizeMenuIds(value: number[] | string | undefined): number[] {
  if (Array.isArray(value)) return value.map(Number).filter((x) => !Number.isNaN(x))
  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((s) => Number(s.trim())).filter((x) => !Number.isNaN(x))
  }
  return []
}

function flattenMenuIds(nodes: MenuRow[], out: number[] = []): number[] {
  for (const n of nodes || []) {
    out.push(n.menuId)
    if (n.children && n.children.length) flattenMenuIds(n.children, out)
  }
  return out
}

function pkgCheckedIds(): number[] {
  const tree = pkgTreeRef.value
  if (!tree) return pkgForm.menuIds || []
  const checked = (tree.getCheckedKeys(false) as Array<number | string>).map(Number)
  const half = pkgForm.menuCheckStrictly
    ? []
    : (tree.getHalfCheckedKeys() as Array<number | string>).map(Number)
  return Array.from(new Set([...checked, ...half]))
}

function pkgCountText(row: any): string {
  const ids = normalizeMenuIds(row.menuIds)
  return ids.length ? `${ids.length} 项` : '—'
}

async function loadPkgMenus(checked: number[]): Promise<void> {
  pkgTreeLoading.value = true
  try {
    pkgMenus.value = (await getMenuList()) || []
  } catch {
    pkgMenus.value = []
  } finally {
    pkgTreeLoading.value = false
  }
  pkgTreeKey.value += 1
  await nextTick()
  const tree = pkgTreeRef.value
  if (tree) {
    tree.setCheckedKeys([], false)
    for (const id of checked) tree.setChecked(id, true, true)
  }
}

function resetPkgForm(): void {
  Object.assign(pkgForm, {
    packageId: undefined,
    packageName: '',
    menuIds: [],
    remark: '',
    menuCheckStrictly: false,
    status: '0',
  })
}

function openPkgCreate(): void {
  pkgDialogMode.value = 'create'
  resetPkgForm()
  pkgDialogVisible.value = true
  pkgFormRef.value?.clearValidate()
  void loadPkgMenus([])
}

async function openPkgEdit(row: any): Promise<void> {
  pkgDialogMode.value = 'edit'
  resetPkgForm()
  let detail: TenantPackageRow = row
  try {
    detail = (await getTenantPackage(row.packageId)) || row
  } catch {
    detail = row
  }
  Object.assign(pkgForm, {
    packageId: detail.packageId,
    packageName: detail.packageName || '',
    menuIds: normalizeMenuIds(detail.menuIds),
    remark: detail.remark || '',
    menuCheckStrictly: Boolean(detail.menuCheckStrictly),
    status: detail.status ?? '0',
  })
  pkgDialogVisible.value = true
  pkgFormRef.value?.clearValidate()
  void loadPkgMenus(pkgForm.menuIds || [])
}

function checkAllPkgMenus(): void {
  pkgTreeRef.value?.setCheckedKeys(flattenMenuIds(pkgMenus.value))
}
function clearPkgMenus(): void {
  pkgTreeRef.value?.setCheckedKeys([])
}

async function onPkgSubmit(): Promise<void> {
  if (pkgSaving.value) return
  const valid = await pkgFormRef.value?.validate().catch(() => false)
  if (!valid) return
  const menuIds = pkgCheckedIds()
  if (!menuIds.length) {
    showToast('请至少为套餐勾选一个菜单', 'error')
    return
  }
  pkgSaving.value = true
  try {
    const payload: TenantPackageForm = {
      packageId: pkgForm.packageId,
      packageName: pkgForm.packageName.trim(),
      menuIds,
      remark: pkgForm.remark?.trim(),
      menuCheckStrictly: Boolean(pkgForm.menuCheckStrictly),
      status: pkgForm.status || '0',
    }
    if (pkgDialogMode.value === 'create') await createTenantPackage(payload)
    else await updateTenantPackage(payload)
    showToast(pkgDialogMode.value === 'create' ? '套餐已新增' : '套餐已保存', 'success')
    pkgDialogVisible.value = false
    await pkgLoad()
  } catch {
    /* 请求层提示 */
  } finally {
    pkgSaving.value = false
  }
}

async function onPkgToggleStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changeTenantPackageStatus(row.packageId, enabled ? '0' : '1')
    showToast(enabled ? '套餐已启用' : '套餐已停用', 'success')
    await pkgLoad()
  } catch {
    /* 保持原状态 */
  }
}

async function onPkgDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除套餐「${row.packageName}」？已被租户使用的套餐不可删除。`, {
    title: '删除套餐',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteTenantPackage([row.packageId])
    showToast('套餐已删除', 'success')
    await pkgLoad()
  } catch {
    /* 请求层提示 */
  }
}

void loadPackageSelect()
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">企业管理</h1>
        <p class="page-head-sub">维护企业租户与租户套餐；默认租户不可删除，在用套餐不可删除，续期通过修改到期时间实现</p>
      </div>
    </header>

    <div class="panel">
      <div class="panel-title">企业租户</div>
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="企业名称">
          <el-input v-model="query.companyName" placeholder="企业名称" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="租户编号">
          <el-input v-model="query.tenantId" placeholder="6 位租户编号" clearable @keyup.enter="search" />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="reset">清空筛选</el-button>
          <el-button type="primary" plain :disabled="!hasPerm('system:tenant:add')" @click="openTenantCreate">新增租户</el-button>
        </div>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        租户列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="企业名称" min-width="190">
            <template #default="{ row }">
              <span class="cell-title">{{ row.companyName }}</span>
              <span v-if="isDefaultTenant(row)" class="pill pill-brand" style="margin-left: 6px">默认</span>
            </template>
          </el-table-column>
          <el-table-column label="租户编号" width="110" align="center">
            <template #default="{ row }"><span class="mono">{{ row.tenantId }}</span></template>
          </el-table-column>
          <el-table-column label="联系人" min-width="130">
            <template #default="{ row }">
              <div>{{ row.contactUserName || '—' }}</div>
              <div class="cell-sub">{{ row.contactPhone || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="套餐" min-width="110">
            <template #default="{ row }">{{ row.packageName || '—' }}</template>
          </el-table-column>
          <el-table-column label="账号数" width="90" align="center">
            <template #default="{ row }">
              {{ row.accountCount === -1 || row.accountCount === null || row.accountCount === undefined ? '不限' : row.accountCount }}
            </template>
          </el-table-column>
          <el-table-column label="到期时间" width="120" align="center">
            <template #default="{ row }">{{ row.expireTime ? fmtDate(row.expireTime) : '永久' }}</template>
          </el-table-column>
          <el-table-column label="域名" min-width="140">
            <template #default="{ row }"><span class="mono">{{ row.domain || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:tenant:edit') || isDefaultTenant(row)"
                :aria-label="`切换租户 ${row.companyName} 状态`"
                @change="(v) => onTenantToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:tenant:edit')" @click="openTenantEdit(row)">编辑</el-button>
              <el-button link type="primary" :disabled="!hasPerm('system:tenant:edit') || isDefaultTenant(row)" @click="onTenantRenew(row)">续期</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:tenant:remove') || isDefaultTenant(row)" @click="onTenantDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无租户数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 家企业</span>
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

    <div class="panel">
      <div class="panel-title">租户套餐</div>
      <el-form class="filter-bar" inline @submit.prevent="pkgSearch">
        <el-form-item label="套餐名称">
          <el-input v-model="pkgQuery.packageName" placeholder="套餐名称" clearable @keyup.enter="pkgSearch" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="pkgQuery.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="正常" value="0" />
            <el-option label="停用" value="1" />
          </el-select>
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="pkgLoading" @click="pkgSearch">查询</el-button>
          <el-button @click="pkgReset">清空筛选</el-button>
          <el-button type="primary" plain :disabled="!hasPerm('system:tenant:add')" @click="openPkgCreate">新增套餐</el-button>
        </div>
      </el-form>

      <div v-if="pkgError" class="notice-tip">
        套餐列表加载失败：{{ pkgError }}
        <el-button link type="primary" @click="pkgLoad">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="pkgLoading" :data="pkgRows" class="admin-table" border stripe>
          <el-table-column label="套餐名称" min-width="160">
            <template #default="{ row }"><span class="cell-title">{{ row.packageName }}</span></template>
          </el-table-column>
          <el-table-column label="包含菜单" width="100" align="center">
            <template #default="{ row }">{{ pkgCountText(row) }}</template>
          </el-table-column>
          <el-table-column label="备注" min-width="200">
            <template #default="{ row }">{{ row.remark || '—' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:tenant:edit')"
                :aria-label="`切换套餐 ${row.packageName} 状态`"
                @change="(v) => onPkgToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:tenant:edit')" @click="openPkgEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:tenant:remove')" @click="onPkgDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无套餐数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="pkgReset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ pkgTotal }} 个套餐</span>
        <el-pagination
          :current-page="Number(pkgQuery.pageNum)"
          :page-size="Number(pkgQuery.pageSize)"
          :page-sizes="[10, 20, 50]"
          :total="pkgTotal"
          layout="sizes, prev, pager, next"
          background
          @current-change="pkgPageChange"
          @size-change="pkgSizeChange"
        />
      </div>
    </div>

    <!-- 租户弹窗 -->
    <el-dialog v-model="tenantDialogVisible" :title="tenantDialogMode === 'create' ? '新增租户' : '编辑租户'" width="720px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="tenantFormRef" :model="tenantForm" :rules="tenantRules" label-width="104px" label-position="left" @submit.prevent="onTenantSubmit">
        <div class="two-col">
          <el-form-item label="企业名称" prop="companyName">
            <el-input v-model="tenantForm.companyName" placeholder="企业名称" maxlength="100" />
          </el-form-item>
          <el-form-item label="租户编号" prop="tenantId">
            <el-input v-model="tenantForm.tenantId" placeholder="6 位数字，如 123456" maxlength="6" :disabled="tenantDialogMode === 'edit'" />
          </el-form-item>
          <el-form-item label="联系人" prop="contactUserName">
            <el-input v-model="tenantForm.contactUserName" placeholder="联系人姓名" maxlength="30" />
          </el-form-item>
          <el-form-item label="联系电话" prop="contactPhone">
            <el-input v-model="tenantForm.contactPhone" placeholder="联系电话" maxlength="20" />
          </el-form-item>
          <el-form-item label="租户套餐" prop="packageId">
            <el-select v-model="tenantForm.packageId" placeholder="选择套餐" style="width: 100%">
              <el-option v-for="p in packageSelect" :key="p.packageId" :label="p.packageName" :value="p.packageId" />
            </el-select>
          </el-form-item>
          <el-form-item label="账号数量">
            <el-input-number v-model="tenantForm.accountCount" :min="-1" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="到期时间">
            <el-date-picker
              v-model="tenantForm.expireTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="留空表示永久"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="绑定域名">
            <el-input v-model="tenantForm.domain" placeholder="如 demo.example.com（可选）" maxlength="100" />
          </el-form-item>
        </div>
        <el-form-item v-if="tenantDialogMode === 'create'" label="管理员账号" prop="username">
          <el-input v-model="tenantForm.username" placeholder="租户管理员登录账号" maxlength="30" />
        </el-form-item>
        <el-form-item v-if="tenantDialogMode === 'create'" label="管理员密码" prop="password">
          <el-input v-model="tenantForm.password" type="password" show-password placeholder="租户管理员初始密码（至少 5 位）" maxlength="30" />
        </el-form-item>
        <el-form-item label="企业地址">
          <el-input v-model="tenantForm.address" placeholder="企业地址（可选）" maxlength="200" />
        </el-form-item>
        <el-form-item label="企业简介">
          <el-input v-model="tenantForm.intro" type="textarea" :rows="2" maxlength="300" placeholder="企业简介（可选）" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="tenantForm.remark" type="textarea" :rows="2" maxlength="200" placeholder="备注（可选）" />
        </el-form-item>
        <el-form-item label="租户状态">
          <el-radio-group v-model="tenantForm.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <div class="form-tip">账号数量填 -1 表示不限；到期时间留空表示永久有效。</div>
      </el-form>
      <template #footer>
        <el-button @click="tenantDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="tenantSaving" @click="onTenantSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 套餐弹窗 -->
    <el-dialog v-model="pkgDialogVisible" :title="pkgDialogMode === 'create' ? '新增套餐' : '编辑套餐'" width="680px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="pkgFormRef" :model="pkgForm" :rules="pkgRules" label-width="96px" label-position="left" @submit.prevent="onPkgSubmit">
        <div class="two-col">
          <el-form-item label="套餐名称" prop="packageName">
            <el-input v-model="pkgForm.packageName" placeholder="套餐名称" maxlength="50" />
          </el-form-item>
          <el-form-item label="套餐状态">
            <el-radio-group v-model="pkgForm.status">
              <el-radio value="0">正常</el-radio>
              <el-radio value="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <el-form-item label="备注">
          <el-input v-model="pkgForm.remark" type="textarea" :rows="2" maxlength="200" placeholder="套餐说明（可选）" />
        </el-form-item>
        <el-form-item label="菜单权限">
          <div style="width: 100%">
            <div class="field-row" style="margin-bottom: 8px">
              <el-button size="small" @click="checkAllPkgMenus">全选</el-button>
              <el-button size="small" @click="clearPkgMenus">清空</el-button>
              <span class="muted-text">已选菜单将作为该套餐可访问的功能范围</span>
            </div>
            <div v-loading="pkgTreeLoading" style="max-height: 260px; overflow: auto; border: 1px solid var(--adm-border, #e4e7ed); border-radius: 8px; padding: 8px">
              <el-tree
                ref="pkgTreeRef"
                :key="pkgTreeKey"
                :data="pkgMenus"
                node-key="menuId"
                :props="{ label: 'menuName', children: 'children' }"
                show-checkbox
                default-expand-all
              />
              <div v-if="!pkgMenus.length && !pkgTreeLoading" class="muted-text" style="padding: 8px">暂无菜单数据</div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pkgDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="pkgSaving" @click="onPkgSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
