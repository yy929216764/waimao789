<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createDictData,
  createDictType,
  deleteDictData,
  deleteDictType,
  getDictData,
  getDictDataList,
  getDictType,
  getDictTypeList,
  refreshDictTypeCache,
  updateDictData,
  updateDictType,
} from '../api/system'
import type { DictDataForm, DictDataRow, DictTypeForm, DictTypeRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

/* ==================== 字典类型 ==================== */
const typeQuery = reactive({ dictName: '', dictType: '' })
const typeRows = ref<DictTypeRow[]>([])
const typeTotal = ref(0)
const typeLoading = ref(false)
const typeError = ref('')
const typePage = reactive({ pageNum: 1, pageSize: 10 })
const currentType = ref<DictTypeRow | null>(null)

async function loadTypes(resetPage = false): Promise<void> {
  if (resetPage) typePage.pageNum = 1
  typeLoading.value = true
  typeError.value = ''
  try {
    const clean: Record<string, string | number | null | undefined> = { pageNum: typePage.pageNum, pageSize: typePage.pageSize }
    if (typeQuery.dictName.trim()) clean.dictName = typeQuery.dictName.trim()
    if (typeQuery.dictType.trim()) clean.dictType = typeQuery.dictType.trim()
    const res = await getDictTypeList(clean)
    typeRows.value = res.rows || []
    typeTotal.value = res.total || 0
    if (!currentType.value && typeRows.value.length) selectType(typeRows.value[0])
  } catch (e) {
    typeRows.value = []
    typeTotal.value = 0
    typeError.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    typeLoading.value = false
  }
}

function resetTypeFilter(): void {
  typeQuery.dictName = ''
  typeQuery.dictType = ''
  void loadTypes(true)
}

function selectType(row: DictTypeRow): void {
  currentType.value = row
  dataQuery.dictLabel = ''
  dataQuery.dictType = row.dictType
  void dataSearch()
}

const refreshing = ref(false)
async function onRefreshCache(): Promise<void> {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await refreshDictTypeCache()
    showToast('字典缓存已刷新', 'success')
  } catch {
    /* 请求层提示 */
  } finally {
    refreshing.value = false
  }
}

/* ---------- 类型弹窗 ---------- */
const typeDialogVisible = ref(false)
const typeDialogMode = ref<'create' | 'edit'>('create')
const typeSaving = ref(false)
const typeFormRef = ref<FormInstance>()
const typeForm = reactive<DictTypeForm>({
  dictId: undefined,
  dictName: '',
  dictType: '',
  remark: '',
  status: '0',
})

const typeRules: FormRules = {
  dictName: [
    { required: true, message: '请填写字典名称', trigger: 'blur' },
    { max: 50, message: '最多 50 个字符', trigger: 'blur' },
  ],
  dictType: [
    { required: true, message: '请填写字典类型', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]{2,39}$/, message: '以小写字母开头，仅含小写字母、数字、下划线，3–40 位', trigger: 'blur' },
  ],
}

function openTypeCreate(): void {
  typeDialogMode.value = 'create'
  Object.assign(typeForm, { dictId: undefined, dictName: '', dictType: '', remark: '', status: '0' })
  typeDialogVisible.value = true
  typeFormRef.value?.clearValidate()
}

async function openTypeEdit(row: any): Promise<void> {
  typeDialogMode.value = 'edit'
  let detail: DictTypeRow = row
  try {
    detail = (await getDictType(row.dictId)) || row
  } catch {
    detail = row
  }
  Object.assign(typeForm, {
    dictId: detail.dictId,
    dictName: detail.dictName || '',
    dictType: detail.dictType || '',
    remark: detail.remark || '',
    status: (detail as DictTypeRow & { status?: string }).status ?? '0',
  })
  typeDialogVisible.value = true
  typeFormRef.value?.clearValidate()
}

async function onTypeSubmit(): Promise<void> {
  if (typeSaving.value) return
  const valid = await typeFormRef.value?.validate().catch(() => false)
  if (!valid) return
  typeSaving.value = true
  try {
    const payload: DictTypeForm = {
      dictId: typeForm.dictId,
      dictName: typeForm.dictName.trim(),
      dictType: typeForm.dictType.trim(),
      remark: typeForm.remark?.trim(),
      status: typeForm.status || '0',
    }
    if (typeDialogMode.value === 'create') await createDictType(payload)
    else await updateDictType(payload)
    showToast(typeDialogMode.value === 'create' ? '字典类型已新增' : '字典类型已保存', 'success')
    typeDialogVisible.value = false
    await loadTypes()
    if (currentType.value && payload.dictId === currentType.value.dictId) {
      currentType.value = { ...currentType.value, ...payload } as DictTypeRow
    }
  } catch {
    /* 请求层提示 */
  } finally {
    typeSaving.value = false
  }
}

