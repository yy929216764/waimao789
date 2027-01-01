<script setup lang="ts">
/**
 * AI 工具页（WP-08 / FE-2，docs/ui/02 §#/items + §#/items?tab=toolbox，contracts/02 §3.10–§3.13）：
 * - 双 Tab：AI 智能体（?tab=agents，默认）/ 工具箱（?tab=toolbox），Tab 与筛选全部写进 URL，可分享可回退。
 * - 智能体：分类 / 费用 / 排序 / 关键词筛选，pageSize 12「加载更多」。
 * - 工具箱：筛选面来自 facets（含计数），环节 / 形态 / 优先级 + 关键词；一期仅目录展示，不发起调用，P0 标「后续接入」。
 * - 三态齐备：骨架 / 失败 .fail-state+重试 / 无结果 .empty-state+清空筛选；单 Tab 失败不影响另一 Tab。
 * - 游客可浏览列表与详情，登录引导只发生在调用入口（详情页），此页不做登录拦截。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchAgents, fetchNavCategories, fetchToolbox, fetchToolboxFacets } from '@/api/public'
import type { AgentCard, NavCategory, ToolboxCard, ToolboxFacets } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { categoryColorClass, formColorVar, formIcon } from '@/utils/category'
import { formatPoints } from '@/utils/format'

type TabKey = 'agents' | 'toolbox'

const PAGE_SIZE = 12
const COSTS = [
  { code: '', name: '全部' },
  { code: 'free', name: '免费额度' },
  { code: 'points', name: '需积分' },
] as const
const SORTS = [
  { code: 'popular', name: '最热门' },
  { code: 'rating', name: '评分最高' },
  { code: 'priceAsc', name: '积分最低' },
] as const

const route = useRoute()
const router = useRouter()

const activeTab = computed<TabKey>(() => (route.query.tab === 'toolbox' ? 'toolbox' : 'agents'))

/* ---------------- AI 智能体 ---------------- */
const categories = ref<NavCategory[]>([])
const agents = ref<AgentCard[]>([])
const agentTotal = ref(0)
const agentPage = ref(1)
const agentsLoading = ref(true)
const agentsMore = ref(false)
const agentsFailed = ref('')
let agentsSeq = 0

const activeCategory = computed(() => String(route.query.cat ?? ''))
const activeCost = computed(() => String(route.query.cost ?? ''))
const activeSort = computed(() => String(route.query.sort ?? 'popular'))
const agentKeyword = ref(String(route.query.q ?? ''))

async function loadAgents(reset: boolean): Promise<void> {
  const seq = ++agentsSeq
  if (reset) {
    agentPage.value = 1
    if (!agents.value.length) agentsLoading.value = true
  } else {
    agentsMore.value = true
  }
  agentsFailed.value = ''
  try {
    const data = await fetchAgents({
      pageNum: agentPage.value,
      pageSize: PAGE_SIZE,
      ...(activeCategory.value ? { categoryCode: activeCategory.value } : {}),
      ...(activeCost.value ? { cost: activeCost.value as 'free' | 'points' } : {}),
      ...(activeSort.value && activeSort.value !== 'popular'
        ? { sort: activeSort.value as 'popular' | 'rating' | 'priceAsc' }
        : {}),
      ...(agentKeyword.value.trim() ? { q: agentKeyword.value.trim() } : {}),
    })
    if (seq !== agentsSeq) return
    agents.value = reset ? data.rows : [...agents.value, ...data.rows]
    agentTotal.value = data.total
  } catch (error) {
    if (seq !== agentsSeq) return
    agentsFailed.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    if (reset) agents.value = []
  } finally {
    if (seq === agentsSeq) {
      agentsLoading.value = false
      agentsMore.value = false
    }
  }
}

async function loadCategories(): Promise<void> {
  try {
    categories.value = await fetchNavCategories()
  } catch {
    /* 分类是筛选辅助，拉取失败不阻断列表，仅退化为无分类筛选 */
    categories.value = []
  }
}

/* ---------------- 工具箱 ---------------- */
const tools = ref<ToolboxCard[]>([])
const toolTotal = ref(0)
const toolPage = ref(1)
const toolsLoading = ref(false)
const toolsMore = ref(false)
const toolsFailed = ref('')
const facets = ref<ToolboxFacets | null>(null)
let toolsSeq = 0

