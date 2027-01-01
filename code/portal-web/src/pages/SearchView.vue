<script setup lang="ts">
/**
 * 全局搜索（WP-08，docs/ui/02 §#/search + contracts/02 §3.15）：
 * - q 必填语义：trim 后 1–50；无 q 不发请求；URL 同步 ?q=&type=。
 * - 分组上限 sites10/agents6/toolbox8/articles6/courses6，group.total 为全量命中数。
 * - 单组 failed=true 仅该组显示失败提示，不阻塞其他组（整体仍 200）。
 * - 全组 0 命中 → .search-empty：空结果文案 + 资源导航/AI 工具/资讯/公开课程四快捷入口。
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchSearch } from '@/api/public'
import type { SearchGroup, SearchGroupKey, SearchResult } from '@/api/types'
import BaseCrumbs from '@/components/base/BaseCrumbs.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { domainOf, safeExternalUrl } from '@/utils/format'

type TypeFilter = 'all' | SearchGroupKey

/** 面包屑按原型 app.js:1388（首页 › 搜索） */
const crumbs = [{ label: '首页', to: '/' }, { label: '搜索' }]

const route = useRoute()
const router = useRouter()

const GROUPS: Array<{ key: SearchGroupKey; label: string; icon: string; moreTo: string }> = [
  { key: 'sites', label: '资源导航', icon: 'globe', moreTo: '/navs' },
  { key: 'agents', label: 'AI 工具', icon: 'sparkles', moreTo: '/items?tab=agents' },
  { key: 'toolbox', label: '工具箱', icon: 'box', moreTo: '/items?tab=toolbox' },
  { key: 'articles', label: '资讯', icon: 'doc', moreTo: '/contents' },
  { key: 'courses', label: '公开课程', icon: 'book', moreTo: '/courses' },
]
const QUICK_LINKS = [
  { to: '/navs', label: '资源导航', icon: 'globe' },
  { to: '/items', label: 'AI 工具', icon: 'sparkles' },
  { to: '/contents', label: '资讯', icon: 'doc' },
  { to: '/courses', label: '公开课程', icon: 'book' },
]

const query = ref(String(route.query.q ?? '').slice(0, 50))
const activeType = computed<TypeFilter>(() => {
  const t = String(route.query.type ?? 'all')
  return t === 'all' || GROUPS.some((g) => g.key === t) ? (t as TypeFilter) : 'all'
})

const loading = ref(false)
const failedMsg = ref('')
const result = ref<SearchResult | null>(null)
let reqSeq = 0

const visibleGroups = computed(() => {
  if (!result.value) return []
  return GROUPS.filter((g) => (activeType.value === 'all' || activeType.value === g.key) && result.value?.groups[g.key])
    .map((g) => ({ ...g, group: result.value!.groups[g.key] as unknown as SearchGroup<Record<string, unknown>> }))
})
const isEmpty = computed(() => result.value !== null && result.value.total === 0 && !loading.value && !failedMsg.value)
const hasKeyword = computed(() => query.value.trim().length > 0)

