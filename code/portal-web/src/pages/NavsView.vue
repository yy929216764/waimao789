<script setup lang="ts">
/**
 * 资源导航（WP-08，docs/ui/02 §#/navs + docs/ui/04 R1 收口 UI-R1-01/02/03/04/06/07/08/09）：
 * - catalog-layout：左 232px 分类面板（计数 + 品牌蓝选中态）+ 右按分类分组（组头分类色 + 全部 N）；≤980 面板转横滚条。
 * - 站点网格 3 列（client.css:356），≤980 两列、≤640 单列；卡片 logo 底/图标取 var(--cat-soft)/var(--cat)。
 * - 601 → .fail-state「该场景分类暂未开放」；筛选 0 条 → .empty-state（h3 + 次级按钮，文案对齐原型）；
 * - 整卡新窗口外链 + §3.4 异步访问计数失败不阻断。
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

const activeCat = computed(() => String(route.query.cat ?? ''))
const keyword = ref(String(route.query.q ?? ''))
let reqSeq = 0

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
    sites.value = []
    total.value = 0
    if (error instanceof ApiError && error.code === 601) {
      catFailed.value = true
      catFailedMsg.value = error.message || '该场景分类暂未开放'
    } else {
      catFailed.value = true
      catFailedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    }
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

const activeCategory = computed(() => categories.value.find((c) => c.categoryCode === activeCat.value) ?? null)
const groups = computed(() => {
  const order = categories.value.filter((c) => !activeCat.value || c.categoryCode === activeCat.value)
  const buckets = order.map((c) => ({ cat: c, items: sites.value.filter((s) => s.categoryCode === c.categoryCode) }))
  const known = new Set(order.map((c) => c.id))
  const orphan = sites.value.filter((s) => !known.has(s.categoryId))
  if (!activeCat.value && orphan.length) {
    buckets.push({ cat: { id: 'other', categoryName: '其他', categoryCode: 'other', icon: 'globe', sortOrder: 99, siteCount: orphan.length }, items: orphan })
  }
  return buckets.filter((b) => b.items.length)
})

onMounted(async () => {
  try {
    categories.value = await fetchNavCategories()
  } catch {
    /* 分类失败降级为不分组单列（仍渲染站点），不阻断 */
  }
})

watch(() => [route.query.cat, route.query.q], () => {
  keyword.value = String(route.query.q ?? '')
  void loadSites()
}, { immediate: true })
</script>