const activeStage = computed(() => String(route.query.stage ?? ''))
const activeForm = computed(() => String(route.query.form ?? ''))
const activePriority = computed(() => String(route.query.prio ?? ''))
const toolKeyword = ref(String(route.query.q ?? ''))

async function loadTools(reset: boolean): Promise<void> {
  const seq = ++toolsSeq
  if (reset) {
    toolPage.value = 1
    if (!tools.value.length) toolsLoading.value = true
  } else {
    toolsMore.value = true
  }
  toolsFailed.value = ''
  try {
    const data = await fetchToolbox({
      pageNum: toolPage.value,
      pageSize: PAGE_SIZE,
      ...(activeStage.value ? { stage: activeStage.value } : {}),
      ...(activeForm.value ? { form: activeForm.value } : {}),
      ...(activePriority.value ? { priority: activePriority.value } : {}),
      ...(toolKeyword.value.trim() ? { q: toolKeyword.value.trim() } : {}),
    })
    if (seq !== toolsSeq) return
    tools.value = reset ? data.rows : [...tools.value, ...data.rows]
    toolTotal.value = data.total
  } catch (error) {
    if (seq !== toolsSeq) return
    toolsFailed.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    if (reset) tools.value = []
  } finally {
    if (seq === toolsSeq) {
      toolsLoading.value = false
      toolsMore.value = false
    }
  }
}

async function loadFacets(): Promise<void> {
  if (facets.value) return
  try {
    facets.value = await fetchToolboxFacets()
  } catch {
    /* 筛选面失败时仍可用关键词与列表，占位保留空数组避免重复请求风暴 */
    facets.value = { total: 0, stages: [], forms: [], priorities: [] }
  }
}

/* ---------------- Tab 与筛选导航 ---------------- */
function buildQuery(tab: TabKey, overrides: Partial<Record<string, string>> = {}): Record<string, string> {
  const isAgents = tab === 'agents'
  const base: Record<string, string> = isAgents
    ? { cat: activeCategory.value, cost: activeCost.value, sort: activeSort.value, q: agentKeyword.value.trim() }
    : { stage: activeStage.value, form: activeForm.value, prio: activePriority.value, q: toolKeyword.value.trim() }
  const merged: Record<string, string> = { ...base }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) merged[key] = value
  }
  const out: Record<string, string> = { tab }
  for (const [key, value] of Object.entries(merged)) {
    if (value && !(isAgents && key === 'sort' && value === 'popular')) out[key] = value
  }
  return out
}

function go(patch: Partial<Record<string, string>>, tab: TabKey = activeTab.value): void {
  void router.push({ path: '/items', query: buildQuery(tab, patch) })
}

function switchTab(tab: TabKey): void {
  if (tab === activeTab.value) return
  void router.push({ path: '/items', query: { tab } })
}

function clearFilters(): void {
  if (activeTab.value === 'agents') agentKeyword.value = ''
  else toolKeyword.value = ''
  void router.push({ path: '/items', query: { tab: activeTab.value } })
}

const anyAgentFilter = computed(() => Boolean(activeCategory.value || activeCost.value || agentKeyword.value.trim()))
const anyToolFilter = computed(
  () => Boolean(activeStage.value || activeForm.value || activePriority.value || toolKeyword.value.trim()),
)

function loadMore(): void {
  if (activeTab.value === 'agents') {
    agentPage.value += 1
    void loadAgents(false)
  } else {
    toolPage.value += 1
    void loadTools(false)
  }
}

const agentsHasMore = computed(() => agents.value.length > 0 && agents.value.length < agentTotal.value)
const toolsHasMore = computed(() => tools.value.length > 0 && tools.value.length < toolTotal.value)

const currentLoading = computed(() => (activeTab.value === 'agents' ? agentsLoading.value : toolsLoading.value))
const currentCount = computed(() => (activeTab.value === 'agents' ? agents.value.length : tools.value.length))
const currentTotal = computed(() => (activeTab.value === 'agents' ? agentTotal.value : toolTotal.value))
const currentHasMore = computed(() => (activeTab.value === 'agents' ? agentsHasMore.value : toolsHasMore.value))

function retry(): void {
  if (activeTab.value === 'agents') void loadAgents(true)
  else void loadTools(true)
}

