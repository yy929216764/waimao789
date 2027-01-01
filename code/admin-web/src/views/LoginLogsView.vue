<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  cleanLoginLogs,
  deleteLoginLogs,
  exportLoginLogs,
  getLoginLogList,
  unlockAccount,
} from '../api/system'
import type { LoginLogRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } =
  useTable<LoginLogRow>(getLoginLogList, { pageSize: 20 })

const dateRange = ref<[string, string] | null>(null)
watch(dateRange, (val) => {
  query.beginTime = val && val[0] ? `${val[0]} 00:00:00` : undefined
  query.endTime = val && val[1] ? `${val[1]} 23:59:59` : undefined
})

const selected = ref<LoginLogRow[]>([])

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

const unlocking = ref('')
async function onUnlock(row: any): Promise<void> {
  if (!row.userName) {
    showToast('该记录缺少用户名，无法解锁', 'error')
    return
  }
  const ok = await confirmAction(`确定解锁账号「${row.userName}」？解锁后该账号可立即重新尝试登录。`, {
    title: '解锁账号',
    confirmText: '确认解锁',
  })
  if (!ok) return
  unlocking.value = row.userName
  try {
    await unlockAccount(row.userName)
    showToast(`账号「${row.userName}」已解锁`, 'success')
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    unlocking.value = ''
  }
}

async function onDeleteSelected(): Promise<void> {
  if (!selected.value.length) {
    showToast('请先勾选要删除的登录日志', 'error')
    return
  }
  const ok = await confirmAction(`确定删除所选 ${selected.value.length} 条登录日志？`, {
    title: '删除登录日志',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteLoginLogs(selected.value.map((x) => x.infoId))
    showToast('登录日志已删除', 'success')
    selected.value = []
    await load()
  } catch {
    /* 请求层提示 */
  }
}

async function onClean(): Promise<void> {
  const ok = await confirmAction('确定清空全部登录日志？此操作不可恢复，建议先导出备份。', {
    title: '清空登录日志',
    danger: true,
    confirmText: '确认清空',
  })
  if (!ok) return
  try {
    await cleanLoginLogs()
    showToast('登录日志已清空', 'success')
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
    await exportLoginLogs(buildFilters())
  } catch {
    /* 请求层提示 */
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">登录日志</h1>
        <p class="page-head-sub">记录后台与门户登录行为；支持按账号解锁、删除、清空与导出</p>
      </div>
      <div class="page-head-actions">
        <el-button :disabled="!hasPerm('monitor:logininfor:export')" :loading="exporting" @click="onExport">导出</el-button>
        <el-button :disabled="!hasPerm('monitor:logininfor:remove') || !selected.length" @click="onDeleteSelected">
          删除所选{{ selected.length ? `（${selected.length}）` : '' }}
        </el-button>
        <el-button type="danger" plain :disabled="!hasPerm('monitor:logininfor:remove')" @click="onClean">清空</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="用户名">
          <el-input v-model="query.userName" placeholder="登录账号" clearable style="width: 160px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="成功" value="0" />
            <el-option label="失败" value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="登录时间">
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
          row-key="infoId"
          @selection-change="(v) => (selected = v)"
        >
          <el-table-column type="selection" width="44" />
          <el-table-column label="用户名" min-width="120">
            <template #default="{ row }"><span class="cell-title">{{ row.userName || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="IP 地址" min-width="130">
            <template #default="{ row }"><span class="mono">{{ row.ipaddr || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="登录地点" min-width="120">
            <template #default="{ row }">{{ row.loginLocation || '—' }}</template>
          </el-table-column>
          <el-table-column label="客户端" min-width="120">
            <template #default="{ row }">
              <div>{{ row.clientKey || '—' }}</div>
              <div class="cell-sub">{{ row.deviceType || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="浏览器 / 系统" min-width="150">
            <template #default="{ row }">
              <div>{{ row.browser || '—' }}</div>
              <div class="cell-sub">{{ row.os || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="84" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'danger'" size="small">{{ row.status === '0' ? '成功' : '失败' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="提示消息" min-width="160">
            <template #default="{ row }">{{ row.msg || '—' }}</template>
          </el-table-column>
          <el-table-column label="登录时间" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.loginTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="90" fixed="right">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                :disabled="!hasPerm('monitor:logininfor:unlock') && !hasPerm('monitor:logininfor:remove')"
                :loading="unlocking === row.userName"
                @click="onUnlock(row)"
              >
                解锁
              </el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无登录日志</b>
              <span>可调整筛选条件或时间范围后重试</span>
              <el-button size="small" @click="onReset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 条登录日志</span>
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
  </section>
</template>
