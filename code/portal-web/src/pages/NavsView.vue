<script setup lang="ts">
/**
 * 资源导航（WP-08，docs/ui/02 §#/navs + contracts/02 §3.1–3.4 + docs/ui/04 R1 返修）：
 * - 信息架构按冻结原型 app.js:1047–1096：面包屑 + 左侧 232px 分类面板 + 分类分组（组头带分类色与「全部 N 个」）。
 * - 站点网格 3 列（client.css:356），≤980 两列 + 分类面板转横向滚动（client.css:789/795，G8）；≤640 单列。
 * - 分类色全部走既有 8 套 .cat-* 的 var(--cat)/var(--cat-soft)/var(--cat-grad)，不再自补品牌蓝。
 * - `?cat=` 分类停用或不存在（601）→ `.fail-state`；筛选 0 条 → `.empty-state`（保留 msgNavEmptyTitle 逐字锚点）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchNavCategories, fetchNavSites, reportSiteVisit } from '@/api/public'
import type { NavCategory, NavSiteVo } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { categoryColorClass } from '@/utils/category'
import { domainOf, safeExternalUrl } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const categories = ref<NavCategory[]>([])
const sites = ref<NavSiteVo[]>([])
const total = ref(0)
const loading = ref(true)
const catFailed = ref(false)
const catFailedMsg = ref('')
const keyword = ref(String(route.query.q ?? ''))
let reqSeq = 0

const activeCat = computed(() => String(route.query.cat ?? ''))
const activeCategory = computed(() => categories.value.find((c) => c.categoryCode === activeCat.value) ?? null)
const headTitle = computed(() => activeCategory.value?.categoryName ?? '资源导航')
const crumbCurrent = computed(() => (activeCategory.value ? activeCategory.value.categoryName : ''))
const barNote = computed(() => (activeCategory.value ? ` · ${activeCategory.value.categoryName}` : ' · 按热度排序'))

/** 未选分类时按分类分组（组内保持接口返回的热度序），选中分类时平铺 */
const groups = computed(() => {
  if (activeCat.value) return []
  return categories.value
    .map((c) => ({ cat: c, items: sites.value.filter((s) => s.categoryCode === c.categoryCode) }))
    .filter((g) => g.items.length > 0)
})