/* ---------------- 展示辅助 ---------------- */
function agentCostText(a: AgentCard): string {
  return a.isFree ? '免费额度' : `${formatPoints(a.pointsPerCall)} 分/次`
}

function agentTo(a: AgentCard): string {
  return `/item/${encodeURIComponent(a.slug || String(a.id))}`
}

function toolTo(t: ToolboxCard): string {
  return `/tool/${encodeURIComponent(t.itemCode || String(t.id))}`
}

function toolDesc(t: ToolboxCard): string {
  return t.summary || `${t.stageName} · ${t.formName}`
}

/* ---------------- 生命周期 ---------------- */
onMounted(() => {
  void loadCategories()
})

watch(
  activeTab,
  (tab) => {
    if (tab === 'toolbox') {
      void loadFacets()
      void loadTools(true)
    } else {
      void loadAgents(true)
    }
  },
  { immediate: true },
)

watch(
  () => [route.query.cat, route.query.cost, route.query.sort],
  () => {
    if (activeTab.value === 'agents') void loadAgents(true)
  },
)

watch(
  () => [route.query.stage, route.query.form, route.query.prio],
  () => {
    if (activeTab.value === 'toolbox') void loadTools(true)
  },
)

// 关键词是本地输入态，提交时才写 URL；同 Tab 内 URL 的 q 变化（如从搜索页跳转带入）需回填
watch(
  () => route.query.q,
  (val) => {
    const next = String(val ?? '')
    if (activeTab.value === 'agents') agentKeyword.value = next
    else toolKeyword.value = next
  },
)

function submitActive(): void {
  if (activeTab.value === 'agents') go({ q: agentKeyword.value.trim() })
  else go({ q: toolKeyword.value.trim() })
}
</script>

