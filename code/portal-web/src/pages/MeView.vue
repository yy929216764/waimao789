<script setup lang="ts">
/**
 * 个人中心·概览（WP-08，docs/ui/02 §#/me + contracts/02 §4.4/§4.6/§4.7）：
 * - 未登录＝当前页弹登录弹窗 + 记录 redirect（useRequirePortalLogin），页面呈现引导态而非失败态。
 * - 仅可见本人数据；积分卡取 /me 聚合，最近调用取前 3 条，积分动态取前 4 条。
 * - 免费额度剩余：quotas 内 remaining=-1 视为「不限」，否则求和。
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { fetchLedger, fetchMe, fetchMyInvocations } from '@/api/auth'
import type { InvocationRow, LedgerRow, MeVo } from '@/api/types'
import AccountSide from '@/components/account/AccountSide.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useRequirePortalLogin } from '@/composables/useRequirePortalLogin'
import { formatDateTime, formatPoints } from '@/utils/format'

const router = useRouter()
const { canView } = useRequirePortalLogin()

const me = ref<MeVo | null>(null)
const recent = ref<InvocationRow[]>([])
const ledger = ref<LedgerRow[]>([])
const loading = ref(true)
const failedMsg = ref('')

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const quotaRemain = computed(() => {
  const rows = me.value?.quotas ?? []
  if (rows.some((r) => r.remaining === -1)) return '不限'
  const sum = rows.reduce((acc, r) => acc + Math.max(0, r.remaining), 0)
  return `${sum} 次`
})

function costText(row: InvocationRow): string {
  if (row.status === '2' || row.status === '3') {
    return row.refundFlag || row.costPoints > 0 ? `已退回 ${row.costPoints} 积分` : '未消耗积分'
  }
  if (row.costPoints > 0) return `${row.costPoints} 积分`
  if (row.costQuota > 0) return `免费额度 ${row.costQuota} 次`
  return '免费'
}

async function load(): Promise<void> {
  loading.value = true
  failedMsg.value = ''
  try {
    const [profile, inv, led] = await Promise.all([
      fetchMe(),
      fetchMyInvocations({ pageNum: 1, pageSize: 3 }),
      fetchLedger({ pageNum: 1, pageSize: 4 }),
    ])
    me.value = profile
    recent.value = inv.rows
    ledger.value = led.rows
  } catch (error) {
    failedMsg.value = error instanceof Error ? error.message : '加载失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

watch(canView, (ok) => {
  if (ok) void load()
  else me.value = null
}, { immediate: true })
</script>

<template>
  <div class="container account-page">
    <div v-if="!canView" class="auth-guide" role="status">
      <span class="guide-ico" aria-hidden="true"><BaseIcon name="user" :size="26" /></span>
      <h1>登录后查看你的积分与调用概览</h1>
      <p>个人中心仅展示本人数据，登录弹窗已为你打开；关闭弹窗也可以随时从顶栏重新登录。</p>
      <div class="guide-actions">
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </div>

    <div v-else class="account-layout">
      <AccountSide active="overview" :nickname="me?.nickname ?? ''" :email="me?.email ?? ''" @saved-nickname="load" />

      <main class="account-main">
        <div v-if="loading" class="account-skeleton" aria-label="加载中">
          <div class="skeleton" style="height: 34px; width: 46%" />
          <div class="skeleton" style="height: 148px; border-radius: 24px" />
          <div class="skeleton-row">
            <div class="skeleton" style="height: 168px; border-radius: 20px" />
            <div class="skeleton" style="height: 168px; border-radius: 20px" />
          </div>
        </div>

        <section v-else-if="failedMsg" class="fail-state">
          <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
          <h2>概览暂时加载不出来</h2>
          <p>{{ failedMsg }}</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="load">重试</button>
            <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
          </div>
        </section>

        <template v-else-if="me">
          <div class="account-welcome">
            <div>
              <h1>{{ greeting }}，{{ me.nickname || '朋友' }}</h1>
              <p>这里是你的积分与调用概览，所有记录实时同步。</p>
            </div>
            <RouterLink to="/items" class="btn btn-ghost btn-sm"><BaseIcon name="compass" :size="15" /> 去探索 AI 智能体</RouterLink>
          </div>

          <section class="points-hero">
            <div class="points-hero-label"><BaseIcon name="coins" :size="15" /> 可用积分</div>
            <div class="points-hero-value"><b>{{ me.points }}</b><span>积分</span></div>
            <div class="points-hero-stats">
              <div><span>累计获得</span><b>+{{ me.totalEarned }}</b></div>
              <div><span>累计消耗</span><b>{{ me.totalUsed }}</b></div>
              <div><span>免费额度剩余</span><b>{{ quotaRemain }}</b></div>
            </div>
            <div class="points-hero-actions">
              <RouterLink to="/me/points" class="btn btn-white btn-sm"><BaseIcon name="coins" :size="15" /> 查看积分明细</RouterLink>
              <RouterLink to="/me/records" class="btn btn-ghost btn-sm"><BaseIcon name="receipt" :size="15" /> 查看调用记录</RouterLink>
              <RouterLink to="/items" class="btn btn-ghost btn-sm"><BaseIcon name="sparkles" :size="15" /> 去调用 AI 智能体</RouterLink>
            </div>
          </section>

          <div class="overview-grid">
            <section class="panel">
              <div class="panel-head">
                <h2>最近调用</h2>
                <RouterLink to="/me/records" class="btn-text">全部记录 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
              </div>
              <ul v-if="recent.length" class="mini-list">
                <li v-for="r in recent" :key="r.id">
                  <RouterLink class="mini-record" :to="`/result/${r.id}`">
                    <span class="mr-ico" aria-hidden="true"><BaseIcon :name="r.outputFormat === '1' ? 'grid' : 'doc'" :size="18" /></span>
                    <span class="mr-info">
                      <b>{{ r.agentName || 'AI 智能体调用' }}</b>
                      <span>{{ formatDateTime(r.createTime) }} · {{ r.statusLabel }}</span>
                    </span>
                    <span class="mr-side">
                      <b>{{ costText(r) }}</b>
                      <span>{{ r.status === '1' ? '查看结果' : r.status === '0' ? '查看进度' : '失败已处理' }}</span>
                    </span>
                  </RouterLink>
                </li>
              </ul>
              <div v-else class="mini-empty">
                <span class="mini-empty-ico" aria-hidden="true"><BaseIcon name="receipt" :size="22" /></span>
                <b>还没有调用记录</b>
                <p>去挑一个 AI 智能体，开始你的第一次生成。</p>
                <button type="button" class="btn btn-primary btn-sm" @click="router.push('/items')">探索 AI 智能体</button>
              </div>
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2>积分动态</h2>
                <RouterLink to="/me/points" class="btn-text">全部明细 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
              </div>
              <ul v-if="ledger.length" class="ledger-mini-list">
                <li v-for="l in ledger" :key="l.id" class="ledger-mini-row">
                  <div class="lm-l">
                    <b>{{ l.reason || l.changeTypeLabel }}</b>
                    <span>{{ formatDateTime(l.createTime) }}</span>
                  </div>
                  <div class="lm-r">
                    <b :class="{ plus: l.points > 0 }">{{ formatPoints(l.points) }}</b>
                    <span>余额 {{ l.balanceAfter }}</span>
                  </div>
                </li>
              </ul>
              <p v-else class="ledger-empty">暂无积分变动记录</p>
            </section>
          </div>

          <section v-if="(me.quotas ?? []).length" class="panel quota-panel">
            <div class="panel-head">
              <h2>免费额度</h2>
              <RouterLink to="/items" class="btn-text">去使用 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
            </div>
            <ul class="quota-list">
              <li v-for="q in me.quotas" :key="q.agentId">
                <span class="quota-name">{{ q.agentName }}</span>
                <span class="quota-num">{{ q.remaining === -1 ? '不限次数' : `剩余 ${q.remaining} / ${q.totalCount}` }}</span>
                <span class="quota-period">{{ q.period === 'ALL' ? '总量额度' : '当日额度' }}</span>
              </li>
            </ul>
          </section>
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
  max-width: 460px;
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
.account-skeleton {
  display: grid;
  gap: 16px;
}
.skeleton-row {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 16px;
}
.account-welcome {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.account-welcome h1 {
  font-size: 26px;
  font-weight: 780;
  letter-spacing: -0.035em;
  margin: 0;
}
.account-welcome p {
  font-size: 13.5px;
  color: var(--muted, #667085);
  margin: 4px 0 0;
}
.points-hero {
  position: relative;
  background: #0a1020;
  color: #fff;
  border-radius: 24px;
  padding: 28px 30px;
  overflow: hidden;
}
.points-hero::before {
  content: '';
  position: absolute;
  width: 320px;
  height: 320px;
  right: -90px;
  top: -160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(4 92 242 / 45%), transparent 66%);
}
.points-hero::after {
  content: '';
  position: absolute;
  width: 260px;
  height: 260px;
  left: -70px;
  bottom: -150px;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(109 94 252 / 32%), transparent 68%);
}
.points-hero > * {
  position: relative;
  z-index: 1;
}
.points-hero-label {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: rgb(255 255 255 / 60%);
}
.points-hero-value {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 6px;
}
.points-hero-value b {
  font-family: var(--font-display, inherit);
  font-size: 48px;
  font-weight: 800;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
}
.points-hero-value span {
  font-size: 13px;
  color: rgb(255 255 255 / 55%);
}
.points-hero-stats {
  display: flex;
  gap: 26px;
  margin-top: 20px;
  flex-wrap: wrap;
}
.points-hero-stats span {
  display: block;
  font-size: 11.5px;
  color: rgb(255 255 255 / 52%);
}
.points-hero-stats b {
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.points-hero-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 22px;
}
.points-hero-actions .btn-ghost {
  background: rgb(255 255 255 / 8%);
  border-color: rgb(255 255 255 / 20%);
  color: #fff;
}
.points-hero-actions .btn-white {
  background: #fff;
  color: #0a1020;
  border-color: #fff;
}
.overview-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 16px;
  margin-top: 16px;
}
.panel {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  padding: 21px 23px;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.panel-head h2 {
  font-size: 15.5px;
  font-weight: 700;
  margin: 0;
}
.btn-text {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  color: var(--brand, #045cf2);
  text-decoration: none;
}
.mini-list,
.ledger-mini-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.mini-list {
  display: grid;
  gap: 2px;
}
.mini-record {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 6px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
}
.mini-record:hover {
  background: #f8fafc;
}
.mr-ico {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
}
.mr-info {
  min-width: 0;
  display: grid;
  gap: 2px;
  flex: 1;
}
.mr-info b {
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mr-info span {
  font-size: 11.5px;
  color: var(--muted, #667085);
}
.mr-side {
  text-align: right;
  display: grid;
  gap: 2px;
  flex-shrink: 0;
}
.mr-side b {
  font-size: 12.5px;
  font-weight: 650;
}
.mr-side span {
  font-size: 11px;
  color: var(--muted, #667085);
}
.mini-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 32px 12px;
}
.mini-empty-ico {
  width: 46px;
  height: 46px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  background: #f4f6fa;
  color: var(--muted, #667085);
  margin-bottom: 10px;
}
.mini-empty b {
  font-size: 14px;
  font-weight: 680;
}
.mini-empty p {
  font-size: 12.5px;
  color: var(--muted, #667085);
  margin: 4px 0 14px;
}
.ledger-mini-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 6px;
  border-bottom: 1px solid rgb(10 16 32 / 5.5%);
}
.ledger-mini-list li:last-child .ledger-mini-row {
  border-bottom: none;
}
.lm-l,
.lm-r {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.lm-l b {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lm-l span,
.lm-r span {
  font-size: 11.5px;
  color: var(--muted, #667085);
}
.lm-r {
  text-align: right;
  flex-shrink: 0;
}
.lm-r b {
  font-size: 13.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.lm-r b.plus {
  color: var(--success, #0f9960);
}
.ledger-empty {
  padding: 28px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--muted, #667085);
  margin: 0;
}
.quota-panel {
  margin-top: 16px;
}
.quota-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.quota-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: #f8fafc;
  border-radius: 12px;
  font-size: 13px;
}
.quota-name {
  font-weight: 600;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.quota-num {
  color: var(--brand, #045cf2);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.quota-period {
  font-size: 11.5px;
  color: var(--muted, #667085);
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
.pill-success,
.pill-warning,
.pill-danger {
  display: inline-flex;
}
@media (max-width: 980px) {
  .account-layout {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .overview-grid,
  .skeleton-row {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .account-page {
    padding: 18px 0 56px;
  }
  .account-welcome h1 {
    font-size: 22px;
  }
  .points-hero {
    padding: 22px 20px;
  }
  .points-hero-value b {
    font-size: 38px;
  }
}
</style>
