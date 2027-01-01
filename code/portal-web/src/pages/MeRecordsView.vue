<script setup lang="ts">
/**
 * 个人中心·调用记录（WP-08，docs/ui/02 §#/me/records + contracts/02 §4.7 / §2.1 状态字典）：
 * - 未登录＝当前页弹登录弹窗 + redirect 回跳；仅本人记录。
 * - 筛选 chip 走服务端 status 入参（全部 / 已完成 / 调用失败，原型 IA 口径）；分页「加载更多」。
 * - 查看历史结果不重复消耗积分；失败/超时行展示服务端 statusLabel 与退回文案。
 */
import { computed, ref, watch } from 'vue'

import { fetchMyInvocations } from '@/api/auth'
import type { InvocationRow } from '@/api/types'
import AccountSide from '@/components/account/AccountSide.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useRequirePortalLogin } from '@/composables/useRequirePortalLogin'
import { formatDateTime, formatDuration } from '@/utils/format'

const { canView } = useRequirePortalLogin()

const PAGE_SIZE = 10
const FILTERS = [
  { key: '', label: '全部' },
  { key: '1', label: '已完成' },
  { key: '2', label: '调用失败' },
] as const

const rows = ref<InvocationRow[]>([])
const total = ref(0)
const pageNum = ref(1)
const filter = ref<string>('')
const loading = ref(true)
const loadingMore = ref(false)
const failedMsg = ref('')
let reqSeq = 0

const hasMore = computed(() => rows.value.length > 0 && rows.value.length < total.value)
const emptyTip = computed(() =>
  filter.value ? '当前筛选条件下没有记录，切换看看其他状态。' : '去挑一个 AI 智能体，开始你的第一次生成。',
)

function pillClass(row: InvocationRow): string {
  if (row.status === '1') return 'pill-success'
  if (row.status === '0') return 'pill-warning'
  return 'pill-danger'
}

function costText(row: InvocationRow): string {
  if (row.status === '2' || row.status === '3') {
    return row.costPoints > 0 ? `已退回 ${row.costPoints} 积分` : '未消耗积分'
  }
  if (row.costPoints > 0) return `${row.costPoints} 积分`
  if (row.costQuota > 0) return `免费额度 ${row.costQuota} 次`
  return '免费'
}

function sideAction(row: InvocationRow): { label: string; to: string } {
  if (row.status === '0') return { label: '查看进度', to: `/result/${row.id}` }
  if (row.status === '1') return { label: '查看结果', to: `/result/${row.id}` }
  return { label: '查看详情', to: `/result/${row.id}` }
}

