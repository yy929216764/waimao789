<script setup lang="ts">
/**
 * 首页（WP-08，docs/ui/02 §#/ + contracts/02 §3.1）：
 * - 聚合接口一次取回公告 / 资讯面板 / 智能体 ×4 / 站点 ×10 / 课程 ×3 / 热门词。
 * - 资讯面板标题随登录态切换（后端 newsPanel.mode：featured=资讯精选 / recommend=为你推荐）；空发布 → 面板内空态文案且不出「全部 N 条」入口。
 * - 区块级：L 骨架｜X `.fail-state` + 「重试」（btnRetry 锚点）｜公告未配置不渲染胶囊。
 * - 站点整卡新窗口外链 + 异步访问计数（§3.4 失败不阻断）；智能体卡进详情（调用时才引导登录）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { fetchHome, reportSiteVisit } from '@/api/public'
import type { HomeVo } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import CoverImage from '@/components/portal/CoverImage.vue'
import { useAuthStore } from '@/stores/auth'
import { categoryColorClass } from '@/utils/category'
import { domainOf, lessonBadge, safeExternalUrl } from '@/utils/format'
import { isImageUrl } from '@/utils/media'

const router = useRouter()
const auth = useAuthStore()

const home = ref<HomeVo | null>(null)
const loading = ref(true)
const failedMsg = ref('')

const news = computed(() => home.value?.newsPanel ?? null)
const newsItems = computed(() => news.value?.items ?? [])
const lead = computed(() => newsItems.value[0] ?? null)
const rest = computed(() => newsItems.value.slice(1, 3))
const panelTitle = computed(() => (news.value?.mode === 'recommend' ? '为你推荐' : '资讯精选'))
const announcement = computed(() => {
  const a = home.value?.announcement
  return a && a.enabled && a.text.trim() ? a.text.trim() : ''
})
const hotKeywords = computed(() => home.value?.hotKeywords ?? [])
const agents = computed(() => home.value?.agents ?? [])
const sites = computed(() => home.value?.sites ?? [])
const courses = computed(() => home.value?.courses ?? [])

const LEVEL_CAT: Record<string, string> = {
  basic: 'cat-blue',
  intermediate: 'cat-emerald',
  advanced: 'cat-violet',
}

async function load(): Promise<void> {
  loading.value = true
  failedMsg.value = ''
  try {
    home.value = await fetchHome()
  } catch (error) {
    failedMsg.value = error instanceof Error ? error.message : '加载失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

function searchKeyword(q: string): void {
  void router.push({ path: '/search', query: { q } })
}

const input = ref('')
function submitSearch(): void {
  const q = input.value.trim()
  if (q) searchKeyword(q)
}

function openSite(url: string, id: string): void {
  const href = safeExternalUrl(url)
  if (!href) return
  reportSiteVisit(id)
  window.open(href, '_blank', 'noopener,noreferrer')
}

/** 登录态变化后重取：后端按令牌切 newsPanel.mode（资讯精选 ↔ 为你推荐） */
watch(() => auth.isLoggedIn, () => {
  void load()
})

onMounted(load)
</script>

