<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeMcpToolStatus,
  createMcpTool,
  deleteMcpTool,
  getMcpTool,
  getMcpToolList,
  getMcpToolReferences,
  testMcpTool,
  updateMcpTool,
} from '../api/ai'
import type { McpToolForm, McpToolRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime, isHttpUrl, safeJsonObject } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<McpToolRow>(getMcpToolList)

const TYPE_OPTIONS = [
  { value: 'LOCAL', label: '本地命令行（STDIO）' },
  { value: 'REMOTE', label: '远程服务（Streamable HTTP）' },
  { value: 'BUILTIN', label: '内置工具' },
]

function typeText(type?: string): string {
  return TYPE_OPTIONS.find((t) => t.value === type)?.label.split('（')[0] || type || '—'
}

function transportText(type?: string): string {
  if (type === 'LOCAL') return 'STDIO'
  if (type === 'REMOTE') return 'Streamable HTTP'
  if (type === 'BUILTIN') return '内置'
  return '—'
}

function cfgOf(row: McpToolRow): Record<string, unknown> {
  return safeJsonObject(row.configJson)
}

function endpointText(row: any): string {
  const cfg = cfgOf(row)
  if (row.type === 'REMOTE') return typeof cfg.baseUrl === 'string' && cfg.baseUrl ? cfg.baseUrl : '—'
  if (row.type === 'LOCAL') {
    const command = typeof cfg.command === 'string' ? cfg.command : ''
    const args = Array.isArray(cfg.args) ? cfg.args.map((x) => String(x)) : []
    return command ? `${command} ${args.join(' ')}`.trim() : '—'
  }
  return '—'
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const loadingDetail = ref(false)
const testingId = ref<number | null>(null)
const formRef = ref<FormInstance>()

interface McpFormState {
  id?: number
  name: string
  description: string
  type: string
  status: string
  /** REMOTE */
  baseUrl: string
  bearerKeyInput: string
  /** LOCAL */
  command: string
  argsText: string
  /** 编辑回写保留：原配置中未在表单呈现的字段（如已有 bearerKey、其他键） */
  originalConfig: Record<string, unknown>
  originalBearerKey: string
  configMissing: boolean
}

function emptyForm(): McpFormState {
  return {
    id: undefined,
    name: '',
    description: '',
    type: 'REMOTE',
    status: 'ENABLED',
    baseUrl: '',
    bearerKeyInput: '',
    command: '',
    argsText: '',
    originalConfig: {},
    originalBearerKey: '',
    configMissing: false,
  }
}

const form = reactive<McpFormState>(emptyForm())

const rules: FormRules = {
  name: [
    { required: true, message: '请填写工具名称', trigger: 'blur' },
    { max: 200, message: '最多 200 个字符', trigger: 'blur' },
  ],
  type: [{ required: true, message: '请选择工具类型', trigger: 'change' }],
  baseUrl: [
    {
      validator: (_r, value: string, callback) => {
        if (form.type !== 'REMOTE') return callback()
        if (!value) return callback(new Error('请填写服务地址 baseUrl'))
        if (!isHttpUrl(value)) return callback(new Error('服务地址须为合法 http(s) URL'))
        callback()
      },
      trigger: 'blur',
    },
  ],
  command: [
    {
      validator: (_r, value: string, callback) => {
        if (form.type === 'LOCAL' && !value?.trim()) return callback(new Error('请填写启动命令 command'))
        callback()
      },
      trigger: 'blur',
    },
  ],
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, emptyForm())
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  dialogVisible.value = true
  loadingDetail.value = true
  try {
    const detail = await getMcpTool(row.id)
    const cfg = safeJsonObject(detail.configJson)
    const bearerKey = typeof cfg.bearerKey === 'string' ? cfg.bearerKey : ''
    Object.assign(form, emptyForm(), {
      id: detail.id,
      name: detail.name || '',
      description: detail.description || '',
      type: detail.type || 'REMOTE',
      status: detail.status === 'DISABLED' ? 'DISABLED' : 'ENABLED',
      baseUrl: typeof cfg.baseUrl === 'string' ? cfg.baseUrl : '',
      command: typeof cfg.command === 'string' ? cfg.command : '',
      argsText: Array.isArray(cfg.args) ? cfg.args.map((x) => String(x)).join('\n') : '',
      originalConfig: cfg,
      originalBearerKey: bearerKey,
      configMissing: !detail.configJson,
    })
    formRef.value?.clearValidate()
  } catch {
    dialogVisible.value = false
  } finally {
    loadingDetail.value = false
  }
}