async function onTypeDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除字典类型「${row.dictName}（${row.dictType}）」？已分配字典数据的类型不可删除。`, {
    title: '删除字典类型',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteDictType([row.dictId])
    showToast('字典类型已删除', 'success')
    if (currentType.value?.dictId === row.dictId) currentType.value = null
    await loadTypes(true)
  } catch {
    /* 请求层提示 */
  }
}

/* ==================== 字典数据 ==================== */
const {
  query: dataQuery, rows: dataRows, total: dataTotal, loading: dataLoading, loadError: dataError,
  load: dataLoad, search: dataSearch, reset: dataReset, onPageChange: dataPageChange, onSizeChange: dataSizeChange,
} = useTable<DictDataRow>(getDictDataList, { immediate: false })

watch(currentType, (val) => {
  if (!val) dataQuery.dictType = ''
})

const LIST_CLASS_OPTIONS = ['', 'default', 'primary', 'success', 'info', 'warning', 'danger']

function listClassTag(value?: string): 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'info' {
  if (value === 'primary') return 'primary'
  if (value === 'success') return 'success'
  if (value === 'warning') return 'warning'
  if (value === 'danger') return 'danger'
  return 'info'
}

function onDataReset(): void {
  dataQuery.dictLabel = ''
  void dataReset()
}

const dataDialogVisible = ref(false)
const dataDialogMode = ref<'create' | 'edit'>('create')
const dataSaving = ref(false)
const dataFormRef = ref<FormInstance>()
const dataForm = reactive<DictDataForm>({
  dictCode: undefined,
  dictSort: 0,
  dictLabel: '',
  dictValue: '',
  dictType: '',
  cssClass: '',
  listClass: 'default',
  isDefault: 'N',
  remark: '',
})

const dataRules: FormRules = {
  dictLabel: [
    { required: true, message: '请填写字典标签', trigger: 'blur' },
    { max: 100, message: '最多 100 个字符', trigger: 'blur' },
  ],
  dictValue: [
    { required: true, message: '请填写字典键值', trigger: 'blur' },
    { max: 100, message: '最多 100 个字符', trigger: 'blur' },
  ],
  dictSort: [{ type: 'number', min: 0, max: 9999, message: '显示排序 0–9999', trigger: 'blur' }],
}

function openDataCreate(): void {
  if (!currentType.value) {
    showToast('请先在左侧选择字典类型', 'error')
    return
  }
  dataDialogMode.value = 'create'
  Object.assign(dataForm, {
    dictCode: undefined,
    dictSort: 0,
    dictLabel: '',
    dictValue: '',
    dictType: currentType.value.dictType,
    cssClass: '',
    listClass: 'default',
    isDefault: 'N',
    remark: '',
  })
  dataDialogVisible.value = true
  dataFormRef.value?.clearValidate()
}

async function openDataEdit(row: any): Promise<void> {
  dataDialogMode.value = 'edit'
  let detail: DictDataRow = row
  try {
    detail = (await getDictData(row.dictCode)) || row
  } catch {
    detail = row
  }
  Object.assign(dataForm, {
    dictCode: detail.dictCode,
    dictSort: detail.dictSort ?? 0,
    dictLabel: detail.dictLabel || '',
    dictValue: detail.dictValue || '',
    dictType: detail.dictType || currentType.value?.dictType || '',
    cssClass: detail.cssClass || '',
    listClass: detail.listClass || 'default',
    isDefault: detail.isDefault || 'N',
    remark: detail.remark || '',
  })
  dataDialogVisible.value = true
  dataFormRef.value?.clearValidate()
}

async function onDataSubmit(): Promise<void> {
  if (dataSaving.value) return
  const valid = await dataFormRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!dataForm.dictType) {
    showToast('缺少字典类型，请重新选择左侧字典类型', 'error')
    return
  }
  dataSaving.value = true
  try {
    const payload: DictDataForm = {
      dictCode: dataForm.dictCode,
      dictSort: dataForm.dictSort ?? 0,
      dictLabel: dataForm.dictLabel.trim(),
      dictValue: dataForm.dictValue.trim(),
      dictType: dataForm.dictType,
      cssClass: dataForm.cssClass?.trim(),
      listClass: dataForm.listClass || 'default',
      isDefault: dataForm.isDefault || 'N',
      remark: dataForm.remark?.trim(),
    }
    if (dataDialogMode.value === 'create') await createDictData(payload)
    else await updateDictData(payload)
    showToast(dataDialogMode.value === 'create' ? '字典数据已新增' : '字典数据已保存', 'success')
    dataDialogVisible.value = false
    await dataLoad()
  } catch {
    /* 请求层提示 */
  } finally {
    dataSaving.value = false
  }
}

async function onDataDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除字典数据「${row.dictLabel}（${row.dictValue}）」？`, {
    title: '删除字典数据',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteDictData([row.dictCode])
    showToast('字典数据已删除', 'success')
    await dataLoad()
  } catch {
    /* 请求层提示 */
  }
}

