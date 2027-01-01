<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  adjustCredit,
  changePortalUserStatus,
  exportCreditReconcile,
  exportCreditRecords,
  exportPortalUsers,
  getCreditAccountList,
  getCreditReconcile,
  getCreditRecordList,
  getPortalUser,
  getPortalUserList,
} from '../api/portal'
import {
  changeSysUserStatus,
  createSysUser,
  deleteSysUser,
  getConfigValue,
  getRoleOptions,
  getSysUser,
  getSysUserAuthRole,
  getSysUserDeptTree,
  getSysUserList,
  resetSysUserPwd,
  updateSysUser,
  updateSysUserAuthRole,
  type DeptTreeNode,
} from '../api/system'
import type {
  CreditAccountRow,
  CreditLedgerRow,
  PortalUserDetail,
  PortalUserRow,
  ReconcileResult,
  RoleRow,
  SysUserVo,
} from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm, authState } from '../stores/auth'
import { changeTypeText, fmtDateTime, fmtNumber, fmtPoints } from '../utils/format'

const activeTab = ref<'portal' | 'admin'>('portal')

/* ============================================================
 * Tab A：门户用户（/portal/admin/user/portal/**）
 * ============================================================ */
const portalTable = useTable<PortalUserRow>(getPortalUserList, { immediate: false })
const {
  query: pQuery,
  rows: pRows,
  total: pTotal,
  loading: pLoading,
  loadError: pError,
  load: pLoad,
  search: pSearch,
  reset: pReset,
  onPageChange: pPageChange,
  onSizeChange: pSizeChange,
} = portalTable

/* ---------- 门户用户详情 ---------- */
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const detail = ref<PortalUserDetail | null>(null)
const detailUserId = ref<number | null>(null)

async function loadDetail(userId: number): Promise<void> {
  detailLoading.value = true
  detailError.value = ''
  try {
    detail.value = await getPortalUser(userId)
  } catch (e) {
    detailError.value = (e as Error)?.message || '加载失败'
  } finally {
    detailLoading.value = false
  }
}
function openDetail(row: any): void {
  detail.value = null
  detailUserId.value = row.userId
  detailVisible.value = true
  void loadDetail(row.userId)
}

async function onTogglePortalStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changePortalUserStatus(row.userId, enabled ? '0' : '1')
    showToast(enabled ? '门户用户已启用' : '门户用户已停用', 'success')
    await pLoad()
  } catch {
    /* 保持原状态 */
  }
}

async function onExportPortalUsers(): Promise<void> {
  try {
    const { pageNum: _p, pageSize: _s, ...filters } = pQuery
    await exportPortalUsers(filters)
  } catch {
    /* 请求层提示 */
  }
}

/* ---------- 积分调账 ---------- */
const adjustVisible = ref(false)
const adjustSaving = ref(false)
const adjustRef = ref<FormInstance>()
const adjustTarget = reactive({ userId: 0, email: '', nickname: '', points: 0 })
const adjustForm = reactive({ points: 0, reason: '' })
const adjustRules: FormRules = {
  points: [
    {
      validator: (_r, value: unknown, callback) => {
        const n = Number(value)
        if (!Number.isFinite(n) || !Number.isInteger(n) || n === 0) return callback(new Error('请输入非 0 整数（正数增加、负数扣减）'))
        if (n < -100000 || n > 100000) return callback(new Error('单次调整范围 -100000 ~ 100000'))
        callback()
      },
      trigger: 'blur',
    },
  ],
  reason: [
    { required: true, message: '调整原因必填', trigger: 'blur' },
    { min: 2, max: 100, message: '调整原因 2–100 字', trigger: 'blur' },
  ],
}

function openAdjust(row: any): void {
  adjustTarget.userId = row.userId
  adjustTarget.email = row.email || ''
  adjustTarget.nickname = row.nickname || ''
  adjustTarget.points = row.points ?? 0
  adjustForm.points = 0
  adjustForm.reason = ''
  adjustVisible.value = true
  adjustRef.value?.clearValidate()
}

async function onAdjustSubmit(): Promise<void> {
  if (adjustSaving.value) return
  const valid = await adjustRef.value?.validate().catch(() => false)
  if (!valid) return
  adjustSaving.value = true
  try {
    const res = await adjustCredit({ userId: adjustTarget.userId, points: Number(adjustForm.points), reason: adjustForm.reason.trim() })
    showToast(`调账成功，调整后余额 ${res?.points ?? '—'} 积分`, 'success')
    adjustVisible.value = false
    await pLoad()
    if (detailVisible.value && detailUserId.value === adjustTarget.userId) await loadDetail(adjustTarget.userId)
  } catch {
    /* 请求层展示后端守卫原因（如 调账后余额不能为负）；弹窗保持打开 */
  } finally {
    adjustSaving.value = false
  }
}

/* ---------- 积分账户与对账 ---------- */
const accountVisible = ref(false)
const accountLoading = ref(false)
const accountError = ref('')
const accountRows = ref<CreditAccountRow[]>([])
const accountTotal = ref(0)
const accountQuery = reactive({ email: '', nickname: '', pageNum: 1, pageSize: 10 })
const reconcileLoading = ref(false)
const reconcileResult = ref<ReconcileResult | null>(null)
const reconcileError = ref('')
const exportingReconcile = ref(false)

