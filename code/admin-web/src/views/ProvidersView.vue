<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeProviderStatus,
  createProvider,
  deleteProvider,
  getProviderList,
  updateProvider,
} from '../api/ai'
import type { ProviderForm, ProviderRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { isHttpUrl } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<ProviderRow>(getProviderList)

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<ProviderForm>({
  id: undefined,
  providerName: '',
  providerCode: '',
  providerIcon: '',
  providerDesc: '',
  apiHost: '',
  status: '0',
  sortOrder: 1,
  remark: '',
})

const rules: FormRules = {
  providerName: [
    { required: true, message: '请填写供应商名称', trigger: 'blur' },
    { max: 40, message: '最多 40 个字符', trigger: 'blur' },
  ],
  providerCode: [
    { required: true, message: '请填写供应商编码', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_-]{1,39}$/, message: '编码须为小写字母开头，可含小写字母/数字/下划线/中划线，2–40 位', trigger: 'blur' },
  ],
  apiHost: [
    {
      validator: (_r, value: string, callback) => {
        if (value && !isHttpUrl(value)) callback(new Error('网关地址须为合法 http(s) URL'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, { id: undefined, providerName: '', providerCode: '', providerIcon: '', providerDesc: '', apiHost: '', status: '0', sortOrder: 1, remark: '' })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: any): void {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id,
    providerName: row.providerName,
    providerCode: row.providerCode,
    providerIcon: row.providerIcon || '',
    providerDesc: row.providerDesc || '',
    apiHost: row.apiHost || '',
    status: row.status ?? '0',
    sortOrder: row.sortOrder ?? 1,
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
    const payload: ProviderForm = {
      id: form.id,
      providerName: form.providerName.trim(),
      providerCode: form.providerCode.trim(),
      providerIcon: form.providerIcon?.trim(),
      providerDesc: form.providerDesc?.trim(),
      apiHost: form.apiHost?.trim(),
      status: form.status,
      sortOrder: form.sortOrder,
      remark: form.remark,
    }
    if (dialogMode.value === 'create') await createProvider(payload)
    else await updateProvider(payload)
    showToast(dialogMode.value === 'create' ? '供应商已新增' : '供应商已保存', 'success')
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
    await changeProviderStatus(row.id, enabled ? '0' : '1')
    showToast(enabled ? '供应商已启用' : '供应商已停用', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const refText = `当前引用：模型 ${row.modelCount ?? 0} 个、绑定智能体 ${row.agentCount ?? 0} 个。存在模型或智能体引用时禁止删除。`
  const ok = await confirmAction(`确定删除模型供应商「${row.providerName}」？${refText}`, {
    title: '删除模型供应商',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteProvider([row.id])
    showToast('供应商已删除', 'success')
    await load()
  } catch {
    /* 请求层展示后端守卫原因 */
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">模型供应商</h1>
        <p class="page-head-sub">管理 AI 接入渠道与网关地址；供应商不配置密钥（密钥仅在模型上配置），停用或删除前提示引用数量</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('system:provider:add')" @click="openCreate">新增供应商</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="供应商名称">
          <el-input v-model="query.providerName" placeholder="名称关键词" clearable @keyup.enter="search" />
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
          <el-table-column label="供应商" min-width="210">
            <template #default="{ row }">
              <div class="cell-main">
                <span class="cell-thumb" aria-hidden="true">{{ row.providerIcon || row.providerName?.slice(0, 1) }}</span>
                <div style="min-width: 0">
                  <div class="cell-title">{{ row.providerName }}</div>
                  <div class="cell-sub mono">{{ row.providerCode }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="说明" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.providerDesc || row.remark || '—' }}</template>
          </el-table-column>
          <el-table-column label="网关地址" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="mono">{{ row.apiHost || '—' }}</span>
              <div v-if="row.providerCode === 'bailian'" class="cell-sub">百炼接入下「网关地址」暂不生效</div>
            </template>
          </el-table-column>
          <el-table-column label="模型数" width="90" align="right">
            <template #default="{ row }">{{ row.modelCount ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="绑定智能体数" width="120" align="right">
            <template #default="{ row }">{{ row.agentCount ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="状态" width="150" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:provider:edit')"
                :aria-label="`切换供应商 ${row.providerName} 状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
              <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small" style="margin-left: 8px">{{ row.status === '0' ? '正常' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:provider:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:provider:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无供应商数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个供应商</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增模型供应商' : '编辑模型供应商'" width="600px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="供应商名称" prop="providerName">
          <el-input v-model="form.providerName" placeholder="如：阿里云百炼" maxlength="40" />
        </el-form-item>
        <el-form-item label="供应商编码" prop="providerCode">
          <el-input v-model="form.providerCode" placeholder="如：bailian" maxlength="40" :disabled="dialogMode === 'edit'" />
          <div class="form-tip">小写字母开头，用于模型 / 智能体按 providerCode 绑定；创建后不建议修改。</div>
        </el-form-item>
        <div class="two-col">
          <el-form-item label="图标字符">
            <el-input v-model="form.providerIcon" placeholder="单个字符或 emoji" maxlength="4" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
        </div>
        <el-form-item label="说明">
          <el-input v-model="form.providerDesc" type="textarea" :rows="2" maxlength="120" placeholder="供应商说明" />
        </el-form-item>
        <el-form-item label="网关地址" prop="apiHost">
          <el-input v-model="form.apiHost" placeholder="https://（可选）" />
          <div class="form-tip">百炼接入下「网关地址」暂不生效（界面保留，实现有限制）。供应商不配置密钥，密钥仅在模型上配置。</div>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">正常</el-radio>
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
