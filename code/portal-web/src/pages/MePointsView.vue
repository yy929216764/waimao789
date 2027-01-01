<script setup lang="ts">
/**
 * 个人中心·积分明细（WP-08，docs/ui/02 §#/me/points + contracts/02 §4.6 / §2.2 字典）：
 * - 未登录＝当前页弹登录弹窗 + redirect 回跳；仅本人流水。
 * - 筛选 chip 为内存态（原型口径：不进 URL、登出复位），四类：全部 / 获得 / 消耗 / 失败退回。
 * - 分页「加载更多」；无数据走表格内行内空态；失败走 .fail-state + 重试。
 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { fetchLedger, fetchMe } from '@/api/auth'
import type { LedgerRow, MeVo } from '@/api/types'
import AccountSide from '@/components/account/AccountSide.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useRequirePortalLogin } from '@/composables/useRequirePortalLogin'
import { formatDateTime, formatPoints } from '@/utils/format'

const route = useRoute()
const { canView } = useRequirePortalLogin()

const PAGE_SIZE = 10
const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'earn', label: '获得' },
  { key: 'spend', label: '消耗' },
  { key: 'refund', label: '失败退回' },
] as const
type FilterKey = (typeof FILTERS)[number]['key']

/** 字典 portal_credit_change_type → biz-pill 配色（docs/contracts/02 §2.2） */
const BIZ_PILL: Record<string, string> = {
  register_gift: 'blue',
  daily_gift: 'green',
  invoke: 'warn',
  refund: 'green',
  admin_adjust: 'blue',
  quota_reset: '',
}

const me = ref<MeVo | null>(null)
const rows = ref<LedgerRow[]>([])
const total = ref(0)
const pageNum = ref(1)
const filter = ref<FilterKey>('all')
const loading = ref(true)
const loadingMore = ref(false)
const failedMsg = ref('')
let reqSeq = 0

const visible = computed(() =>
  rows.value.filter((r) => {
    if (filter.value === 'earn') return r.points > 0 && r.changeType !== 'refund'
    if (filter.value === 'spend') return r.points < 0
    if (filter.value === 'refund') return r.changeType === 'refund'
    return true
  }),
)
const hasMore = computed(() => rows.value.length > 0 && rows.value.length < total.value)
const bizClass = (type: string) => BIZ_PILL[type] ?? ''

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
    const [profile, led] = await Promise.all([
      me.value ? Promise.resolve(me.value) : fetchMe(),
      fetchLedger({ pageNum: reset ? 1 : pageNum.value + 1, pageSize: PAGE_SIZE }),
    ])
    if (seq !== reqSeq) return
    me.value = profile
    rows.value = reset ? led.rows : [...rows.value, ...led.rows]
    total.value = led.total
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

function loadMore(): void {
  void load(false)
}

watch(canView, (ok) => {
  if (!ok) {
    rows.value = []
    me.value = null
    filter.value = 'all'
    return
  }
  void load(true)
}, { immediate: true })

watch(() => route.name, () => {
  filter.value = 'all'
})
</script>