async function load(reset: boolean): Promise<void> {
  const seq = ++reqSeq
  if (reset) {
    loading.value = rows.value.length === 0
    pageNum.value = 1
  } else {
    loadingMore.value = true
  }
  failedMsg.value = ''
  try {
    const data = await fetchMyInvocations({
      ...(filter.value ? { status: filter.value } : {}),
      pageNum: reset ? 1 : pageNum.value + 1,
      pageSize: PAGE_SIZE,
    })
    if (seq !== reqSeq) return
    rows.value = reset ? data.rows : [...rows.value, ...data.rows]
    total.value = data.total
    if (!reset) pageNum.value += 1
  } catch (error) {
    if (seq !== reqSeq) return
    failedMsg.value = error instanceof Error ? error.message : '加载失败，请稍后再试'
    if (reset) rows.value = []
  } finally {
    if (seq === reqSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

function applyFilter(key: string): void {
  filter.value = key
  void load(true)
}

function loadMore(): void {
  void load(false)
}

watch(canView, (ok) => {
  if (!ok) {
    rows.value = []
    return
  }
  void load(true)
}, { immediate: true })
</script>

<template>
  <div class="container account-page">
    <div v-if="!canView" class="auth-guide" role="status">
      <span class="guide-ico" aria-hidden="true"><BaseIcon name="receipt" :size="26" /></span>
      <h1>登录后查看调用记录</h1>
      <p>调用记录仅本人可见，登录弹窗已为你打开。</p>
      <div class="guide-actions">
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </div>

    <div v-else class="account-layout">
      <AccountSide active="records" />

      <main class="account-main">
        <div class="tab-head">
          <div>
            <h1>调用记录</h1>
            <p>查看历史生成结果；查看历史结果不会重复消耗积分。</p>
          </div>
          <RouterLink to="/items" class="btn btn-ghost btn-sm"><BaseIcon name="sparkles" :size="15" /> 发起新调用</RouterLink>
        </div>

        <nav class="chip-filter" aria-label="调用状态筛选">
          <button
            v-for="f in FILTERS"
            :key="f.key || 'all'"
            type="button"
            class="chip"
            :class="{ active: filter === f.key }"
            :aria-pressed="filter === f.key"
            @click="applyFilter(f.key)"
          >{{ f.label }}</button>
        </nav>

        <section v-if="failedMsg" class="fail-state">
          <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
          <h2>调用记录暂时加载不出来</h2>
          <p>{{ failedMsg }}</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
            <RouterLink to="/me" class="btn btn-ghost">返回概览</RouterLink>
          </div>
        </section>

        <div v-else-if="loading" class="record-skeleton" aria-label="加载中">
          <div v-for="n in 4" :key="n" class="skeleton" style="height: 74px; border-radius: 16px" />
        </div>

        <section v-else-if="!rows.length" class="table-card">
          <div class="empty-state">
            <span class="empty-ico" aria-hidden="true"><BaseIcon name="receipt" :size="22" /></span>
            <h2>暂无调用记录</h2>
            <p>{{ emptyTip }}</p>
            <RouterLink to="/items" class="btn btn-primary btn-sm">探索 AI 智能体</RouterLink>
          </div>
        </section>

        <template v-else>
          <ul class="record-list">
            <li v-for="r in rows" :key="r.id" class="record-card">
              <span class="record-ico" aria-hidden="true"><BaseIcon :name="r.outputFormat === '1' ? 'grid' : 'doc'" :size="20" /></span>
              <div class="record-info">
                <b>{{ r.agentName || 'AI 智能体调用' }}</b>
                <span>
                  {{ formatDateTime(r.createTime) }}
                  · {{ r.outputFormat === '1' ? 'HTML 看板' : 'Markdown 报告' }}
                  <template v-if="r.durationMs"> · 耗时 {{ formatDuration(r.durationMs) }}</template>
                </span>
                <p v-if="r.failReason" class="record-fail">{{ r.failReason }}</p>
              </div>
              <div class="record-side">
                <span class="pill" :class="pillClass(r)">{{ r.statusLabel || '未知状态' }}</span>
                <span class="record-cost">{{ costText(r) }}</span>
                <RouterLink :to="sideAction(r).to" class="btn btn-sm" :class="r.status === '1' ? 'btn-soft' : 'btn-ghost'">
                  {{ sideAction(r).label }}
                </RouterLink>
                <RouterLink v-if="r.status === '2' || r.status === '3'" :to="`/item/${r.agentSlug}`" class="btn btn-ghost btn-sm">再次使用</RouterLink>
              </div>
            </li>
          </ul>
          <div v-if="hasMore" class="more-row">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="loadingMore" @click="loadMore">
              {{ loadingMore ? '加载中…' : `加载更多（已显示 ${rows.length} / ${total}）` }}
            </button>
          </div>
        </template>
      </main>
    </div>
  </div>
</template>

<style scoped>
.account-page {
  padding: 26px 0 72px;
}
.auth-guide {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 22px;
  padding: 52px 28px;
  box-shadow: var(--shadow-sm);
}
.guide-ico {
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
  margin-bottom: 14px;
}
.auth-guide h1 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 8px;
}
.auth-guide p {
  font-size: 14px;
  color: var(--muted, #667085);
  margin: 0 0 18px;
}
.account-layout {
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  gap: 26px;
  align-items: start;
}
.account-main {
  min-width: 0;
}
.tab-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.tab-head h1 {
  font-size: 24px;
  font-weight: 780;
  letter-spacing: -0.03em;
  margin: 0;
}
.tab-head p {
  font-size: 13px;
  color: var(--muted, #667085);
  margin: 4px 0 0;
}
.chip-filter {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.chip {
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  background: #fff;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--muted, #667085);
  cursor: pointer;
}
.chip:hover {
  color: var(--ink, #0a1020);
  border-color: var(--line-strong, rgb(10 16 32 / 14%));
}
.chip.active {
  background: var(--ink, #0a1020);
  border-color: var(--ink, #0a1020);
  color: #fff;
}
.record-skeleton {
  display: grid;
  gap: 9px;
}
.record-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.record-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 17px;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 16px;
  margin-bottom: 9px;
  transition: box-shadow 0.16s ease, transform 0.16s ease;
}
.record-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}
.record-ico {
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
}
.record-info {
  flex: 1;
  min-width: 0;
}
.record-info b {
  display: block;
  font-size: 14px;
  font-weight: 650;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.record-info span {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted, #667085);
}
.record-fail {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--danger, #d92d20);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.record-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
  flex-shrink: 0;
}
.record-cost {
  font-size: 12px;
  color: var(--muted, #667085);
  font-variant-numeric: tabular-nums;
}
.table-card {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  overflow: hidden;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 48px 16px;
}
.empty-ico {
  width: 46px;
  height: 46px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  background: #f4f6fa;
  color: var(--muted, #667085);
  margin-bottom: 10px;
}
.empty-state h2 {
  font-size: 15px;
  font-weight: 680;
  margin: 0 0 5px;
}
.empty-state p {
  font-size: 12.5px;
  color: var(--muted, #667085);
  margin: 0 0 16px;
}
.more-row {
  display: flex;
  justify-content: center;
  margin-top: 6px;
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 22px;
  padding: 48px 28px;
}
.fail-ico {
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
  margin-bottom: 14px;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.fail-state p {
  font-size: 14px;
  color: var(--muted, #667085);
  max-width: 460px;
  margin: 0 0 20px;
}
.fail-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
@media (max-width: 980px) {
  .account-layout {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
@media (max-width: 768px) {
  .record-card {
    flex-wrap: wrap;
    align-items: flex-start;
  }
  .record-side {
    width: 100%;
    justify-content: flex-start;
  }
}
@media (max-width: 640px) {
  .account-page {
    padding: 18px 0 56px;
  }
  .tab-head h1 {
    font-size: 21px;
  }
}
</style>