void loadTypes(true)
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">字典管理</h1>
        <p class="page-head-sub">左侧维护字典类型，右侧维护对应字典数据；portal_* 字典由种子写入，可在此补充维护</p>
      </div>
      <div class="page-head-actions">
        <el-button :loading="refreshing" :disabled="!hasPerm('system:dict:list')" @click="onRefreshCache">刷新字典缓存</el-button>
      </div>
    </header>

    <div class="dict-grid">
      <div class="panel">
        <div class="panel-title" style="display: flex; justify-content: space-between; align-items: center">
          <span>字典类型</span>
          <el-button size="small" type="primary" plain :disabled="!hasPerm('system:dict:add')" @click="openTypeCreate">新增类型</el-button>
        </div>
        <el-form class="filter-bar" inline @submit.prevent="loadTypes(true)">
          <el-form-item label="字典名称">
            <el-input v-model="typeQuery.dictName" placeholder="字典名称" clearable style="width: 130px" @keyup.enter="loadTypes(true)" />
          </el-form-item>
          <el-form-item label="字典类型">
            <el-input v-model="typeQuery.dictType" placeholder="如 portal_agent_category" clearable style="width: 150px" @keyup.enter="loadTypes(true)" />
          </el-form-item>
          <div class="filter-actions">
            <el-button type="primary" :loading="typeLoading" @click="loadTypes(true)">查询</el-button>
            <el-button @click="resetTypeFilter">清空</el-button>
          </div>
        </el-form>
        <div v-if="typeError" class="notice-tip">
          字典类型加载失败：{{ typeError }}
          <el-button link type="primary" @click="loadTypes()">重试</el-button>
        </div>
        <div class="table-wrap">
          <el-table
            v-loading="typeLoading"
            :data="typeRows"
            class="admin-table"
            border
            highlight-current-row
            row-key="dictId"
            :current-row-key="currentType?.dictId"
            @current-change="(row: any) => row && selectType(row)"
          >
            <el-table-column label="字典名称" min-width="140">
              <template #default="{ row }">
                <span class="cell-title">{{ row.dictName }}</span>
              </template>
            </el-table-column>
            <el-table-column label="字典类型" min-width="160">
              <template #default="{ row }"><span class="mono">{{ row.dictType }}</span></template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" :disabled="!hasPerm('system:dict:edit')" @click.stop="openTypeEdit(row)">编辑</el-button>
                <el-button link type="danger" :disabled="!hasPerm('system:dict:remove')" @click.stop="onTypeDelete(row)">删除</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <div class="state-block">
                <b>暂无字典类型</b>
                <span>可调整筛选条件后重试</span>
                <el-button size="small" @click="resetTypeFilter">清空筛选</el-button>
              </div>
            </template>
          </el-table>
        </div>
        <div class="table-foot">
          <span>共 {{ typeTotal }} 个类型</span>
          <el-pagination
            v-model:current-page="typePage.pageNum"
            :page-size="typePage.pageSize"
            :total="typeTotal"
            layout="prev, pager, next"
            small
            @current-change="loadTypes()"
          />
        </div>
      </div>

      <div class="panel">
        <div class="panel-title" style="display: flex; justify-content: space-between; align-items: center">
          <span>字典数据{{ currentType ? ` · ${currentType.dictName}（${currentType.dictType}）` : '' }}</span>
          <el-button size="small" type="primary" plain :disabled="!hasPerm('system:dict:add') || !currentType" @click="openDataCreate">新增数据</el-button>
        </div>

        <div v-if="!currentType" class="state-block">
          <b>请选择左侧字典类型</b>
          <span>选择后查看并维护该类型下的字典数据</span>
        </div>
        <template v-else>
          <el-form class="filter-bar" inline @submit.prevent="dataSearch">
            <el-form-item label="字典标签">
              <el-input v-model="dataQuery.dictLabel" placeholder="字典标签" clearable style="width: 160px" @keyup.enter="dataSearch" />
            </el-form-item>
            <div class="filter-actions">
              <el-button type="primary" :loading="dataLoading" @click="dataSearch">查询</el-button>
              <el-button @click="onDataReset">清空筛选</el-button>
            </div>
          </el-form>

          <div v-if="dataError" class="notice-tip">
            字典数据加载失败：{{ dataError }}
            <el-button link type="primary" @click="dataLoad">重试</el-button>
          </div>

          <div class="table-wrap">
            <el-table v-loading="dataLoading" :data="dataRows" class="admin-table" border stripe>
              <el-table-column label="字典标签" min-width="130">
                <template #default="{ row }">
                  <el-tag :type="listClassTag(row.listClass)" size="small">{{ row.dictLabel }}</el-tag>
                  <span v-if="row.isDefault === 'Y'" class="pill pill-brand" style="margin-left: 6px">默认</span>
                </template>
              </el-table-column>
              <el-table-column label="字典键值" min-width="120">
                <template #default="{ row }"><span class="mono">{{ row.dictValue }}</span></template>
              </el-table-column>
              <el-table-column label="排序" width="72" align="center">
                <template #default="{ row }">{{ row.dictSort ?? 0 }}</template>
              </el-table-column>
              <el-table-column label="样式" width="96" align="center">
                <template #default="{ row }">{{ row.listClass || 'default' }}</template>
              </el-table-column>
              <el-table-column label="备注" min-width="150">
                <template #default="{ row }">{{ row.remark || '—' }}</template>
              </el-table-column>
              <el-table-column label="创建时间" min-width="150">
                <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="130" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" :disabled="!hasPerm('system:dict:edit')" @click="openDataEdit(row)">编辑</el-button>
                  <el-button link type="danger" :disabled="!hasPerm('system:dict:remove')" @click="onDataDelete(row)">删除</el-button>
                </template>
              </el-table-column>
              <template #empty>
                <div class="state-block">
                  <b>暂无字典数据</b>
                  <span>可调整筛选条件或新增字典数据</span>
                  <el-button size="small" @click="onDataReset">清空筛选</el-button>
                </div>
              </template>
            </el-table>
          </div>

          <div class="table-foot">
            <span>共 {{ dataTotal }} 条数据</span>
            <el-pagination
              :current-page="Number(dataQuery.pageNum)"
              :page-size="Number(dataQuery.pageSize)"
              :page-sizes="[10, 20, 50]"
              :total="dataTotal"
              layout="sizes, prev, pager, next"
              background
              @current-change="dataPageChange"
              @size-change="dataSizeChange"
            />
          </div>
        </template>
      </div>
    </div>

    <!-- 字典类型弹窗 -->
    <el-dialog v-model="typeDialogVisible" :title="typeDialogMode === 'create' ? '新增字典类型' : '编辑字典类型'" width="560px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="typeFormRef" :model="typeForm" :rules="typeRules" label-width="96px" label-position="left" @submit.prevent="onTypeSubmit">
        <el-form-item label="字典名称" prop="dictName">
          <el-input v-model="typeForm.dictName" placeholder="如：智能体分类" maxlength="50" />
        </el-form-item>
        <el-form-item label="字典类型" prop="dictType">
          <el-input v-model="typeForm.dictType" placeholder="如：portal_agent_category" maxlength="40" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="typeForm.status">
            <el-radio value="0">正常</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="typeForm.remark" type="textarea" :rows="2" maxlength="200" placeholder="备注（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="typeSaving" @click="onTypeSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 字典数据弹窗 -->
    <el-dialog v-model="dataDialogVisible" :title="dataDialogMode === 'create' ? '新增字典数据' : '编辑字典数据'" width="600px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="dataFormRef" :model="dataForm" :rules="dataRules" label-width="96px" label-position="left" @submit.prevent="onDataSubmit">
        <div class="two-col">
          <el-form-item label="字典标签" prop="dictLabel">
            <el-input v-model="dataForm.dictLabel" placeholder="展示名称" maxlength="100" />
          </el-form-item>
          <el-form-item label="字典键值" prop="dictValue">
            <el-input v-model="dataForm.dictValue" placeholder="存储值" maxlength="100" />
          </el-form-item>
          <el-form-item label="显示排序" prop="dictSort">
            <el-input-number v-model="dataForm.dictSort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="标签样式">
            <el-select v-model="dataForm.listClass" style="width: 100%">
              <el-option v-for="c in LIST_CLASS_OPTIONS" :key="c" :label="c || '默认'" :value="c" />
            </el-select>
          </el-form-item>
          <el-form-item label="是否默认">
            <el-radio-group v-model="dataForm.isDefault">
              <el-radio value="Y">是</el-radio>
              <el-radio value="N">否</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="自定义样式">
            <el-input v-model="dataForm.cssClass" placeholder="cssClass（可选）" maxlength="100" />
          </el-form-item>
        </div>
        <el-form-item label="备注">
          <el-input v-model="dataForm.remark" type="textarea" :rows="2" maxlength="200" placeholder="备注（可选）" />
        </el-form-item>
        <div class="form-tip">所属字典类型：{{ dataForm.dictType || '—' }}</div>
      </el-form>
      <template #footer>
        <el-button @click="dataDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dataSaving" @click="onDataSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.dict-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 16px;
  align-items: start;
}
@media (max-width: 1180px) {
  .dict-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
