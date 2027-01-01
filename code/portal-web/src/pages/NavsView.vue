<script setup lang="ts">
/**
 * 资源导航（WP-08，docs/ui/02 §#/navs + contracts/02 §3.1–3.4）：
 * - 分类筛选 ?cat=（categoryCode）+ 站内搜索 ?q=；URL 同步、可分享。
 * - 分类不存在/停用（601）→ .fail-state「该场景分类暂未开放」+ 浏览全部站点/返回首页。
 * - 筛选 0 条 → .empty-state（清空筛选）；站点整卡新窗口外链并异步上报访问计数（失败不阻断）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchNavCategories, fetchNavSites, reportSiteVisit } from '@/api/public'
import type { NavCategory, NavSiteVo } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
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
    if (error instanceof ApiError && error.code === 601) {
      catFailed.value = true
      catFailedMsg.value = error.message || '该场景分类暂未开放'
      sites.value = []
      total.value = 0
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

function visibleTags(site: NavSiteVo): string[] {
  return site.tags.slice(0, 3)
}

const groupedNote = computed(() => {
  if (activeCat.value) {
    const hit = categories.value.find((c) => c.categoryCode === activeCat.value)
    return hit ? `${hit.categoryName} · ${total.value} 个站点` : `${total.value} 个站点`
  }
  return `全部站点 · ${total.value} 个`
})

onMounted(async () => {
  try {
    categories.value = await fetchNavCategories()
  } catch {
    /* 分类条失败不阻断站点列表（降级为「全部」） */
  }
})

watch(() => [route.query.cat, route.query.q], () => {
  keyword.value = String(route.query.q ?? '')
  void loadSites()
}, { immediate: true })
</script>

<template>
  <div class="container navs-page">
    <header class="navs-head">
      <h1>资源导航</h1>
      <p class="navs-sub">跨境电商常用站点与工具入口，按场景分类整理，全部免登录、免积分。</p>
      <form class="navs-search" role="search" @submit.prevent="submitSearch">
        <BaseIcon name="search" :size="16" />
        <input
          v-model="keyword"
          class="input navs-input"
          type="search"
          placeholder="搜索站点名称、简介、标签…"
          aria-label="搜索导航站点"
        />
        <button type="submit" class="btn btn-primary">搜索</button>
      </form>
      <nav class="cat-bar" aria-label="场景分类">
        <button type="button" class="cat-chip" :class="{ active: !activeCat }" @click="go('')">全部</button>
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="cat-chip"
          :class="{ active: activeCat === c.categoryCode }"
          @click="go(c.categoryCode)"
        >
          <BaseIcon :name="c.icon" :size="14" /> {{ c.categoryName }}
          <span class="cat-count">{{ c.siteCount }}</span>
        </button>
      </nav>
    </header>

    <section v-if="catFailed" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="shield" :size="30" /></span>
      <h2>{{ catFailedMsg }}</h2>
      <p>该分类可能已停用或地址有误，可以浏览全部在线站点。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="clearFilters">浏览全部站点</button>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <div v-else-if="loading" class="site-grid" aria-label="加载中">
      <div v-for="n in 8" :key="n" class="skeleton site-skeleton" />
    </div>

    <section v-else-if="!sites.length" class="empty-state">
      <span class="empty-icon" aria-hidden="true"><BaseIcon name="search" :size="24" /></span>
      <h2>没有符合条件的站点</h2>
      <p>换个关键词，或清空筛选看看全部 {{ categories.length }} 个场景分类。</p>
      <button type="button" class="btn btn-primary" @click="clearFilters">清空筛选</button>
    </section>

    <template v-else>
      <p class="grid-note">{{ groupedNote }}</p>
      <ul class="site-grid">
        <li v-for="site in sites" :key="site.id">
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
                <span v-for="t in visibleTags(site)" :key="t" class="site-tag">{{ t }}</span>
                <span class="site-domain">{{ domainOf(site.siteUrl) }}</span>
              </span>
            </span>
            <BaseIcon name="external" :size="14" class="site-external" />
          </a>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.navs-head {
  padding: 22px 0 4px;
}
.navs-head h1 {
  font-size: 24px;
  font-weight: 750;
  margin: 0 0 6px;
}
.navs-sub {
  color: var(--muted, #6b7480);
  font-size: 13.5px;
  margin: 0 0 16px;
}
.navs-search {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid var(--line, #e5e9f0);
  border-radius: 14px;
  padding: 7px 8px 7px 14px;
  color: var(--muted, #6b7480);
  max-width: 520px;
}
.navs-input {
  flex: 1;
  border: none;
  box-shadow: none;
  padding: 5px 4px;
}
.cat-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 6px;
}
.cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line, #e5e9f0);
  background: #fff;
  color: var(--muted, #6b7480);
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 13.5px;
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease;
}
.cat-chip:hover {
  border-color: var(--brand, #1450f2);
  color: var(--brand, #1450f2);
}
.cat-chip.active {
  background: var(--brand, #1450f2);
  border-color: var(--brand, #1450f2);
  color: #fff;
  font-weight: 600;
}
.cat-count {
  font-size: 11.5px;
  opacity: 0.75;
}
.grid-note {
  color: var(--muted, #6b7480);
  font-size: 13px;
  margin: 12px 0 2px;
}
.site-grid {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.site-skeleton {
  height: 128px;
  border-radius: 16px;
}
.site-card {
  position: relative;
  display: flex;
  gap: 12px;
  background: #fff;
  border: 1px solid var(--line, #e5e9f0);
  border-radius: 16px;
  padding: 14px;
  height: 100%;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.site-card:hover {
  box-shadow: 0 10px 26px rgb(15 23 42 / 8%);
  transform: translateY(-2px);
}
.site-logo {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: rgb(20 80 242 / 8%);
  color: var(--brand, #1450f2);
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
  color: #0a7d43;
  background: rgb(10 125 67 / 10%);
}
.site-badge.hot {
  color: #c2410c;
  background: rgb(194 65 12 / 10%);
}
.site-summary {
  color: var(--muted, #6b7480);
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
.site-tag {
  font-size: 11.5px;
  color: var(--muted, #6b7480);
  background: #f3f5f9;
  border-radius: 6px;
  padding: 1px 7px;
}
.site-domain {
  font-size: 11.5px;
  color: var(--muted, #6b7480);
  opacity: 0.8;
}
.site-external {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted, #6b7480);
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
.empty-state p {
  color: var(--muted, #6b7480);
  font-size: 13.5px;
  margin: 0 0 18px;
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fff;
  border-radius: 22px;
  padding: 48px 28px;
  margin-top: 18px;
}
.fail-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: #f1f4f9;
  color: var(--muted, #6b7480);
  margin-bottom: 14px;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.fail-state p {
  color: var(--muted, #6b7480);
  margin: 0 0 20px;
}
.fail-actions {
  display: flex;
  gap: 10px;
}
@media (max-width: 1180px) {
  .site-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 900px) {
  .site-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 620px) {
  .site-grid {
    grid-template-columns: 1fr;
  }
}
</style>
