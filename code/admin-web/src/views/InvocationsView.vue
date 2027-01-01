<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  exportInvocations,
  getInvocation,
  getInvocationList,
  reconcileInvocationTimeout,
} from '../api/portal'
import type { InvocationDetail, InvocationRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import {
  changeTypeText,
  flagTrue,
  fmtDateTime,
  fmtDuration,
  fmtPoints,
  invocationStatusText,
  invocationStatusType,
  outputFormatText,
} from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } =
  useTable<InvocationRow>(getInvocationList)

const STATUS_OPTIONS = [
  { value: '0', label: '调用中' },
  { value: '1', label: '成功' },
  { value: '2', label: '失败' },
  { value: '3', label: '超时已退' },
]
const FORMAT_OPTIONS = [
  { value: '0', label: 'Markdown 报告' },
  { value: '1', label: 'HTML 看板' },
]

const dateRange = ref<[string, string] | null>(null)
watch(dateRange, (val) => {
  query.beginTime = val && val[0] ? `${val[0]} 00:00:00` : undefined
  query.endTime = val && val[1] ? `${val[1]} 23:59:59` : undefined
})

function buildFilters(): Record<string, string | number | null | undefined> {
  const out: Record<string, string | number | null | undefined> = {}
  for (const [k, v] of Object.entries(query)) {
    if (k === 'pageNum' || k === 'pageSize') continue
    if (v !== '' && v !== null && v !== undefined) out[k] = v
  }
  return out
}

function onReset(): void {
  dateRange.value = null
  void reset()
}

const exporting = ref(false)
async function onExport(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  try {
    await exportInvocations(buildFilters())
  } catch {
    /* 请求层提示 */
  } finally {
    exporting.value = false
  }
}

const reconciling = ref(false)
async function onReconcile(): Promise<void> {
  if (reconciling.value) return
  const ok = await confirmAction(
    '将扫描超时的「调用中」记录并执行超时退款与额度退回，是否继续？',
    { title: '手动对账超时调用', confirmText: '开始对账' },
  )
  if (!ok) return
  reconciling.value = true
  try {
    const res = await reconcileInvocationTimeout()
    showToast(
      `对账完成：扫描 ${res?.scanned ?? 0} 条，失败标记 ${res?.failedCount ?? 0} 条，超时退回 ${res?.timeoutCount ?? 0} 条`,
      'success',
    )
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    reconciling.value = false
  }
}

/* ---------- 详情 ---------- */
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const detail = ref<InvocationDetail | null>(null)
let detailId = 0

async function loadDetail(id: number): Promise<void> {
  detailLoading.value = true
  detailError.value = ''
  try {
    detail.value = (await getInvocation(id)) || null
  } catch (e) {
    detail.value = null
    detailError.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    detailLoading.value = false
  }
}

function openDetail(row: any): void {
  detailId = row.id
  detail.value = null
  detailVisible.value = true
  void loadDetail(row.id)
}

function retryDetail(): void {
  if (detailId) void loadDetail(detailId)
}

