<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createMenu,
  deleteMenu,
  getMenu,
  getMenuList,
  getMenuTreeSelect,
  updateMenu,
} from '../api/system'
import type { MenuForm, MenuRow } from '../api/types'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime, menuTypeText } from '../utils/format'

interface TreeOption {
  value: number
  label: string
  children?: TreeOption[]
}

const rows = ref<MenuRow[]>([])
const loading = ref(false)
const loadError = ref('')
const expandAll = ref(true)
const tableKey = ref(0)

const keyword = ref('')
const filteredRows = computed<MenuRow[]>(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return rows.value
  const walk = (list: MenuRow[]): MenuRow[] => {
    const out: MenuRow[] = []
    for (const n of list || []) {
      const children = walk(n.children || [])
      const hit = [n.menuName, n.path, n.perms, n.component].some((v) => (v || '').toLowerCase().includes(kw))
      if (hit || children.length) out.push({ ...n, children: children.length ? children : undefined })
    }
    return out
  }
  return walk(rows.value)
})

async function load(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    rows.value = (await getMenuList()) || []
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

function typeTag(t?: string): 'primary' | 'success' | 'warning' | 'info' {
  if (t === 'M') return 'warning'
  if (t === 'C') return 'primary'
  if (t === 'F') return 'info'
  return 'info'
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const parentOptions = ref<TreeOption[]>([])

const form = reactive<MenuForm>({
  menuId: undefined,
  parentId: 0,
  menuName: '',
  orderNum: 0,
  path: '',
  component: '',
  queryParam: '',
  isFrame: '1',
  isCache: '0',
  menuType: 'C',
  visible: '0',
  status: '0',
  perms: '',
  icon: '',
  remark: '',
})

const isDir = computed(() => form.menuType === 'M')
const isMenu = computed(() => form.menuType === 'C')
const isButton = computed(() => form.menuType === 'F')

const rules: FormRules = {
  parentId: [{ required: true, message: '请选择上级菜单', trigger: 'change' }],
  menuType: [{ required: true, message: '请选择菜单类型', trigger: 'change' }],
  menuName: [
    { required: true, message: '请填写菜单名称', trigger: 'blur' },
    { max: 50, message: '最多 50 个字符', trigger: 'blur' },
  ],
  orderNum: [{ type: 'number', min: 0, max: 9999, message: '显示排序 0–9999', trigger: 'blur' }],
  path: [
    {
      validator: (_r, value, cb) => {
        if (isButton.value) return cb()
        if (!value || !String(value).trim()) return cb(new Error('请填写路由地址'))
        cb()
      },
      trigger: 'blur',
    },
  ],
  component: [
    {
      validator: (_r, value, cb) => {
        if (!isMenu.value) return cb()
        if (!value || !String(value).trim()) return cb(new Error('请填写组件路径'))
        cb()
      },
      trigger: 'blur',
    },
  ],
  perms: [
    {
      validator: (_r, value, cb) => {
        if (!isButton.value) return cb()
        if (!value || !String(value).trim()) return cb(new Error('请填写权限标识'))
        cb()
      },
      trigger: 'blur',
    },
  ],
}

function toOptions(nodes: Array<{ id: number; label: string; children?: unknown[] }>): TreeOption[] {
  return (nodes || []).map((n) => {
    const children = toOptions((n.children || []) as Array<{ id: number; label: string; children?: unknown[] }>)
    return { value: n.id, label: n.label, children: children.length ? children : undefined }
  })
}

async function loadParentOptions(): Promise<void> {
  try {
    const tree = await getMenuTreeSelect()
    parentOptions.value = [{ value: 0, label: '主类目（根）' }, ...toOptions(tree || [])]
  } catch {
    parentOptions.value = [{ value: 0, label: '主类目（根）' }]
  }
}

function resetForm(): void {
  Object.assign(form, {
    menuId: undefined,
    parentId: 0,
    menuName: '',
    orderNum: 0,
    path: '',
    component: '',
    queryParam: '',
    isFrame: '1',
    isCache: '0',
    menuType: 'C',
    visible: '0',
    status: '0',
    perms: '',
    icon: '',
    remark: '',
  })
}

function openCreate(parentId?: number, parentType?: string): void {
  dialogMode.value = 'create'
  resetForm()
  form.parentId = parentId ?? 0
  // 父级为按钮时不允许挂子级，默认改为菜单
  form.menuType = parentType === 'M' ? 'C' : parentType === 'C' ? 'C' : 'M'
  if (parentId && parentId !== 0) form.menuType = !parentType || parentType === 'M' ? 'C' : 'F'
  void loadParentOptions()
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  resetForm()
  let detail: MenuRow = row
  try {
    detail = (await getMenu(row.menuId)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    menuId: detail.menuId,
    parentId: detail.parentId ?? 0,
    menuName: detail.menuName || '',
    orderNum: detail.orderNum ?? 0,
    path: detail.path || '',
    component: detail.component || '',
    queryParam: detail.queryParam || '',
    isFrame: detail.isFrame ?? '1',
    isCache: detail.isCache ?? '0',
    menuType: detail.menuType || 'C',
    visible: detail.visible ?? '0',
    status: detail.status ?? '0',
    perms: detail.perms || '',
    icon: detail.icon || '',
    remark: detail.remark || '',
  })
  void loadParentOptions()
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: MenuForm = {
      menuId: form.menuId,
      parentId: form.parentId ?? 0,
      menuName: form.menuName.trim(),
      orderNum: form.orderNum ?? 0,
      menuType: form.menuType,
      path: isButton.value ? '' : (form.path || '').trim(),
      component: isMenu.value ? (form.component || '').trim() : '',
      queryParam: isMenu.value ? (form.queryParam || '').trim() : '',
      perms: isButton.value || isMenu.value ? (form.perms || '').trim() : '',
      icon: isButton.value ? '' : (form.icon || '').trim(),
      isFrame: isButton.value ? '1' : form.isFrame || '1',
      isCache: isMenu.value ? form.isCache || '0' : '0',
      visible: isButton.value ? '0' : form.visible || '0',
      status: form.status || '0',
      remark: form.remark?.trim(),
    }
    if (dialogMode.value === 'create') await createMenu(payload)
    else await updateMenu(payload)
    showToast(dialogMode.value === 'create' ? '菜单已新增' : '菜单已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    saving.value = false
  }
}

async function onDelete(row: any): Promise<void> {
  if (row.children && row.children.length) {
    showToast('存在下级菜单，请先删除下级菜单', 'error')
    return
  }
  const ok = await confirmAction(`确定删除菜单「${row.menuName}」？已分配到角色的菜单可能影响角色权限展示。`, {
    title: '删除菜单',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteMenu(row.menuId)
    showToast('菜单已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

void load()
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">菜单权限</h1>
        <p class="page-head-sub">维护后台菜单目录、页面与按钮权限标识；菜单 path 与 admin-web 静态路由 key 对齐</p>
      </div>
      <div class="page-head-actions">
        <el-button @click="toggleExpand">{{ expandAll ? '折叠全部' : '展开全部' }}</el-button>
        <el-button type="primary" :disabled="!hasPerm('system:menu:add')" @click="openCreate()">新增菜单</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent>
        <el-form-item label="关键词">
          <el-input v-model="keyword" placeholder="菜单名称 / 路由 / 权限标识" clearable style="width: 240px" />
        </el-form-item>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        菜单加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table
          :key="tableKey"
          v-loading="loading"
          :data="filteredRows"
          class="admin-table"
          border
          row-key="menuId"
          :default-expand-all="expandAll"
          :tree-props="{ children: 'children' }"
        >
          <el-table-column label="菜单名称" min-width="200">
            <template #default="{ row }">
              <span class="cell-title">{{ row.menuName }}</span>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="typeTag(row.menuType)" size="small">{{ menuTypeText(row.menuType) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="路由地址" min-width="140">
            <template #default="{ row }"><span class="mono">{{ row.path || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="组件路径" min-width="150">
            <template #default="{ row }"><span class="mono">{{ row.component || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="权限标识" min-width="170">
            <template #default="{ row }"><span class="mono">{{ row.perms || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="排序" width="72" align="center">
            <template #default="{ row }">{{ row.orderNum ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="可见" width="80" align="center">
            <template #default="{ row }">
              <span :class="row.menuType === 'F' ? 'muted-text' : row.visible === '0' ? 'pill pill-success' : 'pill pill-neutral'">
                {{ row.menuType === 'F' ? '—' : row.visible === '0' ? '显示' : '隐藏' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">{{ row.status === '0' ? '正常' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button
                v-if="row.menuType !== 'F'"
                link
                type="primary"
                :disabled="!hasPerm('system:menu:add')"
                @click="openCreate(row.menuId, row.menuType)"
              >
                新增子级
              </el-button>
              <el-button link type="primary" :disabled="!hasPerm('system:menu:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:menu:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无菜单数据</b>
              <span>可清空关键词或点击刷新重试</span>
              <el-button size="small" @click="keyword = ''; load()">刷新</el-button>
            </div>
          </template>
        </el-table>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增菜单' : '编辑菜单'" width="680px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="菜单类型" prop="menuType">
          <el-radio-group v-model="form.menuType">
            <el-radio-button value="M">目录</el-radio-button>
            <el-radio-button value="C">菜单</el-radio-button>
            <el-radio-button value="F">按钮</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="上级菜单" prop="parentId">
          <el-tree-select
            v-model="form.parentId"
            :data="parentOptions"
            check-strictly
            :render-after-expand="false"
            default-expand-all
            placeholder="选择上级菜单"
            style="width: 100%"
          />
        </el-form-item>
        <div class="two-col">
          <el-form-item label="菜单名称" prop="menuName">
            <el-input v-model="form.menuName" placeholder="菜单名称" maxlength="50" />
          </el-form-item>
          <el-form-item label="显示排序" prop="orderNum">
            <el-input-number v-model="form.orderNum" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item v-if="!isButton" label="路由地址" prop="path">
            <el-input v-model="form.path" :placeholder="isDir ? '如 /portal' : '如 categories'" maxlength="200" />
          </el-form-item>
          <el-form-item v-if="isMenu" label="组件路径" prop="component">
            <el-input v-model="form.component" placeholder="如 CategoriesView" maxlength="255" />
          </el-form-item>
          <el-form-item v-if="isMenu || isButton" label="权限标识" prop="perms">
            <el-input v-model="form.perms" placeholder="如 system:role:list" maxlength="100" />
          </el-form-item>
          <el-form-item v-if="!isButton" label="菜单图标">
            <el-input v-model="form.icon" placeholder="图标标识（可选）" maxlength="100" />
          </el-form-item>
        </div>
        <div class="two-col">
          <el-form-item v-if="isMenu" label="是否缓存">
            <el-radio-group v-model="form.isCache">
              <el-radio value="0">缓存</el-radio>
              <el-radio value="1">不缓存</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="!isButton" label="是否外链">
            <el-radio-group v-model="form.isFrame">
              <el-radio value="1">否</el-radio>
              <el-radio value="0">是</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="!isButton" label="显示状态">
            <el-radio-group v-model="form.visible">
              <el-radio value="0">显示</el-radio>
              <el-radio value="1">隐藏</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="菜单状态">
            <el-radio-group v-model="form.status">
              <el-radio value="0">正常</el-radio>
              <el-radio value="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <el-form-item v-if="isMenu" label="路由参数">
          <el-input v-model="form.queryParam" placeholder='如 {"id":1}（可选）' maxlength="255" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="备注（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
