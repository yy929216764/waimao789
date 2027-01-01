<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getDashboardOverview } from '../api/portal'
import type { DashboardOverview } from '../api/types'
import { fmtDateTime, fmtNumber, invocationStatusText, invocationStatusType } from '../utils/format'

const days = ref(7)
const loading = ref(false)
const loaded = ref(false)
const error = ref('')
const data = ref<DashboardOverview | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    data.value = await getDashboardOverview(days.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
    loaded.value = true
  }
}

onMounted(load)

const cards = computed(() => data.value?.cards)
const trend = computed(() => data.value?.trend)
const trendMax = computed(() => {
  const t = trend.value
  if (!t) return 1
  return Math.max(1, ...t.invocations, ...t.newUsers)
})

function barHeight(value: number): string {
  return `${Math.max(3, Math.round((value / trendMax.value) * 100))}%`
}

function switchDays(d: number): void {
  if (days.value === d) return
  days.value = d
  void load()
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">运营概览</h1>
        <p class="page-head-sub">平台运行状态、调用趋势与近期动态</p>
      </div>
      <div class="page-head-actions">
        <el-radio-group :model-value="days" size="small" aria-label="趋势统计周期" @change="(v) => switchDays(Number(v))">
          <el-radio-button :value="7">近 7 天</el-radio-button>
          <el-radio-button :value="14">近 14 天</el-radio-button>
          <el-radio-button :value="30">近 30 天</el-radio-button>
        </el-radio-group>
        <el-button :loading="loading" @click="load">刷新</el-button>
      </div>
    </header>

    <div v-if="loading && !loaded" class="panel">
      <div class="stat-grid">
        <div v-for="i in 8" :key="i" class="stat-card">
          <div class="skeleton-bar" style="width: 50%" />
          <div class="skeleton-bar" style="width: 70%; height: 26px; margin-top: 10px" />
        </div>
      </div>
    </div>

    <div v-else-if="error && !data" class="panel">
      <div class="state-block">
        <b>运营概览加载失败</b>
        <span>{{ error }}</span>
        <el-button type="primary" @click="load">重试</el-button>
      </div>
    </div>

    <template v-else-if="cards">
      <div class="stat-grid">
        <div class="stat-card is-brand">
          <div class="stat-label">AI 工具总数</div>
          <div class="stat-value">{{ fmtNumber(cards.agentTotal) }}</div>
          <div class="stat-sub">已上架 {{ cards.agentOnline }} · 草稿 {{ cards.agentDraft }} · 已下架 {{ cards.agentOffline }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">用户总数</div>
          <div class="stat-value">{{ fmtNumber(cards.userTotal) }}</div>
          <div class="stat-sub">门户用户 {{ fmtNumber(cards.portalUserTotal) }} · 后台账号 {{ fmtNumber(Math.max(0, cards.userTotal - cards.portalUserTotal)) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">调用次数</div>
          <div class="stat-value">{{ fmtNumber(cards.invocationTotal) }}</div>
          <div class="stat-sub">成功 {{ cards.invocationSuccess }} · 失败 {{ cards.invocationFailed }} · 超时 {{ cards.invocationTimeout }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">积分发放 / 消耗</div>
          <div class="stat-value">{{ fmtNumber(cards.pointsIssued) }} / {{ fmtNumber(cards.pointsConsumed) }}</div>
          <div class="stat-sub">当前余额合计 {{ fmtNumber(cards.pointsBalanceTotal) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">导航站点</div>
          <div class="stat-value">{{ fmtNumber(cards.siteTotal) }}</div>
          <div class="stat-sub">资源导航收录</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">资讯内容</div>
          <div class="stat-value">{{ fmtNumber(cards.articleTotal) }}</div>
          <div class="stat-sub">资讯 / 政策 / 全球市场</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">公开课程</div>
          <div class="stat-value">{{ fmtNumber(cards.courseTotal) }}</div>
          <div class="stat-sub">展示型内容</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">调用成功率</div>
          <div class="stat-value">
            {{ cards.invocationTotal ? Math.round((cards.invocationSuccess / cards.invocationTotal) * 100) : 0 }}%
          </div>
          <div class="stat-sub">按累计调用统计</div>
        </div>
      </div>

      <div class="dash-grid">
        <div class="panel">
          <div class="panel-title">
            <span>近 {{ days }} 天趋势</span>
            <span class="chart-legend">
              <span><i />调用次数</span>
              <span><i class="is-users" />新增用户</span>
            </span>
          </div>
          <div v-if="trend" class="chart-bars" role="img" :aria-label="`近 ${days} 天调用与新增用户趋势`">
            <div v-for="(d, i) in trend.dates" :key="d + i" class="chart-col" :title="`${d}：调用 ${trend.invocations[i] ?? 0} 次，新增用户 ${trend.newUsers[i] ?? 0} 人`">
              <div class="chart-bar-stack">
                <div class="chart-bar" :style="{ height: barHeight(trend.invocations[i] ?? 0) }" />
                <div class="chart-bar is-users" :style="{ height: barHeight(trend.newUsers[i] ?? 0) }" />
              </div>
            </div>
          </div>
          <div v-if="trend" class="chart-axis">
            <span>{{ trend.dates[0] }}</span>
            <span>{{ trend.dates[trend.dates.length - 1] }}</span>
          </div>
          <div v-if="trend" class="table-wrap" style="margin-top: 12px">
            <table class="admin-table" style="width: 100%; font-size: 12.5px; border-collapse: collapse">
              <thead>
                <tr>
                  <th style="text-align: left; padding: 6px 4px; color: var(--muted); font-weight: 600">日期</th>
                  <th v-for="(d, i) in trend.dates" :key="d + i" style="text-align: right; padding: 6px 4px; color: var(--muted); font-weight: 600">
                    {{ d }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="padding: 6px 4px">调用</td>
                  <td v-for="(n, i) in trend.invocations" :key="'c' + i" style="text-align: right; padding: 6px 4px">{{ n }}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 4px">消耗积分</td>
                  <td v-for="(n, i) in trend.pointsConsumed" :key="'p' + i" style="text-align: right; padding: 6px 4px">{{ n }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-title"><span>热门智能体 Top 5</span></div>
          <div v-if="data?.topAgents?.length" class="rank-list">
            <div v-for="(item, idx) in data.topAgents" :key="item.agentId" class="rank-item">
              <span class="rank-no">{{ idx + 1 }}</span>
              <span class="rank-main" :title="item.agentName">{{ item.agentName }}</span>
              <span class="rank-meta">{{ item.invocationCount }} 次 · {{ item.pointsConsumed }} 积分</span>
            </div>
          </div>
          <div v-else class="state-block">暂无调用排行数据</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>近期调用</span>
          <RouterLink to="/invocations" class="muted-text" style="color: var(--brand)">查看全部 →</RouterLink>
        </div>
        <div class="table-wrap">
          <el-table :data="data?.recentInvocations || []" class="admin-table" size="small">
            <el-table-column label="智能体" prop="agentName" min-width="160" show-overflow-tooltip />
            <el-table-column label="用户" prop="userNickname" min-width="110" show-overflow-tooltip />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="invocationStatusType(row.status)" size="small">{{ invocationStatusText(row.status, row.statusLabel) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="消耗积分" width="90" align="right">
              <template #default="{ row }">{{ row.costPoints ?? 0 }}</template>
            </el-table-column>
            <el-table-column label="时间" min-width="160">
              <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
            </el-table-column>
            <template #empty>
              <div class="state-block">暂无近期调用记录</div>
            </template>
          </el-table>
        </div>
      </div>
    </template>
  </section>
</template>