<template>
  <div class="container items-page">
    <header class="items-head">
      <h1>AI 工具</h1>
      <p class="items-sub">跨境电商 AI 智能体与工具目录，免登录即可浏览；发起调用时才需要登录。</p>
      <nav class="items-tabs" role="tablist" aria-label="AI 工具分区">
        <button
          type="button"
          role="tab"
          id="items-tab-agents"
          class="items-tab"
          :class="{ active: activeTab === 'agents' }"
          :aria-selected="activeTab === 'agents'"
          aria-controls="items-panel"
          @click="switchTab('agents')"
        >
          <BaseIcon name="sparkles" :size="15" /> AI 智能体
        </button>
        <button
          type="button"
          role="tab"
          id="items-tab-toolbox"
          class="items-tab"
          :class="{ active: activeTab === 'toolbox' }"
          :aria-selected="activeTab === 'toolbox'"
          aria-controls="items-panel"
          @click="switchTab('toolbox')"
        >
          <BaseIcon name="box" :size="15" /> 工具箱
        </button>
      </nav>
    </header>

    <div id="items-panel" role="tabpanel" :aria-labelledby="activeTab === 'agents' ? 'items-tab-agents' : 'items-tab-toolbox'">
      <!-- ---------- AI 智能体 ---------- -->
      <template v-if="activeTab === 'agents'">
        <div class="filters">
          <div class="filter-row" role="group" aria-label="按分类筛选">
            <button type="button" class="chip" :class="{ on: !activeCategory }" @click="go({ cat: '' })">全部分类</button>
            <button
              v-for="c in categories"
              :key="c.categoryCode"
              type="button"
              class="chip"
              :class="{ on: activeCategory === c.categoryCode }"
              @click="go({ cat: activeCategory === c.categoryCode ? '' : c.categoryCode })"
            >{{ c.categoryName }}</button>
          </div>
          <div class="filter-row filter-row-sub">
            <div class="chip-group" role="group" aria-label="按费用筛选">
              <button
                v-for="opt in COSTS"
                :key="opt.code"
                type="button"
                class="chip chip-quiet"
                :class="{ on: activeCost === opt.code }"
                @click="go({ cost: opt.code })"
              >{{ opt.name }}</button>
            </div>
            <div class="chip-group" role="group" aria-label="排序方式">
              <button
                v-for="opt in SORTS"
                :key="opt.code"
                type="button"
                class="chip chip-quiet"
                :class="{ on: activeSort === opt.code }"
                @click="go({ sort: opt.code })"
              >{{ opt.name }}</button>
            </div>
            <form class="search-box" role="search" @submit.prevent="submitActive">
              <BaseIcon name="search" :size="15" />
              <input v-model="agentKeyword" class="input search-input" type="search" placeholder="搜工具名、简介、标签" aria-label="搜索 AI 智能体" />
            </form>
          </div>
        </div>

        <div v-if="agentsLoading" class="card-grid" aria-label="加载中">
          <div v-for="n in 8" :key="n" class="skeleton agent-skeleton" />
        </div>

        <section v-else-if="agentsFailed && !agents.length" class="fail-state">
          <span class="state-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
          <h2>{{ agentsFailed }}</h2>
          <p>AI 智能体列表加载失败，可重试或返回首页。</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="retry">重试</button>
            <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
          </div>
        </section>

        <section v-else-if="!agents.length" class="empty-state">
          <span class="state-icon" aria-hidden="true"><BaseIcon name="sparkles" :size="24" /></span>
          <h2>没有符合条件的 AI 工具</h2>
          <p>{{ anyAgentFilter ? '换个分类、费用或关键词试试。' : '暂未上线可展示的智能体。' }}</p>
          <button v-if="anyAgentFilter" type="button" class="btn btn-primary" @click="clearFilters">清空筛选</button>
        </section>

        <template v-else>
          <ul class="card-grid">
            <li v-for="a in agents" :key="a.id">
              <RouterLink :to="agentTo(a)" class="agent-card" :class="categoryColorClass(a.categoryCode)">
                <span class="agent-icon" aria-hidden="true"><BaseIcon name="sparkles" :size="18" /></span>
                <span class="agent-main">
                  <span class="agent-name">{{ a.agentName }}</span>
                  <span class="agent-sub">{{ a.subtitle || a.summary }}</span>
                  <span class="agent-meta">
                    <span class="agent-cat">{{ a.categoryName }}</span>
                    <span v-if="a.rating > 0" class="agent-rate"><BaseIcon name="award" :size="12" /> {{ a.rating.toFixed(1) }}</span>
                    <span v-for="t in a.tags.slice(0, 2)" :key="t" class="agent-tag">{{ t }}</span>
                  </span>
                </span>
                <span class="agent-cost" :class="{ free: a.isFree }">{{ agentCostText(a) }}</span>
              </RouterLink>
            </li>
          </ul>
          <div class="list-foot">
            <p class="foot-count">已加载 {{ agents.length }} / {{ agentTotal }}</p>
            <button v-if="agentsHasMore" type="button" class="btn btn-ghost" :disabled="agentsMore" @click="loadMore">
              {{ agentsMore ? '加载中…' : '加载更多' }}
            </button>
          </div>
        </template>
      </template>

      <!-- ---------- 工具箱 ---------- -->
      <template v-else>
        <div class="filters">
          <div v-if="facets?.stages.length" class="filter-row" role="group" aria-label="按环节筛选">
            <button type="button" class="chip" :class="{ on: !activeStage }" @click="go({ stage: '' })">全部环节</button>
            <button
              v-for="s in facets.stages"
              :key="s.code"
              type="button"
              class="chip"
              :class="{ on: activeStage === s.code }"
              @click="go({ stage: activeStage === s.code ? '' : s.code })"
            >{{ s.name }} <em>{{ s.count }}</em></button>
          </div>
          <div class="filter-row filter-row-sub">
            <div v-if="facets?.forms.length" class="chip-group" role="group" aria-label="按形态筛选">
              <button type="button" class="chip chip-quiet" :class="{ on: !activeForm }" @click="go({ form: '' })">全部形态</button>
              <button
                v-for="f in facets.forms"
                :key="f.code"
                type="button"
                class="chip chip-quiet"
                :class="{ on: activeForm === f.code }"
                @click="go({ form: activeForm === f.code ? '' : f.code })"
              >{{ f.name }}</button>
            </div>
            <div v-if="facets?.priorities.length" class="chip-group" role="group" aria-label="按优先级筛选">
              <button
                v-for="p in facets.priorities"
                :key="p.code"
                type="button"
                class="chip chip-quiet"
                :class="{ on: activePriority === p.code }"
                @click="go({ prio: activePriority === p.code ? '' : p.code })"
              >{{ p.name }}</button>
            </div>
            <form class="search-box" role="search" @submit.prevent="submitActive">
              <BaseIcon name="search" :size="15" />
              <input v-model="toolKeyword" class="input search-input" type="search" placeholder="搜工具名、用途、环节" aria-label="搜索工具箱" />
            </form>
          </div>
        </div>

        <div v-if="toolsLoading" class="card-grid" aria-label="加载中">
          <div v-for="n in 8" :key="n" class="skeleton tool-skeleton" />
        </div>

        <section v-else-if="toolsFailed && !tools.length" class="fail-state">
          <span class="state-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
          <h2>{{ toolsFailed }}</h2>
          <p>工具箱目录加载失败，可重试或返回 AI 智能体。</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="retry">重试</button>
            <button type="button" class="btn btn-ghost" @click="switchTab('agents')">看 AI 智能体</button>
          </div>
        </section>

        <section v-else-if="!tools.length" class="empty-state">
          <span class="state-icon" aria-hidden="true"><BaseIcon name="box" :size="24" /></span>
          <h2>没有符合条件的工具</h2>
          <p>{{ anyToolFilter ? '换个环节、形态、优先级或关键词试试。' : '工具箱暂未收录。' }}</p>
          <button v-if="anyToolFilter" type="button" class="btn btn-primary" @click="clearFilters">清空筛选</button>
        </section>

        <template v-else>
          <ul class="card-grid">
            <li v-for="t in tools" :key="t.id">
              <RouterLink :to="toolTo(t)" class="tool-card">
                <span class="tool-icon" aria-hidden="true" :style="{ color: formColorVar(t.formCode) }">
                  <BaseIcon :name="formIcon(t.formCode)" :size="18" />
                </span>
                <span class="tool-main">
                  <span class="tool-name">{{ t.itemName }}</span>
                  <span class="tool-sub">{{ toolDesc(t) }}</span>
                  <span class="tool-meta">
                    <span class="pill pill-neutral">{{ t.stageName }}</span>
                    <span class="pill pill-success">{{ t.formName }}</span>
                    <span v-if="t.isP0" class="pill pill-violet">P0 · 后续接入</span>
                  </span>
                </span>
                <span class="tool-hint" aria-hidden="true"><BaseIcon name="chevron-right" :size="14" /></span>
              </RouterLink>
            </li>
          </ul>
          <div class="list-foot">
            <p class="foot-count">已加载 {{ tools.length }} / {{ currentTotal }}<template v-if="facets?.total"> · 目录共 {{ facets.total }} 项</template></p>
            <button v-if="currentHasMore" type="button" class="btn btn-ghost" :disabled="toolsMore" @click="loadMore">
              {{ toolsMore ? '加载中…' : '加载更多' }}
            </button>
          </div>
        </template>
      </template>

      <p v-if="!currentLoading && currentCount" class="browse-note" aria-live="polite">
        共 {{ currentTotal }} 项，当前第 {{ activeTab === 'agents' ? agentPage : toolPage }} 页
      </p>
    </div>
  </div>