async function loadSites(): Promise<void> {
  const seq = ++reqSeq
  loading.value = true
  catFailed.value = false
  try {
    const data = await fetchNavSites({
      ...(activeCat.value ? { categoryCode: activeCat.value } : {}),
      ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
    })
    if (seq !== reqSeq) return
    sites.value = data.items
    total.value = data.total
  } catch (error) {
    if (seq !== reqSeq) return
    if (error instanceof ApiError && error.code === 601) {
      catFailed.value = true
      catFailedMsg.value = error.message || '该场景分类暂未开放'
    } else {
      catFailed.value = true
      catFailedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    }
    sites.value = []
    total.value = 0
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

function go(cat: string): void {
  const q = keyword.value.trim()
  void router.push({ path: '/navs', query: { ...(cat ? { cat } : {}), ...(q ? { q } : {}) } })
}

function submitSearch(): void {
  go(activeCat.value)
}

function clearFilters(): void {
  keyword.value = ''
  void router.push({ path: '/navs' })
}

/** 整卡外链：新窗口打开 + 异步访问计数（§3.4 失败不阻断） */
function openSite(site: NavSiteVo): void {
  const href = safeExternalUrl(site.siteUrl)
  if (!href) return
  reportSiteVisit(site.id)
  window.open(href, '_blank', 'noopener,noreferrer')
}

function initials(site: NavSiteVo): string {
  return site.logo || domainOf(site.siteUrl).slice(0, 2).toUpperCase()
}

onMounted(async () => {
  try {
    categories.value = await fetchNavCategories()
  } catch {
    /* 分类条失败不阻断站点列表（降级为平铺 + 「全部站点」） */
  }
})

watch(() => [route.query.cat, route.query.q], () => {
  keyword.value = String(route.query.q ?? '')
  void loadSites()
}, { immediate: true })
</script>

<template>
  <div>
    <header class="page-head">
      <div class="container">
        <nav class="crumbs" aria-label="面包屑">
          <RouterLink to="/">首页</RouterLink>
          <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
          <RouterLink v-if="crumbCurrent" to="/navs" aria-current-value="false">资源导航</RouterLink>
          <span v-if="crumbCurrent" class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
          <span class="current" aria-current="page">{{ crumbCurrent || '资源导航' }}</span>
        </nav>
        <div class="page-head-row">
          <div>
            <h1>{{ headTitle }}</h1>
            <p class="page-head-sub">跨境电商常用站点与工具入口，按业务场景分组，全部免登录、免积分。</p>
          </div>
          <form class="page-search" role="search" @submit.prevent="submitSearch">
            <BaseIcon name="search" :size="16" />
            <input
              v-model="keyword"
              class="input page-search-input"
              type="search"
              placeholder="搜索站点、网址或场景…"
              aria-label="搜索导航站点"
            />
            <button type="submit" class="btn btn-primary">搜索</button>
          </form>
        </div>
      </div>
    </header>

    <div class="container catalog-layout">
      <aside class="filter-panel" aria-label="站点分类">
        <div class="filter-group">
          <h4>业务场景</h4>
          <div class="filter-options">
            <RouterLink class="filter-opt" :class="{ active: !activeCat }" to="/navs" :aria-current-value="!activeCat ? 'true' : 'false'">
              <span>全部站点</span><span class="count">{{ total }}</span>
            </RouterLink>
            <RouterLink
              v-for="c in categories"
              :key="c.id"
              class="filter-opt"
              :class="{ active: activeCat === c.categoryCode }"
              :to="{ path: '/navs', query: { ...(c.categoryCode ? { cat: c.categoryCode } : {}), ...(keyword.trim() ? { q: keyword.trim() } : {}) } }" :aria-current-value="activeCat === c.categoryCode ? 'true' : 'false'"
            >
              <span>{{ c.categoryName }}</span><span class="count">{{ c.siteCount }}</span>
            </RouterLink>
          </div>
        </div>
      </aside>

      <section class="catalog-main">
        <section v-if="catFailed" class="fail-state">
          <span class="fail-ico" aria-hidden="true"><BaseIcon name="shield" :size="26" /></span>
          <h2>{{ catFailedMsg }}</h2>
          <p>该分类可能已停用或地址有误，可以浏览全部在线站点。</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="clearFilters">重试</button>
            <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
          </div>
        </section>

        <div v-else-if="loading" class="nav-grid" aria-label="加载中">
          <div v-for="n in 6" :key="n" class="skeleton" style="height: 118px; border-radius: 16px" />
        </div>

        <template v-else>
          <div class="catalog-bar">
            <p class="catalog-count">共 <b>{{ sites.length }}</b> 个站点{{ barNote }}</p>
          </div>

          <div v-if="!sites.length" class="empty-state">
            <span class="empty-ico" aria-hidden="true"><BaseIcon name="compass" :size="24" /></span>
            <h3>这个场景暂时还没有站点</h3>
            <p>运营团队正在整理中，先看看其他场景吧。</p>
            <div style="margin-top: 16px">
              <button type="button" class="btn btn-ghost btn-sm" @click="clearFilters">浏览全部站点</button>
            </div>
          </div>

          <div v-else-if="activeCat" class="nav-grid-wrap" :class="categoryColorClass(activeCat)">
            <div class="nav-grid">
              <a
                v-for="s in sites"
                :key="s.id"
                class="nav-card"
                :href="safeExternalUrl(s.siteUrl) ?? '#'"
                target="_blank"
                rel="noopener noreferrer"
                @click.prevent="openSite(s)"
              >
                <span class="nav-mono" aria-hidden="true">{{ initials(s) }}</span>
                <span class="nav-card-main">
                  <span class="nav-card-name">{{ s.siteName }}</span>
                  <span class="nav-card-domain">{{ domainOf(s.siteUrl) }}</span>
                  <span class="nav-card-desc">{{ s.summary }}</span>
                </span>
                <span class="nav-card-go" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="14" /></span>
              </a>
            </div>
          </div>

          <template v-else>
          <section
            v-for="g in groups"
            :key="g.cat.id"
            class="nav-group"
            :class="categoryColorClass(g.cat.categoryCode)"
          >
            <div class="nav-group-head">
              <span class="nav-group-icon" aria-hidden="true"><BaseIcon :name="g.cat.icon || 'compass'" :size="19" /></span>
              <div class="nav-group-title"><h2>{{ g.cat.categoryName }}</h2></div>
              <RouterLink class="nav-group-more" :to="{ path: '/navs', query: { cat: g.cat.categoryCode } }" aria-current-value="false">
                全部 {{ g.items.length }} 个 <BaseIcon name="arrow-right" :size="14" />
              </RouterLink>
            </div>
            <div class="nav-grid">
              <a
                v-for="s in g.items"
                :key="s.id"
                class="nav-card"
                :href="safeExternalUrl(s.siteUrl) ?? '#'"
                target="_blank"
                rel="noopener noreferrer"
                @click.prevent="openSite(s)"
              >
                <span class="nav-mono" aria-hidden="true">{{ initials(s) }}</span>
                <span class="nav-card-main">
                  <span class="nav-card-name">{{ s.siteName }}</span>
                  <span class="nav-card-domain">{{ domainOf(s.siteUrl) }}</span>
                  <span class="nav-card-desc">{{ s.summary }}</span>
                </span>
                <span class="nav-card-go" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="14" /></span>
              </a>
            </div>
          </section>
          </template>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-head {
  position: relative;
  padding: 22px 0 6px;
  background: linear-gradient(180deg, #fbfcff, rgb(246 247 249 / 0));
}
.page-head .container {
  position: relative;
}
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
.page-head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}
.page-head h1 {
  font-size: clamp(28px, 3.2vw, 38px);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.18;
  margin: 0;
}
.page-head-sub {
  font-size: 14.5px;
  color: var(--muted);
  line-height: 1.7;
  margin-top: 10px;
  max-width: 660px;
}
.page-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 6px 8px 6px 13px;
  color: var(--muted);
  min-width: 300px;
}
.page-search-input {
  flex: 1;
  border: none;
  box-shadow: none;
  padding: 5px 4px;
  background: none;
}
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
  background: #f6f8fb;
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
  margin: 0;
  font-size: 13.5px;
  color: var(--muted);
}
.catalog-count b {
  color: var(--ink);
  font-weight: 700;
}
.nav-group {
  margin-bottom: 30px;
}
.nav-group:last-child {
  margin-bottom: 0;
}
.nav-group-head {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 12px;
}
.nav-group-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--cat-grad, var(--cat-soft));
  color: var(--cat);
  display: grid;
  place-items: center;
  flex: none;
  border: 1px solid rgb(255 255 255 / 70%);
}
.nav-group-title {
  min-width: 0;
  flex: 1;
}
.nav-group-title h2 {
  font-size: 16.5px;
  font-weight: 720;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.3;
  margin: 0;
}
.nav-group-more {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
  flex: none;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.18s ease, border-color 0.18s ease;
}
.nav-group-more:hover {
  color: var(--cat);
  border-color: var(--cat);
}
.nav-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.nav-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 15px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  min-width: 0;
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.nav-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-sm);
  border-color: rgb(4 92 242 / 22%);
}
.nav-mono {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  flex: none;
  background: var(--cat-grad, var(--cat-soft));
  color: var(--cat);
  font-family: var(--font-display);
  font-weight: 760;
  font-size: 14px;
  letter-spacing: -0.03em;
  border: 1px solid rgb(255 255 255 / 80%);
  box-shadow: inset 0 0 0 1px rgb(10 16 32 / 3%);
  line-height: 1;
}
.nav-card-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}
.nav-card-name {
  font-size: 14.5px;
  font-weight: 680;
  color: var(--ink);
  letter-spacing: -0.01em;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nav-card-domain {
  font-size: 11px;
  font-weight: 600;
  color: var(--cat);
  margin-top: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nav-card-desc {
  font-size: 12px;
  line-height: 1.65;
  color: var(--muted);
  margin-top: 7px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.nav-card-go {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  color: var(--muted);
  flex: none;
  margin-top: -1px;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
}
.nav-card:hover .nav-card-go {
  background: var(--cat);
  border-color: var(--cat);
  color: #fff;
  transform: translate(1px, -1px);
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 64px 20px;
}
.empty-ico {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  margin-bottom: 14px;
}
.empty-state h3 {
  font-size: 16px;
  font-weight: 680;
  margin: 0 0 6px;
}
.empty-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0;
  max-width: 46ch;
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 22px;
  padding: 48px 28px;
  box-shadow: var(--shadow-sm);
}
.fail-ico {
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  margin-bottom: 14px;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.fail-state p {
  color: var(--muted);
  font-size: 14px;
  max-width: 460px;
  margin: 0 0 20px;
}
.fail-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
@media (max-width: 1180px) {
  .nav-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
}
@media (max-width: 980px) {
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
  .nav-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .page-search {
    min-width: 0;
    width: 100%;
  }
}
@media (max-width: 640px) {
  .nav-grid {
    grid-template-columns: 1fr;
    gap: 9px;
  }
  .catalog-layout {
    padding-bottom: 56px;
  }
}
</style>
