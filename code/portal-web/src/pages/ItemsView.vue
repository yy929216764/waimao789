<script setup lang="ts">
/**
 * AI 工具页（WP-08 / FE-2，docs/ui/02 §#/items + §#/items?tab=toolbox，contracts/02 §3.10–§3.13）：
 * - 双 Tab：AI 智能体（?tab=agents，默认）/ 工具箱（?tab=toolbox），Tab 与筛选全部写进 URL，可分享可回退。
 * - 智能体：分类 / 费用 / 输出格式 / 排序 / 关键词筛选，pageSize 12「加载更多」。
 * - 工具箱：筛选面来自 facets（含计数），环节 / 形态 / 优先级 + 关键词；一期仅目录展示，不发起调用，P0 标「后续接入」。
 * - 三态齐备：骨架 / 失败 .fail-state+重试 / 无结果 .empty-state+清除全部筛选；单 Tab 失败不影响另一 Tab。
 * - 布局壳按 docs/ui/04 §7.7 裁定 1/2/3/4 迁移到原型形态：`.catalog-layout` > `aside.filter-panel`
 *   （filter-group/filter-opt）+ `section.catalog-main`（catalog-bar / catalog-count / sort-select / active-filters），
 *   逐值对齐 client.css:431-449 与 app.js:898-912，替代原顶部 chip 行；`outputFormat` 筛选控件同步接上（裁定 3）。
 * - 列表三态按 §7.10 归一到同一栅格元素：`div.tool-grid[role=list]` / `div.toolbox-grid[role=list]`
 *   ＋ `aria-busy` 恒存在（只取 `"true"`/`"false"`；写三元字面量而非 `String(x)`，后者过不了 vue-tsc 的 Booleanish）；
 *   `role=listitem` 只给内容态且不压在卡片 `<a>` 上
 *   （压上去会覆盖隐式 link 角色），骨架/空态一律不带 role。
 * - 类名与列数按 docs/ui/04 §7.4 裁定对齐冻结原型：`.ai-tool-tabs`+`.ai-tool-tab`、智能体 `.tool-grid`/`.tool-card`
 *   （3→≤980 2→≤768 1）、工具箱 `.toolbox-grid`/`.toolbox-card`（3→≤980 2→≤640 1）；首页 `.ai-grid`/`.ai-card` 不在此页。
 * - Tab 的 `id`（`items-tab-agents`/`items-tab-toolbox`）不随类名改：它们是 `code/qa/e2e/tests/items/items-view.spec.ts`
 *   已在用的锚点，且 §7.4 裁定只覆盖类名；改 id 属无收益的跨所有者破坏。
 * - 游客可浏览列表与详情，登录引导只发生在调用入口（详情页），此页不做登录拦截。
 * - 面包屑按 docs/ui/04 §7.7 裁定 4 补齐：类名用 canonical `.crumbs`（非 `.crumb`），首级恒为首页，现成件复用 NavsView:117-123。
 * - 取色一律走 tokens.css 变量或 `--brand` 原值的 alpha 形式，不留自创品牌蓝死值（UI-R1.2-03 的 ItemsView 半边）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'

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
/* 输出格式值域取 contracts/02 §3.13 的 outputFormat（'0'=Markdown / '1'=HTML 看板）；文案取原型 app.js:853-855 */
const FORMATS = [
  { code: '', name: '全部' },
  { code: '0', name: 'Markdown 报告' },
  { code: '1', name: 'HTML 看板' },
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
const activeFormat = computed(() => String(route.query.fmt ?? ''))
const agentKeyword = ref(String(route.query.q ?? ''))

/* 面包屑层级按原型 app.js:874-876（agents）/ :977（toolbox）：无下级时「AI 工具」即 current，有下级时它是链接 */
const crumbCurrent = computed(() => {
  if (activeTab.value === 'toolbox') return '工具箱'
  const code = activeCategory.value
  if (!code) return ''
  return categories.value.find((c) => c.categoryCode === code)?.categoryName ?? ''
})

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
      ...(activeFormat.value ? { outputFormat: activeFormat.value as '0' | '1' } : {}),
      ...(activeSort.value && activeSort.value !== 'popular'
        ? { sort: activeSort.value as 'popular' | 'rating' | 'priceAsc' }
        : {}),
      ...(agentKeyword.value.trim() ? { q: agentKeyword.value.trim() } : {}),
    })
    if (seq !== agentsSeq) return
    agents.value = reset ? data.rows : [...agents.value, ...data.rows]
    agentTotal.value = data.total
    // 无条件查询时的 total 就是「在线数」，直接喂给 Tab 徽标，省一次探测
    if (!activeCategory.value && !activeCost.value && !activeFormat.value && !agentKeyword.value.trim()) {
      agentsOnline.value = data.total
    }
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

