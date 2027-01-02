<script setup lang="ts">
/**
 * 资讯列表（WP-08，docs/ui/02 §#/contents + contracts/02 §3.5–3.6）：
 * - 频道 Tab（含前端拼的「全部」）+ 关键词搜索，URL 同步 ?ch=&q=。
 * - 分页加载（pageSize 10，「加载更多」），排序由服务端 publish_date desc 决定。
 * - 加载失败 → .fail-state + 重试【已采纳】；0 条 → .empty-state 两态（原型 app.js:1148），主按钮「查看全部资讯」。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchArticles, fetchNewsChannels } from '@/api/public'
import type { ArticleCard, NewsChannel } from '@/api/types'
import BaseCrumbs from '@/components/base/BaseCrumbs.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import CoverImage from '@/components/portal/CoverImage.vue'
import { pickCode } from '@/utils/deeplink'
import { safeExternalUrl } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 10

const channels = ref<NewsChannel[]>([])
const articles = ref<ArticleCard[]>([])
const total = ref(0)
const pageNum = ref(1)
const firstLoading = ref(true)
const loadingMore = ref(false)
const failedMsg = ref('')

const channelCodes = computed(() => channels.value.map((c) => c.channelCode))
/* DEF-DEEPLINK-STAGE-SILENT-EMPTY 同族：非法 ?ch= 会让 role=tab 组「恰一枚 selected」破口 */
const activeCh = computed(() => pickCode(String(route.query.ch ?? ''), channelCodes.value))
const keyword = ref(String(route.query.q ?? ''))
let reqSeq = 0

async function load(reset: boolean): Promise<void> {
  const seq = ++reqSeq
  if (reset) {
    firstLoading.value = articles.value.length === 0
    pageNum.value = 1
  } else {
    loadingMore.value = true
  }
  failedMsg.value = ''
  try {
    const data = await fetchArticles({
      pageNum: pageNum.value,
      pageSize: PAGE_SIZE,
      ...(activeCh.value ? { channelCode: activeCh.value } : {}),
      ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
    })
    if (seq !== reqSeq) return
    articles.value = reset ? data.rows : [...articles.value, ...data.rows]
    total.value = data.total
  } catch (error) {
    if (seq !== reqSeq) return
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    if (reset) articles.value = []
  } finally {
    if (seq === reqSeq) {
      firstLoading.value = false
      loadingMore.value = false
    }
  }
}

function navigate(ch: string): void {
  const q = keyword.value.trim()
  void router.push({ path: '/contents', query: { ...(ch ? { ch } : {}), ...(q ? { q } : {}) } })
}

function submitSearch(): void {
  navigate(activeCh.value)
}

function loadMore(): void {
  pageNum.value += 1
  void load(false)
}

const hasMore = computed(() => articles.value.length > 0 && articles.value.length < total.value)
const allCount = computed(() => channels.value.reduce((s, c) => s + c.articleCount, 0))
const searched = computed(() => keyword.value.trim() !== '')

/** 面包屑按原型 app.js:1154（首页 › 资讯 › 频道名） */
const crumbs = computed(() => {
  const meta = channels.value.find((c) => c.channelCode === activeCh.value)
  return [
    { label: '首页', to: '/' },
    { label: '资讯', to: '/contents' },
    ...(meta ? [{ label: meta.channelName }] : []),
  ]
})

function fmtDate(d: string): string {
  return d ? d.slice(0, 10) : ''
}

function sourceHref(a: ArticleCard): string | null {
  return a.sourceUrl ? safeExternalUrl(a.sourceUrl) : null
}

onMounted(async () => {
  try {
    channels.value = await fetchNewsChannels()
  } catch {
    /* 频道失败降级为「全部」单 tab，不阻断列表 */
  }
})

watch(() => [route.query.ch, route.query.q], () => {
  keyword.value = String(route.query.q ?? '')
  void load(true)
}, { immediate: true })
</script>