<template>
  <div class="container account-page">
    <div v-if="!canView" class="auth-guide" role="status">
      <span class="guide-ico" aria-hidden="true"><BaseIcon name="coins" :size="26" /></span>
      <h1>登录后查看积分明细</h1>
      <p>积分流水仅本人可见，登录弹窗已为你打开。</p>
      <div class="guide-actions">
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </div>

    <div v-else class="account-layout">
      <AccountSide active="points" :nickname="me?.nickname ?? ''" :email="me?.email ?? ''" @saved-nickname="load(true)" />

      <main class="account-main">
        <div class="tab-head">
          <div>
            <h1>积分明细</h1>
            <p>积分获取、消耗与退回的完整流水，按时间倒序展示。</p>
          </div>
        </div>

        <div class="summary-row">
          <div class="summary-card"><span>当前余额</span><b>{{ me?.points ?? '—' }}</b></div>
          <div class="summary-card"><span>累计获得</span><b class="plus">+{{ me?.totalEarned ?? 0 }}</b></div>
          <div class="summary-card"><span>累计消耗</span><b>{{ me?.totalUsed ?? 0 }}</b></div>
        </div>

        <nav class="chip-filter" aria-label="流水类型筛选">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            type="button"
            class="chip"
            :class="{ active: filter === f.key }"
            :aria-pressed="filter === f.key"
            @click="filter = f.key"
          >{{ f.label }}</button>
        </nav>

        <section v-if="failedMsg" class="fail-state">
          <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
          <h2>积分明细暂时加载不出来</h2>
          <p>{{ failedMsg }}</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
            <RouterLink to="/me" class="btn btn-ghost">返回概览</RouterLink>
          </div>
        </section>

        <div v-else class="table-card">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">类型</th>
                  <th scope="col">变动</th>
                  <th scope="col">变动后余额</th>
                  <th scope="col">说明</th>
                  <th scope="col">时间</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loading">
                  <td colspan="5" class="cell-empty">
                    <div class="skeleton" style="height: 22px; width: 70%" />
                  </td>
                </tr>
                <tr v-else-if="!visible.length" class="empty-row">
                  <td colspan="5">
                    <div class="empty-state">
                      <span class="empty-ico" aria-hidden="true"><BaseIcon name="coins" :size="22" /></span>
                      <h2>暂无相关积分记录</h2>
                      <p>切换筛选条件看看其他流水。</p>
                    </div>
                  </td>
                </tr>
                <tr v-for="r in visible" v-else :key="r.id">
                  <td><span class="biz-pill" :class="bizClass(r.changeType)">{{ r.changeTypeLabel || r.changeType }}</span></td>
                  <td><span class="delta" :class="r.points > 0 ? 'plus' : 'minus'">{{ formatPoints(r.points) }}</span></td>
                  <td class="num">{{ r.balanceAfter }}</td>
                  <td class="cell-reason">{{ r.reason || '—' }}</td>
                  <td class="cell-time">{{ formatDateTime(r.createTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="hasMore && !loading" class="more-row">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="loadingMore" @click="loadMore">
              {{ loadingMore ? '加载中…' : `加载更多（已显示 ${rows.length} / ${total}）` }}
            </button>
          </div>
        </div>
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
.summary-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.summary-card {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 16px;
  padding: 16px 18px;
}
.summary-card span {
  display: block;
  font-size: 12px;
  color: var(--muted, #667085);
}
.summary-card b {
  font-family: var(--font-display, inherit);
  font-size: 23px;
  font-weight: 780;
  font-variant-numeric: tabular-nums;
}
.summary-card b.plus {
  color: var(--success, #0f9960);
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
.table-card {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  overflow: hidden;
}
.table-scroll {
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th {
  text-align: left;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted, #667085);
  letter-spacing: 0.03em;
  padding: 12px 16px;
  background: #fbfcfe;
  border-bottom: 1px solid var(--line, rgb(10 16 32 / 8%));
  white-space: nowrap;
}
.data-table td {
  padding: 13px 16px;
  border-bottom: 1px solid rgb(10 16 32 / 5.5%);
  vertical-align: middle;
  color: var(--ink-2, #1e293b);
}
.data-table tbody tr:last-child td {
  border-bottom: none;
}
.data-table tbody tr:hover {
  background: #fbfcff;
}
.num {
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  white-space: nowrap;
}
.cell-reason {
  max-width: 320px;
}
.cell-time {
  color: var(--muted, #667085);
  white-space: nowrap;
}
.delta {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.delta.plus {
  color: var(--success, #0f9960);
}
.delta.minus {
  color: var(--ink, #0a1020);
}
.biz-pill {
  display: inline-flex;
  font-size: 11.5px;
  font-weight: 600;
  border-radius: 999px;
  padding: 4px 9px;
  background: #f2f4f8;
  color: #475467;
  white-space: nowrap;
}
.biz-pill.green {
  background: var(--success-soft, #e7f7f0);
  color: var(--success, #0f9960);
}
.biz-pill.blue {
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
}
.biz-pill.warn {
  background: var(--warning-soft, #fff4e5);
  color: var(--warning, #c77700);
}
.cell-empty {
  padding: 26px 16px;
}
.empty-row td {
  padding: 0;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 40px 12px;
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
  margin: 0;
}
.more-row {
  display: flex;
  justify-content: center;
  padding: 14px 0 18px;
  border-top: 1px solid rgb(10 16 32 / 5.5%);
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
@media (max-width: 640px) {
  .account-page {
    padding: 18px 0 56px;
  }
  .summary-row {
    grid-template-columns: 1fr;
  }
  .tab-head h1 {
    font-size: 21px;
  }
}
</style>
