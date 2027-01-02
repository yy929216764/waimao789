<script setup lang="ts">
/**
 * AI 工具页（WP-08 / FE-2，docs/ui/02 §#/items + §#/items?tab=toolbox，contracts/02 §3.10–§3.13）：
 * - 双 Tab：AI 智能体（?tab=agents，默认）/ 工具箱（?tab=toolbox），Tab 与筛选全部写进 URL，可分享可回退。
 * - 智能体：业务场景 / 费用 / 输出格式 三组筛选（左栏 filter-panel）+ 原生排序下拉 + 关键词，pageSize 12「加载更多」。
 * - 工具箱：筛选面来自 facets（含计数），环节 / 类型 / 优先级 + 关键词；一期仅目录展示，不发起调用，P0 标「后续接入」。
 * - 三态齐备：骨架 / 失败 .fail-state+重试 / 无结果 .empty-state+清除全部筛选；单 Tab 失败不影响另一 Tab。
 *   三态共用同一个 `div.tool-grid[role="list"]`（骨架行与空态不带 role="listitem"，加载语义只由恒存在的
 *   `aria-busy="true|false"` 承担）——docs/ui/04 §7.10／§7.12 定版。
 * - 筛选取数一律以 URL 为唯一真源（DEF-ITEMS-01）：列表关键词读 `route.query.q`，输入框 ref 只是未提交态；
 *   重取由「含 tab 的原始值签名」watcher 触发，任何 query 变更都不会再带旧关键词重发。
 * - 结构按 docs/ui/04 §7.7 裁定 1 采原型同壳：`.catalog-layout` → `aside.filter-panel`（`.filter-group`/
 *   `.filter-options`/`.filter-opt`/`.count`）+ `section.catalog-main`（`.catalog-bar`/`.catalog-count`/
 *   `.sort-select`/`.active-filters`）。`.container` 只在页根出现一次，避免二次内缩。
 * - 智能体侧 `.filter-opt` 不出 `.count`：PM V3.65 ⑧ 一期定版（§3.13 无 facet 计数端点），整只不渲染、不留空壳。
 * - 类名与列数按 docs/ui/04 §7.4 裁定对齐冻结原型：`.ai-tool-tabs`+`.ai-tool-tab`、智能体 `.tool-grid`/`.tool-card`
 *   （3→≤980 2→≤768 1）、工具箱 `.toolbox-grid`/`.toolbox-card`（3→≤980 2→≤640 1）；首页 `.ai-grid`/`.ai-card` 不在此页。
 * - Tab 的 `id`（`items-tab-agents`/`items-tab-toolbox`）不随类名改：它们是 `code/qa/e2e/tests/items/items-view.spec.ts`
 *   已在用的锚点，且 §7.4 裁定只覆盖类名；改 id 属无收益的跨所有者破坏。
 * - 游客可浏览列表与详情，登录引导只发生在调用入口（详情页），此页不做登录拦截。
 * - 面包屑按 docs/ui/04 §7.7 裁定 4 补齐，并收口 UI-R1.2-07 FE-2 半边：改用唯一实现 `BaseCrumbs`
 *   （canonical 锚点 `nav.crumbs[aria-label="面包屑"]`，原型 `app.js:446-452`），页内不再内联第二份。
 * - 取色一律走 tokens.css 变量或 `--brand` 原值的 alpha 形式，不留自创品牌蓝死值（UI-R1.2-03 的 ItemsView 半边）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchAgents, fetchNavCategories, fetchToolbox, fetchToolboxFacets } from '@/api/public'
import type { AgentCard, NavCategory, ToolboxCard, ToolboxFacets } from '@/api/types'
import BaseCrumbs from '@/components/base/BaseCrumbs.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { categoryColorClass, formColorVar, formIcon } from '@/utils/category'
import { pickCode } from '@/utils/deeplink'
import { formatPoints } from '@/utils/format'

type TabKey = 'agents' | 'toolbox'

const PAGE_SIZE = 12
/* 选项文案取原型逐字（app.js:844-858 三组筛选项、app.js:880-884 sortOptions），
   受控契约：docs/contracts/02 §3.13 cost=free|points、outputFormat="0"|"1"、sort=popular|rating|priceAsc */
