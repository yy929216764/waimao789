<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeCategoryStatus,
  createCategory,
  deleteCategory,
  getCategoryList,
  updateCategory,
} from '../api/portal'
import type { CategoryForm, CategoryRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { AGENT_CATEGORY_COLORS, CATEGORY_CODES, fmtDateTime } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<CategoryRow>(getCategoryList)

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<CategoryForm>({
  id: undefined,
  categoryCode: '',
  categoryName: '',
  icon: '',
  description: '',
  sortOrder: 1,
  status: '0',
  remark: '',
})

const rules: FormRules = {
  categoryCode: [{ required: true, message: '请选择分类编码（Slug）', trigger: 'change' }],
  categoryName: [
    { required: true, message: '请填写分类名称', trigger: 'blur' },
    { max: 30, message: '最多 30 个字符', trigger: 'blur' },
  ],
  description: [{ max: 120, message: '最多 120 个字符', trigger: 'blur' }],
  sortOrder: [{ type: 'number', min: 0, max: 9999, message: '排序范围 0–9999', trigger: 'blur' }],
}

const codeOptions = CATEGORY_CODES

const loadedHint = '可调整筛选条件后重试'

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, { id: undefined, categoryCode: '', categoryName: '', icon: '', description: '', sortOrder: 1, status: '0', remark: '' })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: any): void {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id,
    categoryCode: row.categoryCode,
    categoryName: row.categoryName,
    icon: row.icon || '',
    description: row.description || '',
    sortOrder: row.sortOrder ?? 1,
    status: row.status ?? '0',
    remark: row.remark || '',
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: CategoryForm = { ...form, categoryName: form.categoryName.trim() }
    if (dialogMode.value === 'create') await createCategory(payload)
    else await updateCategory(payload)
    showToast(dialogMode.value === 'create' ? '分类已新增' : '分类已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 错误 Toast 已由请求层展示；弹窗不关闭、已填内容保留 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  const next = enabled ? '0' : '1'
  try {
    await changeCategoryStatus(row.id, next)
    showToast(enabled ? '分类已启用' : '分类已停用（其下智能体与导航站点将在前台隐藏）', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<boolean> {
  const ok = await confirmAction(
    `确定删除分类「${row.categoryName}」？停用分类会使其下 AI 智能体与导航站点在前台整体隐藏；删除前请确认无关联内容。`,
    { title: '删除分类', danger: true, confirmText: '确认删除' },
  )
  if (!ok) return false
  try {
    await deleteCategory([row.id])
    showToast('分类已删除', 'success')
    await load()
  } catch {
    /* 错误 Toast 由请求层展示 */
  }
  return false
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">分类管理</h1>
        <p class="page-head-sub">维护 8 套业务场景分类、主题色、排序与前台启用状态（停用后其下智能体与站点在前台隐藏）</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('portal:category:add')" @click="openCreate">新增分类</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="分类名称">
          <el-input v-model="query.categoryName" placeholder="名称关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="正常（启用）" value="0" />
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
          <el-table-column label="分类" min-width="180">
            <template #default="{ row }">
              <div class="cell-main">
                <span class="cell-thumb" :style="{ background: (AGENT_CATEGORY_COLORS[row.categoryCode] || '#045cf2') + '1a', color: AGENT_CATEGORY_COLORS[row.categoryCode] || '#045cf2' }" aria-hidden="true">
                  {{ row.icon || row.categoryName?.slice(0, 1) }}
                </span>
                <div>
                  <div class="cell-title">{{ row.categoryName }}</div>
                  <div class="cell-sub mono">{{ row.categoryCode }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="场景描述" prop="description" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ row.description || '—' }}</template>
          </el-table-column>
          <el-table-column label="在线 / 总数" width="110" align="center">
            <template #default="{ row }">{{ row.siteCount ?? 0 }} 个站点</template>
          </el-table-column>
          <el-table-column label="排序" prop="sortOrder" width="80" align="center" />
          <el-table-column label="前台启用" width="110" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('portal:category:edit')"
                :aria-label="`切换分类 ${row.categoryName} 前台启用`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">{{ row.status === '0' ? '正常' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="150">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:category:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('portal:category:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无分类数据</b>
              <span>{{ loadedHint }}</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个分类</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增分类' : '编辑分类'" width="560px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="分类名称" prop="categoryName">
          <el-input v-model="form.categoryName" placeholder="如：市场洞察" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="分类编码" prop="categoryCode">
          <el-select v-model="form.categoryCode" :disabled="dialogMode === 'edit'" placeholder="选择 8 套固定编码之一" style="width: 100%">
            <el-option v-for="c in codeOptions" :key="c.value" :label="`${c.label}（${c.value}）`" :value="c.value" />
          </el-select>
          <div class="form-tip">编码为 8 套固定主题色之一，决定前台 .cat-* 配色；创建后不可修改，不新增第 9 套色。</div>
        </el-form-item>
        <el-form-item label="图标字符">
          <el-input v-model="form.icon" placeholder="单个字符或 emoji，如 ◎" maxlength="4" />
        </el-form-item>
        <el-form-item label="场景描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="120" show-word-limit placeholder="用于后台与前台分类说明" />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">正常（启用）</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
