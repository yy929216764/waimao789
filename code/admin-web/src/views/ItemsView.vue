<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeAgentHome,
  changeAgentPublishStatus,
  createAgent,
  deleteAgent,
  getAgent,
  getAgentList,
  getCategoryOptions,
  getMcpOptions,
  getProviderOptions,
  updateAgent,
} from '../api/portal'
import { getModelOptions } from '../api/ai'
import type { AgentAdminRow, AgentSaveForm, CategoryRow, FieldOption, OptionItem } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { AGENT_CATEGORY_COLORS, fieldOptionsToText, parseFieldOptions, parseTags, publishStatusText, publishStatusType, outputFormatText, quotaTypeText } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<AgentAdminRow>(getAgentList)

const categories = ref<CategoryRow[]>([])
const providers = ref<OptionItem[]>([])
const mcpOptions = ref<Array<{ id: number; name: string; type?: string; status?: string }>>([])
const modelOptions = ref<Array<{ id: number | string; modelName: string; providerCode?: string }>>([])

onMounted(async () => {
  try {
    ;[categories.value, providers.value, mcpOptions.value] = await Promise.all([
      getCategoryOptions(),
      getProviderOptions(),
      getMcpOptions(),
    ])
  } catch {
    /* 选项加载失败不阻塞列表；请求层已提示 */
  }
})

interface AgentFieldEdit {
  fieldKey: string
  fieldLabel: string
  fieldType: 'text' | 'textarea' | 'number' | 'select'
  required: boolean
  placeholder?: string
  defaultValue?: string
  options: FieldOption[]
  optionsText?: string
  minValue?: number | null
  maxValue?: number | null
  sortOrder?: number
}
interface AgentFormState {
  id?: number
  slug: string
  agentName: string
  subtitle: string
  summary: string
  icon: string
  categoryCode: string
  outputFormat: string
  pointsPerCall: number
  quotaType: string
  quotaCount: number
  homeFlag: boolean
  homeSort: number
  publishStatus: string
  modelId: string | null
  providerCode: string
  enableThinking: boolean
  mcpToolIds: string[]
  sortOrder: number
  description: string
  highlightsText: string
  tagsText: string
  systemPrompt: string
  platformAppCode: string
  /** 契约 v1.1 §13.6：'0' 基线编排（A，默认）/ '1' 百炼应用（B） */
  accessMode: '0' | '1'
  timeoutSeconds: number
  remark: string
  fields: AgentFieldEdit[]
}

/** 契约 v1.1：模式 B 锁定供应商编码与置灰注记 */
const BAILIAN_PROVIDER = 'qianwen'
const MAINTAINED_BY_BAILIAN = '由百炼平台侧维护'
const PLATFORM_APP_CODE_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{7,99}$/