/* ---------------- Tab 计数徽标 ---------------- */
/* docs/ui/03 §38 两项徽标口径不同源：智能体＝在线数（不随筛选变化），工具箱＝facets.total。
   在线数需要一次无条件计数，用 pageSize=1 取 total，失败退回当前筛选数——徽标不阻断列表。 */
const agentsOnline = ref(0)

async function loadAgentsOnline(): Promise<void> {
  if (agentsOnline.value) return
  try {
    const data = await fetchAgents({ pageNum: 1, pageSize: 1 })
    agentsOnline.value = data.total
  } catch {
    /* 徽标是辅助信息，取不到就退回筛选总数 */
  }
}

const agentsTabCount = computed(() => agentsOnline.value || agentTotal.value)
const toolboxTabCount = computed(() => facets.value?.total || toolTotal.value)

/* ---------------- Tab 与筛选导航 ---------------- */
function buildQuery(tab: TabKey, overrides: Partial<Record<string, string>> = {}): Record<string, string> {
  const isAgents = tab === 'agents'
  const base: Record<string, string> = isAgents
    ? { cat: activeCategory.value, cost: activeCost.value, fmt: activeFormat.value, sort: activeSort.value, q: agentKeyword.value.trim() }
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

/* 原型 app.js:869-871 的 .active-filter 是 <a href>，这里用 RouterLink 产出同标签，不降级成 button */
function itemsTo(patch: Partial<Record<string, string>>, tab: TabKey = activeTab.value): RouteLocationRaw {
  return { path: '/items', query: buildQuery(tab, patch) }
}

const clearAllTo = computed<RouteLocationRaw>(() => ({ path: '/items', query: { tab: activeTab.value } }))

function switchTab(tab: TabKey): void {
  if (tab === activeTab.value) return
  void router.push({ path: '/items', query: { tab } })
}

function clearAll(): void {
  agentKeyword.value = ''
  toolKeyword.value = ''
  void router.push({ path: '/items', query: { tab: activeTab.value } })
}

/* 关键词是本地输入态（提交时才写 URL），移除 q chip 时先回填 ref 再导航，
   否则 watch(route.query.q) 与筛选 watch 同批触发，列表会带着旧关键词多发一次请求 */
function removeChip(chip: FilterChip): void {
  if (chip.key === 'q') {
    agentKeyword.value = ''
    toolKeyword.value = ''
  }
  void router.push(chip.to)
}

const anyAgentFilter = computed(
  () => Boolean(activeCategory.value || activeCost.value || activeFormat.value || agentKeyword.value.trim()),
)
const anyToolFilter = computed(
  () => Boolean(activeStage.value || activeForm.value || activePriority.value || toolKeyword.value.trim()),
)

/* 已选筛选回显（原型 app.js:859-872 的 .active-filters / .active-filter）：一枚对应一个可单独清除的查询键。
   文案沿用本页 COSTS/SORTS/FORMATS 现有取值，不自造与筛选面板不同的第二套名。 */
type FilterChip = { key: string; label: string; to: RouteLocationRaw }

const agentChips = computed<FilterChip[]>(() => {
  const out: FilterChip[] = []
  const cat = categories.value.find((c) => c.categoryCode === activeCategory.value)
  if (cat) out.push({ key: 'cat', label: cat.categoryName, to: itemsTo({ cat: '' }) })
  const cost = COSTS.find((o) => o.code === activeCost.value)
  if (cost && cost.code) out.push({ key: 'cost', label: cost.name, to: itemsTo({ cost: '' }) })
  const fmt = FORMATS.find((o) => o.code === activeFormat.value)
  if (fmt && fmt.code) out.push({ key: 'fmt', label: fmt.name, to: itemsTo({ fmt: '' }) })
  if (activeSort.value !== 'popular') {
    const s = SORTS.find((o) => o.code === activeSort.value)
    out.push({ key: 'sort', label: `排序：${s?.name ?? activeSort.value}`, to: itemsTo({ sort: '' }) })
  }
  const q = String(route.query.q ?? '').trim()
  if (q) out.push({ key: 'q', label: `关键词：${q}`, to: itemsTo({ q: '' }) })
  return out
})

const toolChips = computed<FilterChip[]>(() => {
  const out: FilterChip[] = []
  const stage = facets.value?.stages.find((s) => s.code === activeStage.value)
  if (stage) out.push({ key: 'stage', label: stage.name, to: itemsTo({ stage: '' }) })
  const form = facets.value?.forms.find((f) => f.code === activeForm.value)
  if (form) out.push({ key: 'form', label: form.name, to: itemsTo({ form: '' }) })
  const prio = facets.value?.priorities.find((p) => p.code === activePriority.value)
  if (prio) out.push({ key: 'prio', label: prio.name, to: itemsTo({ prio: '' }) })
  const q = String(route.query.q ?? '').trim()
  if (q) out.push({ key: 'q', label: `关键词：${q}`, to: itemsTo({ q: '' }) })
  return out
})

function onSortChange(event: Event): void {
  go({ sort: (event.target as HTMLSelectElement).value })
}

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
  // 带筛选进页时列表 total ≠ 在线数，需补一次无条件计数喂徽标
  if (activeCategory.value || activeCost.value || activeFormat.value || agentKeyword.value.trim()) void loadAgentsOnline()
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
  () => [route.query.cat, route.query.cost, route.query.fmt, route.query.sort],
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
      <nav class="crumbs" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
        <RouterLink v-if="crumbCurrent" to="/items">AI 工具</RouterLink>
        <span v-if="crumbCurrent" class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
        <span class="current">{{ crumbCurrent || 'AI 工具' }}</span>
      </nav>
      <h1>AI 工具</h1>
      <p class="items-sub">跨境电商 AI 智能体与工具目录，免登录即可浏览；发起调用时才需要登录。</p>
      <nav class="ai-tool-tabs" role="tablist" aria-label="AI 工具视图">
        <button
          type="button"
          role="tab"
          id="items-tab-agents"
          class="ai-tool-tab"
          :class="{ active: activeTab === 'agents' }"
          :aria-selected="activeTab === 'agents'"
          aria-controls="items-panel"
          @click="switchTab('agents')"
        >
          <BaseIcon name="sparkles" :size="15" /> AI 智能体<span>{{ agentsTabCount }}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="items-tab-toolbox"
          class="ai-tool-tab"
          :class="{ active: activeTab === 'toolbox' }"
          :aria-selected="activeTab === 'toolbox'"
          aria-controls="items-panel"
          @click="switchTab('toolbox')"
        >
          <BaseIcon name="box" :size="15" /> 工具箱<span>{{ toolboxTabCount }}</span>
        </button>
      </nav>
    </header>

    <div id="items-panel" role="tabpanel" :aria-labelledby="activeTab === 'agents' ? 'items-tab-agents' : 'items-tab-toolbox'">
      <!-- ---------- AI 智能体 ---------- -->
      <template v-if="activeTab === 'agents'">
        <div class="catalog-layout">
          <!-- 布局壳按 docs/ui/04 §7.7 裁定 1：顶部 chip 行 → 左 aside.filter-panel + 右 section.catalog-main（原型 app.js:898-912） -->
          <aside class="filter-panel" aria-label="智能体筛选">
            <div class="filter-group">
              <h4>业务场景</h4>
              <div class="filter-options">
                <button type="button" class="filter-opt" :class="{ active: !activeCategory }" @click="go({ cat: '' })">
                  <span>全部场景</span>
                </button>
                <button
                  v-for="c in categories"
                  :key="c.categoryCode"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activeCategory === c.categoryCode }"
                  @click="go({ cat: activeCategory === c.categoryCode ? '' : c.categoryCode })"
                ><span>{{ c.categoryName }}</span></button>
              </div>
            </div>
            <div class="filter-group">
              <h4>费用</h4>
              <div class="filter-options">
                <button
                  v-for="opt in COSTS"
                  :key="opt.code"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activeCost === opt.code }"
                  @click="go({ cost: opt.code })"
                ><span>{{ opt.name }}</span></button>
              </div>
            </div>
            <!-- §7.7 裁定 3：输出格式筛选控件接上（值域 outputFormat，public.ts:77 早已就绪、只缺这里） -->
            <div class="filter-group">
              <h4>输出格式</h4>
              <div class="filter-options">
                <button
                  v-for="opt in FORMATS"
                  :key="opt.code"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activeFormat === opt.code }"
                  @click="go({ fmt: opt.code })"
                ><span>{{ opt.name }}</span></button>
              </div>
            </div>
            <div class="filter-group">
              <h4>关键词</h4>
              <form class="search-box" role="search" @submit.prevent="submitActive">
                <BaseIcon name="search" :size="15" />
                <input v-model="agentKeyword" class="input search-input" type="search" placeholder="搜工具名、简介、标签" aria-label="搜索 AI 智能体" />
              </form>
            </div>
          </aside>

          <section class="catalog-main">
            <div class="catalog-bar">
              <!-- §7.7 裁定 2：智能体 Tab 一期不显示筛选项实时计数，故 .filter-opt 内不渲染 .count -->
              <p class="catalog-count">共 <b>{{ agentTotal }}</b> 个 AI 智能体</p>
              <div class="catalog-bar-right">
                <!-- §7.7 裁定 4：排序改回原型形态原生 select（app.js:904），不用 chip 组冒充 -->
                <select class="sort-select" aria-label="排序方式" :value="activeSort" @change="onSortChange">
                  <option v-for="opt in SORTS" :key="opt.code" :value="opt.code">{{ opt.name }}</option>
                </select>
              </div>
            </div>

            <div v-if="agentChips.length" class="active-filters">
              <RouterLink
                v-for="chip in agentChips"
                :key="chip.key"
                class="active-filter"
                :to="chip.to"
                @click.prevent="removeChip(chip)"
              >
                {{ chip.label }}<BaseIcon name="close" :size="12" />
              </RouterLink>
              <RouterLink class="active-filter active-filter-quiet" :to="clearAllTo" @click.prevent="clearAll">
                清除全部筛选<BaseIcon name="close" :size="12" />
              </RouterLink>
            </div>

            <section v-if="agentsFailed && !agents.length" class="fail-state">
              <span class="state-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
              <h2>{{ agentsFailed }}</h2>
              <p>AI 智能体列表加载失败，可重试或返回首页。</p>
              <div class="fail-actions">
                <button type="button" class="btn btn-primary" @click="retry">重试</button>
                <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
              </div>
            </section>

            <!-- §7.9/§7.10 三态归一：骨架 / 空态 / 内容同在一个栅格元素上；aria-busy 恒存在且只取 true|false；
                 role=listitem 只给内容态行（骨架行不给，免凭空播 8 项）；空态不给 list 角色 -->
            <div v-else class="tool-grid" role="list" :aria-busy="agentsLoading ? 'true' : 'false'">
              <template v-if="agentsLoading">
                <div v-for="n in 8" :key="`sk-${n}`" class="skeleton tool-skeleton" />
              </template>

              <div v-else-if="!agents.length" class="empty-state">
                <span class="empty-ico" aria-hidden="true"><BaseIcon name="sparkles" :size="24" /></span>
                <h3>没有找到匹配的 AI 工具</h3>
                <p>{{ anyAgentFilter ? '换个分类、费用、输出格式或关键词试试。' : '暂未上线可展示的智能体。' }}</p>
                <div v-if="anyAgentFilter" class="empty-action">
                  <RouterLink class="btn btn-ghost btn-sm" :to="clearAllTo" @click.prevent="clearAll">清除全部筛选</RouterLink>
                </div>
              </div>

              <!-- role=listitem 放在包裹层而非卡片 <a> 上：app.js:431 证明卡片根标签是 <a>，
                   直接给它压 listitem 会覆盖隐式 link 角色（读屏不再播「链接」、链接列表转子丢条目）。
                   包裹层不带样式语义（仅 min-width:0），栅格条目尺寸与归一前一致。 -->
              <div v-for="a in agents" :key="a.id" role="listitem" class="grid-item">
                <RouterLink :to="agentTo(a)" class="tool-card" :class="categoryColorClass(a.categoryCode)">
                  <span class="tool-card-top">
                    <span class="tool-icon" aria-hidden="true"><BaseIcon :name="a.icon || 'sparkles'" :size="24" /></span>
                    <span v-if="a.rating > 0" class="tool-badge" :class="{ new: a.homeFlag }">{{ a.rating.toFixed(1) }} 分</span>
                  </span>
                  <h3>{{ a.agentName }}</h3>
                  <p class="tool-sub">{{ a.subtitle || a.summary }}</p>
                  <span class="tool-card-meta">
                    <span class="mini-tag">{{ a.categoryName }}</span>
                    <span v-for="t in a.tags.slice(0, 2)" :key="t" class="mini-tag">{{ t }}</span>
                    <span class="mini-tag format">
                      <BaseIcon :name="a.outputFormat === '1' ? 'grid' : 'doc'" :size="12" />
                      {{ a.outputFormat === '1' ? 'HTML 看板' : 'Markdown' }}
                    </span>
                  </span>
                  <span class="tool-card-foot">
                    <span class="tool-price">
                      <span class="p-main" :class="{ free: a.isFree }">{{ agentCostText(a) }}</span>
                      <span class="p-sub">热度 {{ a.heatScore }}</span>
                    </span>
                    <span class="tool-arrow" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="16" /></span>
                  </span>
                </RouterLink>
              </div>
            </div>

            <div v-if="agents.length" class="list-foot">
              <p class="foot-count">已加载 {{ agents.length }} / {{ agentTotal }}</p>
              <button v-if="agentsHasMore" type="button" class="btn btn-ghost" :disabled="agentsMore" @click="loadMore">
                {{ agentsMore ? '加载中…' : '加载更多' }}
              </button>
            </div>
          </section>
        </div>
      </template>

      <!-- ---------- 工具箱 ---------- -->
      <template v-else>
        <div class="catalog-layout">
          <aside class="filter-panel" aria-label="工具箱筛选">
            <div v-if="facets?.stages.length" class="filter-group">
              <h4>业务环节</h4>
              <div class="filter-options">
                <button type="button" class="filter-opt" :class="{ active: !activeStage }" @click="go({ stage: '' })">
                  <span>全部环节</span>
                </button>
                <button
                  v-for="s in facets.stages"
                  :key="s.code"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activeStage === s.code }"
                  @click="go({ stage: activeStage === s.code ? '' : s.code })"
                >
                  <span>{{ s.name }}</span><span class="count">{{ s.count }}</span>
                </button>
              </div>
            </div>
            <div v-if="facets?.forms.length" class="filter-group">
              <h4>交付形态</h4>
              <div class="filter-options">
                <button type="button" class="filter-opt" :class="{ active: !activeForm }" @click="go({ form: '' })">
                  <span>全部形态</span>
                </button>
                <button
                  v-for="f in facets.forms"
                  :key="f.code"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activeForm === f.code }"
                  @click="go({ form: activeForm === f.code ? '' : f.code })"
                >
                  <span>{{ f.name }}</span>
                </button>
              </div>
            </div>
            <div v-if="facets?.priorities.length" class="filter-group">
              <h4>优先级</h4>
              <div class="filter-options">
                <button
                  v-for="p in facets.priorities"
                  :key="p.code"
                  type="button"
                  class="filter-opt"
                  :class="{ active: activePriority === p.code }"
                  @click="go({ prio: activePriority === p.code ? '' : p.code })"
                >
                  <span>{{ p.name }}</span>
                </button>
              </div>
            </div>
            <div class="filter-group">
              <h4>关键词</h4>
              <form class="search-box" role="search" @submit.prevent="submitActive">
                <BaseIcon name="search" :size="15" />
                <input v-model="toolKeyword" class="input search-input" type="search" placeholder="搜工具名、用途、环节" aria-label="搜索工具箱" />
              </form>
            </div>
          </aside>

          <section class="catalog-main">
            <div class="catalog-bar">
              <p class="catalog-count">共 <b>{{ facets?.total ?? currentTotal }}</b> 个工具</p>
            </div>

            <div v-if="toolChips.length" class="active-filters">
              <RouterLink
                v-for="chip in toolChips"
                :key="chip.key"
                class="active-filter"
                :to="chip.to"
                @click.prevent="removeChip(chip)"
              >
                {{ chip.label }}<BaseIcon name="close" :size="12" />
              </RouterLink>
              <RouterLink class="active-filter active-filter-quiet" :to="clearAllTo" @click.prevent="clearAll">
                清除全部筛选<BaseIcon name="close" :size="12" />
              </RouterLink>
            </div>

            <section v-if="toolsFailed && !tools.length" class="fail-state">
              <span class="state-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
              <h2>{{ toolsFailed }}</h2>
              <p>工具箱目录加载失败，可重试或返回 AI 智能体。</p>
              <div class="fail-actions">
                <button type="button" class="btn btn-primary" @click="retry">重试</button>
                <button type="button" class="btn btn-ghost" @click="switchTab('agents')">看 AI 智能体</button>
              </div>
            </section>

            <!-- §7.9/§7.10 三态归一，与 agents 侧同构 -->
            <div v-else class="toolbox-grid" role="list" :aria-busy="toolsLoading ? 'true' : 'false'">
              <template v-if="toolsLoading">
                <div v-for="n in 8" :key="`sk-${n}`" class="skeleton toolbox-skeleton" />
              </template>

              <div v-else-if="!tools.length" class="empty-state">
                <span class="empty-ico" aria-hidden="true"><BaseIcon name="box" :size="24" /></span>
                <h3>没有找到匹配的工具</h3>
                <p>{{ anyToolFilter ? '换个环节、形态、优先级或关键词试试。' : '工具箱暂未收录。' }}</p>
                <div v-if="anyToolFilter" class="empty-action">
                  <RouterLink class="btn btn-ghost btn-sm" :to="clearAllTo" @click.prevent="clearAll">清除全部筛选</RouterLink>
                </div>
              </div>

              <div v-for="t in tools" :key="t.id" role="listitem" class="grid-item">
                <RouterLink :to="toolTo(t)" class="toolbox-card">
                  <span class="toolbox-icon" aria-hidden="true" :style="{ color: formColorVar(t.formCode) }">
                    <BaseIcon :name="formIcon(t.formCode)" :size="18" />
                  </span>
                  <span class="toolbox-main">
                    <span class="toolbox-name">{{ t.itemName }}</span>
                    <span class="toolbox-sub">{{ toolDesc(t) }}</span>
                    <span class="toolbox-meta">
                      <span class="pill pill-neutral">{{ t.stageName }}</span>
                      <span class="pill pill-success">{{ t.formName }}</span>
                      <span v-if="t.isP0" class="pill pill-violet">P0 · 后续接入</span>
                    </span>
                  </span>
                  <span class="toolbox-arrow" aria-hidden="true"><BaseIcon name="chevron-right" :size="14" /></span>
                </RouterLink>
              </div>
            </div>

            <div v-if="tools.length" class="list-foot">
              <p class="foot-count">已加载 {{ tools.length }} / {{ currentTotal }}<template v-if="facets?.total"> · 目录共 {{ facets.total }} 项</template></p>
              <button v-if="currentHasMore" type="button" class="btn btn-ghost" :disabled="toolsMore" @click="loadMore">
                {{ toolsMore ? '加载中…' : '加载更多' }}
              </button>
            </div>
          </section>
        </div>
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
/* 面包屑逐值对齐冻结原型 client.css:422-426（与 NavsView .crumbs 同源同值） */
.crumbs {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--muted);
  margin-bottom: 18px;
}
.crumbs a {
  color: var(--muted);
  text-decoration: none;
  transition: color 0.15s ease;
}
.crumbs a:hover {
  color: var(--brand);
}
.crumbs .sep {
  color: var(--muted-2);
  display: inline-flex;
}
.crumbs .current {
  color: var(--ink-2);
  font-weight: 550;
}
.items-head h1 {
  font-size: 25px;
  font-weight: 760;
  margin: 0 0 6px;
}
.items-sub {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 16px;
}
/* 分区切换：容器用原型名 .ai-tool-tabs（client.css:929-934），子项类名 .ai-tool-tab 为工程显式类
   （原型以 .ai-tool-tabs a 结构选择器命中，见 seq=208/218 与叶问登记口径） */