<template>
  <div class="container navs-page">
    <nav class="crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <BaseIcon name="chevron-right" :size="13" class="sep" />
      <RouterLink :to="activeCat ? '/navs' : ''" :class="{ current: !activeCat }" :aria-current="activeCat ? undefined : 'page'">资源导航</RouterLink>
      <template v-if="activeCategory">
        <BaseIcon name="chevron-right" :size="13" class="sep" />
        <span class="current" aria-current="page">{{ activeCategory.categoryName }}</span>
      </template>
    </nav>

    <header class="page-head-row">
      <div>
        <h1>资源导航</h1>
        <p class="page-head-sub">跨境电商常用站点与工具入口，按场景分类整理，全部免登录、免积分。</p>
      </div>
    </header>

    <section v-if="catFailed" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="shield" :size="26" /></span>
      <h3>{{ catFailedMsg }}</h3>
      <p>该分类可能已停用或地址有误。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-ghost" @click="clearFilters">浏览全部站点</button>
      </div>
    </section>

    <div v-else class="catalog-layout">
      <nav class="filter-panel" aria-label="场景分类">
        <div class="filter-group">
          <h4>场景分类</h4>
          <div class="filter-options">
            <button type="button" class="filter-opt" :class="{ active: !activeCat }" @click="go('')">
              全部站点 <span class="count">{{ total }}</span>
            </button>
            <button
              v-for="c in categories"
              :key="c.id"
              type="button"
              class="filter-opt"
              :class="{ active: activeCat === c.categoryCode }"
              @click="go(c.categoryCode)"
            >
              {{ c.categoryName }} <span class="count">{{ c.siteCount }}</span>
            </button>
          </div>
        </div>
      </aside>

      <div class="catalog-main">
        <div class="catalog-bar">
          <p class="catalog-count"><b>{{ total }}</b> 个站点 · 按热度排序</p>
          <div class="catalog-bar-right">
            <form class="navs-search" role="search" @submit.prevent="submitSearch">
              <BaseIcon name="search" :size="15" />
              <input v-model="keyword" class="input navs-input" type="search" placeholder="搜站点名、简介、标签" aria-label="搜索导航站点" />
            </form>
          </div>
        </div>

        <div v-if="loading" class="nav-grid" aria-label="加载中">
          <div v-for="n in 6" :key="n" class="skeleton site-skeleton" />
        </div>

        <section v-else-if="!sites.length" class="empty-state">
          <span class="empty-icon" aria-hidden="true"><BaseIcon name="search" :size="22" /></span>
          <h3>没有符合条件的站点</h3>
          <p>换个关键词，或清空筛选浏览全部分类。</p>
          <button type="button" class="btn btn-ghost" @click="clearFilters">清空筛选</button>
        </section>

        <template v-else>
          <section v-for="bg in groups" :key="bg.cat.id" class="nav-group" :class="categoryColorClass(bg.cat.categoryCode)">
            <header class="group-head">
              <span class="group-icon" aria-hidden="true"><BaseIcon :name="bg.cat.icon" :size="15" /></span>
              <h2>{{ bg.cat.categoryName }}</h2>
              <span class="group-count">{{ bg.items.length }} 个</span>
              <RouterLink v-if="!activeCat" :to="`/navs?cat=${bg.cat.categoryCode}`" class="group-all">全部 {{ bg.cat.siteCount }} 个 →</RouterLink>
            </header>
            <ul class="nav-grid">
              <li v-for="site in bg.items" :key="site.id">
                <a
                  class="site-card"
                  :href="safeExternalUrl(site.siteUrl) ?? '#'"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click.prevent="openSite(site)"
                >
                  <span class="site-logo" aria-hidden="true">{{ site.logo || domainOf(site.siteUrl).slice(0, 2).toUpperCase() }}</span>
                  <span class="site-body">
                    <span class="site-title">
                      {{ site.siteName }}
                      <span v-if="site.official" class="site-badge official">官方</span>
                      <span v-if="site.hot" class="site-badge hot">热门</span>
                    </span>
                    <span class="site-summary">{{ site.summary }}</span>
                    <span class="site-meta">
                      <span class="site-domain">{{ domainOf(site.siteUrl) }}</span>
                    </span>
                  </span>
                  <BaseIcon name="external" :size="14" class="site-external" />
                </a>
              </li>
            </ul>
          </section>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.crumbs {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--muted);
  padding-top: 20px;
}
.crumbs a {
  color: var(--muted);
  text-decoration: none;
}
.crumbs a:hover {
  color: var(--brand);
}
.crumbs .current {
  color: var(--ink-2);
  font-weight: 550;
}
.crumbs .sep {
  color: var(--muted-2);
}
.page-head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.page-head-row h1 {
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
  position: static;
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
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  font-size: 13.5px;
  color: var(--ink-2);
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
  width: 100%;
}
.filter-opt:hover {
  background: var(--canvas);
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
  margin: 0;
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
.navs-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 6px 12px;
  color: var(--muted);
  min-width: 240px;
}
.navs-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 4px 2px;
}
.nav-group {
  margin-bottom: 26px;
}
.group-head {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 12px;
}
.group-icon {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  background: var(--cat-soft);
  color: var(--cat);
}
.group-head h2 {
  font-size: 16.5px;
  font-weight: 720;
  letter-spacing: -0.02em;
  margin: 0;
  color: var(--cat);
}
.group-count {
  font-size: 12.5px;
  color: var(--muted-2);
}
.group-all {
  margin-left: auto;
  font-size: 12.5px;
  color: var(--muted);
  text-decoration: none;
}
.group-all:hover {
  color: var(--brand);
}
.nav-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.site-skeleton {
  height: 128px;
  border-radius: var(--radius-lg);
}
.site-card {
  position: relative;
  display: flex;
  gap: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 14px;
  height: 100%;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.site-card:hover {
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}
.site-logo {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--radius);
  display: grid;
  place-items: center;
  background: var(--cat-soft);
  color: var(--cat);
  font-weight: 700;
  font-size: 14px;
}
.site-body {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.site-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14.5px;
  font-weight: 650;
}
.site-badge {
  font-size: 11px;
  border-radius: 999px;
  padding: 1px 7px;
  font-weight: 500;
}
.site-badge.official {
  color: var(--success);
  background: var(--success-soft);
}
.site-badge.hot {
  color: var(--warning);
  background: var(--warning-soft);
}
.site-summary {
  color: var(--muted);
  font-size: 12.8px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.site-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}
.site-domain {
  font-size: 11.5px;
  color: var(--muted-2);
}
.site-external {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted);
  opacity: 0;
  transition: opacity 0.16s ease;
}
.site-card:hover .site-external {
  opacity: 1;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 0 48px;
}
.empty-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-lg);
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  margin-bottom: 14px;
}
.empty-state h3 {
  font-size: 15px;
  font-weight: 680;
  margin: 0 0 6px;
}
.empty-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 16px;
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  padding: 48px 28px;
  margin: 26px 0 72px;
}
.fail-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-lg);
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  margin-bottom: 14px;
}
.fail-state h3 {
  font-size: 17px;
  font-weight: 720;
  margin: 0 0 6px;
}
.fail-state p {
  color: var(--muted);
  margin: 0 0 18px;
}
.fail-actions {
  display: flex;
  gap: 10px;
}
@media (max-width: 980px) {
  .catalog-layout {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .filter-panel {
    border-radius: var(--radius);
    padding: 12px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .filter-panel::-webkit-scrollbar {
    display: none;
  }
  .filter-group {
    padding: 0;
  }
  .filter-group h4 {
    display: none;
  }
  .filter-options {
    flex-direction: row;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .filter-opt {
    width: auto;
    flex: none;
    border-radius: 999px;
    border: 1px solid var(--line);
    white-space: nowrap;
  }
  .nav-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .nav-grid {
    grid-template-columns: 1fr;
  }
  .navs-search {
    min-width: 0;
    width: 100%;
  }
  .catalog-bar {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