const COSTS = [
  { code: '', name: '全部' },
  { code: 'free', name: '含免费额度' },
  { code: 'points', name: '按次消耗积分' },
] as const
const FORMATS = [
  { code: '', name: '全部' },
  { code: '0', name: 'Markdown 报告' },
  { code: '1', name: 'HTML 看板' },
] as const
const SORTS = [
  { code: 'popular', name: '最受欢迎' },
  { code: 'rating', name: '评分最高' },
  { code: 'priceAsc', name: '积分从低到高' },
] as const
const COST_CODES = COSTS.map((c) => c.code).filter((code) => code !== '')
const FORMAT_CODES = FORMATS.map((f) => f.code).filter((code) => code !== '')
const SORT_CODES = SORTS.map((s) => s.code)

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

const categoryCodes = computed(() => categories.value.map((c) => c.categoryCode))
const activeCategory = computed(() => pickCode(String(route.query.cat ?? ''), categoryCodes.value))
const activeCost = computed(() => pickCode(String(route.query.cost ?? ''), COST_CODES))
const activeFormat = computed(() => pickCode(String(route.query.fmt ?? ''), FORMAT_CODES))
const activeSort = computed(() => pickCode(String(route.query.sort ?? 'popular'), SORT_CODES, 'popular'))
/* DEF-ITEMS-01：URL 的 q 是唯一真源，下面两个 ref 只服务输入框（本地未提交态），不参与取数 */
const urlKeyword = computed(() => String(route.query.q ?? '').trim())
const agentKeyword = ref(String(route.query.q ?? ''))

/* 面包屑层级按原型 app.js:874-876（agents）/ :977（toolbox）：无下级时「AI 工具」即 current，有下级时它是链接 */
const crumbCurrent = computed(() => {
  if (activeTab.value === 'toolbox') return '工具箱'
  const code = activeCategory.value
  if (!code) return ''
  return categories.value.find((c) => c.categoryCode === code)?.categoryName ?? ''
})

/* 面包屑走 `BaseCrumbs` 唯一实现（契约 §2.11 canonical `nav.crumbs[aria-label="面包屑"]`，
   UI-R1.2-07 的 FE-2 半边）：无下级时为两级、当前页即「AI 工具」，有下级时插一层可回退的「AI 工具」。 */
const crumbs = computed(() =>
  crumbCurrent.value
    ? [{ label: '首页', to: '/' }, { label: 'AI 工具', to: '/items' }, { label: crumbCurrent.value }]
    : [{ label: '首页', to: '/' }, { label: 'AI 工具' }],
)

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
      ...(urlKeyword.value ? { q: urlKeyword.value } : {}),
    })
    if (seq !== agentsSeq) return
    agents.value = reset ? data.rows : [...agents.value, ...data.rows]
    agentTotal.value = data.total
    // 无条件查询时的 total 就是「在线数」，直接喂给 Tab 徽标，省一次探测
    if (!activeCategory.value && !activeCost.value && !urlKeyword.value) {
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

const activeStage = computed(() => pickCode(String(route.query.stage ?? ''), facets.value?.stages.map((s) => s.code) ?? []))
const activeForm = computed(() => pickCode(String(route.query.form ?? ''), facets.value?.forms.map((f) => f.code) ?? []))
const activePriority = computed(() => pickCode(String(route.query.prio ?? ''), facets.value?.priorities.map((p) => p.code) ?? []))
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
      ...(urlKeyword.value ? { q: urlKeyword.value } : {}),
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
    ? { cat: activeCategory.value, cost: activeCost.value, fmt: activeFormat.value, sort: activeSort.value, q: urlKeyword.value }
    : { stage: activeStage.value, form: activeForm.value, prio: activePriority.value, q: urlKeyword.value }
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

/* 原型筛选项与已选回显都是 `<a href>`（app.js:836-838 / :871），这里用 RouterLink 保同样的可分享语义 */
function agentQuery(patch: Partial<Record<string, string>> = {}): Record<string, string> {
  return buildQuery('agents', patch)
}

function toolQuery(patch: Partial<Record<string, string>> = {}): Record<string, string> {
  return buildQuery('toolbox', patch)
}

/* #4 裁定：排序改回原型原生控件 `<select>`（app.js:904 data-action="catalog-sort"），不用 chip 组 */
function onSortChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  go({ sort: value }, 'agents')
}

function switchTab(tab: TabKey): void {
  if (tab === activeTab.value) return
  void router.push({ path: '/items', query: { tab } })
}