async function runSearch(): Promise<void> {
  const q = query.value.trim()
  if (!q) {
    result.value = null
    return
  }
  const seq = ++reqSeq
  loading.value = true
  failedMsg.value = ''
  try {
    const data = await fetchSearch(q, activeType.value)
    if (seq !== reqSeq) return
    result.value = data
  } catch (error) {
    if (seq !== reqSeq) return
    result.value = null
    failedMsg.value = error instanceof ApiError ? error.message : '搜索失败，请稍后再试'
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

function applyInput(): void {
  const q = query.value.trim().slice(0, 50)
  void router.push({ path: '/search', query: { ...(q ? { q } : {}), ...(activeType.value !== 'all' ? { type: activeType.value } : {}) } })
}

function pickType(t: TypeFilter): void {
  const q = query.value.trim()
  void router.push({ path: '/search', query: { ...(q ? { q } : {}), ...(t !== 'all' ? { type: t } : {}) } })
}

function itemLink(key: SearchGroupKey, row: Record<string, unknown>): string {
  if (key === 'sites') return ''
  if (key === 'agents') return `/item/${String(row.slug ?? row.id)}`
  if (key === 'toolbox') return `/tool/${String(row.itemCode ?? row.id)}`
  if (key === 'articles') return `/content/${String(row.id)}`
  return `/course/${String(row.id)}`
}

function titleOf(key: SearchGroupKey, row: Record<string, unknown>): string {
  if (key === 'sites') return String(row.siteName ?? '')
  if (key === 'agents') return String(row.agentName ?? '')
  if (key === 'toolbox') return String(row.itemName ?? '')
  if (key === 'articles') return String(row.title ?? '')
  return String(row.courseName ?? '')
}

function summaryOf(key: SearchGroupKey, row: Record<string, unknown>): string {
  if (key === 'sites') return String(row.summary ?? '')
  if (key === 'agents') return String(row.subtitle || row.summary || '')
  if (key === 'toolbox') return String(row.summary ?? '')
  if (key === 'articles') return String(row.summary ?? '')
  return String(row.subTitle || row.lecturer || '')
}

function badgeOf(key: SearchGroupKey, row: Record<string, unknown>): string {
  if (key === 'sites') return String(row.categoryName ?? '')
  if (key === 'agents') return row.isFree ? '免费额度' : `${String(row.pointsPerCall ?? 0)} 积分/次`
  if (key === 'toolbox') return String(row.stageName ?? '')
  if (key === 'articles') return String(row.channelName ?? '')
  return String(row.level ?? '')
}

watch(
  () => [route.query.q, route.query.type],
  () => {
    query.value = String(route.query.q ?? '').slice(0, 50)
    void runSearch()
  },
  { immediate: true },
)
</script>

<template>
  <div class="container search-page">
    <header class="search-head">
      <BaseCrumbs :items="crumbs" />
      <h1>全站搜索</h1>
      <form class="search-bar" role="search" @submit.prevent="applyInput">
        <BaseIcon name="search" :size="17" />
        <input
          v-model="query"
          class="input search-input"
          type="search"
          maxlength="50"
          placeholder="搜索站点、工具、资讯、课程…"
          aria-label="搜索关键词"
        />
        <button type="submit" class="btn btn-primary search-go">搜索</button>
      </form>
      <nav class="search-types" role="tablist" aria-label="搜索范围">
        <button
          type="button"
          role="tab"
          class="search-type"
          :class="{ active: activeType === 'all' }"
          :aria-selected="activeType === 'all'"
          @click="pickType('all')"
        >全部</button>
        <button
          v-for="g in GROUPS"
          :key="g.key"
          type="button"
          role="tab"
          class="search-type"
          :class="{ active: activeType === g.key }"
          :aria-selected="activeType === g.key"
          @click="pickType(g.key)"
        >{{ g.label }}</button>
      </nav>
    </header>

    <div v-if="loading" class="search-skeleton" aria-label="搜索中">
      <div v-for="n in 4" :key="n">
        <div class="skeleton" style="height: 20px; width: 120px; margin-bottom: 12px"></div>
        <div class="skeleton" style="height: 64px; border-radius: 16px; margin-bottom: 10px"></div>
        <div class="skeleton" style="height: 64px; border-radius: 16px"></div>
      </div>
    </div>

    <section v-else-if="failedMsg" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="x-circle" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p>搜索服务暂时不可用，可先浏览导航或 AI 工具。</p>
      <div class="fail-actions">
        <RouterLink to="/navs" class="btn btn-primary">资源导航</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <section v-else-if="!hasKeyword" class="search-idle">
      <p class="idle-tip">输入关键词，一次搜遍站点 / AI 工具 / 工具箱 / 资讯 / 课程</p>
    </section>

    <section v-else-if="isEmpty" class="search-empty">
      <span class="empty-ico" aria-hidden="true"><BaseIcon name="search" :size="26" /></span>
      <h3>没有找到「{{ query.trim() }}」相关内容</h3>
      <p>换个关键词试试，或直接进入以下内容板块：</p>
      <div class="empty-links">
        <RouterLink v-for="l in QUICK_LINKS" :key="l.to" :to="l.to" class="empty-link">
          <BaseIcon :name="l.icon" :size="16" /> {{ l.label }}
        </RouterLink>
      </div>
    </section>

    <template v-else>
      <p class="result-count" aria-live="polite">共 {{ result?.total ?? 0 }} 条结果</p>
      <section v-for="bg in visibleGroups" :key="bg.key" class="result-group" :aria-label="bg.label">
        <header class="group-head">
          <h2><BaseIcon :name="bg.icon" :size="16" /> {{ bg.label }}<span class="group-total">{{ bg.group.total }}</span></h2>
          <RouterLink v-if="bg.group.total > 0" :to="bg.moreTo" class="group-more">查看全部 <BaseIcon name="chevron-right" :size="13" /></RouterLink>
        </header>

        <div v-if="bg.group.failed" class="group-failed" role="status">
          <BaseIcon name="alert" :size="15" /> 「{{ bg.label }}」加载失败，其他结果不受影响
        </div>

        <ul v-else-if="bg.group.items.length" class="result-list">
          <li v-for="(row, i) in bg.group.items" :key="i" class="result-item">
            <component
              :is="bg.key === 'sites' ? 'a' : 'RouterLink'"
              v-bind="bg.key === 'sites'
                ? { href: safeExternalUrl((row as Record<string, unknown>).siteUrl as string) ?? '#', target: '_blank', rel: 'noopener noreferrer' }
                : { to: itemLink(bg.key, row as Record<string, unknown>) }"
              class="result-link"
            >
              <span class="item-main">
                <strong>{{ titleOf(bg.key, row as Record<string, unknown>) }}</strong>
                <span v-if="badgeOf(bg.key, row as Record<string, unknown>)" class="item-badge">{{ badgeOf(bg.key, row as Record<string, unknown>) }}</span>
              </span>
              <span class="item-sub">{{ summaryOf(bg.key, row as Record<string, unknown>) }}</span>
              <span v-if="bg.key === 'sites'" class="item-domain">{{ domainOf(String((row as Record<string, unknown>).siteUrl ?? '')) }}</span>
            </component>
          </li>
        </ul>
        <p v-else-if="activeType !== 'all'" class="group-zero">该范围内暂无匹配结果</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.search-head {
  padding: 22px 0 6px;
}
.search-head h1 {
  font-size: 24px;
  font-weight: 750;
  margin: 0 0 14px;
}
.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 8px 10px 8px 14px;
  color: var(--muted);
}
.search-input {
  flex: 1;
  border: none;
  box-shadow: none;
  padding: 6px 4px;
}
.search-go {
  flex-shrink: 0;
}
.search-types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
.search-type {
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 13.5px;
  cursor: pointer;
}
.search-type.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  font-weight: 600;
}
.result-count {
  color: var(--muted);
  font-size: 13.5px;
  margin: 18px 0 4px;
}
.result-group {
  margin-top: 18px;
}
.group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.group-head h2 {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 16.5px;
  font-weight: 700;
  margin: 0;
}
.group-total {
  color: var(--muted);
  font-weight: 500;
  font-size: 13px;
  margin-left: 4px;
}
.group-more {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 13px;
  color: var(--brand);
  text-decoration: none;
}
.group-failed {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 10px;
  padding: 12px 14px;
  border: 1px dashed var(--line);
  border-radius: 14px;
  color: var(--muted);
  font-size: 13.5px;
  background: #fafbfd;
}
.group-zero {
  margin-top: 10px;
  color: var(--muted);
  font-size: 13.5px;
}
.result-list {
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.result-link {
  display: grid;
  gap: 4px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 14px 16px;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.result-link:hover {
  box-shadow: 0 8px 24px rgb(15 23 42 / 7%);
  transform: translateY(-1px);
}
.item-main {
  display: flex;
  align-items: center;
  gap: 8px;
}
.item-main strong {
  font-size: 15px;
  font-weight: 650;
}
.item-badge {
  font-size: 12px;
  color: var(--brand);
  background: rgb(4 92 242 / 8%);
  border-radius: 999px;
  padding: 2px 9px;
}
.item-sub {
  color: var(--muted);
  font-size: 13.5px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.item-domain {
  font-size: 12px;
  color: var(--muted);
}
.search-idle {
  padding: 42px 0;
}
.idle-tip {
  color: var(--muted);
  font-size: 14px;
}
.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 0 40px;
}
.empty-ico {
  width: 54px;
  height: 54px;
  border-radius: 17px;
  display: grid;
  place-items: center;
  color: var(--brand);
  background: var(--brand-softer);
  margin: 0 auto 14px;
}
.search-empty h3 {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--ink);
  margin: 0 0 6px;
}
.search-empty p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0;
}
.empty-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin-top: 18px;
}
.empty-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 8px 16px;
  font-size: 13.5px;
  color: inherit;
  text-decoration: none;
  background: var(--surface);
}
.empty-link:hover {
  border-color: var(--brand);
  color: var(--brand);
}
.search-skeleton {
  display: grid;
  gap: 24px;
  margin-top: 20px;
}
@media (max-width: 640px) {
  .search-bar {
    flex-wrap: wrap;
  }
  .search-go {
    width: 100%;
  }
}
</style>