<template>
  <div>
    <section class="portal-hero">
      <div class="container">
        <div class="hero-layout" :class="{ 'no-news': !loading && !!failedMsg }">
          <div class="hero-copy">
            <div v-if="announcement" class="hero-notice" :title="announcement">
              <span class="hero-notice-ico" aria-hidden="true"><BaseIcon name="megaphone" :size="14" /></span>
              <span class="hero-notice-text">{{ announcement }}</span>
            </div>
            <h1>跨境资源、<span class="h1-nw">AI 工具</span>与资讯，<span class="text-gradient">一站直达</span></h1>
            <form class="hero-search" role="search" @submit.prevent="submitSearch">
              <span class="search-ico" aria-hidden="true"><BaseIcon name="search" :size="19" /></span>
              <input
                v-model="input"
                class="hero-input"
                type="text"
                placeholder="搜索站点、AI 工具、资讯或课程…"
                aria-label="搜索全站内容"
              />
              <button type="submit" class="btn btn-primary"><span class="btn-label">搜索</span><BaseIcon name="arrow-right" :size="16" /></button>
            </form>
            <div v-if="hotKeywords.length" class="hero-trending">
              <span>热门搜索</span>
              <button v-for="k in hotKeywords" :key="k" type="button" @click="searchKeyword(k)">{{ k }}</button>
            </div>
          </div>

          <aside v-if="loading" class="hero-news hero-news-skeleton" aria-label="加载中">
            <div class="skeleton" style="height: 20px; width: 45%" />
            <div class="skeleton" style="height: 96px; border-radius: 16px" />
            <div class="skeleton" style="height: 46px; border-radius: 14px" />
            <div class="skeleton" style="height: 46px; border-radius: 14px" />
          </aside>

          <aside v-else-if="failedMsg" class="hero-news" aria-label="资讯未加载">
            <div class="panel-empty">
              <BaseIcon name="info" :size="20" />
              <p>资讯面板暂时不可用，可在下方继续浏览工具与资源。</p>
            </div>
          </aside>

          <aside v-else class="hero-news" :aria-label="panelTitle">
            <div class="hero-news-head">
              <h2>{{ panelTitle }}</h2>
              <RouterLink v-if="newsItems.length" to="/contents">全部 {{ news?.total ?? 0 }} 条 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
            </div>

            <div v-if="!newsItems.length" class="panel-empty">
              <BaseIcon name="newspaper" :size="20" />
              <p>暂无已发布资讯，运营团队正在整理内容。</p>
            </div>

            <template v-else>
              <RouterLink v-if="lead" class="hero-lead" :class="categoryColorClass(lead.channelCode)" :to="`/content/${lead.id}`">
                <div class="hero-lead-top">
                  <span class="content-channel">{{ lead.channelName }}</span>
                  <span class="content-date">{{ lead.publishDate }}</span>
                </div>
                <h3>{{ lead.title }}</h3>
                <p>{{ lead.summary }}</p>
                <div class="hero-lead-foot">
                  <span>{{ lead.sourceName || '易运盈' }}</span>
                  <span class="hero-lead-go" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="14" /></span>
                </div>
              </RouterLink>
              <div v-if="rest.length" class="hero-news-list">
                <RouterLink
                  v-for="n in rest"
                  :key="n.id"
                  class="hero-news-item"
                  :class="categoryColorClass(n.channelCode)"
                  :to="`/content/${n.id}`"
                >
                  <span class="hero-news-dot" aria-hidden="true" />
                  <span class="hero-news-item-main">
                    <b>{{ n.title }}</b>
                    <span class="hero-news-meta">{{ n.channelName }} · {{ n.publishDate }}</span>
                  </span>
                  <span class="hero-news-go" aria-hidden="true"><BaseIcon name="arrow-right" :size="14" /></span>
                </RouterLink>
              </div>
            </template>
          </aside>
        </div>
      </div>
    </section>

    <section v-if="loading" class="home-section">
      <div class="container">
        <div class="home-head"><h2>AI 工具</h2></div>
        <div class="ai-grid" aria-label="加载中">
          <div v-for="n in 4" :key="n" class="skeleton" style="height: 168px; border-radius: 20px" />
        </div>
      </div>
    </section>

    <template v-else-if="!failedMsg">
      <section v-if="agents.length" class="home-section">
        <div class="container">
          <div class="home-head">
            <h2>AI 工具</h2>
            <RouterLink to="/items">全部 {{ home?.agentTotal ?? 0 }} 个 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
          </div>
          <ul class="ai-grid">
            <li v-for="a in agents" :key="a.id" :class="categoryColorClass(a.categoryCode)">
              <RouterLink class="ai-card" :to="`/item/${a.slug}`">
                <div class="ai-top">
                  <span class="ai-icon" aria-hidden="true"><BaseIcon :name="a.icon || 'sparkles'" :size="23" /></span>
                  <span v-if="a.isFree" class="ai-badge free">免费可用</span>
                  <span v-else-if="a.homeFlag" class="ai-badge brand">首页推荐</span>
                </div>
                <div class="ai-main">
                  <h3>{{ a.agentName }}</h3>
                  <p>{{ a.subtitle || a.summary }}</p>
                </div>
                <div class="ai-foot">
                  <span class="ai-price" :class="{ free: a.isFree }">{{ a.isFree ? '免费' : `${a.pointsPerCall} 积分 / 次` }}</span>
                  <span class="ai-fmt"><BaseIcon :name="a.outputFormat === '1' ? 'grid' : 'doc'" :size="12" /> {{ a.outputFormat === '1' ? 'HTML 看板' : 'Markdown' }}</span>
                  <span class="ai-go" aria-hidden="true"><BaseIcon name="arrow-right" :size="15" /></span>
                </div>
              </RouterLink>
            </li>
          </ul>
        </div>
      </section>

      <section v-if="sites.length" class="home-section">
        <div class="container">
          <div class="home-head">
            <h2>常用资源</h2>
            <RouterLink to="/navs">全部 {{ home?.siteTotal ?? 0 }} 个 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
          </div>
          <ul class="quick-grid">
            <li v-for="s in sites" :key="s.id" :class="categoryColorClass(s.categoryCode)">
              <a
                class="quick-link"
                :href="safeExternalUrl(s.siteUrl) ?? '#'"
                target="_blank"
                rel="noopener noreferrer"
                :title="s.summary"
                @click.prevent="openSite(s.siteUrl, s.id)"
              >
                <span class="nav-mono" aria-hidden="true">{{ s.logo || domainOf(s.siteUrl).slice(0, 2).toUpperCase() }}</span>
                <span class="ql-txt">
                  <b>{{ s.siteName }}</b>
                  <span class="ql-domain">{{ domainOf(s.siteUrl) }}</span>
                </span>
                <span class="ql-go" aria-hidden="true"><BaseIcon name="arrow-up-right" :size="15" /></span>
              </a>
            </li>
          </ul>
        </div>
      </section>

      <section v-if="courses.length" class="home-section home-courses">
        <div class="container">
          <div class="home-head">
            <h2>公开课程</h2>
            <RouterLink to="/courses">全部 {{ home?.courseTotal ?? 0 }} 门 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
          </div>
          <ul class="course-grid">
            <li v-for="c in courses" :key="c.id" :class="LEVEL_CAT[c.level] ?? 'cat-blue'">
              <RouterLink class="course-card" :to="`/course/${c.id}`">
                <span class="course-cover" aria-hidden="true">
                  <span class="course-icon" :class="{ 'is-img': isImageUrl(c.cover) }">
                    <CoverImage :src="c.cover" :alt="c.courseName" :fallback-icon="c.cover || 'play'" :fallback-size="22" />
                  </span>
                </span>
                <span class="course-body">
                  <h3>{{ c.courseName }}</h3>
                  <p>{{ c.subTitle }}</p>
                  <span class="course-meta">
                    <span><BaseIcon name="user" :size="12" /> {{ c.lecturer }}</span>
                    <span><BaseIcon name="video" :size="12" /> {{ lessonBadge(c.lessonCount) }}</span>
                  </span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </section>
    </template>

    <section v-else class="home-section">
      <div class="container">
        <div class="fail-state">
          <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
          <h2>首页内容暂时加载不出来</h2>
          <p>{{ failedMsg }}</p>
          <div class="fail-actions">
            <button type="button" class="btn btn-primary" @click="load">重试</button>
            <RouterLink to="/navs" class="btn btn-ghost">浏览资源导航</RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.portal-hero {
  padding: 40px 0 38px;
  background:
    radial-gradient(900px 420px at 8% -10%, rgb(4 92 242 / 9%), transparent 60%),
    radial-gradient(700px 380px at 82% 0%, rgb(109 94 252 / 8%), transparent 62%),
    linear-gradient(180deg, #fbfcff, #f6f7f9);
  border-bottom: 1px solid rgb(10 16 32 / 4.5%);
}
.hero-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.618fr) minmax(0, 1fr);
  gap: clamp(28px, 3.6vw, 56px);
  align-items: center;
}
.hero-layout.no-news {
  grid-template-columns: 1fr;
}
/* UI-R1.2-01（貂蝉 R1.2 单变量二分 D 组归零）：≤980 轨道为 1fr(=minmax(auto,1fr))，
   nowrap 长公告会把轨道撑到 421.4px → 390 页面级溢出 47px。对齐原型 client.css:134。*/