.ai-tool-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 12px;
  padding: 4px;
  border-radius: 14px;
  background: var(--nav-track-bg);
  flex-wrap: wrap;
}
.ai-tool-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}
.ai-tool-tab:hover {
  color: var(--ink);
}
.ai-tool-tab.active {
  background: var(--surface);
  color: var(--ink);
  font-weight: 680;
  box-shadow: var(--shadow-xs);
}
.ai-tool-tab span {
  font-size: 11px;
  font-weight: 650;
  color: var(--muted-2);
  background: rgb(10 16 32 / 6%);
  border-radius: 999px;
  padding: 1px 6px;
  line-height: 1.5;
}
.ai-tool-tab.active span {
  background: var(--brand-soft);
  color: var(--brand);
}
/* 布局壳逐值取自冻结原型 client.css:431–447（与 NavsView:330-409 同源同值），
   tokens.css 头部规则要求组件只引用变量，故不复制原型里的 #fff 等字面量。 */
.catalog-layout {
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
  /* 原型 client.css:431 的 72px 页底留白移到页根（.items-page）：
     本页的 browse-note 计数在 catalog-layout 之外，若保留在壳上会叠成两段空白 */
  padding: 26px 0 0;
}
.items-page {
  padding-bottom: 72px;
}
.filter-panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 18px 14px;
}
.filter-group {
  padding: 0 4px;
  margin-bottom: 18px;
}
.filter-group:last-child {
  margin-bottom: 4px;
}
.filter-group h4 {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted-2);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  padding: 0 8px 8px;
  margin: 0;
}
.filter-options {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.filter-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 13.5px;
  color: var(--ink-2);
  text-align: left;
  width: 100%;
  border: none;
  background: none;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s ease, color 0.15s ease;
}
.filter-opt:hover {
  background: var(--brand-softer);
}
.filter-opt.active {
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 650;
}
.filter-opt .count {
  font-size: 11.5px;
  color: var(--muted-2);
  font-variant-numeric: tabular-nums;
}
.filter-opt.active .count {
  color: var(--brand);
}
.filter-group .search-box {
  margin-left: 0;
  min-width: 0;
  width: 100%;
}
.catalog-main {
  min-width: 0;
}
.catalog-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.catalog-count {
  margin: 0;
  font-size: 13.5px;
  color: var(--muted);
}
.catalog-count b {
  color: var(--ink);
  font-weight: 700;
}
.catalog-bar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.sort-select {
  height: 36px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background-color: var(--surface);
  padding: 0 32px 0 12px;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--ink-2);
  font-family: inherit;
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23667085' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  cursor: pointer;
}
.sort-select:hover {
  border-color: rgb(4 92 242 / 40%);
  color: var(--brand);
}
.active-filters {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.active-filter {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.16s ease;
}
.active-filter:hover {
  background: rgb(4 92 242 / 12%);
}
.active-filter svg {
  width: 12px;
  height: 12px;
}
/* 原型 app.js:871 用内联 style 出「清除筛选」的中性态，这里转 scoped 类并走 tokens，不留字面色值 */
.active-filter-quiet {
  background: rgb(10 16 32 / 5%);
  color: var(--muted);
  font-weight: 550;
}
.active-filter-quiet:hover {
  background: rgb(10 16 32 / 8%);
  color: var(--ink-2);
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 4px 12px;
  color: var(--muted);
  margin-left: auto;
  min-width: 210px;
}
.search-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 5px 2px;
}
.tool-grid,
.toolbox-grid {
  /* §7.10 后栅格载体是 div[role=list]，不再需要 ul 的 list-style 重置 */
  margin: 16px 0 0;
  padding: 0;
  display: grid;
  /* docs/ui/04 §7.4 裁定：两个 Tab 桌面均 3 列，4→2→1 只属于首页 .ai-grid */
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.tool-grid {
  gap: 16px;
}
/* §7.10 的 listitem 包裹层：只承担角色与 min-width 约束，不参与视觉，卡片尺寸与归一前一致 */
.grid-item {
  min-width: 0;
}
.toolbox-grid {
  gap: 14px;
}
.tool-skeleton {
  height: 218px;
  border-radius: 19px;
}
.toolbox-skeleton {
  height: 152px;
  border-radius: 18px;
}
/* 智能体卡：逐值对齐原型 app.js:431 toolCard + client.css:393-409 */
.tool-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 22px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 19px;
  min-height: 218px;
  text-decoration: none;
  color: inherit;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}