/* 工具箱计数句里的已选口径（原型 app.js:988 把 stage/type 直接拼进 .catalog-count） */
const activeStageName = computed(
  () => facets.value?.stages.find((s) => s.code === activeStage.value)?.name ?? '',
)
const activeFormName = computed(
  () => facets.value?.forms.find((f) => f.code === activeForm.value)?.name ?? '',
)

const anyAgentFilter = computed(
  () => Boolean(activeCategory.value || activeCost.value || activeFormat.value || urlKeyword.value),
)
const anyToolFilter = computed(
  () => Boolean(activeStage.value || activeForm.value || activePriority.value || urlKeyword.value),
)

/* 已选筛选回显（原型 app.js:861-875 active-filters，逐项可单独摘掉） */
interface ActiveFilter {
  key: string
  label: string
}
const activeAgentFilters = computed<ActiveFilter[]>(() => {
  const out: ActiveFilter[] = []
  const cat = categories.value.find((c) => c.categoryCode === activeCategory.value)
  if (cat) out.push({ key: 'cat', label: cat.categoryName })
  const cost = COSTS.find((c) => c.code === activeCost.value)
  if (cost && cost.code) out.push({ key: 'cost', label: cost.name })
  const fmt = FORMATS.find((f) => f.code === activeFormat.value)
  if (fmt && fmt.code) out.push({ key: 'fmt', label: fmt.name })
  if (activeSort.value && activeSort.value !== 'popular') {
    const sort = SORTS.find((s) => s.code === activeSort.value)
    if (sort) out.push({ key: 'sort', label: `排序：${sort.name}` })
  }
  if (urlKeyword.value) out.push({ key: 'q', label: `关键词：${urlKeyword.value}` })
  return out
})
/* 工具箱侧不做 .active-filters 回显：原型 toolboxPageHtml 把已选口径直接拼进 .catalog-count
   （app.js:988 `共 N 项工具 · stage · type`），两 Tab 的这条差异是原型自带的，不是遗漏 */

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
  if (activeCategory.value || activeCost.value || activeFormat.value || urlKeyword.value) void loadAgentsOnline()
})

watch(
  activeTab,
  (tab) => {
    if (tab === 'toolbox') void loadFacets()
  },
  { immediate: true },
)

/* DEF-ITEMS-01 修复核心：
   取数触发器改成**原始值签名**（而不是返回数组的 getter——Vue 3 对单 getter 返回数组用
   Object.is 比较，每次 route 变更都判为"变了"，于是任何 query 改动都会带旧关键词重发一次列表请求）。
   签名含 tab，故切 Tab 只会触发"新 Tab 那一个" watcher，两个列表不会双取。 */
watch(
  () => `${activeTab.value}|${activeCategory.value}|${activeCost.value}|${activeFormat.value}|${activeSort.value}|${urlKeyword.value}`,
  () => {
    if (activeTab.value === 'agents') void loadAgents(true)
  },
  { immediate: true },
)