.hero-copy {
  min-width: 0;
}
.hero-notice {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 999px;
  padding: 6px 15px 6px 7px;
  background: rgb(255 255 255 / 76%);
  border: 1px solid var(--line);
  margin-bottom: 20px;
  max-width: 100%;
}
.hero-notice-ico {
  width: 25px;
  height: 25px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--brand-soft);
  color: var(--brand);
  flex-shrink: 0;
}
.hero-notice-text {
  font-size: 13px;
  color: var(--ink-2);
  line-height: 1.5;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hero-copy h1 {
  font-size: clamp(34px, 3.5vw, 54px);
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: -0.045em;
  margin: 0 0 26px;
  max-width: 11em;
}
.h1-nw {
  white-space: nowrap;
}
.text-gradient {
  background: var(--brand-grad);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hero-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 60px;
  padding: 6px 6px 6px 20px;
  background: #fff;
  border: 1px solid var(--line-strong);
  border-radius: 18px;
  box-shadow: var(--shadow-sm);
  max-width: 680px;
}
.hero-search:focus-within {
  border-color: var(--brand);
  box-shadow: 0 0 0 6px rgb(4 92 242 / 9%);
}
.search-ico {
  display: inline-flex;
  color: var(--muted);
}
.hero-input {
  flex: 1;
  height: 46px;
  border: none;
  box-shadow: none;
  padding: 0 4px;
  font-size: 15.5px;
  background: none;
}
.hero-search .btn {
  height: 46px;
  border-radius: 13px;
  font-size: 14.5px;
}
.hero-trending {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
  font-size: 12.5px;
  color: var(--muted);
}
.hero-trending button {
  border: 1px solid var(--line);
  background: rgb(255 255 255 / 70%);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12.5px;
  color: var(--ink-2);
  cursor: pointer;
}
.hero-trending button:hover {
  border-color: var(--brand);
  color: var(--brand);
}
.hero-news {
  padding: 20px 22px 12px;
  border-radius: 22px;
  background: rgb(255 255 255 / 86%);
  backdrop-filter: blur(14px);
  border: 1px rgb(255 255 255 / 80%) solid;
  box-shadow: 0 22px 50px -26px rgb(10 16 32 / 22%);
}
.hero-news-skeleton {
  display: grid;
  gap: 14px;
  align-content: start;
}
.hero-news-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.hero-news-head h2 {
  font-size: 18px;
  font-weight: 780;
  line-height: 1.3;
  margin: 0;
}
.hero-news-head a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
}
.hero-news-head a:hover {
  color: var(--brand);
}
.panel-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
  padding: 30px 10px;
  color: var(--muted);
}
.panel-empty p {
  margin: 0;
  font-size: 13px;
}
.hero-lead {
  position: relative;
  display: block;
  padding: 14px;
  border-radius: 16px;
  background: var(--cat-soft);
  text-decoration: none;
  color: inherit;
  margin-bottom: 10px;
}
.hero-lead:hover {
  box-shadow: var(--shadow-sm);
}
.hero-lead-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.content-channel {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--cat);
  background: #fff;
}
.content-date {
  font-size: 11.5px;
  color: var(--muted-2);
  font-variant-numeric: tabular-nums;
}
.hero-lead h3 {
  font-size: 17px;
  font-weight: 720;
  line-height: 1.4;
  margin: 0 0 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.hero-lead p {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
  margin: 0 0 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.hero-lead-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--muted);
}
.hero-lead-go {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  color: var(--cat);
}
.hero-news-list {
  display: grid;
}
.hero-news-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 6px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
}
.hero-news-item:hover {
  background: #f8fafc;
}
.hero-news-dot {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--cat);
  opacity: 0.85;
}
.hero-news-item-main {
  min-width: 0;
  flex: 1;
  display: grid;
  gap: 2px;
}
.hero-news-item-main b {
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hero-news-meta {
  font-size: 11.5px;
  color: var(--muted);
}
.hero-news-go {
  flex-shrink: 0;
  color: var(--muted-2);
  opacity: 0;
}
.hero-news-item:hover .hero-news-go {
  opacity: 1;
  color: var(--cat);
}
.home-section {
  padding-top: 48px;
}
.home-section:last-of-type {
  padding-bottom: 72px;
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
.home-head a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--muted);
  text-decoration: none;
}
.home-head a:hover {
  color: var(--brand);
}
.ai-grid,
.quick-grid,
.course-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}
.ai-grid,
.course-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.quick-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}
.ai-card,
.course-card {
  text-decoration: none;
  color: inherit;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.ai-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 22px 22px 18px;
  border-radius: 20px;
}
.ai-card:hover,
.course-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}
.ai-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.ai-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: var(--cat-grad);
  color: var(--cat);
}
.ai-badge {
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 9px;
  background: var(--success-soft);
  color: var(--success);
}
.ai-badge.brand {
  background: var(--brand-soft);
  color: var(--brand);
}
.ai-main {
  flex: 1;
  margin: 14px 0 12px;
}
.ai-main h3 {
  font-size: 15.5px;
  font-weight: 700;
  margin: 0 0 6px;
}
.ai-main p {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ai-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid rgb(10 16 32 / 6%);
}
.ai-price {
  font-size: 12.5px;
  font-weight: 680;
  color: var(--warning);
  font-variant-numeric: tabular-nums;
}
.ai-price.free {
  color: var(--success);
}
.ai-fmt {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: var(--muted);
}
.ai-go {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #f4f6fa;
  color: var(--muted);
}
.ai-card:hover .ai-go {
  background: var(--cat);
  color: #fff;
}
.quick-link {
  display: flex;
  align-items: center;
  gap: 11px;
  height: 100%;
  padding: 14px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.quick-link:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}