function buildConfigJson(): string {
  if (form.type === 'BUILTIN') return ''
  if (form.type === 'REMOTE') {
    const merged: Record<string, unknown> = { ...form.originalConfig }
    delete merged.command
    delete merged.args
    merged.baseUrl = form.baseUrl.trim()
    const bearer = form.bearerKeyInput.trim() || form.originalBearerKey
    if (bearer) merged.bearerKey = bearer
    else delete merged.bearerKey
    return JSON.stringify(merged)
  }
  const args = form.argsText
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
  const merged: Record<string, unknown> = { ...form.originalConfig }
  delete merged.baseUrl
  delete merged.bearerKey
  merged.command = form.command.trim()
  merged.args = args
  return JSON.stringify(merged)
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: McpToolForm = {
      id: form.id,
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      status: form.status,
      configJson: buildConfigJson(),
    }
    if (dialogMode.value === 'create') await createMcpTool(payload)
    else await updateMcpTool(payload)
    showToast(dialogMode.value === 'create' ? 'MCP 工具已新增' : 'MCP 工具已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开、已填内容保留 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  if (!enabled) {
    const refs = await getMcpToolReferences(row.id)
    const ok = await confirmAction(
      refs > 0
        ? `「${row.name}」当前被 ${refs} 个 AI 工具引用，停用后这些工具将无法调用该 MCP 工具。确认停用？`
        : `确认停用 MCP 工具「${row.name}」？停用后不可被新绑定。`,
      { title: '停用 MCP 工具', danger: true, confirmText: '确认停用' },
    )
    if (!ok) return
  }
  try {
    await changeMcpToolStatus(row.id, enabled ? 'ENABLED' : 'DISABLED')
    showToast(enabled ? 'MCP 工具已启用' : 'MCP 工具已停用', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onTest(row: any): Promise<void> {
  if (testingId.value !== null) return
  testingId.value = row.id
  try {
    const res = await testMcpTool(row.id)
    const ok = res?.success !== false
    showToast(res?.message || (ok ? `「${row.name}」连接测试通过` : `「${row.name}」连接测试失败`), ok ? 'success' : 'error')
  } catch {
    /* 请求层提示失败原因 */
  } finally {
    testingId.value = null
  }
}

async function onDelete(row: any): Promise<void> {
  const refs = await getMcpToolReferences(row.id)
  const ok = await confirmAction(
    `确定删除 MCP 工具「${row.name}」？${refs > 0 ? `当前有 ${refs} 个 AI 工具引用，被引用时后端将拒绝删除。` : '内置工具不允许删除。'}`,
    { title: '删除 MCP 工具', danger: true, confirmText: '确认删除' },
  )
  if (!ok) return
  try {
    await deleteMcpTool([row.id])
    showToast('MCP 工具已删除', 'success')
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
        <h1 id="page-title">MCP 工具</h1>
        <p class="page-head-sub">维护智能体可调用的 MCP 工具；config_json 拆分为服务地址 / 传输方式展示与回写，删除前校验智能体引用</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('mcp:tool:add')" @click="openCreate">新增 MCP 工具</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="工具名称">
          <el-input v-model="query.name" placeholder="名称关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="query.type" placeholder="全部类型" clearable>
            <el-option v-for="t in TYPE_OPTIONS" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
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
          <el-table-column label="工具名称" min-width="200" fixed="left">
            <template #default="{ row }">
              <div class="cell-title">{{ row.name }}</div>
              <div class="cell-sub">{{ row.description || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="110">
            <template #default="{ row }">
              <el-tag size="small" :type="row.type === 'BUILTIN' ? 'info' : row.type === 'REMOTE' ? 'success' : 'warning'" effect="plain">{{ typeText(row.type) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="服务地址 / 命令" min-width="240" show-overflow-tooltip>
            <template #default="{ row }"><span class="mono">{{ endpointText(row) }}</span></template>
          </el-table-column>
          <el-table-column label="传输方式" width="140">
            <template #default="{ row }">{{ transportText(row.type) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="140" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === 'ENABLED'"
                :disabled="!hasPerm('mcp:tool:edit')"
                :aria-label="`切换 MCP 工具 ${row.name} 状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
              <el-tag :type="row.status === 'ENABLED' ? 'success' : 'info'" size="small" style="margin-left: 8px">{{ row.status === 'ENABLED' ? '启用' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.updateTime || row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :loading="testingId === row.id" :disabled="!hasPerm('mcp:tool:test')" @click="onTest(row)">测试</el-button>
              <el-button link type="primary" :disabled="!hasPerm('mcp:tool:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('mcp:tool:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无 MCP 工具</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个 MCP 工具</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增 MCP 工具' : '编辑 MCP 工具'" width="640px" class="adm-dialog" :close-on-click-modal="false">
      <div v-loading="loadingDetail">
        <div v-if="dialogMode === 'edit' && form.configMissing" class="notice-tip" style="margin-bottom: 12px">
          服务端未返回原 config_json，保存时将按当前填写内容重写配置；如不确定原配置请取消后联系后端确认。
        </div>
        <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" @submit.prevent="onSubmit">
          <el-form-item label="工具名称" prop="name">
            <el-input v-model="form.name" placeholder="如：bing-cn-mcp-server" maxlength="200" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="form.description" type="textarea" :rows="2" maxlength="200" placeholder="工具能力说明" />
          </el-form-item>
          <div class="two-col">
            <el-form-item label="工具类型" prop="type">
              <el-select v-model="form.type" style="width: 100%">
                <el-option v-for="t in TYPE_OPTIONS" :key="t.value" :label="t.label" :value="t.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态">
              <el-radio-group v-model="form.status">
                <el-radio value="ENABLED">启用</el-radio>
                <el-radio value="DISABLED">停用</el-radio>
              </el-radio-group>
            </el-form-item>
          </div>

          <template v-if="form.type === 'REMOTE'">
            <el-form-item label="服务地址" prop="baseUrl">
              <el-input v-model="form.baseUrl" placeholder="https://mcp.example.com/mcp" />
              <div class="form-tip">对应 config_json.baseUrl，传输方式为 Streamable HTTP。</div>
            </el-form-item>
            <el-form-item label="Bearer Key">
              <el-input
                v-model="form.bearerKeyInput"
                type="password"
                show-password
                autocomplete="new-password"
                :placeholder="dialogMode === 'edit' && form.originalBearerKey ? '已配置，留空则不修改' : '可选，Bearer 鉴权密钥'"
              />
              <div class="form-tip">对应 config_json.bearerKey（可选）；已配置时不回显，留空保存保留原值。</div>
            </el-form-item>
          </template>

          <template v-else-if="form.type === 'LOCAL'">
            <el-form-item label="启动命令" prop="command">
              <el-input v-model="form.command" placeholder="如：npx" />
              <div class="form-tip">对应 config_json.command，传输方式为 STDIO（本地命令行）。</div>
            </el-form-item>
            <el-form-item label="启动参数">
              <el-input v-model="form.argsText" type="textarea" :rows="4" placeholder="每行一个参数，如：&#10;-y&#10;bing-cn-mcp" />
              <div class="form-tip">对应 config_json.args（字符串数组），每行一个参数。</div>
            </el-form-item>
          </template>

          <div v-else class="notice-info" style="margin-bottom: 12px">内置工具（BUILTIN）无需配置服务地址；内置工具不允许删除，仅可调整状态与描述。</div>

          <el-form-item v-if="dialogMode === 'edit'" label="提示">
            <span class="muted-text">停用工具不可被智能体新选；修改配置后建议点击列表「测试」验证连通性。</span>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="loadingDetail" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