<template>
  <div class="container contents-page">
    <header class="contents-head">
      <BaseCrumbs :items="crumbs" />
      <h1>跨境资讯</h1>
      <p class="contents-sub">行业动态与政策速递，免登录浏览；标注快照日期，来源外链仅供溯源。</p>
      <div class="contents-tools">
        <nav class="channel-tabs" role="tablist" aria-label="资讯频道">
          <button type="button" role="tab" class="channel-tab" :class="{ active: !activeCh || !channels.length }" :aria-selected="!activeCh || !channels.length" @click="navigate('')">
            全部 <span class="ch-count">{{ allCount }}</span>
          </button>
          <button
            v-for="c in channels"
            :key="c.id"
            type="button"
            role="tab"
            class="channel-tab"
            :class="{ active: activeCh === c.channelCode }"
            :aria-selected="activeCh === c.channelCode"
            @click="navigate(c.channelCode)"
          >{{ c.channelName }} <span class="ch-count">{{ c.articleCount }}</span></button>
        </nav>
        <form class="ch-search" role="search" @submit.prevent="submitSearch">
          <BaseIcon name="search" :size="15" />
          <input v-model="keyword" class="input ch-input" type="search" placeholder="搜标题、摘要、标签" aria-label="搜索资讯" />
        </form>
      </div>
    </header>

    <div v-if="firstLoading" class="content-grid" aria-label="加载中">
      <div v-for="n in 4" :key="n" class="skeleton article-skeleton" />
    </div>

    <section v-else-if="failedMsg && !articles.length" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p>资讯列表加载失败，可重试或返回首页。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <section v-else-if="!articles.length" class="empty-state">
      <span class="empty-ico" aria-hidden="true"><BaseIcon name="doc" :size="24" /></span>
      <h3>{{ !channels.length ? '频道列表暂时无法加载' : activeCh && !channels.some((c) => c.channelCode === activeCh) ? '这个频道不存在或已下线' : searched ? '没有找到相关资讯' : '这个频道暂时还没有内容' }}</h3>
      <p>{{ !channels.length ? '稍后重试或刷新页面即可重新拉取频道列表。' : activeCh && !channels.some((c) => c.channelCode === activeCh) ? '请从上方频道重新选择，或直接查看全部资讯。' : searched ? '试试更换关键词，或切换其他频道看看。' : '运营团队正在整理内容，先看看其他频道吧。' }}</p>
      <RouterLink class="btn btn-ghost btn-sm empty-action" to="/contents">查看全部资讯</RouterLink>
    </section>

    <template v-else>
      <ul class="content-grid">
        <li v-for="a in articles" :key="a.id">
          <RouterLink :to="`/content/${a.id}`" class="content-card">
            <span class="article-cover" :class="`ch-${a.channelCode}`" aria-hidden="true">
              <CoverImage :src="a.cover" alt="" fallback-icon="doc" :fallback-size="22" />
            </span>
            <span class="article-body">
              <span class="article-title">
                <span v-if="a.top" class="article-top">置顶</span>
                {{ a.title }}
              </span>
              <span class="article-summary">{{ a.summary }}</span>
              <span class="article-meta">
                <span class="meta-ch">{{ a.channelName }}</span>
                <span>{{ fmtDate(a.publishDate) }}</span>
                <span v-if="a.snapshotDate" class="meta-snap">快照 {{ fmtDate(a.snapshotDate) }}</span>
                <span class="meta-views"><BaseIcon name="eye" :size="12" /> {{ a.viewCount }}</span>
                <a
                  v-if="sourceHref(a)"
                  class="meta-source"
                  :href="sourceHref(a) ?? '#'"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click.stop
                >{{ a.sourceName }} <BaseIcon name="external" :size="11" /></a>
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>
      <div class="list-foot">
        <p class="foot-count">已加载 {{ articles.length }} / {{ total }}</p>
        <button v-if="hasMore" type="button" class="btn btn-ghost" :disabled="loadingMore" @click="loadMore">
          {{ loadingMore ? '加载中…' : '加载更多' }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.contents-head {
  padding: 22px 0 4px;
}
.contents-head h1 {
  font-size: 24px;
  font-weight: 750;
  margin: 0 0 6px;
}
.contents-sub {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 16px;
}
.contents-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.channel-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.channel-tab {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 14.5px;
  padding: 8px 14px;
  border-radius: 12px;
  cursor: pointer;
}
.channel-tab:hover {
  color: var(--brand);
}
.channel-tab.active {
  background: #fff;
  color: var(--brand);
  font-weight: 650;
  box-shadow: 0 4px 14px rgb(15 23 42 / 6%);
}
.ch-count {
  font-size: 12px;
  opacity: 0.7;
  margin-left: 2px;
}
.ch-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 5px 12px;
  color: var(--muted);
  min-width: 220px;
}
.ch-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 5px 2px;
}
.content-grid {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.article-skeleton {
  height: 118px;
  border-radius: 18px;
}
.content-card {
  display: flex;
  gap: 16px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 16px;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.content-card:hover {
  box-shadow: 0 10px 26px rgb(15 23 42 / 8%);
  transform: translateY(-2px);
}
.article-cover {
  flex-shrink: 0;
  width: 92px;
  height: 86px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(135deg, #2563eb, #7c3aed);
  overflow: hidden;
}
.article-cover.ch-policy {
  background: linear-gradient(135deg, #0a7d43, #34d399);
}
.article-cover.ch-market {
  background: linear-gradient(135deg, #c2410c, #f59e0b);
}
.article-body {
  display: grid;
  gap: 6px;
  align-content: start;
  min-width: 0;
}
.article-title {
  font-size: 16px;
  font-weight: 680;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.article-top {
  font-size: 11px;
  color: #c2410c;
  background: rgb(194 65 12 / 10%);
  border-radius: 6px;
  padding: 2px 7px;
  margin-right: 6px;
  vertical-align: 2px;
  font-weight: 600;
}
.article-summary {
  color: var(--muted);
  font-size: 13.3px;
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-size: 12.3px;
  color: var(--muted);
  margin-top: 2px;
}
.meta-ch {
  color: var(--brand);
  font-weight: 600;
}
.meta-views {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.meta-source {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--muted);
  text-decoration: none;
}
.meta-source:hover {
  color: var(--brand);
}
.list-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 18px 0 8px;
}
.foot-count {
  color: var(--muted);
  font-size: 12.5px;
  margin: 0;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 56px 0 48px;
}
.empty-ico {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--muted-2);
  margin: 0 auto 14px;
}
.empty-state h3 {
  font-size: 16px;
  font-weight: 680;
  margin: 0 0 6px;
  color: var(--ink);
}
.empty-action {
  margin-top: 16px;
}
.empty-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0;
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
  color: var(--muted);
  margin-bottom: 14px;
}
.fail-state h2 {
  font-size: 20px;
  font-weight: 750;
  margin: 0 0 6px;
}
.fail-state p {
  color: var(--muted);
  margin: 0 0 20px;
}
.fail-actions {
  display: flex;
  gap: 10px;
}
@media (max-width: 980px) {
  /* 原型 client.css:1044 档：三列收二列 */
  .content-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  /* 原型 client.css:1072 档：单列 + gap 12 */
  .content-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .article-cover {
    width: 64px;
    height: 64px;
  }
  .contents-tools {
    align-items: stretch;
  }
  /* docs/ui/03 §39：频道条 ≤640 单行横滚（勿换行撑高），同 G8 口径 */
  .channel-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .channel-tabs::-webkit-scrollbar {
    display: none;
  }
  .channel-tab {
    flex: 0 0 auto;
    white-space: nowrap;
  }
}
</style>
