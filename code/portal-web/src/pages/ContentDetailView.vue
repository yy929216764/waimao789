<script setup lang="ts">
/**
 * 资讯详情（WP-08，docs/ui/02 §#/content/:id + contracts/02 §3.7；RO-C01 v1.1 §9.3/§9.6）：
 * - 免登录；未发布/草稿/不存在/频道停用 → 后端 601 → `.fail-state` + 返回资讯/首页。
 * - 正文按 docs/05 §6 白名单 Markdown 渲染（复用 utils/markdown.renderMarkdown；v1.1 起支持 img/video 白名单，
 *   非法 scheme/host 降级纯文本；视频不自动播放；加载失败走 v-media-fallback 占位）。
 * - 封面 https 图片 URL → 详情头图；为空/旧图标标识 → 占位图（不破图、不报错）。
 * - 来源外链仅放行 http(s) 且带 rel="noopener noreferrer"；免责声明为前端固定文案。
 */
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { fetchArticleDetail } from '@/api/public'
import { ApiError } from '@/api/http'
import type { ArticleDetail } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import CoverImage from '@/components/portal/CoverImage.vue'
import { vMediaFallback } from '@/directives/mediaFallback'
import { formatDateTime, safeExternalUrl } from '@/utils/format'
import { isImageUrl } from '@/utils/media'
import { renderMarkdown } from '@/utils/markdown'

/** 字典 portal_news_region / portal_news_industry（docs/contracts/01 §6） */
const REGION_LABEL: Record<string, string> = {
  global: '全球',
  sea: '东南亚',
  me: '中东',
  eu: '欧洲',
  na: '北美',
  latam: '拉美',
  ca: '中亚',
  africa: '非洲',
}
const INDUSTRY_LABEL: Record<string, string> = {
  cross_border: '跨境电商',
  logistics: '物流仓储',
  payment: '支付结算',
  compliance: '合规关务',
  supply_chain: '供应链',
}
const CHANNEL_CAT: Record<string, string> = {
  news: 'cat-blue',
  policy: 'cat-emerald',
  global: 'cat-amber',
  market: 'cat-amber',
}
const CHANNEL_ICON: Record<string, string> = {
  news: 'megaphone',
  policy: 'shield-check',
  global: 'globe',
  market: 'globe',
}
/** 前端固定免责声明（docs/01 §6.4，接口不下发） */
const DISCLAIMER = '内容仅供信息参考，具体政策、税率与市场数据请以官方发布及平台后台为准。'

const route = useRoute()
const article = ref<ArticleDetail | null>(null)
const loading = ref(true)
const failed = ref(false)
/** 601 = 内容不存在/未发布（走「未找到」失败态，不给重试）；其余为可重试的加载失败 */
const notFound = ref(true)
const failedMsg = ref('')
let reqSeq = 0

const catClass = () => CHANNEL_CAT[article.value?.channelCode ?? ''] ?? 'cat-blue'
const channelIcon = () => CHANNEL_ICON[article.value?.channelCode ?? ''] ?? 'doc'
const regionLabel = () => (article.value?.region ? REGION_LABEL[article.value.region] ?? article.value.region : '')
const industryLabel = () => (article.value?.industry ? INDUSTRY_LABEL[article.value.industry] ?? article.value.industry : '')
const sourceHref = () => safeExternalUrl(article.value?.sourceUrl)
const related = () => (Array.isArray(article.value?.related) ? article.value.related : []).slice(0, 3)
const renderBody = (a: ArticleDetail) => renderMarkdown(a.content ?? '')

