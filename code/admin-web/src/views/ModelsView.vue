<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  batchKeyByProvider,
  changeModelStatus,
  createModel,
  deleteModel,
  getModel,
  getModelList,
  updateModel,
} from '../api/ai'
import { getProviderOptions } from '../api/portal'
import type { ModelForm, ModelRow, OptionItem } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { MODEL_CATEGORIES, flagTrue, modelCategoryText, statusText, statusTagType, fmtDateTime } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<ModelRow>(getModelList)

const providers = ref<OptionItem[]>([])
onMounted(async () => {
  try {
    providers.value = await getProviderOptions()
  } catch {
    providers.value = []
  }
})

function providerName(code?: string): string {
  return String(providers.value.find((p) => String(p.value) === code)?.label || code || '—')
}

/**
 * 密钥「已配置」判定：契约 03 v1.1（PM 2027-01-02 裁定取 A，见 docs/07 V3.26）。
 * `apiKey` 出参一律不回显（WRITE_ONLY，掩码也不返回），是否已配置只读显式布尔位
 * `apiKeyConfigured`（后端判据 `api_key IS NOT NULL AND api_key <> ''`）。
 * 已删除 v1.0 的「apiKey 非空即已配置」回落分支——新契约下该值恒空，会把后端漏字段
 * 掩盖成「已配置」；字段缺失时列表按「待配置」保守展示，作为可见的漏字段信号。
 */
function modelKeyConfigured(row: ModelRow | Record<string, unknown>): boolean {
  return (row as ModelRow).apiKeyConfigured === true
}