async function loadAccounts(): Promise<void> {
  accountLoading.value = true
  accountError.value = ''
  try {
    const res = await getCreditAccountList({ ...accountQuery, email: accountQuery.email || undefined, nickname: accountQuery.nickname || undefined })
    accountRows.value = res.rows || []
    accountTotal.value = res.total || 0
  } catch (e) {
    accountError.value = (e as Error)?.message || '加载失败'
  } finally {
    accountLoading.value = false
  }
}
function openAccounts(row?: any): void {
  accountQuery.email = row?.email || ''
  accountQuery.nickname = row?.nickname || ''
  accountQuery.pageNum = 1
  reconcileResult.value = null
  reconcileError.value = ''
  accountVisible.value = true
  void loadAccounts()
}
function onAccountPage(page: number): void {
  accountQuery.pageNum = page
  void loadAccounts()
}
function onAccountSearch(): void {
  accountQuery.pageNum = 1
  void loadAccounts()
}

async function onReconcile(): Promise<void> {
  if (reconcileLoading.value) return
  reconcileLoading.value = true
  reconcileError.value = ''
  try {
    reconcileResult.value = await getCreditReconcile()
  } catch (e) {
    reconcileError.value = (e as Error)?.message || '对账失败'
  } finally {
    reconcileLoading.value = false
  }
}

async function onExportReconcile(): Promise<void> {
  if (exportingReconcile.value) return
  exportingReconcile.value = true
  try {
    await exportCreditReconcile()
  } catch {
    /* 请求层提示（如 无异常数据） */
  } finally {
    exportingReconcile.value = false
  }
}

/* ---------- 积分流水 ---------- */
const recordVisible = ref(false)
const recordLoading = ref(false)
const recordError = ref('')
const recordRows = ref<CreditLedgerRow[]>([])
const recordTotal = ref(0)
const recordTarget = reactive({ userId: 0, email: '', nickname: '' })
const recordQuery = reactive({ changeType: '', range: [] as string[], pageNum: 1, pageSize: 10 })
const CHANGE_TYPES = [
  { value: 'register_gift', label: '注册赠送' },
  { value: 'daily_gift', label: '每日登录赠送' },
  { value: 'consume', label: '调用消耗' },
  { value: 'refund', label: '调用失败退回' },
  { value: 'admin_adjust', label: '人工调整' },
]

function recordFilters(): Record<string, unknown> {
  return {
    changeType: recordQuery.changeType || undefined,
    beginTime: recordQuery.range?.[0] || undefined,
    endTime: recordQuery.range?.[1] || undefined,
  }
}

async function loadRecords(): Promise<void> {
  recordLoading.value = true
  recordError.value = ''
  try {
    const res = await getCreditRecordList({
      userId: recordTarget.userId,
      ...recordFilters(),
      pageNum: recordQuery.pageNum,
      pageSize: recordQuery.pageSize,
    })
    recordRows.value = res.rows || []
    recordTotal.value = res.total || 0
  } catch (e) {
    recordError.value = (e as Error)?.message || '加载失败'
  } finally {
    recordLoading.value = false
  }
}
function openRecords(row: any): void {
  recordTarget.userId = row.userId
  recordTarget.email = row.email || ''
  recordTarget.nickname = row.nickname || ''
  recordQuery.changeType = ''
  recordQuery.range = []
  recordQuery.pageNum = 1
  recordVisible.value = true
  void loadRecords()
}
function onRecordSearch(): void {
  recordQuery.pageNum = 1
  void loadRecords()
}
function onRecordPage(page: number): void {
  recordQuery.pageNum = page
  void loadRecords()
}
async function onExportRecords(): Promise<void> {
  try {
    await exportCreditRecords({ userId: recordTarget.userId, ...recordFilters() })
  } catch {
    /* 请求层提示 */
  }
}

/* ============================================================
 * Tab B：后台账号（基线 /system/user，userType=sys_user）
 * ============================================================ */
const adminTable = useTable<SysUserVo>(getSysUserList, { immediate: false })
const {
  query: aQuery,
  rows: aRows,
  total: aTotal,
  loading: aLoading,
  loadError: aError,
  load: aLoad,
  search: aSearch,
  reset: aReset,
  onPageChange: aPageChange,
  onSizeChange: aSizeChange,
} = adminTable

const adminLoaded = ref(false)
const roleOptions = ref<RoleRow[]>([])
const deptTree = ref<DeptTreeNode[]>([])

interface TreeOption {
  value: number
  label: string
  children?: TreeOption[]
}
function toTreeOptions(nodes: DeptTreeNode[]): TreeOption[] {
  return (nodes || []).map((n) => ({
    value: n.id,
    label: n.label,
    children: n.children && n.children.length ? toTreeOptions(n.children) : undefined,
  }))
}
const deptTreeOptions = computed<TreeOption[]>(() => toTreeOptions(deptTree.value))

watch(activeTab, async (tab) => {
  if (tab === 'portal' && !portalTable.loaded.value && !pLoading.value) void pLoad()
  if (tab === 'admin') {
    if (!adminLoaded.value) {
      adminLoaded.value = true
      try {
        const [roles, tree] = await Promise.all([getRoleOptions(), getSysUserDeptTree()])
        roleOptions.value = roles || []
        deptTree.value = tree || []
      } catch {
        /* 请求层提示 */
      }
    }
    if (!adminTable.loaded.value && !aLoading.value) void aLoad()
  }
})

const adminDialogVisible = ref(false)
const adminDialogMode = ref<'create' | 'edit'>('create')
const adminSaving = ref(false)
const adminLoadingDetail = ref(false)
const adminFormRef = ref<FormInstance>()
const initPassword = ref('')