.nav-mono {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--cat-soft);
  color: var(--cat);
  font-size: 13px;
  font-weight: 700;
}
.ql-txt {
  min-width: 0;
  flex: 1;
  display: grid;
  gap: 2px;
}
.ql-txt b {
  font-size: 13.5px;
  font-weight: 620;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ql-domain {
  font-size: 11.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ql-go {
  flex-shrink: 0;
  color: var(--muted-2);
}
.quick-link:hover .ql-go {
  color: var(--cat);
}
.home-courses .course-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.home-courses .course-card {
  display: flex;
  flex-direction: row;
  border-radius: 18px;
  overflow: hidden;
}
.home-courses .course-cover {
  flex-shrink: 0;
  width: 128px;
  min-height: 138px;
  display: grid;
  place-items: center;
  background: var(--cat-grad);
  border-right: 1px solid rgb(10 16 32 / 6%);
}
.course-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: #fff;
  color: var(--cat);
}
.course-icon.is-img {
  overflow: hidden;
}
.home-courses .course-body {
  display: flex;
  flex-direction: column;
  padding: 16px 18px;
  min-width: 0;
  flex: 1;
}
.home-courses .course-body h3 {
  font-size: 15.5px;
  font-weight: 720;
  line-height: 1.4;
  margin: 0 0 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.home-courses .course-body p {
  flex: 1;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 10px;
  font-size: 11.5px;
  color: var(--muted-2);
}
.course-meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.fail-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: #fff;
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
  font-size: 14px;
  color: var(--muted);
  max-width: 460px;
  margin: 0 0 20px;
}
.fail-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
/* 原型 client.css:139-142：≥1600 升档 1.5:1 且搜索框放宽到 760px（UI-R1.1-05） */
@media (min-width: 1600px) {
  .hero-layout {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  }
  .hero-search {
    max-width: 760px;
  }
}
@media (max-width: 1260px) {
  .quick-grid {
    gap: 10px;
  }
  .quick-link {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }
  .ql-domain,
  .ql-go {
    display: none;
  }
}
@media (max-width: 1180px) {
  .ai-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .home-courses .course-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 980px) {
  .hero-layout,
  .hero-layout.no-news {
    grid-template-columns: 1fr;
  }
  .portal-hero {
    padding: 36px 0 34px;
  }
  .hero-copy h1 {
    font-size: clamp(30px, 4.6vw, 44px);
    max-width: 14em;
  }
  .hero-search {
    max-width: 100%;
  }
  .hero-news {
    max-width: 760px;
  }
}
@media (max-width: 768px) {
  .portal-hero {
    padding: 28px 0 26px;
  }
  .hero-copy h1 {
    font-size: 28px;
    line-height: 1.22;
    margin: 0 0 18px;
  }
  .hero-layout {
    gap: 20px;
  }
  .hero-search {
    height: 52px;
    padding: 4px 4px 4px 14px;
    gap: 8px;
    border-radius: 15px;
  }
  .hero-input {
    height: 42px;
    font-size: 14.5px;
  }
  .hero-search .btn {
    height: 42px;
    padding: 0 14px;
    border-radius: 11px;
    font-size: 14px;
  }
  .hero-lead {
    padding: 6px 0 11px;
    border-radius: 0;
    background: transparent;
    margin-bottom: 0;
    border-bottom: 1px solid rgb(10 16 32 / 7%);
  }
  .hero-lead:hover {
    box-shadow: none;
  }
  .hero-lead h3 {
    font-size: 16px;
  }
  .hero-news {
    padding: 16px 16px 8px;
    border-radius: 18px;
  }
  .hero-news-head h2 {
    font-size: 16.5px;
  }
  .hero-news-item {
    padding: 9px 0;
  }
  .hero-news-item b {
    font-size: 13px;
  }
  .hero-trending {
    margin-top: 14px;
    gap: 6px;
    justify-content: flex-start;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 2px 0 4px;
    scrollbar-width: none;
  }
  .hero-trending::-webkit-scrollbar {
    display: none;
  }
  .hero-trending > span,
  .hero-trending button {
    flex: none;
    white-space: nowrap;
  }
  .btn-label {
    display: none;
  }
  .home-section {
    padding-top: 32px;
  }
  .home-head {
    margin-bottom: 12px;
  }
  .home-head h2 {
    font-size: 18px;
  }
  .quick-grid {
    gap: 8px;
  }
  .ai-grid {
    gap: 12px;
  }
}
@media (max-width: 640px) {
  .ai-grid {
    grid-template-columns: 1fr;
  }
  .hero-notice {
    gap: 7px;
    padding: 5px 12px 5px 6px;
    margin-bottom: 16px;
  }
  .hero-notice-ico {
    width: 23px;
    height: 23px;
  }
  .hero-notice-text {
    font-size: 12.5px;
  }
}
@media (max-width: 420px) {
  .hero-copy h1 {
    font-size: 25px;
  }
}
@media (max-width: 560px) {
  .home-courses .course-card {
    flex-direction: column;
  }
  .home-courses .course-cover {
    width: 100%;
    min-height: 84px;
    border-right: none;
    border-bottom: 1px solid rgb(10 16 32 / 6%);
  }
}
</style>