.tool-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
  border-color: var(--line-strong);
}
.tool-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}
.tool-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--cat-grad);
  color: var(--cat);
  display: grid;
  place-items: center;
  flex: none;
  border: 1px solid rgb(255 255 255 / 70%);
  box-shadow: inset 0 0 0 1px rgb(10 16 32 / 3%);
  transition: transform 0.22s ease;
}
.tool-card:hover .tool-icon {
  transform: scale(1.06) rotate(-3deg);
}
.tool-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  background: #f4f6fa;
  color: #536072;
  white-space: nowrap;
}
.tool-badge.new {
  background: var(--brand-soft);
  color: var(--brand);
}
.tool-card h3 {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.35;
  margin: 0 0 7px;
}
.tool-sub {
  font-size: 13px;
  line-height: 1.68;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0 0 14px;
}
.tool-card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.mini-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 550;
  color: #5b6678;
  background: #f5f7fa;
  border-radius: 7px;
  padding: 3px 7px;
  white-space: nowrap;
}
.mini-tag.format {
  margin-left: auto;
  background: transparent;
  padding-right: 0;
  color: var(--muted-2);
}
.tool-card-foot {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgb(10 16 32 / 6%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tool-price .p-main {
  display: block;
  font-size: 13.5px;
  font-weight: 680;
  color: var(--ink);
  letter-spacing: -0.01em;
}
.tool-price .p-main.free {
  color: var(--success);
}
.tool-price .p-sub {
  display: block;
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 2px;
}
.tool-arrow {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  color: var(--muted);
  flex: none;
  transition: all 0.22s ease;
}
.tool-card:hover .tool-arrow {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--surface);
}
.toolbox-card {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 16px;
  height: 100%;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
}
.toolbox-card:hover {
  box-shadow: 0 12px 28px rgb(15 23 42 / 9%);
  transform: translateY(-2px);
  border-color: var(--line-strong);
}
.toolbox-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: var(--skeleton-from);
}
.toolbox-main {
  display: grid;
  gap: 4px;
  align-content: start;
  min-width: 0;
  flex: 1;
}
.toolbox-name {
  font-size: 14.5px;
  font-weight: 680;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.toolbox-sub {
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.toolbox-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 2px;
}
.toolbox-arrow {
  align-self: center;
  color: var(--muted-2);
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
  color: var(--muted);
  font-size: 12.5px;
  margin: 0;
}
.browse-note {
  color: var(--muted-2);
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
/* §7.8 第四条：空态搬进栅格元素内，需跨满整行 */
.empty-state {
  grid-column: 1 / -1;
}
.fail-state {
  background: var(--surface);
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
  background: var(--skeleton-from);
  color: var(--muted);
  margin-bottom: 14px;
}
/* 空态图标用原型 canonical 类 .empty-ico（client.css:414），不再复用 .state-icon */
.empty-ico {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  margin: 0 auto 14px;
  color: var(--muted-2);
}
.empty-state h3 {
  font-size: 16px;
  font-weight: 680;
  color: var(--ink);
  margin: 0 0 6px;
}
.empty-action {
  display: flex;
  justify-content: center;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.empty-state p,
.fail-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 18px;
}
.fail-actions {
  display: flex;
  gap: 10px;
}
@media (max-width: 980px) {
  .tool-grid,
  .toolbox-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  /* 分类面板转横向滚动（client.css:794-802，与 NavsView:630-673 同源） */
  .catalog-layout {
    grid-template-columns: 1fr;
    gap: 16px;
    padding-top: 18px;
  }
  .filter-panel {
    position: static;
    display: flex;
    gap: 16px;
    overflow-x: auto;
    padding: 10px 12px;
    border-radius: 14px;
    scrollbar-width: none;
  }
  .filter-panel::-webkit-scrollbar {
    display: none;
  }
  .filter-group {
    margin: 0;
    padding: 0;
    flex: none;
  }
  .filter-group h4 {
    display: none;
  }
  .filter-options {
    flex-direction: row;
    gap: 5px;
  }
  .filter-opt {
    width: auto;
    padding: 6px 11px;
    border-radius: 999px;
    border: 1px solid var(--line);
    font-size: 12.5px;
    white-space: nowrap;
  }
  .filter-opt.active {
    border-color: transparent;
  }
  .filter-opt .count {
    display: none;
  }
  /* 关键词入口在窄屏仍可用：随筛选条一起横滚，不整条隐藏（原型只隐藏 .filter-tip，client.css:790） */
  .filter-group:last-child {
    display: flex;
    align-items: center;
  }
  .filter-group .search-box {
    width: 190px;
    flex: none;
  }
}
@media (max-width: 768px) {
  /* 智能体侧收口断点是 768（client.css:818/838），比工具箱早一档 */
  .tool-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
@media (max-width: 640px) {
  /* 工具箱侧收口断点是 640（client.css:1068/1072） */
  .toolbox-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .ai-tool-tabs {
    display: flex;
    flex-wrap: nowrap;
    width: 100%;
    overflow-x: auto;
    padding: 4px;
    scrollbar-width: none;
  }
  .ai-tool-tabs::-webkit-scrollbar {
    display: none;
  }
  .ai-tool-tab {
    flex: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tool-card,
  .toolbox-card,
  .filter-opt,
  .active-filter {
    transition: none;
  }
  .tool-card:hover,
  .toolbox-card:hover {
    transform: none;
  }
  .tool-card:hover .tool-icon {
    transform: none;
  }
}
</style>