/** 详情弹窗三态：已配置 / 待配置 / 后端未返回该位（unknown，显示「—」不误判） */
function modelKeyStatus(row: ModelRow | Record<string, unknown>): 'unknown' | 'configured' | 'empty' {
  const flag = (row as ModelRow).apiKeyConfigured
  if (typeof flag === 'boolean') return flag ? 'configured' : 'empty'
  return 'unknown'
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const loadingDetail = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<ModelForm & { apiKeyInput: string }>({
  id: undefined,
  modelName: '',
  modelDescribe: '',
  providerCode: '',
  category: 'chat',
  modelShow: 'N',
  supportsVision: 'N',
  modelDimension: null,
  apiHost: '',
  apiKey: '',
  apiKeyInput: '',
  remark: '',
  sortOrder: 1,
  status: '0',
  maxOutput: null,
})

const rules: FormRules = {
  modelName: [
    { required: true, message: '请填写模型名称', trigger: 'blur' },
    { max: 80, message: '最多 80 个字符', trigger: 'blur' },
  ],
  providerCode: [{ required: true, message: '请选择供应商', trigger: 'change' }],
  category: [{ required: true, message: '请选择类别', trigger: 'change' }],
  modelDimension: [
    {
      validator: (_r, value: unknown, callback) => {
        if (form.category === 'embedding' && (value === null || value === undefined || Number(value) < 1)) {
          callback(new Error('向量类别须填写大于 0 的向量维度'))
        } else callback()
      },
      trigger: 'blur',
    },
  ],
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, {
    id: undefined,
    modelName: '',
    modelDescribe: '',
    providerCode: '',
    category: 'chat',
    modelShow: 'N',
    supportsVision: 'N',
    modelDimension: null,
    apiHost: '',
    apiKey: '',
    apiKeyInput: '',
    remark: '',
    sortOrder: 1,
    status: '0',
    maxOutput: null,
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  dialogVisible.value = true
  loadingDetail.value = true
  try {
    const detail = await getModel(row.id)
    const category = detail.category || 'chat'
    const dimension = detail.modelDimension ?? (category === 'embedding' ? null : null)
    const supportsVision = category === 'chat' ? (flagTrue(detail.supportsVision) ? '1' : '0') : form.supportsVision || '0'
    Object.assign(form, {
      id: detail.id,
      modelName: detail.modelName || '',
      modelDescribe: detail.modelDescribe || '',
      providerCode: detail.providerCode || '',
      category,
      modelShow: flagTrue(detail.modelShow) || detail.modelShow === 'Y' ? 'Y' : 'N',
      supportsVision,
      modelDimension: dimension,
      apiHost: detail.apiHost || '',
      apiKey: '',
      apiKeyInput: '',
      remark: detail.remark || '',
      sortOrder: detail.sortOrder ?? 1,
      status: detail.status ?? '0',
      maxOutput: detail.maxOutput ?? null,
    })
    // 记录当前密钥状态（契约 03 v1.1：只读 apiKeyConfigured 布尔位，不再用 apiKey 空值推断）
    keyStatus.value = modelKeyStatus(detail)
    formRef.value?.clearValidate()
  } catch {
    dialogVisible.value = false
  } finally {
    loadingDetail.value = false
  }
}

const keyStatus = ref<'unknown' | 'configured' | 'empty'>('unknown')

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: ModelForm = {
      id: form.id,
      modelName: form.modelName.trim(),
      modelDescribe: form.modelDescribe?.trim(),
      providerCode: form.providerCode,
      category: form.category,
      modelShow: form.category === 'chat' || form.category === 'embedding' ? form.modelShow : 'N',
      supportsVision: form.category === 'chat' ? form.supportsVision : '0',
      modelDimension: form.category === 'embedding' ? Number(form.modelDimension) : null,
      apiHost: form.apiHost?.trim(),
      remark: form.remark,
      sortOrder: form.sortOrder,
      status: form.status,
      maxOutput: form.maxOutput === null || form.maxOutput === undefined ? null : Number(form.maxOutput),
    }
    if (form.apiKeyInput.trim()) payload.apiKey = form.apiKeyInput.trim()
    if (dialogMode.value === 'create') await createModel(payload)
    else await updateModel(payload)
    showToast(dialogMode.value === 'create' ? '模型已新增' : '模型已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开、已填内容保留 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changeModelStatus(row.id, enabled ? '0' : '1')
    showToast(enabled ? '模型已启用' : '模型已停用（不可被新绑定）', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onToggleShow(row: any, visible: boolean): Promise<void> {
  try {
    const detail = await getModel(row.id)
    const { id: _id, agentCount: _ac, apiKeyConfigured: _ack, createTime: _ct, ...bo } = detail
    await updateModel({ ...bo, id: row.id, modelShow: visible ? 'Y' : 'N' })
    showToast(visible ? '已设为可见' : '已设为隐藏', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除模型「${row.modelName}」？当前已绑定智能体 ${row.agentCount ?? 0} 个，被绑定模型不可删除（以后端守卫为准）。`, {
    title: '删除模型',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteModel([row.id])
    showToast('模型已删除', 'success')
    await load()
  } catch {
    /* 请求层展示后端守卫原因 */
  }
}

/* ---------- 按供应商批量设置密钥 ---------- */
const batchVisible = ref(false)
const batchSaving = ref(false)
const batchForm = reactive({ providerCode: '', apiKey: '' })
const batchRules: FormRules = {
  providerCode: [{ required: true, message: '请选择供应商', trigger: 'change' }],
  apiKey: [{ required: true, message: '请填写 API Key', trigger: 'blur' }],
}
const batchRef = ref<FormInstance>()

function openBatch(): void {
  batchForm.providerCode = ''
  batchForm.apiKey = ''
  batchVisible.value = true
  batchRef.value?.clearValidate()
}

async function onBatchSubmit(): Promise<void> {
  if (batchSaving.value) return
  const valid = await batchRef.value?.validate().catch(() => false)
  if (!valid) return
  batchSaving.value = true
  try {
    await batchKeyByProvider({ providerCode: batchForm.providerCode, apiKey: batchForm.apiKey.trim() })
    showToast(`已为「${providerName(batchForm.providerCode)}」下模型批量设置密钥`, 'success')
    batchVisible.value = false
    batchForm.apiKey = ''
    await load()
  } catch {
    /* 请求层提示；弹窗保留 */
  } finally {
    batchSaving.value = false
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">模型管理</h1>
        <p class="page-head-sub">维护模型接入、密钥与可见范围；密钥按模型配置且不回显，未配置显示「待配置」</p>
      </div>
      <div class="page-head-actions">
        <el-button :disabled="!hasPerm('system:model:edit')" @click="openBatch">按供应商批量设置密钥</el-button>
        <el-button type="primary" :disabled="!hasPerm('system:model:add')" @click="openCreate">新增模型</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="供应商">
          <el-select v-model="query.providerCode" placeholder="全部供应商" clearable>
            <el-option v-for="p in providers" :key="String(p.value)" :label="String(p.label)" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类别">
          <el-select v-model="query.category" placeholder="全部类别" clearable>
            <el-option v-for="c in MODEL_CATEGORIES" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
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
          <el-table-column label="模型" min-width="220" fixed="left">
            <template #default="{ row }">
              <div class="cell-title">{{ row.modelName }}</div>
              <div class="cell-sub">{{ row.modelDescribe || row.remark || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="供应商" width="140">
            <template #default="{ row }">{{ providerName(row.providerCode) }}</template>
          </el-table-column>
          <el-table-column label="类别" width="92">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ modelCategoryText(row.category) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="接入密钥" width="120" align="center">
            <template #default="{ row }">
              <span v-if="modelKeyConfigured(row)" class="pill pill-success">已配置</span>
              <span v-else class="pill pill-warning">待配置</span>
            </template>
          </el-table-column>
          <el-table-column label="最大输出" width="100" align="right">
            <template #default="{ row }">{{ row.maxOutput ?? '—' }}</template>
          </el-table-column>
          <el-table-column label="可见范围" width="110" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.modelShow === 'Y' || flagTrue(row.modelShow)"
                :disabled="!hasPerm('system:model:edit')"
                :aria-label="`切换模型 ${row.modelName} 可见范围`"
                @change="(v) => onToggleShow(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="绑定智能体" width="100" align="right">
            <template #default="{ row }">{{ row.agentCount ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="排序" width="76" align="right">
            <template #default="{ row }">{{ row.sortOrder ?? 0 }}</template>
          </el-table-column>
          <el-table-column label="状态" width="140" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('system:model:edit')"
                :aria-label="`切换模型 ${row.modelName} 状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
              <el-tag :type="statusTagType(row.status)" size="small" style="margin-left: 8px">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="160">
            <template #default="{ row }">{{ row.createTime ? fmtDateTime(row.createTime) : '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:model:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:model:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无模型数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个模型</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增模型' : '编辑模型'" width="640px" class="adm-dialog" :close-on-click-modal="false">
      <div v-loading="loadingDetail">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" @submit.prevent="onSubmit">
          <div class="two-col">
            <el-form-item label="模型名称" prop="modelName">
              <el-input v-model="form.modelName" placeholder="如：qwen-plus" maxlength="80" />
            </el-form-item>
            <el-form-item label="所属供应商" prop="providerCode">
              <el-select v-model="form.providerCode" placeholder="选择供应商" style="width: 100%">
                <el-option v-for="p in providers" :key="String(p.value)" :label="String(p.label)" :value="p.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="类别" prop="category">
              <el-select v-model="form.category" style="width: 100%">
                <el-option v-for="c in MODEL_CATEGORIES" :key="c.value" :label="c.label" :value="c.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="排序">
              <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
            <el-form-item v-if="form.category === 'embedding'" label="向量维度" prop="modelDimension">
              <el-input-number v-model="form.modelDimension" :min="1" :max="65536" controls-position="right" style="width: 100%" />
            </el-form-item>
            <el-form-item v-if="form.category === 'chat'" label="支持识图">
              <el-switch v-model="form.supportsVision" active-value="1" inactive-value="0" />
            </el-form-item>
            <el-form-item v-if="form.category === 'chat' || form.category === 'embedding'" label="可见范围">
              <el-switch v-model="form.modelShow" active-value="Y" inactive-value="N" active-text="可见" inactive-text="隐藏" />
              <div class="form-tip">即基线 model_show：可见 ↔ 开(Y)，隐藏 ↔ 关(N)。</div>
            </el-form-item>
            <el-form-item label="最大输出">
              <el-input-number v-model="form.maxOutput" :min="0" :max="1000000" controls-position="right" style="width: 100%" placeholder="可空" />
            </el-form-item>
          </div>
          <el-form-item label="描述">
            <el-input v-model="form.modelDescribe" type="textarea" :rows="2" maxlength="200" placeholder="模型能力说明（可选）" />
          </el-form-item>
          <el-form-item label="接口地址">
            <el-input v-model="form.apiHost" placeholder="网关地址（可选）" />
            <div class="form-tip">「网关地址」对百炼接入不生效：留空沿用供应商网关；百炼接入下界面保留但实现有限制。</div>
          </el-form-item>
          <el-form-item label="接入密钥">
            <el-input
              v-model="form.apiKeyInput"
              type="password"
              show-password
              autocomplete="new-password"
              :placeholder="dialogMode === 'edit' ? '留空则不修改' : '填写模型 API Key'"
            />
            <div class="form-tip">
              <template v-if="dialogMode === 'edit'">
                当前密钥状态：{{ keyStatus === 'configured' ? '已配置（不回显）' : keyStatus === 'empty' ? '待配置' : '—' }}；留空保存不会覆盖原密钥。
              </template>
              <template v-else>密钥按模型配置，保存后不在页面回显；未配置时列表显示「待配置」。</template>
              「深度思考」「网关地址」对百炼不生效。
            </div>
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
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="loadingDetail" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="batchVisible" title="按供应商批量设置密钥" width="480px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="batchRef" :model="batchForm" :rules="batchRules" label-width="96px" label-position="left" @submit.prevent="onBatchSubmit">
        <el-form-item label="供应商" prop="providerCode">
          <el-select v-model="batchForm.providerCode" placeholder="选择供应商" style="width: 100%">
            <el-option v-for="p in providers" :key="String(p.value)" :label="String(p.label)" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="API Key" prop="apiKey">
          <el-input v-model="batchForm.apiKey" type="password" show-password autocomplete="new-password" placeholder="输入该供应商统一使用的 API Key" />
        </el-form-item>
        <div class="form-tip">将覆盖所选供应商下全部模型的接入密钥；密钥保存后不回显。</div>
      </el-form>
      <template #footer>
        <el-button @click="batchVisible = false">取消</el-button>
        <el-button type="primary" :loading="batchSaving" @click="onBatchSubmit">确认设置</el-button>
      </template>
    </el-dialog>
  </section>
</template>
