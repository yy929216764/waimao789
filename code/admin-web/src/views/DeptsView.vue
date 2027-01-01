<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createDept,
  deleteDept,
  getDept,
  getDeptExclude,
  getDeptList,
  updateDept,
} from '../api/system'
import type { DeptForm, DeptRow } from '../api/types'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

interface TreeOption {
  value: number
  label: string
  children?: TreeOption[]
}

const rows = ref<DeptRow[]>([])
const loading = ref(false)
const loadError = ref('')
const expandAll = ref(true)
const tableKey = ref(0)

async function load(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    rows.value = (await getDeptList()) || []
  } catch (e) {
    rows.value = []
    loadError.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

function toggleExpand(): void {
  expandAll.value = !expandAll.value
  tableKey.value += 1
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const parentOptions = ref<TreeOption[]>([])

const form = reactive<DeptForm>({
  deptId: undefined,
  parentId: 0,
  deptName: '',
  deptCategory: '',
  orderNum: 0,
  leader: '',
  phone: '',
  email: '',
  status: '0',
})

const rules: FormRules = {
  parentId: [{ required: true, message: '请选择上级部门', trigger: 'change' }],
  deptName: [
    { required: true, message: '请填写部门名称', trigger: 'blur' },
    { max: 30, message: '最多 30 个字符', trigger: 'blur' },
  ],
  orderNum: [{ type: 'number', min: 0, max: 9999, message: '显示排序 0–9999', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  phone: [{ pattern: /^[0-9+\-\s]{0,20}$/, message: '电话格式不正确', trigger: 'blur' }],
}

function toTree(nodes: DeptRow[]): TreeOption[] {
  return (nodes || []).map((n) => ({
    value: n.deptId,
    label: n.deptName,
    children: n.children && n.children.length ? toTree(n.children) : undefined,
  }))
}

function resetForm(): void {
  Object.assign(form, {
    deptId: undefined,
    parentId: 0,
    deptName: '',
    deptCategory: '',
    orderNum: 0,
    leader: '',
    phone: '',
    email: '',
    status: '0',
  })
}

async function openCreate(parentId?: number): Promise<void> {
  dialogMode.value = 'create'
  resetForm()
  form.parentId = parentId ?? 0
  try {
    const list = await getDeptList()
    parentOptions.value = [{ value: 0, label: '顶级部门（根）' }, ...toTree(list || [])]
  } catch {
    parentOptions.value = [{ value: 0, label: '顶级部门（根）' }]
  }
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  let detail: DeptRow = row
  try {
    detail = (await getDept(row.deptId)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    deptId: detail.deptId,
    parentId: detail.parentId ?? 0,
    deptName: detail.deptName || '',
    deptCategory: detail.deptCategory || '',
    orderNum: detail.orderNum ?? 0,
    leader: detail.leader || '',
    phone: detail.phone || '',
    email: detail.email || '',
    status: detail.status ?? '0',
  })
  try {
    const list = await getDeptExclude(row.deptId)
    parentOptions.value = [{ value: 0, label: '顶级部门（根）' }, ...toTree(list || [])]
  } catch {
    parentOptions.value = [{ value: 0, label: '顶级部门（根）' }]
  }
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: DeptForm = {
      deptId: form.deptId,
      parentId: form.parentId ?? 0,
      deptName: form.deptName.trim(),
      deptCategory: form.deptCategory?.trim(),
      orderNum: form.orderNum ?? 0,
      leader: form.leader?.trim(),
      phone: form.phone?.trim(),
      email: form.email?.trim(),
      status: form.status || '0',
    }
    if (dialogMode.value === 'create') await createDept(payload)
    else await updateDept(payload)
    showToast(dialogMode.value === 'create' ? '部门已新增' : '部门已保存', 'success')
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
    const detail = await getDept(row.deptId)
    const payload: DeptForm = {
      deptId: detail.deptId,
      parentId: detail.parentId ?? 0,
      deptName: detail.deptName,
      deptCategory: detail.deptCategory,
      orderNum: detail.orderNum,
      leader: detail.leader,
      phone: detail.phone,
      email: detail.email,
      status: enabled ? '0' : '1',
    }
    await updateDept(payload)
    showToast(enabled ? '部门已启用' : '部门已停用', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除部门「${row.deptName}」？存在下级部门或已分配用户时后端将拒绝删除。`, {
    title: '删除部门',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteDept(row.deptId)
    showToast('部门已删除', 'success')
    await load()
  } catch {
    /* 请求层提示（含 601 业务校验原因） */
  }
}

void load()
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">部门管理</h1>
        <p class="page-head-sub">维护后台组织架构树；停用部门后其下账号将无法登录管理后台</p>
      </div>
      <div class="page-head-actions">
        <el-button @click="toggleExpand">{{ expandAll ? '折叠全部' : '展开全部' }}</el-button>
        <el-button type="primary" :disabled="!hasPerm('system:dept:add')" @click="openCreate()">新增部门</el-button>
      </div>
    </header>

    <div class="panel">
      <div v-if="loadError" class="notice-tip">
        部门列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table
          :key="tableKey"
          v-loading="loading"
          :data="rows"
          class="admin-table"
          border
          row-key="deptId"
          :default-expand-all="expandAll"
          :tree-props="{ children: 'children' }"
        >
          <el-table-column label="部门名称" min-width="200">
            <template #default="{ row }">
              <span class="cell-title">{{ row.deptName }}</span>
            </template>
          </el-table-column>
          <el-table-column label="类别" width="100" align="center">
            <template #default="{ row }">{{ row.deptCategory || '—' }}</template>
          </el-table-column>
          <el-table-column label="负责人" width="110">
            <template #default="{ row }">{{ row.leader || '—' }}</template>
          </el-table-column>
          <el-table-column label="联系电话" min-width="130">
            <template #default="{ row }">{{ row.phone || '—' }}</template>
          </el-table-column>
          <el-table-column label="排序" width="76" align="center">
            <template #default="{ row }">{{ row.orderNum ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:dept:edit')"
                :aria-label="`切换部门 ${row.deptName} 状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:dept:add')" @click="openCreate(row.deptId)">新增子级</el-button>
              <el-button link type="primary" :disabled="!hasPerm('system:dept:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:dept:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无部门数据</b>
              <span>点击右上角「新增部门」创建组织架构</span>
              <el-button size="small" @click="load">刷新</el-button>
            </div>
          </template>
        </el-table>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增部门' : '编辑部门'" width="620px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="上级部门" prop="parentId">
          <el-tree-select
            v-model="form.parentId"
            :data="parentOptions"
            check-strictly
            :render-after-expand="false"
            default-expand-all
            placeholder="选择上级部门"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="部门名称" prop="deptName">
          <el-input v-model="form.deptName" placeholder="请输入部门名称" maxlength="30" />
        </el-form-item>
        <div class="two-col">
          <el-form-item label="部门类别">
            <el-input v-model="form.deptCategory" placeholder="如：研发 / 运营（可选）" maxlength="30" />
          </el-form-item>
          <el-form-item label="显示排序" prop="orderNum">
            <el-input-number v-model="form.orderNum" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="负责人">
            <el-input v-model="form.leader" placeholder="负责人姓名（可选）" maxlength="30" />
          </el-form-item>
          <el-form-item label="联系电话" prop="phone">
            <el-input v-model="form.phone" placeholder="联系电话（可选）" maxlength="20" />
          </el-form-item>
        </div>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="邮箱（可选）" maxlength="60" />
        </el-form-item>
        <el-form-item label="部门状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