function prettyJson(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—'
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return '—'
    try {
      return JSON.stringify(JSON.parse(text), null, 2)
    } catch {
      return value
    }
  }
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function resultText(row: InvocationDetail): string {
  if (row.contentOmitted) {
    return row.resultContent && row.resultContent.trim() ? row.resultContent : '（结果内容未保存/已截断）'
  }
  return row.resultContent && row.resultContent.trim() ? row.resultContent : '—'
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">调用记录</h1>
        <p class="page-head-sub">查询全部门户用户的智能体调用明细、积分与额度消耗、失败退回及超时对账</p>
      </div>
      <div class="page-head-actions">
        <el-button
          v-if="hasPerm('portal:invocation:reconcile')"
          :loading="reconciling"
          @click="onReconcile"
        >
          手动对账
        </el-button>
        <el-button
          v-if="hasPerm('portal:invocation:export')"
          :loading="exporting"
          @click="onExport"
        >
          导出
        </el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="关键词">
          <el-input
            v-model="query.keyword"
            placeholder="调用编号 / 用户 / 工具 / 输入"
            clearable
            style="width: 220px"
            @keyup.enter="search"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 130px">
            <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="输出格式">
          <el-select v-model="query.outputFormat" placeholder="全部格式" clearable style="width: 150px">
            <el-option v-for="f in FORMAT_OPTIONS" :key="f.value" :label="f.label" :value="f.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="智能体">
          <el-input v-model="query.agentName" placeholder="智能体名称" clearable style="width: 150px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="调用编号">
          <el-input v-model="query.requestNo" placeholder="精确编号" clearable style="width: 170px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="时间">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 250px"
          />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="onReset">清空筛选</el-button>
        </div>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="调用编号" min-width="180">
            <template #default="{ row }">
              <div class="mono">{{ row.requestNo || `#${row.id}` }}</div>
              <div class="cell-sub">{{ row.id }}</div>
            </template>
          </el-table-column>
          <el-table-column label="用户" min-width="170">
            <template #default="{ row }">
              <div class="cell-title">{{ row.userNickname || '—' }}</div>
              <div class="cell-sub">{{ row.userEmail || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="工具" min-width="140">
            <template #default="{ row }">{{ row.agentName || '—' }}</template>
          </el-table-column>
          <el-table-column label="输出格式" width="120" align="center">
            <template #default="{ row }">{{ outputFormatText(row.outputFormat) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="invocationStatusType(row.status)" size="small">
                {{ invocationStatusText(row.status, row.statusLabel) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="消耗" width="130" align="right">
            <template #default="{ row }">
              <div>{{ fmtPoints(row.costPoints) }} 积分</div>
              <div class="cell-sub">额度 {{ row.costQuota ?? 0 }}</div>
            </template>
          </el-table-column>
          <el-table-column label="退回" width="80" align="center">
            <template #default="{ row }">
              <span v-if="flagTrue(row.refundFlag)" class="pill pill-warning">已退回</span>
              <span v-else class="muted-text">—</span>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="90" align="right">
            <template #default="{ row }">{{ fmtDuration(row.durationMs) }}</template>
          </el-table-column>
          <el-table-column label="调用时间" min-width="160">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="90" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:invocation:query')" @click="openDetail(row)">
                详情
              </el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无调用记录</b>
              <span>可调整筛选条件或时间范围后重试</span>
              <el-button size="small" @click="onReset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 条调用记录</span>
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

    <el-dialog v-model="detailVisible" title="调用详情" width="820px" class="adm-dialog">
      <div v-if="detailError" class="notice-tip">
        详情加载失败：{{ detailError }}
        <el-button link type="primary" @click="retryDetail">重试</el-button>
      </div>
      <div v-loading="detailLoading" style="min-height: 120px">
        <template v-if="detail">
          <div class="detail-grid">
            <div class="detail-item"><span>调用编号</span><b class="mono">{{ detail.requestNo || `#${detail.id}` }}</b></div>
            <div class="detail-item"><span>状态</span>
              <b>
                <el-tag :type="invocationStatusType(detail.status)" size="small">
                  {{ invocationStatusText(detail.status, detail.statusLabel) }}
                </el-tag>
              </b>
            </div>
            <div class="detail-item"><span>用户</span><b>{{ detail.userNickname || '—' }}（{{ detail.userEmail || '—' }}）</b></div>
            <div class="detail-item"><span>工具</span><b>{{ detail.agentName || '—' }}</b></div>
            <div class="detail-item"><span>输出格式</span><b>{{ outputFormatText(detail.outputFormat) }}</b></div>
            <div class="detail-item"><span>消耗积分 / 额度</span><b>{{ fmtPoints(detail.costPoints) }} / {{ detail.costQuota ?? 0 }}</b></div>
            <div class="detail-item"><span>退回</span><b>{{ flagTrue(detail.refundFlag) ? '已退回' : '未退回' }}</b></div>
            <div class="detail-item"><span>耗时</span><b>{{ fmtDuration(detail.durationMs) }}</b></div>
            <div class="detail-item"><span>开始时间</span><b>{{ fmtDateTime(detail.createTime) }}</b></div>
            <div class="detail-item"><span>结束时间</span><b>{{ fmtDateTime(detail.finishTime) }}</b></div>
            <div class="detail-item"><span>总 Token</span><b>{{ detail.totalTokens ?? '—' }}</b></div>
            <div class="detail-item"><span>客户端 IP</span><b class="mono">{{ detail.clientIp || '—' }}</b></div>
            <div class="detail-item"><span>会话 ID</span><b class="mono">{{ detail.sessionId || '—' }}</b></div>
            <div class="detail-item"><span>消息 ID</span><b class="mono">{{ detail.messageId || '—' }}</b></div>
          </div>

          <div v-if="detail.failReason" class="notice-tip" style="margin-top: 12px">
            失败原因：{{ detail.failReason }}
          </div>

          <div class="panel-title" style="margin-top: 16px">输入参数</div>
          <pre class="code-block">{{ prettyJson(detail.inputValues) }}</pre>

          <div class="panel-title" style="margin-top: 16px">结果内容</div>
          <div v-if="detail.contentOmitted" class="notice-tip notice-info" style="margin-bottom: 8px">
            该次调用的结果内容已截断或未保存完整内容，仅展示以下摘要（完整内容请以调用端导出或智能体输出为准）。
          </div>
          <pre class="code-block">{{ resultText(detail) }}</pre>

          <div class="panel-title" style="margin-top: 16px">积分与额度流水</div>
          <el-table :data="detail.records || []" border size="small" class="admin-table">
            <el-table-column label="类型" width="130">
              <template #default="{ row }">{{ changeTypeText(row.changeType, row.changeTypeLabel) }}</template>
            </el-table-column>
            <el-table-column label="变动积分" width="110" align="right">
              <template #default="{ row }">{{ fmtPoints(row.points) }}</template>
            </el-table-column>
            <el-table-column label="变动后余额" width="110" align="right">
              <template #default="{ row }">{{ fmtPoints(row.balanceAfter) }}</template>
            </el-table-column>
            <el-table-column label="原因" min-width="180">
              <template #default="{ row }">{{ row.reason || '—' }}</template>
            </el-table-column>
            <el-table-column label="时间" width="160">
              <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
            </el-table-column>
            <template #empty>
              <div class="muted-text" style="padding: 12px 0">暂无关联流水</div>
            </template>
          </el-table>
        </template>
        <div v-else-if="!detailError && !detailLoading" class="muted-text" style="padding: 16px 0">暂无详情数据</div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.code-block {
  margin: 0;
  padding: 12px;
  background: var(--adm-bg-soft, #f6f7f9);
  border: 1px solid var(--adm-border, #e4e7ed);
  border-radius: 8px;
  font-family: 'JetBrains Mono', 'Cascadia Mono', Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 260px;
  overflow: auto;
}
</style>
