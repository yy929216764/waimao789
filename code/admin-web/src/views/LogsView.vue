<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  cleanOperLogs,
  deleteOperLogs,
  exportOperLogs,
  getOperLogList,
} from '../api/system'
import type { OperLogRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { businessTypeText, fmtDateTime, fmtDuration } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } =
  useTable<OperLogRow>(getOperLogList, { pageSize: 20 })

const BUSINESS_TYPES = [
  { value: 0, label: '其他' },
  { value: 1, label: '新增' },
  { value: 2, label: '修改' },
  { value: 3, label: '删除' },
  { value: 4, label: '授权' },
  { value: 5, label: '导出' },
  { value: 6, label: '导入' },
  { value: 7, label: '强退' },
  { value: 8, label: '生成代码' },
  { value: 9, label: '清空数据' },
]

const dateRange = ref<[string, string] | null>(null)
watch(dateRange, (val) => {
  query.beginTime = val && val[0] ? `${val[0]} 00:00:00` : undefined
  query.endTime = val && val[1] ? `${val[1]} 23:59:59` : undefined
})

const selected = ref<OperLogRow[]>([])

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
  selected.value = []
  void reset()
}

function onDeleteRow(row: any): void {
  selected.value = [row]
  void onDeleteSelected()
}

async function onDeleteSelected(): Promise<void> {
  if (!selected.value.length) {
    showToast('请先勾选要删除的审计日志', 'error')
    return
  }
  const ok = await confirmAction(`确定删除所选 ${selected.value.length} 条审计日志？`, {
    title: '删除审计日志',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteOperLogs(selected.value.map((x) => x.operId))
    showToast('审计日志已删除', 'success')
    selected.value = []
    await load()
  } catch {
    /* 请求层提示 */
  }
}

async function onClean(): Promise<void> {
  const ok = await confirmAction('确定清空全部审计日志？此操作不可恢复，建议先导出备份。', {
    title: '清空审计日志',
    danger: true,
    confirmText: '确认清空',
  })
  if (!ok) return
  try {
    await cleanOperLogs()
    showToast('审计日志已清空', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

const exporting = ref(false)
async function onExport(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  try {
    await exportOperLogs(buildFilters())
  } catch {
    /* 请求层提示 */
  } finally {
    exporting.value = false
  }
}

/* ---------- 详情 ---------- */
const detailVisible = ref(false)
const detail = ref<OperLogRow | null>(null)

function openDetail(row: any): void {
  detail.value = row
  detailVisible.value = true
}

function prettyJson(text?: string): string {
  if (!text) return '—'
  const trimmed = text.trim()
  if (!trimmed) return '—'
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return text
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">审计日志</h1>
        <p class="page-head-sub">记录关键业务操作（含门户新增接口的 @Log 记录），支持检索、详情查看、删除、清空与导出</p>
      </div>
      <div class="page-head-actions">
        <el-button :disabled="!hasPerm('monitor:operlog:export')" :loading="exporting" @click="onExport">导出</el-button>
        <el-button :disabled="!hasPerm('monitor:operlog:remove') || !selected.length" @click="onDeleteSelected">
          删除所选{{ selected.length ? `（${selected.length}）` : '' }}
        </el-button>
        <el-button type="danger" plain :disabled="!hasPerm('monitor:operlog:remove')" @click="onClean">清空</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="操作模块">
          <el-input v-model="query.title" placeholder="如：积分规则 / MCP工具管理" clearable style="width: 180px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="操作人">
          <el-input v-model="query.operName" placeholder="操作账号" clearable style="width: 140px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="业务类型">
          <el-select v-model="query.businessType" placeholder="全部" clearable style="width: 130px">
            <el-option v-for="b in BUSINESS_TYPES" :key="b.value" :label="b.label" :value="b.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 110px">
            <el-option label="正常" :value="0" />
            <el-option label="异常" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作时间">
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
        <el-table
          v-loading="loading"
          :data="rows"
          class="admin-table"
          border
          stripe
          row-key="operId"
          @selection-change="(v) => (selected = v)"
        >
          <el-table-column type="selection" width="44" />
          <el-table-column label="操作模块" min-width="150">
            <template #default="{ row }">
              <div class="cell-title">{{ row.title || '—' }}</div>
              <div class="cell-sub">{{ businessTypeText(row.businessType) }}</div>
            </template>
          </el-table-column>
          <el-table-column label="操作人" min-width="110">
            <template #default="{ row }">
              <div>{{ row.operName || '—' }}</div>
              <div class="cell-sub">{{ row.deptName || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="请求" min-width="190">
            <template #default="{ row }">
              <div class="mono">{{ row.requestMethod || '' }} {{ row.operUrl || '' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="IP / 地点" min-width="140">
            <template #default="{ row }">
              <div class="mono">{{ row.operIp || '—' }}</div>
              <div class="cell-sub">{{ row.operLocation || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="84" align="center">
            <template #default="{ row }">
              <el-tag :type="Number(row.status) === 0 ? 'success' : 'danger'" size="small">
                {{ Number(row.status) === 0 ? '正常' : '异常' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="90" align="right">
            <template #default="{ row }">{{ fmtDuration(row.costTime) }}</template>
          </el-table-column>
          <el-table-column label="操作时间" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.operTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('monitor:operlog:query')" @click="openDetail(row)">详情</el-button>
              <el-button
                link
                type="danger"
                :disabled="!hasPerm('monitor:operlog:remove')"
                @click="onDeleteRow(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无审计日志</b>
              <span>可调整筛选条件或时间范围后重试</span>
              <el-button size="small" @click="onReset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 条审计日志</span>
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

    <el-dialog v-model="detailVisible" title="审计日志详情" width="760px" class="adm-dialog">
      <template v-if="detail">
        <div class="detail-grid">
          <div class="detail-item"><span>操作模块</span><b>{{ detail.title || '—' }}</b></div>
          <div class="detail-item"><span>业务类型</span><b>{{ businessTypeText(detail.businessType) }}</b></div>
          <div class="detail-item"><span>操作人</span><b>{{ detail.operName || '—' }}{{ detail.deptName ? `（${detail.deptName}）` : '' }}</b></div>
          <div class="detail-item"><span>请求方式</span><b class="mono">{{ detail.requestMethod || '—' }}</b></div>
          <div class="detail-item"><span>请求地址</span><b class="mono" style="word-break: break-all">{{ detail.operUrl || '—' }}</b></div>
          <div class="detail-item"><span>调用方法</span><b class="mono" style="word-break: break-all">{{ detail.method || '—' }}</b></div>
          <div class="detail-item"><span>IP / 地点</span><b>{{ detail.operIp || '—' }} / {{ detail.operLocation || '—' }}</b></div>
          <div class="detail-item"><span>操作时间</span><b>{{ fmtDateTime(detail.operTime) }}</b></div>
          <div class="detail-item"><span>耗时</span><b>{{ fmtDuration(detail.costTime) }}</b></div>
          <div class="detail-item"><span>状态</span><b>{{ Number(detail.status) === 0 ? '正常' : '异常' }}</b></div>
        </div>

        <div class="panel-title" style="margin-top: 16px">请求参数</div>
        <pre class="code-block">{{ prettyJson(detail.operParam) }}</pre>

        <div class="panel-title" style="margin-top: 16px">返回结果</div>
        <pre class="code-block">{{ prettyJson(detail.jsonResult) }}</pre>

        <template v-if="detail.errorMsg">
          <div class="panel-title" style="margin-top: 16px">异常信息</div>
          <pre class="code-block">{{ detail.errorMsg }}</pre>
        </template>
      </template>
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
  max-height: 220px;
  overflow: auto;
}
</style>