</template>

<style scoped>
.items-head {
  padding: 24px 0 2px;
}
.items-head h1 {
  font-size: 25px;
  font-weight: 760;
  margin: 0 0 6px;
}
.items-sub {
  color: var(--muted, #6b7480);
  font-size: 13.5px;
  margin: 0 0 16px;
}
.items-tabs {
  display: inline-flex;
  gap: 4px;
  background: #eef1f6;
  border-radius: 12px;
  padding: 4px;
}
.items-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--muted, #6b7480);
  font-size: 14px;
  font-weight: 600;
  padding: 7px 18px;
  border-radius: 9px;
  cursor: pointer;
}
.items-tab:hover {
  color: var(--brand, #1450f2);
}
.items-tab.active {
  background: #fff;
  color: var(--brand, #1450f2);
  box-shadow: 0 1px 4px rgb(15 23 42 / 10%);
}
.filters {
  margin-top: 18px;
  display: grid;
  gap: 10px;
}
.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.filter-row-sub {
  gap: 14px;
}
.chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.chip {
  border: 1px solid var(--line, #e5e9f0);
  background: #fff;
  color: #47506b;
  font-size: 13px;
  padding: 5px 13px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}
.chip em {
  font-style: normal;
  margin-left: 4px;
  color: var(--muted, #98a1b0);
  font-size: 11.5px;
}
.chip:hover {
  color: var(--brand, #1450f2);
  border-color: rgb(20 80 242 / 40%);
}
.chip.on {
  background: var(--brand, #1450f2);
  border-color: var(--brand, #1450f2);
  color: #fff;
  font-weight: 620;
}
.chip.on em {
  color: rgb(255 255 255 / 78%);
}
.chip-quiet.on {
  background: var(--cat-soft, #eaf1ff);
  border-color: rgb(20 80 242 / 35%);
  color: var(--brand, #1450f2);
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid var(--line, #e5e9f0);
  border-radius: 12px;
  padding: 4px 12px;
  color: var(--muted, #6b7480);
  margin-left: auto;
  min-width: 210px;
}
.search-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 5px 2px;
}
.card-grid {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.agent-skeleton,
.tool-skeleton {
  height: 152px;
  border-radius: 18px;
}
.agent-card,
.tool-card {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  background: #fff;
  border: 1px solid var(--line, #e5e9f0);
  border-radius: 18px;
  padding: 16px;
  height: 100%;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
}
.agent-card:hover,
.tool-card:hover {
  box-shadow: 0 12px 28px rgb(15 23 42 / 9%);
  transform: translateY(-2px);
  border-color: rgb(20 80 242 / 28%);
}
.agent-icon,
.tool-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: var(--cat-grad, linear-gradient(135deg, #eef4ff 0%, #dbe8ff 100%));
  color: var(--cat, #045cf2);
}
.tool-icon {
  background: #f3f5f9;
}
.agent-main,
.tool-main {
  display: grid;
  gap: 4px;
  align-content: start;
  min-width: 0;
  flex: 1;
}
.agent-name,
.tool-name {
  font-size: 14.5px;
  font-weight: 680;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.agent-sub,
.tool-sub {
  color: var(--muted, #6b7480);
  font-size: 12.5px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.agent-meta,
.tool-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 2px;
}
.agent-cat {
  font-size: 11.5px;
  color: var(--cat, #045cf2);
  background: var(--cat-soft, #eaf1ff);
  border-radius: 6px;
  padding: 1px 8px;
  font-weight: 620;
}
.agent-rate {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11.5px;
  color: #b45309;
}
.agent-tag {
  font-size: 11.5px;
  color: var(--muted, #6b7480);
  background: #f3f5f9;
  border-radius: 6px;
  padding: 1px 8px;
}
.agent-cost {
  flex-shrink: 0;
  align-self: center;
  font-size: 12.3px;
  font-weight: 650;
  color: #b45309;
  background: #fff7ed;
  border-radius: 8px;
  padding: 4px 9px;
  white-space: nowrap;
}
.agent-cost.free {
  color: #047857;
  background: #ecfdf5;
}
.tool-hint {
  align-self: center;
  color: var(--muted, #b3bac6);
  flex-shrink: 0;
}
.list-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 20px 0 4px;
}
.foot-count {
  color: var(--muted, #6b7480);
  font-size: 12.5px;
  margin: 0;
}
.browse-note {
  color: var(--muted, #98a1b0);
  font-size: 12px;
  text-align: center;
  margin: 10px 0 0;
}
.empty-state,
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 20px 52px;
}
.fail-state {
  background: #fff;
  border-radius: 22px;
  margin-top: 16px;
  padding: 48px 28px;
}
.state-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: #f1f4f9;
  color: var(--muted, #6b7480);
  margin-bottom: 14px;
}
.empty-state h2 {
  font-size: 16px;
  font-weight: 680;
  margin: 0 0 6px;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.empty-state p,
.fail-state p {
  color: var(--muted, #6b7480);
  font-size: 13.5px;
  margin: 0 0 18px;
}
.fail-actions {
  display: flex;
  gap: 10px;
}
@media (max-width: 1080px) {
  .card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
  .search-box {
    margin-left: 0;
    width: 100%;
  }
  .filter-row-sub {
    gap: 10px;
  }
  .items-tabs {
    display: flex;
    width: 100%;
  }
  .items-tab {
    flex: 1;
    justify-content: center;
  }
}
@media (prefers-reduced-motion: reduce) {
  .agent-card,
  .tool-card,
  .chip {
    transition: none;
  }
  .agent-card:hover,
  .tool-card:hover {
    transform: none;
  }
}
</style>