interface AdminFormState {
  userId?: number
  userName: string
  nickName: string
  deptId: number | null
  phonenumber: string
  email: string
  sex: string
  status: string
  roleIds: number[]
  remark: string
}

const adminForm = reactive<AdminFormState>({
  userId: undefined,
  userName: '',
  nickName: '',
  deptId: null,
  phonenumber: '',
  email: '',
  sex: '2',
  status: '0',
  roleIds: [],
  remark: '',
})

const adminRules: FormRules = {
  userName: [
    { required: true, message: '请填写登录账号', trigger: 'blur' },
    { min: 2, max: 30, message: '账号 2–30 位', trigger: 'blur' },
  ],
  nickName: [{ required: true, message: '请填写用户昵称', trigger: 'blur' }],
  deptId: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  phonenumber: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入 11 位手机号', trigger: 'blur' },
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

async function openAdminCreate(): Promise<void> {
  adminDialogMode.value = 'create'
  Object.assign(adminForm, {
    userId: undefined,
    userName: '',
    nickName: '',
    deptId: deptTree.value[0]?.id ?? null,
    phonenumber: '',
    email: '',
    sex: '2',
    status: '0',
    roleIds: [],
    remark: '',
  })
  adminDialogVisible.value = true
  adminFormRef.value?.clearValidate()
  // 只读初始密码：取参数 sys.user.initPassword
  initPassword.value = ''
  try {
    const val = await getConfigValue('sys.user.initPassword')
    initPassword.value = typeof val === 'string' ? val : ''
  } catch {
    initPassword.value = ''
  }
}

async function openAdminEdit(row: any): Promise<void> {
  adminDialogMode.value = 'edit'
  adminDialogVisible.value = true
  adminLoadingDetail.value = true
  try {
    const detail = await getSysUser(row.userId)
    const roleIds = Array.isArray(detail.roleIds)
      ? detail.roleIds
      : Array.isArray(detail.roles)
        ? detail.roles.map((r) => r.roleId)
        : row.roleIds || []
    Object.assign(adminForm, {
      userId: detail.userId,
      userName: detail.userName || '',
      nickName: detail.nickName || '',
      deptId: detail.deptId ?? null,
      phonenumber: detail.phonenumber || '',
      email: detail.email || '',
      sex: detail.sex || '2',
      status: detail.status || '0',
      roleIds: [...roleIds],
      remark: detail.remark || '',
    })
    adminFormRef.value?.clearValidate()
  } catch {
    adminDialogVisible.value = false
  } finally {
    adminLoadingDetail.value = false
  }
}

async function onAdminSubmit(): Promise<void> {
  if (adminSaving.value) return
  const valid = await adminFormRef.value?.validate().catch(() => false)
  if (!valid) return
  adminSaving.value = true
  try {
    if (adminDialogMode.value === 'create') {
      await createSysUser({
        userName: adminForm.userName.trim(),
        nickName: adminForm.nickName.trim(),
        deptId: adminForm.deptId,
        phonenumber: adminForm.phonenumber || undefined,
        email: adminForm.email || undefined,
        sex: adminForm.sex,
        status: adminForm.status,
        roleIds: adminForm.roleIds,
        remark: adminForm.remark || undefined,
        password: initPassword.value || undefined,
      })
      showToast('后台账号已新增', 'success')
    } else {
      await updateSysUser({
        userId: adminForm.userId,
        nickName: adminForm.nickName.trim(),
        deptId: adminForm.deptId,
        phonenumber: adminForm.phonenumber || undefined,
        email: adminForm.email || undefined,
        sex: adminForm.sex,
        status: adminForm.status,
        roleIds: adminForm.roleIds,
        remark: adminForm.remark || undefined,
      })
      showToast('后台账号已保存', 'success')
    }
    adminDialogVisible.value = false
    await aLoad()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    adminSaving.value = false
  }
}

async function onToggleAdminStatus(row: any, enabled: boolean): Promise<void> {
  if (row.userId === authState.user?.userId && !enabled) {
    showToast('不能停用当前登录账号', 'error')
    return
  }
  try {
    await changeSysUserStatus(row.userId, enabled ? '0' : '1')
    showToast(enabled ? '账号已启用' : '账号已停用', 'success')
    await aLoad()
  } catch {
    /* 保持原状态 */
  }
}

/* ---------- 重置密码 ---------- */
const pwdVisible = ref(false)
const pwdSaving = ref(false)
const pwdRef = ref<FormInstance>()
const pwdTarget = reactive({ userId: 0, nickName: '', userName: '' })
const pwdForm = reactive({ password: '' })
const pwdRules: FormRules = {
  password: [
    { required: true, message: '请填写新密码', trigger: 'blur' },
    { min: 5, max: 30, message: '密码 5–30 位', trigger: 'blur' },
  ],
}
function openResetPwd(row: any): void {
  pwdTarget.userId = row.userId
  pwdTarget.nickName = row.nickName || ''
  pwdTarget.userName = row.userName || ''
  pwdForm.password = ''
  pwdVisible.value = true
  pwdRef.value?.clearValidate()
}
async function onResetPwdSubmit(): Promise<void> {
  if (pwdSaving.value) return
  const valid = await pwdRef.value?.validate().catch(() => false)
  if (!valid) return
  pwdSaving.value = true
  try {
    await resetSysUserPwd(pwdTarget.userId, pwdForm.password)
    showToast('密码已重置', 'success')
    pwdVisible.value = false
  } catch {
    /* 请求层提示；弹窗保留 */
  } finally {
    pwdSaving.value = false
  }
}

/* ---------- 分配角色 ---------- */
const roleVisible = ref(false)
const roleLoading = ref(false)
const roleSaving = ref(false)
const roleTarget = reactive({ userId: 0, nickName: '', userName: '' })
const authRoleList = ref<Array<RoleRow & { flag?: boolean }>>([])
const authRoleIds = ref<number[]>([])

async function openAuthRole(row: any): Promise<void> {
  roleTarget.userId = row.userId
  roleTarget.nickName = row.nickName || ''
  roleTarget.userName = row.userName || ''
  authRoleList.value = []
  authRoleIds.value = []
  roleVisible.value = true
  roleLoading.value = true
  try {
    const res = await getSysUserAuthRole(row.userId)
    authRoleList.value = res.roles || []
    authRoleIds.value = (res.roles || []).filter((r) => r.flag).map((r) => r.roleId)
  } catch {
    roleVisible.value = false
  } finally {
    roleLoading.value = false
  }
}
async function onAuthRoleSubmit(): Promise<void> {
  if (roleSaving.value) return
  roleSaving.value = true
  try {
    await updateSysUserAuthRole(roleTarget.userId, authRoleIds.value)
    showToast('角色分配已保存', 'success')
    roleVisible.value = false
    await aLoad()
  } catch {
    /* 请求层提示；弹窗保留 */
  } finally {
    roleSaving.value = false
  }
}

async function onDeleteAdmin(row: any): Promise<void> {
  if (row.userId === authState.user?.userId) {
    showToast('不能删除当前登录账号', 'error')
    return
  }
  const ok = await confirmAction(`确定删除后台账号「${row.nickName}（${row.userName}）」？删除后该账号将无法登录管理后台。`, {
    title: '删除后台账号',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteSysUser([row.userId])
    showToast('后台账号已删除', 'success')
    await aLoad()
  } catch {
    /* 请求层提示 */
  }
}

// 默认进入门户用户 Tab
if (hasPerm('portal:user:list')) void pLoad()
else {
  activeTab.value = 'admin'
  adminLoaded.value = true
  void Promise.all([getRoleOptions(), getSysUserDeptTree()])
    .then(([roles, tree]) => {
      roleOptions.value = roles || []
      deptTree.value = tree || []
    })
    .catch(() => undefined)
    .finally(() => void aLoad())
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">用户管理</h1>
        <p class="page-head-sub">门户用户（积分、免费额度、状态）与后台账号（部门、角色、重置密码）分 Tab 管理</p>
      </div>
    </header>

    <div class="panel">
      <el-tabs v-model="activeTab">
        <!-- ================= 门户用户 ================= -->
        <el-tab-pane label="门户用户" name="portal">
          <el-form class="filter-bar" inline @submit.prevent="pSearch">
            <el-form-item label="邮箱">
              <el-input v-model="pQuery.email" placeholder="邮箱关键词" clearable @keyup.enter="pSearch" />
            </el-form-item>
            <el-form-item label="昵称">
              <el-input v-model="pQuery.nickname" placeholder="昵称关键词" clearable @keyup.enter="pSearch" />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="pQuery.status" placeholder="全部" clearable>
                <el-option label="正常" value="0" />
                <el-option label="停用" value="1" />
              </el-select>
            </el-form-item>
            <div class="filter-actions">
              <el-button type="primary" :loading="pLoading" @click="pSearch">查询</el-button>
              <el-button @click="pReset">清空筛选</el-button>
              <el-button :disabled="!hasPerm('portal:user:export')" @click="onExportPortalUsers">导出</el-button>
            </div>
          </el-form>

          <div v-if="pError" class="notice-tip">
            列表加载失败：{{ pError }}
            <el-button link type="primary" @click="pLoad">重试</el-button>
          </div>

          <div class="table-wrap">
            <el-table v-loading="pLoading" :data="pRows" class="admin-table" border stripe>
              <el-table-column label="用户" min-width="200" fixed="left">
                <template #default="{ row }">
                  <div class="cell-title">{{ row.email || '—' }}</div>
                  <div class="cell-sub">{{ row.nickname || '未设置昵称' }}</div>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="130" align="center">
                <template #default="{ row }">
                  <el-switch
                    :model-value="row.status === '0'"
                    :disabled="!hasPerm('portal:user:edit')"
                    :aria-label="`切换门户用户 ${row.email} 状态`"
                    @change="(v) => onTogglePortalStatus(row, Boolean(v))"
                  />
                  <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small" style="margin-left: 8px">{{ row.status === '0' ? '正常' : '停用' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="积分" width="90" align="right">
                <template #default="{ row }"><b>{{ fmtNumber(row.points ?? 0) }}</b></template>
              </el-table-column>
              <el-table-column label="获得 / 消耗" width="130" align="right">
                <template #default="{ row }">
                  <div>+{{ fmtNumber(row.totalEarned ?? 0) }}</div>
                  <div class="cell-sub">-{{ fmtNumber(row.totalUsed ?? 0) }}</div>
                </template>
              </el-table-column>
              <el-table-column label="免费额度" min-width="170">
                <template #default="{ row }">
                  <div>每日剩余 {{ row.freeQuotaSummary?.dailyRemaining ?? 0 }} · 总量剩余 {{ row.freeQuotaSummary?.totalRemaining ?? 0 }}</div>
                  <div class="cell-sub">不限次数工具 {{ row.freeQuotaSummary?.unlimitedCount ?? 0 }} 个</div>
                </template>
              </el-table-column>
              <el-table-column label="调用次数" width="90" align="right">
                <template #default="{ row }">{{ row.invocationCount ?? 0 }}</template>
              </el-table-column>
              <el-table-column label="注册时间" width="160">
                <template #default="{ row }">{{ fmtDateTime(row.registerTime) }}</template>
              </el-table-column>
              <el-table-column label="最后登录" width="190">
                <template #default="{ row }">
                  <div>{{ fmtDateTime(row.lastLoginTime) }}</div>
                  <div class="cell-sub mono">{{ row.lastLoginIp || '—' }}</div>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="270" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" :disabled="!hasPerm('portal:user:query')" @click="openDetail(row)">详情</el-button>
                  <el-button link type="primary" :disabled="!hasPerm('portal:credit:adjust')" @click="openAdjust(row)">积分调账</el-button>
                  <el-button link type="primary" :disabled="!hasPerm('portal:credit:list')" @click="openAccounts(row)">积分账户</el-button>
                  <el-button link type="primary" :disabled="!hasPerm('portal:credit:record:list')" @click="openRecords(row)">流水</el-button>
                </template>
              </el-table-column>
              <template #empty>
                <div class="state-block">
                  <b>暂无门户用户</b>
                  <span>可调整筛选条件后重试</span>
                  <el-button size="small" @click="pReset">清空筛选</el-button>
                </div>
              </template>
            </el-table>
          </div>

          <div class="table-foot">
            <span>共 {{ pTotal }} 位门户用户</span>
            <el-pagination
              :current-page="Number(pQuery.pageNum)"
              :page-size="Number(pQuery.pageSize)"
              :page-sizes="[10, 20, 50]"
              :total="pTotal"
              layout="sizes, prev, pager, next"
              background
              @current-change="pPageChange"
              @size-change="pSizeChange"
            />
          </div>
        </el-tab-pane>

        <!-- ================= 后台账号 ================= -->
        <el-tab-pane label="后台账号" name="admin">
          <el-form class="filter-bar" inline @submit.prevent="aSearch">
            <el-form-item label="登录账号">
              <el-input v-model="aQuery.userName" placeholder="账号关键词" clearable @keyup.enter="aSearch" />
            </el-form-item>
            <el-form-item label="用户昵称">
              <el-input v-model="aQuery.nickName" placeholder="昵称关键词" clearable @keyup.enter="aSearch" />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="aQuery.status" placeholder="全部" clearable>
                <el-option label="正常" value="0" />
                <el-option label="停用" value="1" />
              </el-select>
            </el-form-item>
            <div class="filter-actions">
              <el-button type="primary" :loading="aLoading" @click="aSearch">查询</el-button>
              <el-button @click="aReset">清空筛选</el-button>
              <el-button type="primary" plain :disabled="!hasPerm('system:user:add')" @click="openAdminCreate">新增后台账号</el-button>
            </div>
          </el-form>

          <div v-if="aError" class="notice-tip">
            列表加载失败：{{ aError }}
            <el-button link type="primary" @click="aLoad">重试</el-button>
          </div>

          <div class="table-wrap">
            <el-table v-loading="aLoading" :data="aRows" class="admin-table" border stripe>
              <el-table-column label="用户" min-width="170" fixed="left">
                <template #default="{ row }">
                  <div class="cell-title">{{ row.nickName || '—' }}</div>
                  <div class="cell-sub mono">{{ row.userName }}</div>
                </template>
              </el-table-column>
              <el-table-column label="部门" min-width="130">
                <template #default="{ row }">{{ row.deptName || '—' }}</template>
              </el-table-column>
              <el-table-column label="角色" min-width="160">
                <template #default="{ row }">
                  <template v-if="row.roles && row.roles.length">
                    <el-tag v-for="r in row.roles" :key="r.roleId" size="small" style="margin-right: 4px">{{ r.roleName }}</el-tag>
                  </template>
                  <span v-else class="muted-text">未分配</span>
                </template>
              </el-table-column>
              <el-table-column label="手机号" width="130">
                <template #default="{ row }">{{ row.phonenumber || '—' }}</template>
              </el-table-column>
              <el-table-column label="状态" width="130" align="center">
                <template #default="{ row }">
                  <el-switch
                    :model-value="row.status === '0'"
                    :disabled="!hasPerm('system:user:edit')"
                    :aria-label="`切换后台账号 ${row.userName} 状态`"
                    @change="(v) => onToggleAdminStatus(row, Boolean(v))"
                  />
                  <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small" style="margin-left: 8px">{{ row.status === '0' ? '正常' : '停用' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="最后登录" width="170">
                <template #default="{ row }">{{ fmtDateTime(row.loginDate) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="270" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" :disabled="!hasPerm('system:user:edit')" @click="openAdminEdit(row)">编辑</el-button>
                  <el-button link type="primary" :disabled="!hasPerm('system:user:resetPwd')" @click="openResetPwd(row)">重置密码</el-button>
                  <el-button link type="primary" :disabled="!hasPerm('system:user:edit')" @click="openAuthRole(row)">分配角色</el-button>
                  <el-button link type="danger" :disabled="!hasPerm('system:user:remove')" @click="onDeleteAdmin(row)">删除</el-button>
                </template>
              </el-table-column>
              <template #empty>
                <div class="state-block">
                  <b>暂无后台账号</b>
                  <span>可调整筛选条件后重试</span>
                  <el-button size="small" @click="aReset">清空筛选</el-button>
                </div>
              </template>
            </el-table>
          </div>

          <div class="table-foot">
            <span>共 {{ aTotal }} 个后台账号</span>
            <el-pagination
              :current-page="Number(aQuery.pageNum)"
              :page-size="Number(aQuery.pageSize)"
              :page-sizes="[10, 20, 50]"
              :total="aTotal"
              layout="sizes, prev, pager, next"
              background
              @current-change="aPageChange"
              @size-change="aSizeChange"
            />
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- 门户用户详情 -->
    <el-dialog v-model="detailVisible" title="门户用户详情" width="760px" class="adm-dialog">
      <div v-loading="detailLoading">
        <div v-if="detailError" class="notice-tip">
          详情加载失败：{{ detailError }}
          <el-button v-if="detailUserId" link type="primary" @click="loadDetail(detailUserId)">重试</el-button>
        </div>
        <template v-else-if="detail">
          <div class="detail-grid">
            <div class="detail-item"><span>邮箱</span><b>{{ detail.email || '—' }}</b></div>
            <div class="detail-item"><span>昵称</span><b>{{ detail.nickname || '—' }}</b></div>
            <div class="detail-item"><span>状态</span><b>{{ detail.status === '0' ? '正常' : '停用' }}</b></div>
            <div class="detail-item"><span>积分余额</span><b>{{ fmtNumber(detail.points ?? 0) }}</b></div>
            <div class="detail-item"><span>累计获得 / 消耗</span><b>+{{ fmtNumber(detail.totalEarned ?? 0) }} / -{{ fmtNumber(detail.totalUsed ?? 0) }}</b></div>
            <div class="detail-item"><span>调用次数</span><b>{{ detail.invocationCount ?? 0 }}</b></div>
            <div class="detail-item"><span>注册时间</span><b>{{ fmtDateTime(detail.registerTime) }}</b></div>
            <div class="detail-item"><span>最后登录</span><b>{{ fmtDateTime(detail.lastLoginTime) }} · {{ detail.lastLoginIp || '—' }}</b></div>
          </div>
          <div class="panel-title" style="margin-top: 16px">免费额度明细（{{ detail.quotas?.length ?? 0 }} 条）</div>
          <el-table :data="detail.quotas || []" size="small" border>
            <el-table-column label="工具" min-width="160">
              <template #default="{ row }">{{ row.agentName || `工具 #${row.agentId}` }}</template>
            </el-table-column>
            <el-table-column label="周期" width="110">
              <template #default="{ row }">{{ row.period || '—' }}</template>
            </el-table-column>
            <el-table-column label="总额 / 已用 / 剩余" min-width="150">
              <template #default="{ row }">
                <template v-if="row.unlimited">不限次数（已用 {{ row.usedCount ?? 0 }}）</template>
                <template v-else>{{ row.totalCount ?? 0 }} / {{ row.usedCount ?? 0 }} / {{ row.remainingCount ?? 0 }}</template>
              </template>
            </el-table-column>
            <el-table-column label="到期时间" width="150">
              <template #default="{ row }">{{ row.expireTime ? fmtDateTime(row.expireTime) : '—' }}</template>
            </el-table-column>
            <template #empty><span class="muted-text">暂无免费额度记录</span></template>
          </el-table>
          <div class="panel-title" style="margin-top: 16px">最近积分流水（≤5 条）</div>
          <el-table :data="detail.recentRecords || []" size="small" border>
            <el-table-column label="时间" width="160">
              <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
            </el-table-column>
            <el-table-column label="类型" width="110">
              <template #default="{ row }">{{ changeTypeText(row.changeType, row.changeTypeLabel) }}</template>
            </el-table-column>
            <el-table-column label="变动" width="80" align="right">
              <template #default="{ row }">{{ fmtPoints(row.changePoints ?? row.points) }}</template>
            </el-table-column>
            <el-table-column label="原因" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">{{ row.reason || '—' }}</template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </el-dialog>

    <!-- 积分调账 -->
    <el-dialog v-model="adjustVisible" title="积分调账" width="480px" class="adm-dialog" :close-on-click-modal="false">
      <div class="notice-info" style="margin-bottom: 12px">
        用户：{{ adjustTarget.email || adjustTarget.nickname || `#${adjustTarget.userId}` }} · 当前余额 <b>{{ fmtNumber(adjustTarget.points) }}</b> 积分
      </div>
      <el-form ref="adjustRef" :model="adjustForm" :rules="adjustRules" label-width="90px" label-position="left" @submit.prevent="onAdjustSubmit">
        <el-form-item label="调整积分" prop="points">
          <el-input-number v-model="adjustForm.points" :min="-100000" :max="100000" :step="1" :precision="0" controls-position="right" style="width: 100%" />
          <div class="form-tip">正数增加、负数扣减，非 0 整数，范围 -100000 ~ 100000；调整后余额不能为负。</div>
        </el-form-item>
        <el-form-item label="调整原因" prop="reason">
          <el-input v-model="adjustForm.reason" type="textarea" :rows="3" maxlength="100" show-word-limit placeholder="必填，2–100 字（写入流水与审计日志）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustVisible = false">取消</el-button>
        <el-button type="primary" :loading="adjustSaving" @click="onAdjustSubmit">确认调账</el-button>
      </template>
    </el-dialog>

    <!-- 积分账户与对账 -->
    <el-dialog v-model="accountVisible" title="积分账户与对账" width="880px" top="6vh" class="adm-dialog">
      <el-form class="filter-bar" inline @submit.prevent="onAccountSearch">
        <el-form-item label="邮箱">
          <el-input v-model="accountQuery.email" placeholder="邮箱关键词" clearable @keyup.enter="onAccountSearch" />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="accountQuery.nickname" placeholder="昵称关键词" clearable @keyup.enter="onAccountSearch" />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="accountLoading" @click="onAccountSearch">查询</el-button>
          <el-button :disabled="!hasPerm('portal:credit:reconcile')" :loading="reconcileLoading" @click="onReconcile">立即对账</el-button>
          <el-button :disabled="!hasPerm('portal:credit:reconcile')" :loading="exportingReconcile" @click="onExportReconcile">导出异常明细</el-button>
        </div>
      </el-form>
      <div v-if="accountError" class="notice-tip">
        账户列表加载失败：{{ accountError }}
        <el-button link type="primary" @click="loadAccounts">重试</el-button>
      </div>
      <div class="table-wrap">
        <el-table v-loading="accountLoading" :data="accountRows" size="small" border>
          <el-table-column label="用户" min-width="190">
            <template #default="{ row }">
              <div class="cell-title">{{ row.email || '—' }}</div>
              <div class="cell-sub">{{ row.nickname || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="余额" width="90" align="right">
            <template #default="{ row }">{{ fmtNumber(row.points ?? 0) }}</template>
          </el-table-column>
          <el-table-column label="累计获得" width="95" align="right">
            <template #default="{ row }">{{ fmtNumber(row.totalEarned ?? 0) }}</template>
          </el-table-column>
          <el-table-column label="累计消耗" width="95" align="right">
            <template #default="{ row }">{{ fmtNumber(row.totalUsed ?? 0) }}</template>
          </el-table-column>
          <el-table-column label="最后变动" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.lastChangeTime) }}</template>
          </el-table-column>
          <el-table-column label="版本" width="70" align="right">
            <template #default="{ row }">{{ row.version ?? 0 }}</template>
          </el-table-column>
          <template #empty><span class="muted-text">暂无积分账户</span></template>
        </el-table>
      </div>
      <div class="table-foot">
        <span>共 {{ accountTotal }} 个账户</span>
        <el-pagination
          :current-page="accountQuery.pageNum"
          :page-size="accountQuery.pageSize"
          :total="accountTotal"
          layout="prev, pager, next"
          background
          @current-change="onAccountPage"
        />
      </div>

      <div v-if="reconcileError" class="notice-tip">对账失败：{{ reconcileError }}</div>
      <template v-if="reconcileResult">
        <div class="panel-title" style="margin-top: 18px">对账结果</div>
        <div class="notice-info" style="margin-bottom: 10px">
          对账时间 {{ fmtDateTime(reconcileResult.checkedAt) }} · 检查账户 {{ reconcileResult.accountCount }} 个 ·
          <b>{{ reconcileResult.ok ? '账实一致，无异常' : `发现 ${reconcileResult.anomalies?.length ?? 0} 条异常` }}</b>
        </div>
        <el-table v-if="reconcileResult.anomalies?.length" :data="reconcileResult.anomalies" size="small" border>
          <el-table-column label="用户" min-width="170">
            <template #default="{ row }">
              <div class="cell-title">{{ row.email || `#${row.userId}` }}</div>
              <div class="cell-sub mono">userId {{ row.userId }}</div>
            </template>
          </el-table-column>
          <el-table-column label="账户余额" width="90" align="right" prop="points" />
          <el-table-column label="流水合计" width="95" align="right" prop="ledgerSum" />
          <el-table-column label="差额" width="80" align="right" prop="diff" />
          <el-table-column label="标记" min-width="180">
            <template #default="{ row }">
              <el-tag v-if="row.earnedMismatch" type="warning" size="small" style="margin-right: 4px">累计获得不一致</el-tag>
              <el-tag v-if="row.usedMismatch" type="warning" size="small" style="margin-right: 4px">累计消耗不一致</el-tag>
              <el-tag v-if="row.quotaAnomalies && row.quotaAnomalies.length" type="danger" size="small">额度异常 {{ row.quotaAnomalies.length }} 项</el-tag>
              <span v-if="!row.earnedMismatch && !row.usedMismatch && !(row.quotaAnomalies && row.quotaAnomalies.length)" class="muted-text">余额差异</span>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </el-dialog>

    <!-- 积分流水 -->
    <el-dialog v-model="recordVisible" title="积分流水" width="880px" top="6vh" class="adm-dialog">
      <div class="muted-text" style="margin-bottom: 10px">用户：{{ recordTarget.email || recordTarget.nickname || `#${recordTarget.userId}` }}</div>
      <el-form class="filter-bar" inline @submit.prevent="onRecordSearch">
        <el-form-item label="类型">
          <el-select v-model="recordQuery.changeType" placeholder="全部类型" clearable style="width: 160px">
            <el-option v-for="t in CHANGE_TYPES" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间">
          <el-date-picker v-model="recordQuery.range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="recordLoading" @click="onRecordSearch">查询</el-button>
          <el-button :disabled="!hasPerm('portal:credit:export')" @click="onExportRecords">导出流水</el-button>
        </div>
      </el-form>
      <div v-if="recordError" class="notice-tip">
        流水加载失败：{{ recordError }}
        <el-button link type="primary" @click="loadRecords">重试</el-button>
      </div>
      <div class="table-wrap">
        <el-table v-loading="recordLoading" :data="recordRows" size="small" border>
          <el-table-column label="时间" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="类型" width="110">
            <template #default="{ row }">{{ changeTypeText(row.changeType, row.changeTypeLabel) }}</template>
          </el-table-column>
          <el-table-column label="变动" width="80" align="right">
            <template #default="{ row }">
              <span :style="{ color: (row.changePoints ?? row.points ?? 0) < 0 ? 'var(--adm-danger)' : 'var(--adm-success)' }">{{ fmtPoints(row.changePoints ?? row.points) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="余额" width="80" align="right">
            <template #default="{ row }">{{ fmtNumber(row.balanceAfter ?? 0) }}</template>
          </el-table-column>
          <el-table-column label="原因" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.reason || '—' }}</template>
          </el-table-column>
          <el-table-column label="关联调用" width="90">
            <template #default="{ row }">{{ row.invocationId || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作人" width="100">
            <template #default="{ row }">{{ row.operatorName || '—' }}</template>
          </el-table-column>
          <template #empty><span class="muted-text">暂无流水记录</span></template>
        </el-table>
      </div>
      <div class="table-foot">
        <span>共 {{ recordTotal }} 条流水</span>
        <el-pagination
          :current-page="recordQuery.pageNum"
          :page-size="recordQuery.pageSize"
          :total="recordTotal"
          layout="prev, pager, next"
          background
          @current-change="onRecordPage"
        />
      </div>
    </el-dialog>

    <!-- 后台账号 新增/编辑 -->
    <el-dialog v-model="adminDialogVisible" :title="adminDialogMode === 'create' ? '新增后台账号' : '编辑后台账号'" width="620px" class="adm-dialog" :close-on-click-modal="false">
      <div v-loading="adminLoadingDetail">
        <el-form ref="adminFormRef" :model="adminForm" :rules="adminRules" label-width="100px" label-position="left" @submit.prevent="onAdminSubmit">
          <div class="two-col">
            <el-form-item label="登录账号" prop="userName">
              <el-input v-model="adminForm.userName" placeholder="登录用户名" maxlength="30" :disabled="adminDialogMode === 'edit'" />
            </el-form-item>
            <el-form-item label="用户昵称" prop="nickName">
              <el-input v-model="adminForm.nickName" placeholder="显示名称" maxlength="30" />
            </el-form-item>
            <el-form-item label="所属部门" prop="deptId">
              <el-tree-select
                v-model="adminForm.deptId"
                :data="deptTreeOptions"
                :render-after-expand="false"
                check-strictly
                default-expand-all
                placeholder="选择部门"
                style="width: 100%"
              />
            </el-form-item>
            <el-form-item label="手机号" prop="phonenumber">
              <el-input v-model="adminForm.phonenumber" placeholder="11 位手机号（可选）" maxlength="11" />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="adminForm.email" placeholder="邮箱（可选）" maxlength="50" />
            </el-form-item>
            <el-form-item label="性别">
              <el-radio-group v-model="adminForm.sex">
                <el-radio value="0">男</el-radio>
                <el-radio value="1">女</el-radio>
                <el-radio value="2">未知</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="角色">
              <el-select v-model="adminForm.roleIds" multiple collapse-tags placeholder="选择角色" style="width: 100%">
                <el-option v-for="r in roleOptions" :key="r.roleId" :label="r.roleName" :value="r.roleId" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态">
              <el-radio-group v-model="adminForm.status">
                <el-radio value="0">正常</el-radio>
                <el-radio value="1">停用</el-radio>
              </el-radio-group>
            </el-form-item>
          </div>
          <el-form-item v-if="adminDialogMode === 'create'" label="初始密码">
            <el-input :model-value="initPassword" readonly placeholder="读取系统参数 sys.user.initPassword 中…" />
            <div class="form-tip">只读展示：取自系统参数 <code class="mono">sys.user.initPassword</code>，新增账号沿用该初始密码，请提醒用户首次登录后修改。</div>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="adminForm.remark" type="textarea" :rows="2" maxlength="200" placeholder="可选" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="adminDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="adminSaving" :disabled="adminLoadingDetail" @click="onAdminSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码 -->
    <el-dialog v-model="pwdVisible" title="重置密码" width="440px" class="adm-dialog" :close-on-click-modal="false">
      <div class="muted-text" style="margin-bottom: 12px">账号：{{ pwdTarget.nickName }}（{{ pwdTarget.userName }}）</div>
      <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-width="80px" label-position="left" @submit.prevent="onResetPwdSubmit">
        <el-form-item label="新密码" prop="password">
          <el-input v-model="pwdForm.password" type="password" show-password autocomplete="new-password" placeholder="5–30 位新密码" maxlength="30" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwdVisible = false">取消</el-button>
        <el-button type="primary" :loading="pwdSaving" @click="onResetPwdSubmit">确认重置</el-button>
      </template>
    </el-dialog>

    <!-- 分配角色 -->
    <el-dialog v-model="roleVisible" title="分配角色" width="460px" class="adm-dialog" :close-on-click-modal="false">
      <div class="muted-text" style="margin-bottom: 12px">账号：{{ roleTarget.nickName }}（{{ roleTarget.userName }}）</div>
      <div v-loading="roleLoading">
        <el-checkbox-group v-if="authRoleList.length" v-model="authRoleIds" style="display: flex; flex-direction: column; gap: 8px">
          <el-checkbox v-for="r in authRoleList" :key="r.roleId" :value="r.roleId">{{ r.roleName }}（{{ r.roleKey }}）</el-checkbox>
        </el-checkbox-group>
        <div v-else-if="!roleLoading" class="muted-text">暂无可分配角色</div>
      </div>
      <template #footer>
        <el-button @click="roleVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleSaving" :disabled="roleLoading" @click="onAuthRoleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