function emptyForm(): AgentFormState {
  return {
    id: undefined,
    slug: '',
    agentName: '',
    subtitle: '',
    summary: '',
    icon: '',
    categoryCode: '',
    outputFormat: '0',
    pointsPerCall: 5,
    quotaType: '0',
    quotaCount: 2,
    homeFlag: false,
    homeSort: 0,
    publishStatus: '1',
    modelId: null,
    providerCode: '',
    enableThinking: false,
    mcpToolIds: [],
    sortOrder: 1,
    description: '',
    highlightsText: '',
    tagsText: '',
    systemPrompt: '',
    platformAppCode: '',
    accessMode: '0',
    timeoutSeconds: 120,
    remark: '',
    fields: [],
  }
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const loadingDetail = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<AgentFormState>(emptyForm())

const rules: FormRules = {
  agentName: [
    { required: true, message: '请填写智能体名称', trigger: 'blur' },
    { max: 40, message: '最多 40 个字符', trigger: 'blur' },
  ],
  slug: [
    { required: true, message: '请填写平台调用编码', trigger: 'blur' },
    { pattern: /^[a-z0-9][a-z0-9-]{1,79}$/, message: '小写字母/数字/中划线，2–80 位', trigger: 'blur' },
  ],
  categoryCode: [{ required: true, message: '请选择业务场景分类', trigger: 'change' }],
  outputFormat: [{ required: true, message: '请选择输出格式', trigger: 'change' }],
  providerCode: [{ required: true, message: '请选择能力提供方（模型供应商）', trigger: 'change' }],
  pointsPerCall: [{ type: 'number', min: 0, max: 9999, message: '单次积分 0–9999 整数', trigger: 'blur' }],
  quotaCount: [{ type: 'number', min: 0, max: 100000, message: '免费额度 0–100000 整数', trigger: 'blur' }],
}

const FIELD_KEY_RE = /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/

const isModeB = computed(() => form.accessMode === '1')

async function loadModels(providerCode?: string): Promise<void> {
  if (!providerCode) {
    modelOptions.value = []
    return
  }
  try {
    modelOptions.value = await getModelOptions({ category: 'chat', providerCode })
  } catch {
    modelOptions.value = []
  }
}

async function onProviderChange(): Promise<void> {
  if (isModeB.value) return
  form.modelId = null
  await loadModels(form.providerCode)
}

/** 切到 B：供应商锁定 qianwen；切回 A：恢复可编辑（置灰字段值保留原绑定） */
async function onAccessModeChange(): Promise<void> {
  if (isModeB.value) {
    form.providerCode = BAILIAN_PROVIDER
    await loadModels(BAILIAN_PROVIDER)
  } else {
    form.providerCode = form.providerCode === BAILIAN_PROVIDER ? '' : form.providerCode
    modelOptions.value = []
  }
}

/** 契约 v1.1 §13.6 前端预检（服务端终判，文案一致） */
function validateAgentMode(): string {
  const timeout = Number(form.timeoutSeconds)
  if (!Number.isInteger(timeout) || timeout < 30 || timeout > 600) return '超时秒数超出范围（30-600）'
  if (isModeB.value) {
    const app = (form.platformAppCode || '').trim()
    if (!app) return '平台应用编码不能为空'
    if (!PLATFORM_APP_CODE_RE.test(app)) return '平台应用编码格式不正确'
    if (form.providerCode !== BAILIAN_PROVIDER) return '百炼应用模式仅支持阿里云百炼供应商'
  }
  return ''
}

function newField(): AgentFieldEdit {
  return {
    fieldKey: '',
    fieldLabel: '',
    fieldType: 'text',
    required: false,
    placeholder: '',
    defaultValue: '',
    options: [],
    optionsText: '',
    minValue: null,
    maxValue: null,
    sortOrder: 0,
  }
}
function addField(): void {
  form.fields.push(newField())
}
function removeField(idx: number): void {
  form.fields.splice(idx, 1)
}
function moveField(idx: number, dir: -1 | 1): void {
  const target = idx + dir
  if (target < 0 || target >= form.fields.length) return
  const tmp = form.fields[idx]
  form.fields[idx] = form.fields[target]
  form.fields[target] = tmp
}

function validateFields(): string {
  const keys = new Set<string>()
  for (let i = 0; i < form.fields.length; i++) {
    const f = form.fields[i]
    const n = i + 1
    if (!f.fieldKey || !FIELD_KEY_RE.test(f.fieldKey)) return `第 ${n} 个输入字段：字段键须以字母开头，由字母/数字/下划线组成，长度 1–40`
    if (keys.has(f.fieldKey)) return `第 ${n} 个输入字段：字段键「${f.fieldKey}」重复`
    keys.add(f.fieldKey)
    if (!f.fieldLabel || !f.fieldLabel.trim()) return `第 ${n} 个输入字段：字段名称必填`
    if (!['text', 'textarea', 'number', 'select'].includes(f.fieldType)) return `第 ${n} 个输入字段：类型不合法`
    if (f.fieldType === 'select') {
      const opts = parseTags(f.optionsText)
      if (!opts.length) return `第 ${n} 个输入字段：下拉类型至少配置一个选项`
      if (new Set(opts).size !== opts.length) return `第 ${n} 个输入字段：下拉选项不能重复`
    }
    if (f.fieldType === 'number' && f.minValue !== null && f.minValue !== undefined && f.maxValue !== null && f.maxValue !== undefined && Number(f.minValue) > Number(f.maxValue)) {
      return `第 ${n} 个输入字段：最小值不能大于最大值`
    }
  }
  return ''
}

function toBool(value: unknown): boolean {
  return value === true || value === 'true' || value === 'Y' || value === '1' || value === 1
}

function fillForm(detail: Awaited<ReturnType<typeof getAgent>>): void {
  Object.assign(form, {
    id: detail.id,
    slug: detail.slug || '',
    agentName: detail.agentName || '',
    subtitle: detail.subtitle || '',
    summary: detail.summary || '',
    icon: detail.icon || '',
    categoryCode: detail.categoryCode || '',
    outputFormat: detail.outputFormat !== undefined && detail.outputFormat !== null ? String(detail.outputFormat) : '0',
    pointsPerCall: detail.pointsPerCall ?? 0,
    quotaType: detail.quotaType !== undefined && detail.quotaType !== null ? String(detail.quotaType) : '0',
    quotaCount: detail.quotaCount ?? 0,
    homeFlag: toBool(detail.homeFlag),
    homeSort: detail.homeSort ?? 0,
    publishStatus: detail.publishStatus !== undefined && detail.publishStatus !== null ? String(detail.publishStatus) : '1',
    modelId: detail.modelId !== undefined && detail.modelId !== null && String(detail.modelId) !== '' ? String(detail.modelId) : null,
    providerCode: detail.providerCode || '',
    enableThinking: toBool(detail.enableThinking),
    mcpToolIds: Array.isArray(detail.mcpToolIds) ? detail.mcpToolIds.map((x) => String(x)) : [],
    sortOrder: detail.sortOrder ?? 1,
    description: detail.description || '',
    highlightsText: (detail.highlights || []).join('，'),
    tagsText: (detail.tags || []).join('，'),
    systemPrompt: detail.systemPrompt || '',
    platformAppCode: detail.platformAppCode || '',
    accessMode: detail.accessMode === '1' ? '1' : '0',
    timeoutSeconds: Number(detail.timeoutSeconds ?? 120) || 120,
    remark: detail.remark || '',
    fields: (detail.fields || []).map((f) => ({
      fieldKey: f.fieldKey,
      fieldLabel: f.fieldLabel,
      fieldType: f.fieldType,
      required: toBool(f.required),
      placeholder: f.placeholder || '',
      defaultValue: f.defaultValue || '',
      options: f.options || [],
      optionsText: fieldOptionsToText(f.options),
      minValue: f.minValue ?? null,
      maxValue: f.maxValue ?? null,
      sortOrder: f.sortOrder,
    })),
  })
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, emptyForm())
  modelOptions.value = []
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  dialogVisible.value = true
  loadingDetail.value = true
  try {
    const detail = await getAgent(row.id)
    fillForm(detail)
    await loadModels(detail.providerCode)
    if (detail.modelId && !modelOptions.value.some((m) => String(m.id) === String(detail.modelId))) {
      modelOptions.value.push({ id: detail.modelId, modelName: detail.modelName || `模型 #${detail.modelId}`, providerCode: detail.providerCode })
    }
    formRef.value?.clearValidate()
  } catch {
    dialogVisible.value = false
  } finally {
    loadingDetail.value = false
  }
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const fieldError = validateFields()
  if (fieldError) {
    showToast(fieldError, 'error')
    return
  }
  const modeError = validateAgentMode()
  if (modeError) {
    showToast(modeError, 'error')
    return
  }
  saving.value = true
  try {
    const payload: AgentSaveForm = {
      id: form.id,
      slug: form.slug?.trim() || undefined,
      agentName: form.agentName.trim(),
      subtitle: form.subtitle?.trim(),
      summary: form.summary?.trim(),
      icon: form.icon?.trim(),
      categoryCode: form.categoryCode,
      outputFormat: form.outputFormat,
      pointsPerCall: form.pointsPerCall,
      quotaType: form.quotaType,
      quotaCount: form.quotaCount,
      homeFlag: form.homeFlag,
      homeSort: form.homeFlag ? Number(form.homeSort ?? 0) : 0,
      publishStatus: form.publishStatus,
      modelId: form.modelId || null,
      providerCode: form.providerCode,
      enableThinking: form.enableThinking,
      mcpToolIds: form.mcpToolIds || [],
      sortOrder: form.sortOrder,
      description: form.description,
      highlights: parseTags(form.highlightsText),
      tags: parseTags(form.tagsText),
      systemPrompt: form.systemPrompt,
      platformAppCode: form.platformAppCode?.trim(),
      accessMode: form.accessMode,
      timeoutSeconds: Number(form.timeoutSeconds) || 120,
      remark: form.remark,
      fields: form.fields.map((f, i) => ({
        fieldKey: f.fieldKey.trim(),
        fieldLabel: f.fieldLabel.trim(),
        fieldType: f.fieldType,
        required: f.required,
        placeholder: f.placeholder || '',
        defaultValue: f.defaultValue || '',
        options: f.fieldType === 'select' ? parseFieldOptions(f.optionsText) : [],
        minValue: f.fieldType === 'number' && f.minValue !== undefined ? f.minValue : null,
        maxValue: f.fieldType === 'number' && f.maxValue !== undefined ? f.maxValue : null,
        sortOrder: i + 1,
      })),
    }
    if (dialogMode.value === 'create') await createAgent(payload)
    else await updateAgent(payload)
    showToast(dialogMode.value === 'create' ? 'AI 工具已新增' : 'AI 工具已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开、内容保留 */
  } finally {
    saving.value = false
  }
}

async function onTogglePublish(row: any, online: boolean): Promise<void> {
  try {
    await changeAgentPublishStatus(row.id, online ? '0' : '2')
    showToast(online ? '已上架，前台同步可见' : '已下架，前台不再展示', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

const homeDialog = reactive({ visible: false, saving: false, id: 0, agentName: '', homeFlag: false, homeSort: 0 })
function openHome(row: any): void {
  Object.assign(homeDialog, { visible: true, saving: false, id: row.id, agentName: row.agentName, homeFlag: toBool(row.homeFlag), homeSort: row.homeSort ?? 0 })
}
async function saveHome(): Promise<void> {
  if (homeDialog.saving) return
  homeDialog.saving = true
  try {
    await changeAgentHome(homeDialog.id, homeDialog.homeFlag, Number(homeDialog.homeSort ?? 0))
    showToast('首页固定位已更新', 'success')
    homeDialog.visible = false
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    homeDialog.saving = false
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除 AI 工具「${row.agentName}」？删除后前台 AI 工具目录与全局搜索将不再展示，历史调用记录保留。`, {
    title: '删除 AI 工具',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteAgent([row.id])
    showToast('AI 工具已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

function providerName(code?: string): string {
  return String(providers.value.find((p) => p.value === code)?.label || code || '—')
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">AI 工具管理</h1>
        <p class="page-head-sub">智能体上下架、定价、免费额度、输入字段可视化配置与 AI 接入配置</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('portal:agent:add')" @click="openCreate">新增 AI 工具</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="AI 工具">
          <el-input v-model="query.agentName" placeholder="名称关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.categoryCode" placeholder="全部分类" clearable>
            <el-option v-for="c in categories" :key="c.categoryCode" :label="c.categoryName" :value="c.categoryCode" />
          </el-select>
        </el-form-item>
        <el-form-item label="供应商">
          <el-select v-model="query.providerCode" placeholder="全部供应商" clearable>
            <el-option v-for="p in providers" :key="String(p.value)" :label="String(p.label)" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="接入模式">
          <el-select v-model="query.accessMode" placeholder="全部模式" clearable>
            <el-option label="A 基线编排" value="0" />
            <el-option label="B 百炼应用" value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.publishStatus" placeholder="全部" clearable>
            <el-option label="已上架" value="0" />
            <el-option label="草稿" value="1" />
            <el-option label="已下架" value="2" />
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
          <el-table-column label="AI 工具" min-width="220" fixed="left">
            <template #default="{ row }">
              <div class="cell-main">
                <span class="cell-thumb" :style="{ background: (AGENT_CATEGORY_COLORS[row.categoryCode] || '#045cf2') + '1a', color: AGENT_CATEGORY_COLORS[row.categoryCode] || '#045cf2' }" aria-hidden="true">
                  {{ row.icon || row.agentName?.slice(0, 1) }}
                </span>
                <div style="min-width: 0">
                  <div class="cell-title">{{ row.agentName }}</div>
                  <div class="cell-sub">{{ row.subtitle || row.slug || '—' }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="分类" width="110">
            <template #default="{ row }">{{ row.categoryName || row.categoryCode || '—' }}</template>
          </el-table-column>
          <el-table-column label="输出格式" width="116">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ outputFormatText(row.outputFormat) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="价格与免费额度" min-width="150">
            <template #default="{ row }">
              <div>{{ row.pointsPerCall ?? 0 }} 积分 / 次</div>
              <div class="cell-sub">免费额度：{{ quotaTypeText(row.quotaType) }} {{ row.quotaType === '2' ? '' : (row.quotaCount ?? 0) + ' 次' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="模型接入" min-width="160">
            <template #default="{ row }">
              <div>
                <el-tag v-if="String(row.accessMode ?? '0') === '1'" type="warning" size="small" effect="plain">B 百炼应用</el-tag>
                <el-tag v-else size="small" effect="plain">A 基线编排</el-tag>
              </div>
              <div v-if="String(row.accessMode ?? '0') === '1'" class="cell-sub mono" :title="row.platformAppCode">appid {{ row.platformAppCode || '—' }}</div>
              <div v-else class="cell-sub">{{ row.modelName || '供应商默认模型' }}</div>
              <div class="cell-sub">{{ row.providerName || providerName(row.providerCode) }} · 超时 {{ row.timeoutSeconds ?? 120 }}s</div>
            </template>
          </el-table-column>
          <el-table-column label="推理与工具" min-width="120">
            <template #default="{ row }">
              <el-tag :type="toBool(row.enableThinking) ? 'warning' : 'info'" size="small">深度思考 {{ toBool(row.enableThinking) ? '开' : '关' }}</el-tag>
              <div class="cell-sub">MCP 工具 {{ (row.mcpToolIds || []).length }} 个</div>
            </template>
          </el-table-column>
          <el-table-column label="热度与评分" width="110">
            <template #default="{ row }">
              <div>热度 {{ row.heatScore ?? 0 }}</div>
              <div class="cell-sub">评分 {{ row.rating ?? 0 }} · 调用 {{ row.invocationCount ?? 0 }}</div>
            </template>
          </el-table-column>
          <el-table-column label="首页固定位" width="110" align="center">
            <template #default="{ row }">
              <span v-if="toBool(row.homeFlag)" class="pill pill-brand">展示中 · {{ row.homeSort ?? 0 }}</span>
              <span v-else class="muted-text">不展示</span>
            </template>
          </el-table-column>
          <el-table-column label="上架" width="84" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.publishStatus === '0' || row.publishStatus === 'online'"
                :disabled="!hasPerm('portal:agent:edit')"
                :aria-label="`切换 ${row.agentName} 上架状态`"
                @change="(v) => onTogglePublish(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="publishStatusType(row.publishStatus)" size="small">{{ publishStatusText(row.publishStatus) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="210" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:agent:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="primary" :disabled="!hasPerm('portal:agent:edit')" @click="openHome(row)">首页位</el-button>
              <el-button link type="danger" :disabled="!hasPerm('portal:agent:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无 AI 工具数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个 AI 工具</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增 AI 工具' : '编辑 AI 工具'" width="900px" top="4vh" class="adm-dialog" :close-on-click-modal="false">
      <div v-loading="loadingDetail">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" @submit.prevent="onSubmit">
          <div class="panel-title" style="margin-top: 0">基本信息</div>
          <div class="two-col">
            <el-form-item label="AI 工具名称" prop="agentName">
              <el-input v-model="form.agentName" placeholder="如：海外市场洞察助手" maxlength="40" />
            </el-form-item>
            <el-form-item :label="isModeB ? '平台应用编码（App ID）' : '平台调用编码'" :required="isModeB">
              <el-input v-model="form.platformAppCode" :placeholder="isModeB ? '百炼应用 App ID（8–100 位字母/数字/下划线/连字符）' : '宿主机调用编码（可选）'" maxlength="100" />
              <div v-if="isModeB" class="form-tip">模式 B 必填：百炼平台已编排应用的 App ID，作为调用依据。</div>
            </el-form-item>
            <el-form-item label="副标题">
              <el-input v-model="form.subtitle" placeholder="一句话卖点" maxlength="60" />
            </el-form-item>
            <el-form-item label="图标字符">
              <el-input v-model="form.icon" placeholder="单个字符或 emoji" maxlength="4" />
            </el-form-item>
            <el-form-item label="业务场景分类" prop="categoryCode">
              <el-select v-model="form.categoryCode" placeholder="选择分类" style="width: 100%">
                <el-option v-for="c in categories" :key="c.categoryCode" :label="`${c.categoryName}（${c.categoryCode}）`" :value="c.categoryCode" />
              </el-select>
            </el-form-item>
            <el-form-item label="输出格式" prop="outputFormat">
              <el-select v-model="form.outputFormat" placeholder="选择输出格式" style="width: 100%">
                <el-option label="Markdown 报告" value="0" />
                <el-option label="HTML 看板" value="1" />
              </el-select>
            </el-form-item>
            <el-form-item label="单次积分价格" prop="pointsPerCall">
              <el-input-number v-model="form.pointsPerCall" :min="0" :max="9999" controls-position="right" style="width: 100%" />
              <div class="form-tip">规则计算 / 模板类工具可设为 0，仅走免费额度</div>
            </el-form-item>
            <el-form-item label="排序">
              <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
            <el-form-item label="免费额度类型" prop="quotaType">
              <el-select v-model="form.quotaType" style="width: 100%">
                <el-option label="每日额度" value="0" />
                <el-option label="总量额度" value="1" />
                <el-option label="不限" value="2" />
              </el-select>
            </el-form-item>
            <el-form-item label="免费额度次数" prop="quotaCount">
              <el-input-number v-model="form.quotaCount" :min="0" :max="100000" controls-position="right" style="width: 100%" :disabled="form.quotaType === '2'" />
            </el-form-item>
            <el-form-item label="发布状态">
              <el-radio-group v-model="form.publishStatus">
                <el-radio value="1">草稿</el-radio>
                <el-radio value="0">上架</el-radio>
                <el-radio value="2">下架</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="首页固定位">
              <el-switch v-model="form.homeFlag" />
              <el-input-number v-if="form.homeFlag" v-model="form.homeSort" :min="0" :max="999" size="small" controls-position="right" style="margin-left: 8px; width: 110px" />
            </el-form-item>
          </div>
          <el-form-item label="简介">
            <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="列表卡片简介" />
          </el-form-item>
          <el-form-item label="详细描述">
            <el-input v-model="form.description" type="textarea" :rows="3" placeholder="详情页描述" />
          </el-form-item>
          <div class="two-col">
            <el-form-item label="亮点">
              <el-input v-model="form.highlightsText" placeholder="多条用逗号分隔" />
            </el-form-item>
            <el-form-item label="标签">
              <el-input v-model="form.tagsText" placeholder="多条用逗号分隔" />
            </el-form-item>
          </div>

          <div class="panel-title">AI 接入配置</div>
          <div class="two-col">
            <el-form-item label="接入模式">
              <el-radio-group v-model="form.accessMode" @change="onAccessModeChange">
                <el-radio value="0">A 基线编排</el-radio>
                <el-radio value="1">B 百炼应用</el-radio>
              </el-radio-group>
              <div class="form-tip">{{ isModeB ? 'B：直接调用阿里云百炼平台已编排应用；提示词/模型/MCP 由百炼平台侧维护。' : 'A：平台侧「提示词 + 模型（+MCP）」编排调用（默认）。' }}</div>
            </el-form-item>
            <el-form-item label="超时秒数" prop="timeoutSeconds">
              <el-input-number v-model="form.timeoutSeconds" :min="30" :max="600" :step="30" controls-position="right" style="width: 100%" />
              <div class="form-tip">单智能体调用超时 30–600 秒，默认 120；复杂 Agent 编排可放宽（A/B 均生效）。</div>
            </el-form-item>
            <el-form-item label="能力提供方" prop="providerCode">
              <el-select v-model="form.providerCode" placeholder="选择模型供应商" style="width: 100%" :disabled="isModeB" @change="onProviderChange">
                <el-option v-for="p in providers" :key="String(p.value)" :label="String(p.label)" :value="p.value" />
              </el-select>
              <div v-if="isModeB" class="form-tip">{{ MAINTAINED_BY_BAILIAN }}：模式 B 固定为阿里云百炼（qianwen）。</div>
            </el-form-item>
            <el-form-item label="绑定对话模型">
              <el-select v-model="form.modelId" placeholder="留空表示使用供应商默认对话模型" clearable style="width: 100%" :disabled="isModeB || !form.providerCode">
                <el-option v-for="m in modelOptions" :key="String(m.id)" :label="m.modelName" :value="String(m.id)" />
              </el-select>
              <div class="form-tip">{{ isModeB ? MAINTAINED_BY_BAILIAN : '按所选供应商过滤，仅展示已启用的对话模型；留空使用供应商默认对话模型。' }}</div>
            </el-form-item>
            <el-form-item label="深度思考">
              <el-switch v-model="form.enableThinking" :disabled="isModeB" />
              <div class="form-tip">{{ isModeB ? MAINTAINED_BY_BAILIAN : '百炼接入下「深度思考」暂不生效（界面保留，实现有限制）。' }}</div>
            </el-form-item>
            <el-form-item label="可调用 MCP 工具">
              <el-select v-model="form.mcpToolIds" multiple collapse-tags collapse-tags-tooltip placeholder="选择可调用的 MCP 工具" style="width: 100%" :disabled="isModeB">
                <el-option
                  v-for="m in mcpOptions"
                  :key="m.id"
                  :label="`${m.name}${m.status && m.status !== 'ENABLED' ? '（已停用）' : ''}`"
                  :value="String(m.id)"
                  :disabled="m.status ? m.status !== 'ENABLED' : false"
                />
              </el-select>
              <div class="form-tip">{{ isModeB ? MAINTAINED_BY_BAILIAN : '仅可勾选已启用的 MCP 工具；未列出的工具请先在「MCP 工具」中启用。' }}</div>
            </el-form-item>
          </div>
          <el-form-item label="系统提示词">
            <el-input v-model="form.systemPrompt" type="textarea" :rows="3" :placeholder="isModeB ? MAINTAINED_BY_BAILIAN : '模型系统提示词（可选）'" :disabled="isModeB" />
            <div v-if="isModeB" class="form-tip">{{ MAINTAINED_BY_BAILIAN }}；保存时忽略本区置灰字段提交值、保留库中原值。</div>
          </el-form-item>

          <div class="panel-title">
            <span>输入字段配置</span>
            <el-button size="small" type="primary" plain @click="addField">+ 添加字段</el-button>
          </div>
          <div v-if="!form.fields.length" class="state-block" style="padding: 14px">尚未配置输入字段；前台运行卡将不展示输入表单。</div>
          <div v-for="(f, idx) in form.fields" :key="idx" class="field-row">
            <div style="width: 100%; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
              <el-input v-model="f.fieldKey" placeholder="字段键（字母开头）" maxlength="40" />
              <el-input v-model="f.fieldLabel" placeholder="显示名称" maxlength="40" />
              <el-select v-model="f.fieldType" placeholder="类型">
                <el-option label="单行文本" value="text" />
                <el-option label="多行文本" value="textarea" />
                <el-option label="数字" value="number" />
                <el-option label="下拉选择" value="select" />
              </el-select>
              <div style="display: flex; align-items: center; gap: 6px; justify-content: flex-end">
                <el-switch v-model="f.required" active-text="必填" />
                <el-button :disabled="idx === 0" size="small" title="上移" @click="moveField(idx, -1)">↑</el-button>
                <el-button :disabled="idx === form.fields.length - 1" size="small" title="下移" @click="moveField(idx, 1)">↓</el-button>
                <el-button type="danger" plain size="small" @click="removeField(idx)">删</el-button>
              </div>
              <el-input v-model="f.placeholder" placeholder="占位提示（可选）" />
              <el-input v-model="f.defaultValue" placeholder="默认值（可选）" />
              <template v-if="f.fieldType === 'number'">
                <el-input-number v-model="f.minValue" placeholder="最小值" controls-position="right" style="width: 100%" />
                <el-input-number v-model="f.maxValue" placeholder="最大值" controls-position="right" style="width: 100%" />
              </template>
              <el-input v-else-if="f.fieldType === 'select'" v-model="f.optionsText" placeholder="下拉选项，逗号分隔（必填，不可重复）" style="grid-column: span 2" />
              <div v-else class="muted-text" style="display: flex; align-items: center">字段键：^[a-zA-Z][a-zA-Z0-9_]{0,39}$</div>
            </div>
          </div>

          <el-form-item label="备注" style="margin-top: 14px">
            <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="可选" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="loadingDetail" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="homeDialog.visible" title="首页固定位" width="440px" class="adm-dialog">
      <div class="muted-text" style="margin-bottom: 12px">调整「{{ homeDialog.agentName }}」是否展示在门户首页 AI 工具固定区及排序。</div>
      <el-form label-width="96px" label-position="left">
        <el-form-item label="首页展示">
          <el-switch v-model="homeDialog.homeFlag" />
        </el-form-item>
        <el-form-item v-if="homeDialog.homeFlag" label="展示排序">
          <el-input-number v-model="homeDialog.homeSort" :min="0" :max="999" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="homeDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="homeDialog.saving" @click="saveHome">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
