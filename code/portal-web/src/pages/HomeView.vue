<script setup lang="ts">
/**
 * 首页（WP-08，docs/ui/02 §#/ + contracts/02 §3.1）：
 * - Hero + 单行公告（enabled=false 不显示胶囊）+ 大搜索（hotKeywords 快捷词）+ 资讯面板 + 三区块。
 * - 游客面板固定「资讯精选」；带令牌时服务端返回 mode=recommend，无记录自动回退（服务端口径）。
 * - 资讯面板 0 条：空态文案 + 隐藏「全部 0 条」入口；聚合失败：区块级失败提示 + 重试。
 */
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchHome, reportSiteVisit } from '@/api/public'
import type { HomeVo } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { safeExternalUrl } from '@/utils/format'

const router = useRouter()

const loading = ref(true)
const failedMsg = ref('')
const home = ref<HomeVo | null>(null)
const panelKeyword = ref('')

async function load(): Promise<void> {
  loading.value = true
  failedMsg.value = ''
  try {
    home.value = await fetchHome()
  } catch (error) {
    home.value = null
    failedMsg.value = error instanceof ApiError ? error.message : '首页加载失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

function searchKeyword(kw: string): void {
  void router.push({ path: '/search', query: { q: kw } })
}

function submitHero(): void {
  const q = panelKeyword.value.trim()
  if (q) searchKeyword(q)
}

function openSite(url: string, id: string): void {
  const href = safeExternalUrl(url)
  if (!href) return
  reportSiteVisit(id)
  window.open(href, '_blank', 'noopener,noreferrer')
}

function fmtDate(d: string): string {
  return d ? d.slice(0, 10) : ''
}

onMounted(load)
</script>

<template>
  <div class="container home">
    <div v-if="loading" aria-label="首页加载中">
      <div class="skeleton" style="height: 172px; border-radius: 24px; margin: 18px 0"></div>
      <div class="home-grid">
        <div v-for="n in 4" :key="n"><div class="skeleton" style="height: 24px; width: 40%; margin: 18px 0 12px"></div><div class="skeleton" style="height: 148px; border-radius: 18px"></div></div>
      </div>
    </div>

    <section v-else-if="failedMsg" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p>首页聚合加载失败，可直接前往资源导航或 AI 工具浏览。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="load">重试</button>
        <RouterLink to="/navs" class="btn btn-ghost">资源导航</RouterLink>
      </div>
    </section>

    <template v-else-if="home">
      <section class="hero">
        <h1 class="hero-title">易运盈 · 跨境服务门户</h1>
        <p class="hero-sub">AI 工具、资源导航、行业资讯与公开课程，一站获取。</p>
        <form class="hero-search" role="search" @submit.prevent="submitHero">
          <BaseIcon name="search" :size="18" />
          <input v-model="panelKeyword" class="input hero-input" type="search" placeholder="搜索站点、工具、资讯、课程…" aria-label="全站搜索入口" />
          <button type="submit" class="btn btn-primary hero-go">搜索</button>
        </form>
        <p v-if="home.hotKeywords.length" class="hot-words">
          热门：<button v-for="kw in home.hotKeywords.slice(0, 6)" :key="kw" type="button" class="hot-word" @click="searchKeyword(kw)">{{ kw }}</button>
        </p>
        <div v-if="home.announcement.enabled" class="announce-pill">
          <BaseIcon name="megaphone" :size="14" /> {{ home.announcement.text }}
        </div>
      </section>

      <div class="home-grid">
        <section class="panel news-panel" :aria-label="home.newsPanel.mode === 'recommend' ? '为你推荐' : '资讯精选'">
          <header class="panel-head">
            <h2><BaseIcon name="megaphone" :size="16" /> {{ home.newsPanel.mode === 'recommend' ? '为你推荐' : '资讯精选' }}</h2>
            <RouterLink v-if="home.newsPanel.total > 0" to="/contents" class="panel-more">全部 {{ home.newsPanel.total }} 条 <BaseIcon name="chevron-right" :size="13" /></RouterLink>
          </header>
          <ul v-if="home.newsPanel.items.length" class="news-list">
            <li v-for="a in home.newsPanel.items.slice(0, 5)" :key="a.id">
              <RouterLink :to="`/content/${a.id}`" class="news-row">
                <span class="news-title"><span v-if="a.top" class="news-top">置顶</span>{{ a.title }}</span>
                <span class="news-meta">{{ a.channelName }} · {{ fmtDate(a.publishDate) }}</span>
              </RouterLink>
            </li>
          </ul>
          <p v-else class="panel-zero">暂无已发布资讯，稍后再来看看。</p>
        </section>

        <section class="panel" aria-label="AI 工具">
          <header class="panel-head">
            <h2><BaseIcon name="sparkles" :size="16" /> AI 工具</h2>
            <RouterLink to="/items" class="panel-more">全部 {{ home.agentTotal }} 个 <BaseIcon name="chevron-right" :size="13" /></RouterLink>
          </header>
          <ul class="agent-list">
            <li v-for="g in home.agents.slice(0, 4)" :key="g.id">
              <RouterLink :to="`/item/${g.slug}`" class="agent-row">
                <span class="agent-icon" aria-hidden="true"><BaseIcon name="sparkles" :size="15" /></span>
                <span class="agent-body">
                  <strong>{{ g.agentName }}</strong>
                  <span class="agent-sub">{{ g.subtitle || g.summary }}</span>
                </span>
                <span class="agent-pts">{{ g.isFree ? '免费额度' : `${g.pointsPerCall} 分/次` }}</span>
              </RouterLink>
            </li>
          </ul>
        </section>

        <section class="panel" aria-label="热门站点">
          <header class="panel-head">
            <h2><BaseIcon name="globe" :size="16" /> 热门站点</h2>
            <RouterLink to="/navs" class="panel-more">全部 {{ home.siteTotal }} 个 <BaseIcon name="chevron-right" :size="13" /></RouterLink>
          </header>
          <ul class="site-chips">
            <li v-for="s in home.sites.slice(0, 8)" :key="s.id">
              <button type="button" class="site-chip" @click="openSite(s.siteUrl, s.id)">{{ s.siteName }}<BaseIcon name="external" :size="11" /></button>
            </li>
          </ul>
        </section>

        <section class="panel" aria-label="公开课程">
          <header class="panel-head">
            <h2><BaseIcon name="book" :size="16" /> 公开课程</h2>
            <RouterLink to="/courses" class="panel-more">全部 {{ home.courseTotal }} 门 <BaseIcon name="chevron-right" :size="13" /></RouterLink>
          </header>
          <ul class="course-rows">
            <li v-for="c in home.courses.slice(0, 4)" :key="c.id">
              <RouterLink :to="`/course/${c.id}`" class="course-row">
                <strong>{{ c.courseName }}</strong>
                <span class="course-meta">{{ c.lecturer }} · {{ c.lessonCount }} 节</span>
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hero {
  background: linear-gradient(135deg, #0f2a6b, #1450f2 58%, #2f7cf6);
  color: #fff;
  border-radius: 24px;
  padding: 34px 30px 26px;
  margin: 18px 0 22px;
  position: relative;
  overflow: hidden;
}
.hero::after {
  content: '';
  position: absolute;
  right: -60px;
  top: -70px;
  width: 240px;
  height: 240px;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(255 255 255 / 14%), transparent 65%);
}
.hero-title {
  font-size: 27px;
  font-weight: 780;
  margin: 0 0 8px;
}
.hero-sub {
  opacity: 0.85;
  font-size: 14px;
  margin: 0 0 20px;
}
.hero-search {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border-radius: 16px;
  padding: 8px 10px 8px 16px;
  max-width: 640px;
  color: var(--muted, #6b7480);
}
.hero-input {
  flex: 1;
  border: none;
  box-shadow: none;
  color: #172033;
}
.hero-go {
  flex-shrink: 0;
}
.hot-words {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 0;
  font-size: 13px;
  opacity: 0.92;
}
.hot-word {
  border: 1px solid rgb(255 255 255 / 35%);
  background: rgb(255 255 255 / 12%);
  color: #fff;
  border-radius: 999px;
  padding: 3px 12px;
  font-size: 12.5px;
  cursor: pointer;
}
.hot-word:hover {
  background: rgb(255 255 255 / 22%);
}
.announce-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 16px;
  background: rgb(255 255 255 / 14%);
  border: 1px solid rgb(255 255 255 / 25%);
  border-radius: 999px;
  padding: 7px 16px;
  font-size: 13px;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.home-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr 1fr;
  gap: 14px;
}
.panel {
  background: #fff;
  border: 1px solid var(--line, #e5e9f0);
  border-radius: 18px;
  padding: 16px 18px;
}
.news-panel {
  grid-row: span 2;
}
.panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.panel-head h2 {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 15.5px;
  font-weight: 720;
  margin: 0;
}
.panel-more {
  display: inline-flex;
  align-items: center;
  font-size: 12.5px;
  color: var(--brand, #1450f2);
  text-decoration: none;
  white-space: nowrap;
}
.panel-zero {
  color: var(--muted, #6b7480);
  font-size: 13px;
  margin: 8px 0 2px;
}
.news-list,
.agent-list,
.site-chips,
.course-rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}
.news-row {
  display: grid;
  gap: 3px;
  padding: 9px 8px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
}
.news-row:hover {
  background: #f7f9fc;
}
.news-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-top {
  font-size: 11px;
  color: #c2410c;
  background: rgb(194 65 12 / 10%);
  border-radius: 6px;
  padding: 1px 6px;
  margin-right: 6px;
  font-weight: 600;
}
.news-meta {
  font-size: 12px;
  color: var(--muted, #6b7480);
}
.agent-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
}
.agent-row:hover {
  background: #f7f9fc;
}
.agent-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: rgb(20 80 242 / 8%);
  color: var(--brand, #1450f2);
  flex-shrink: 0;
}
.agent-body {
  display: grid;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.agent-body strong {
  font-size: 13.8px;
  font-weight: 650;
}
.agent-sub {
  font-size: 12px;
  color: var(--muted, #6b7480);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agent-pts {
  font-size: 11.5px;
  color: var(--brand, #1450f2);
  white-space: nowrap;
}
.site-chips {
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.site-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  border: 1px solid var(--line, #e5e9f0);
  background: #fafbfd;
  border-radius: 12px;
  padding: 9px 8px;
  font-size: 12.8px;
  color: inherit;
  cursor: pointer;
}
.site-chip:hover {
  border-color: var(--brand, #1450f2);
  color: var(--brand, #1450f2);
}
.course-row {
  display: grid;
  gap: 3px;
  padding: 8px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
}
.course-row:hover {
  background: #f7f9fc;
}
.course-row strong {
  font-size: 13.8px;
  font-weight: 650;
}
.course-meta {
  font-size: 12px;
  color: var(--muted, #6b7480);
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
@media (max-width: 980px) {
  .home-grid {
    grid-template-columns: 1fr 1fr;
  }
  .news-panel {
    grid-row: auto;
    grid-column: span 2;
  }
}
@media (max-width: 620px) {
  .home-grid {
    grid-template-columns: 1fr;
  }
  .news-panel {
    grid-column: auto;
  }
  .hero {
    padding: 26px 18px 22px;
  }
}
</style>