async function load(id: string): Promise<void> {
  const seq = ++reqSeq
  loading.value = true
  failed.value = false
  article.value = null
  try {
    const data = await fetchArticleDetail(id)
    if (seq !== reqSeq) return
    article.value = data
  } catch (error) {
    if (seq !== reqSeq) return
    failed.value = true
    notFound.value = error instanceof ApiError && error.code === 601
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

const currentId = ref('')

function retry(): void {
  if (currentId.value) void load(currentId.value)
}

watch(() => route.params.id, (id) => {
  if (route.name !== 'content-detail' || typeof id !== 'string') return
  currentId.value = id
  void load(id)
}, { immediate: true })
</script>

<template>
  <div class="container article-page">
    <nav class="crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
      <RouterLink to="/contents">资讯</RouterLink>
      <template v-if="article">
        <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
        <RouterLink :to="`/contents?ch=${article.channelCode}`">{{ article.channelName }}</RouterLink>
        <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
        <span class="current" aria-current="page">{{ article.title }}</span>
      </template>
    </nav>

    <div v-if="loading" class="article-skeleton" aria-label="加载中">
      <div class="skeleton" style="height: 26px; width: 62%" />
      <div class="skeleton" style="height: 15px; width: 88%" />
      <div class="skeleton" style="height: 15px; width: 76%" />
      <div class="skeleton" style="height: 220px; border-radius: 18px" />
    </div>

    <section v-else-if="failed && notFound" class="fail-state">
      <span class="fail-ico" aria-hidden="true"><BaseIcon name="doc" :size="26" /></span>
      <h2>未找到这篇内容</h2>
      <p>内容可能已下架，或链接已失效。</p>
      <div class="fail-actions">
        <RouterLink to="/contents" class="btn btn-primary">浏览资讯中心</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <section v-else-if="failed" class="fail-state">
      <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
      <h2>资讯暂时加载不出来</h2>
      <p>{{ failedMsg }}</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="retry">重试</button>
        <RouterLink to="/contents" class="btn btn-ghost">返回资讯</RouterLink>
      </div>
    </section>

    <template v-else-if="article">
      <article class="article-shell" :class="catClass()">
        <div class="article-head">
          <RouterLink class="content-channel" :to="`/contents?ch=${article.channelCode}`">
            <BaseIcon :name="channelIcon()" :size="13" /> {{ article.channelName }}
          </RouterLink>
          <h1>{{ article.title }}</h1>
          <p class="article-summary">{{ article.summary }}</p>
          <div class="article-meta">
            <span><BaseIcon name="user" :size="14" /> {{ article.sourceName || '易运盈' }}</span>
            <span v-if="article.publishDate" class="meta-item"><span class="dot-sep" /><BaseIcon name="calendar" :size="14" /> {{ formatDateTime(article.publishDate) }}</span>
            <span v-if="article.snapshotDate" class="meta-item"><span class="dot-sep" /><BaseIcon name="clock" :size="14" /> 资料快照 {{ formatDateTime(article.snapshotDate) }}</span>
            <span v-if="regionLabel()" class="meta-item"><span class="dot-sep" /><BaseIcon name="globe" :size="14" /> {{ regionLabel() }}</span>
            <span v-if="industryLabel()" class="meta-item"><span class="dot-sep" /><BaseIcon name="grid" :size="14" /> {{ industryLabel() }}</span>
          </div>
        </div>

        <!-- 封面（§9.3）：https 图片 URL 渲染头图，否则占位图；加载失败由 CoverImage 回退占位 -->
        <div class="article-cover" :class="{ 'is-img': isImageUrl(article.cover) }">
          <CoverImage :src="article.cover" :alt="article.title" fallback-icon="doc" :fallback-size="34" />
        </div>

        <!-- 白名单 Markdown 渲染（src/utils/markdown.ts），非可信源标签已转义；v1.1 媒体失败兜底 -->
        <div v-media-fallback class="article-body md-body" v-html="renderBody(article)"></div>

        <div class="article-foot">
          <div v-if="article.tags?.length" class="article-tags">
            <span v-for="t in article.tags ?? []" :key="t"># {{ t }}</span>
          </div>
          <div class="article-source">
            来源：{{ article.sourceName || '易运盈' }}
            <a v-if="sourceHref()" :href="sourceHref() ?? '#'" target="_blank" rel="noopener noreferrer">
              <BaseIcon name="external" :size="13" /> 查看来源
            </a>
          </div>
        </div>

        <div class="article-note">
          <BaseIcon name="info" :size="14" /> {{ DISCLAIMER }}
        </div>
      </article>

      <section v-if="related().length" class="related-section article-related">
        <div class="home-head">
          <h2>相关阅读</h2>
          <RouterLink to="/contents" class="home-more">全部资讯 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
        </div>
        <ul class="content-grid">
          <li v-for="r in related()" :key="r.id" :class="catClass()">
            <RouterLink class="content-card" :to="`/content/${r.id}`">
              <div class="content-card-top">
                <span class="content-channel"><BaseIcon :name="channelIcon()" :size="13" /> {{ r.channelName }}</span>
                <span class="content-date">{{ formatDateTime(r.publishDate) }}</span>
              </div>
              <h3>{{ r.title }}</h3>
              <p>{{ r.summary }}</p>
              <div class="content-card-foot">
                <span class="content-source">{{ r.sourceName || '易运盈' }}</span>
                <span class="content-go" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="15" /></span>
              </div>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.article-page {
  padding: 24px 0 72px;
}
.crumbs {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--muted-2, #98a2b3);
  margin-bottom: 16px;
  overflow: hidden;
}
.crumbs a {
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}
.crumbs a:hover {
  color: var(--brand, #045cf2);
}
.crumbs .sep {
  display: inline-flex;
  opacity: 0.7;
  flex-shrink: 0;
}
.crumbs .current {
  color: var(--muted, #667085);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.article-skeleton {
  display: grid;
  gap: 14px;
  max-width: 880px;
  margin: 0 auto;
  padding: 38px 44px;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 24px;
}
.article-skeleton .skeleton {
  height: 14px;
}
.article-shell {
  position: relative;
  max-width: 880px;
  margin: 0 auto;
  padding: 38px 44px 30px;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 24px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}
.article-shell::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 4px;
  background: linear-gradient(90deg, var(--cat), transparent 82%);
  opacity: 0.85;
}
.content-channel {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--cat);
  background: var(--cat-soft);
  text-decoration: none;
}
.article-head h1 {
  font-size: clamp(26px, 3.4vw, 37px);
  font-weight: 800;
  letter-spacing: -0.038em;
  line-height: 1.26;
  margin: 14px 0 12px;
}
.article-summary {
  font-size: 16px;
  line-height: 1.75;
  color: var(--muted, #667085);
  max-width: 720px;
  margin: 0 0 18px;
}
.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  font-size: 12.5px;
  color: var(--muted-2, #98a2b3);
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line, rgb(10 16 32 / 8%));
}
.article-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dot-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--muted-2, #98a2b3);
  opacity: 0.6;
}
.article-body {
  font-size: 15.5px;
  line-height: 1.95;
  color: #2c3647;
  padding-top: 22px;
}
.article-cover {
  margin: 20px 0 2px;
  height: 230px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: var(--cat-soft, #f1f5f9);
  color: var(--muted, #667085);
  overflow: hidden;
}
.article-cover.is-img {
  background: #eef2f7;
}
.article-body :deep(p:last-of-type) {
  margin-bottom: 0;
}
.article-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1px solid var(--line, rgb(10 16 32 / 8%));
}
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.article-tags span {
  font-size: 12.5px;
  color: var(--muted, #667085);
  background: #f5f7fa;
  border-radius: 8px;
  padding: 4px 10px;
}
.article-source {
  font-size: 12.5px;
  color: var(--muted, #667085);
}
.article-source a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 6px;
  color: var(--brand, #045cf2);
  font-weight: 600;
  text-decoration: none;
}
.article-source a:hover {
  text-decoration: underline;
}
.article-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 20px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid rgb(10 16 32 / 6%);
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--muted, #667085);
}
.related-section {
  margin-top: 46px;
}
.article-related {
  max-width: 1000px;
  margin-left: auto;
  margin-right: auto;
}
.home-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.home-head h2 {
  font-size: 21px;
  font-weight: 780;
  letter-spacing: -0.02em;
  margin: 0;
}
.home-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--muted, #667085);
  text-decoration: none;
}
.home-more:hover {
  color: var(--brand, #045cf2);
}
.content-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.content-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 200px;
  padding: 20px 20px 16px;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 19px;
  box-shadow: var(--shadow-xs);
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.content-card::after {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(90deg, var(--cat), transparent 82%);
  opacity: 0.8;
}
.content-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}
.content-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.content-date {
  font-size: 11.5px;
  color: var(--muted-2, #98a2b3);
  font-variant-numeric: tabular-nums;
}
.content-card h3 {
  font-size: 16.5px;
  font-weight: 720;
  line-height: 1.4;
  margin: 0 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.content-card p {
  flex: 1;
  margin: 0;
  font-size: 13px;
  line-height: 1.68;
  color: var(--muted, #667085);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.content-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgb(10 16 32 / 6%);
}
.content-source {
  font-size: 12px;
  color: var(--muted, #667085);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.content-go {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #f4f6fa;
  color: var(--muted, #667085);
  transition: background 0.16s ease, color 0.16s ease, transform 0.16s ease;
}
.content-card:hover .content-go {
  background: var(--cat);
  color: #fff;
  transform: translate(1px, -1px);
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fff;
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
  .content-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .article-page {
    padding: 16px 0 56px;
  }
  .article-shell {
    padding: 28px 22px 22px;
    border-radius: 20px;
  }
  .article-skeleton {
    padding: 24px 20px;
    border-radius: 20px;
  }
  .article-head h1 {
    font-size: 26px;
  }
  .article-summary {
    font-size: 14.5px;
  }
}
@media (max-width: 640px) {
  .content-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .content-card {
    min-height: 0;
    padding: 18px 18px 14px;
  }
  .article-meta .meta-item {
    display: none;
  }
  .article-cover {
    height: 158px;
    border-radius: 13px;
  }
}
</style>