watch(
  () => `${activeTab.value}|${activeStage.value}|${activeForm.value}|${activePriority.value}|${urlKeyword.value}`,
  () => {
    if (activeTab.value === 'toolbox') void loadTools(true)
  },
  { immediate: true },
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

/* 搜索框按原型在 page-head-row 右侧（app.js:892/:977），两 Tab 共用一个可视位、各自保留未提交输入 */
const activeKeywordInput = computed({
  get: () => (activeTab.value === 'agents' ? agentKeyword.value : toolKeyword.value),
  set: (value: string) => {
    if (activeTab.value === 'agents') agentKeyword.value = value
    else toolKeyword.value = value
  },
})
const searchPlaceholder = computed(() =>
  activeTab.value === 'agents' ? '在 AI 工具中搜索…' : '在工具箱中搜索…',
)
const searchAriaLabel = computed(() =>
  activeTab.value === 'agents' ? '搜索 AI 智能体' : '搜索工具箱',
)
</script>

<template>
  <div class="container items-page">
    <header class="items-head">
      <BaseCrumbs :items="crumbs" />
      <div class="page-head-row">
        <div class="page-head-main">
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
        </div>
        <form class="search-box" role="search" @submit.prevent="submitActive">
          <BaseIcon name="search" :size="15" />
          <input
            v-model="activeKeywordInput"
            class="input search-input"
            type="search"
            :placeholder="searchPlaceholder"
            :aria-label="searchAriaLabel"
          />
        </form>
      </div>
    </header>

    <div id="items-panel" role="tabpanel" :aria-labelledby="activeTab === 'agents' ? 'items-tab-agents' : 'items-tab-toolbox'">
      <!-- ---------- AI 智能体 ---------- -->
      <template v-if="activeTab === 'agents'">
        <div class="catalog-layout">
          <!-- #1 同壳：aside.filter-panel（client.css:432）+ section.catalog-main（:442）。
               .container 只在页面根出现一次，故这里不带 .container——嵌套 .container 会二次内缩 32px。 -->
          <aside class="filter-panel" aria-label="筛选">
            <div class="filter-group">
              <h4>业务场景</h4>
              <div class="filter-options">
                <RouterLink class="filter-opt" :class="{ active: !activeCategory }" :to="{ path: '/items', query: agentQuery({ cat: '' }) }" :aria-current-value="!activeCategory ? 'true' : 'false'">
                  <span>全部场景</span>
                </RouterLink>
                <RouterLink
                  v-for="c in categories"
                  :key="c.categoryCode"
                  class="filter-opt"
                  :class="{ active: activeCategory === c.categoryCode }"
                  :to="{ path: '/items', query: agentQuery({ cat: activeCategory === c.categoryCode ? '' : c.categoryCode }) }" :aria-current-value="activeCategory === c.categoryCode ? 'true' : 'false'"
                >
                  <span>{{ c.categoryName }}</span>
                </RouterLink>
              </div>
            </div>
            <div class="filter-group">
              <h4>费用</h4>
              <div class="filter-options">
                <RouterLink
                  v-for="opt in COSTS"
                  :key="opt.code"
                  class="filter-opt"
                  :class="{ active: activeCost === opt.code }"
                  :to="{ path: '/items', query: agentQuery({ cost: opt.code }) }" :aria-current-value="activeCost === opt.code ? 'true' : 'false'"
                >
                  <span>{{ opt.name }}</span>
                </RouterLink>
              </div>
            </div>
            <div class="filter-group">
              <h4>输出格式</h4>
              <div class="filter-options">
                <RouterLink
                  v-for="opt in FORMATS"
                  :key="opt.code"
                  class="filter-opt"
                  :class="{ active: activeFormat === opt.code }"
                  :to="{ path: '/items', query: agentQuery({ fmt: opt.code }) }" :aria-current-value="activeFormat === opt.code ? 'true' : 'false'"
                >
                  <span>{{ opt.name }}</span>
                </RouterLink>
              </div>
            </div>
          </aside>

          <section class="catalog-main">
            <div class="catalog-bar">
              <div class="catalog-count">共 <b>{{ agentTotal }}</b> 个 AI 智能体</div>
              <div class="catalog-bar-right">
                <select class="sort-select" aria-label="排序方式" :value="activeSort" @change="onSortChange">
                  <option v-for="opt in SORTS" :key="opt.code" :value="opt.code">{{ opt.name }}</option>
                </select>
              </div>
            </div>

            <!-- 智能体侧不渲染 .count：PM V3.65 ⑧ 一期定版（§3.13 无 facet 计数端点），整只不出、不留空壳 -->
            <div v-if="activeAgentFilters.length" class="active-filters">
              <RouterLink
                v-for="f in activeAgentFilters"
                :key="f.key"
                class="active-filter"
                :to="{ path: '/items', query: agentQuery({ [f.key]: '' }) }" aria-current-value="false"
              >{{ f.label }} <BaseIcon name="close" :size="12" /></RouterLink>
              <RouterLink class="active-filter active-filter-reset" :to="{ path: '/items', query: { tab: 'agents' } }" aria-current-value="false">
                清除全部筛选 <BaseIcon name="close" :size="12" />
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

            <!-- #5 三态归一：骨架 / 空态 / 内容共用同一个 role="list" 容器，
                 骨架行与空态都不带 role="listitem"（貂蝉 seq=327 §三），加载语义只由 aria-busy 承担 -->
            <div v-else class="tool-grid" role="list" :aria-busy="agentsLoading">
              <template v-if="agentsLoading">
                <div v-for="n in 8" :key="`agent-sk-${n}`" class="skeleton tool-skeleton" />
              </template>

              <div v-else-if="!agents.length" class="empty-state">
                <span class="empty-ico" aria-hidden="true"><BaseIcon name="search" :size="24" /></span>
                <h3>{{ anyAgentFilter ? '没有找到匹配的 AI 工具' : '暂未上线可展示的智能体' }}</h3>
                <p>{{ anyAgentFilter ? '试试更换关键词，或清除部分筛选条件看看。' : '目录里还没有可公开的智能体条目。' }}</p>
                <RouterLink
                  v-if="anyAgentFilter"
                  class="btn btn-ghost btn-sm"
                  :to="{ path: '/items', query: { tab: 'agents' } }" aria-current-value="false"
                >清除全部筛选</RouterLink>
              </div>

              <template v-else>
                <div v-for="a in agents" :key="a.id" role="listitem">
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
              </template>
            </div>

            <div v-if="!agentsLoading && agents.length" class="list-foot">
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
                <RouterLink class="filter-opt" :class="{ active: !activeStage }" :to="{ path: '/items', query: toolQuery({ stage: '' }) }" :aria-current-value="!activeStage ? 'true' : 'false'">
                  <span>全部环节</span><span class="count">{{ facets.total }}</span>
                </RouterLink>
                <RouterLink
                  v-for="s in facets.stages"
                  :key="s.code"
                  class="filter-opt"
                  :class="{ active: activeStage === s.code }"
                  :to="{ path: '/items', query: toolQuery({ stage: activeStage === s.code ? '' : s.code }) }" :aria-current-value="activeStage === s.code ? 'true' : 'false'"
                >
                  <span>{{ s.name }}</span><span class="count">{{ s.count }}</span>
                </RouterLink>
              </div>
            </div>
            <div v-if="facets?.forms.length" class="filter-group">
              <h4>工具类型</h4>
              <div class="filter-options">
                <RouterLink class="filter-opt" :class="{ active: !activeForm }" :to="{ path: '/items', query: toolQuery({ form: '' }) }" :aria-current-value="!activeForm ? 'true' : 'false'">
                  <span>全部类型</span>
                </RouterLink>
                <RouterLink
                  v-for="f in facets.forms"
                  :key="f.code"
                  class="filter-opt"
                  :class="{ active: activeForm === f.code }"
                  :to="{ path: '/items', query: toolQuery({ form: activeForm === f.code ? '' : f.code }) }" :aria-current-value="activeForm === f.code ? 'true' : 'false'"
                >
                  <span>{{ f.name }}</span><span class="count">{{ f.count }}</span>
                </RouterLink>
              </div>
            </div>
            <div v-if="facets?.priorities.length" class="filter-group">
              <h4>上线优先级</h4>
              <div class="filter-options">
                <RouterLink
                  v-for="p in facets.priorities"
                  :key="p.code"
                  class="filter-opt"
                  :class="{ active: activePriority === p.code }"
                  :to="{ path: '/items', query: toolQuery({ prio: activePriority === p.code ? '' : p.code }) }" :aria-current-value="activePriority === p.code ? 'true' : 'false'"
                >
                  <span>{{ p.name }}</span><span class="count">{{ p.count }}</span>
                </RouterLink>
              </div>
            </div>
          </aside>

          <section class="catalog-main">
            <!-- 工具箱无排序参数（contracts/02 §3.11 无 sort），故不出 .sort-select；已选口径按原型并入计数句 -->
            <div class="catalog-bar">
              <div class="catalog-count">
                共 <b>{{ tools.length }}</b> 项工具<template v-if="activeStageName"> · {{ activeStageName }}</template><template v-if="activeFormName"> · {{ activeFormName }}</template>
              </div>
              <div v-if="facets" class="catalog-bar-right catalog-bar-note">
                <BaseIcon name="grid" :size="14" /> {{ facets.stages.length }} 个环节 · {{ facets.forms.length }} 类形态
              </div>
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

            <div v-else class="toolbox-grid" role="list" :aria-busy="toolsLoading">
              <template v-if="toolsLoading">
                <div v-for="n in 8" :key="`tool-sk-${n}`" class="skeleton toolbox-skeleton" />
              </template>

              <div v-else-if="!tools.length" class="empty-state">
                <span class="empty-ico" aria-hidden="true"><BaseIcon name="search" :size="24" /></span>
                <h3>{{ anyToolFilter ? '没有找到匹配的工具' : '工具箱暂未收录' }}</h3>
                <p>{{ anyToolFilter ? '试试更换关键词，或清除部分筛选条件看看。' : '目录里还没有可公开的工具条目。' }}</p>
                <RouterLink
                  v-if="anyToolFilter"
                  class="btn btn-ghost btn-sm"
                  :to="{ path: '/items', query: { tab: 'toolbox' } }" aria-current-value="false"
                >清除全部筛选</RouterLink>
              </div>

              <template v-else>
                <div v-for="t in tools" :key="t.id" role="listitem">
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
              </template>
            </div>

            <div v-if="!toolsLoading && tools.length" class="list-foot">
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
/* 面包屑样式随 `BaseCrumbs` 组件化一并收走（逐值原在 client.css:422-426，现由组件 scoped 段持有），
   此处不再重复声明——重复声明正是「一个概念两个名」的温床。 */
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
/* 页头按原型 .page-head-row：左侧 标题+分区切换，右侧搜索（app.js:890-892 / :977-979） */
.page-head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}
.page-head-main {
  min-width: 0;
}
/* ---------- #1 catalog-layout 同壳（逐值取自 client.css:431-450，与已过 R1 走查的 NavsView:330-389 同源） ---------- */
.catalog-layout {
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
  padding: 26px 0 72px;
}
.filter-panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 18px 14px;
}
.filter-group {
  padding: 0 4px;
}
.filter-group + .filter-group {
  margin-top: 18px;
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
  text-decoration: none;
  width: 100%;
  transition: background 0.15s ease, color 0.15s ease;
}
.filter-opt:hover {
  background: var(--surface-2);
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
.catalog-bar-note {
  font-size: 12.5px;
  color: var(--muted);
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
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23667085' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  cursor: pointer;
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
}
.active-filter svg {
  width: 12px;
  height: 12px;
}
.active-filter-reset {
  background: var(--surface-2);
  color: var(--ink-2);
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 4px 12px;
  color: var(--muted);
  min-width: 240px;
}
.search-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 5px 2px;
}
.tool-grid,
.toolbox-grid {
  margin: 0;
  display: grid;
  /* docs/ui/04 §7.4 裁定：两个 Tab 桌面均 3 列，4→2→1 只属于首页 .ai-grid */
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
/* 原 `<ul>` 时代的 list-style/padding 随标签一并删除：全站 reset.css:37-42 已置 `ul, ol { list-style: none }`，
   此处从不带列表标签的 div 栅格上再写一遍属重复声明；删除它不代表不需要 list 语义——
   正因为 reset 的 list-style:none 会让 Safari/VoiceOver 丢掉隐式 list 角色，才显式补 role="list"（§7.10/§7.12）。 */
.tool-grid {
  gap: 16px;
}
.toolbox-grid {
  gap: 14px;
}
/* 三态同容器：空态占满整行（client.css:413 grid-column:1/-1），内容行撑满格高 */
.tool-grid > .empty-state,
.toolbox-grid > .empty-state {
  grid-column: 1 / -1;
}
.tool-grid > [role="listitem"],
.toolbox-grid > [role="listitem"] {
  display: flex;
}
.tool-grid > [role="listitem"] > .tool-card,
.toolbox-grid > [role="listitem"] > .toolbox-card {
  flex: 1;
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
/* #5 空态采原型部件（client.css:413-414）：图标类 .empty-ico、标题 h3、按钮 btn-ghost btn-sm */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 64px 20px;
  color: var(--muted);
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: var(--surface);
  border-radius: 22px;
  padding: 48px 28px;
}
.empty-ico,
.state-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  margin: 0 auto 14px;
}
.empty-ico {
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--muted-2);
}
.state-icon {
  background: var(--skeleton-from);
  color: var(--muted);
}
.empty-state h3 {
  font-size: 16px;
  font-weight: 680;
  color: var(--ink);
  margin: 0 0 6px;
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
  /* 原型 ≤980：布局塌成单列，筛选栏转横滚药丸（client.css:794-799） */
  .catalog-layout {
    grid-template-columns: 1fr;
    gap: 16px;
    padding-top: 18px;
  }
  .filter-panel {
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
  .filter-group,
  .filter-group + .filter-group {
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
  .tool-grid,
  .toolbox-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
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
  .search-box {
    min-width: 0;
    width: 100%;
  }
  .page-head-row {
    align-items: stretch;
  }
  .page-head-row > .search-box {
    flex: none;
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
  .filter-opt {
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
