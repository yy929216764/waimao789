<script setup lang="ts">
/**
 * 公开课程（WP-08，docs/ui/02 §#/courses + contracts/02 §3.8）：
 * - q 搜索 + level 筛选（basic/intermediate/advanced），URL 同步 ?q=&lv=。
 * - 分页 pageSize 12「加载更多」；排序服务端 sort_order asc。
 * - 骨架 / 加载失败 .fail-state+重试 / 无结果 .empty-state；仅展示，无报名/播放/评论。
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchCourses } from '@/api/public'
import type { CourseCard } from '@/api/types'
import BaseCrumbs from '@/components/base/BaseCrumbs.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import CoverImage from '@/components/portal/CoverImage.vue'
import { lessonBadge } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 12
const LEVELS = [
  { code: '', name: '全部' },
  { code: 'basic', name: '入门' },
  { code: 'intermediate', name: '进阶' },
  { code: 'advanced', name: '高阶' },
] as const

const courses = ref<CourseCard[]>([])
const total = ref(0)
const pageNum = ref(1)
const firstLoading = ref(true)
const loadingMore = ref(false)
const failedMsg = ref('')

const activeLevel = computed(() => String(route.query.lv ?? ''))
const keyword = ref(String(route.query.q ?? ''))
let reqSeq = 0

async function load(reset: boolean): Promise<void> {
  const seq = ++reqSeq
  if (reset) {
    firstLoading.value = courses.value.length === 0
    pageNum.value = 1
  } else {
    loadingMore.value = true
  }
  failedMsg.value = ''
  try {
    const data = await fetchCourses({
      pageNum: pageNum.value,
      pageSize: PAGE_SIZE,
      ...(activeLevel.value ? { level: activeLevel.value } : {}),
      ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
    })
    if (seq !== reqSeq) return
    courses.value = reset ? data.rows : [...courses.value, ...data.rows]
    total.value = data.total
  } catch (error) {
    if (seq !== reqSeq) return
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
    if (reset) courses.value = []
  } finally {
    if (seq === reqSeq) {
      firstLoading.value = false
      loadingMore.value = false
    }
  }
}

function navigate(lv: string): void {
  const q = keyword.value.trim()
  void router.push({ path: '/courses', query: { ...(lv ? { lv } : {}), ...(q ? { q } : {}) } })
}

function submitSearch(): void {
  navigate(activeLevel.value)
}

function loadMore(): void {
  pageNum.value += 1
  void load(false)
}

const hasMore = computed(() => courses.value.length > 0 && courses.value.length < total.value)
const searched = computed(() => keyword.value.trim() !== '')
/** 面包屑按原型 app.js:1239（首页 › 公开课程） */
const crumbs = [{ label: '首页', to: '/' }, { label: '公开课程' }]

function levelName(code: string): string {
  return LEVELS.find((l) => l.code === code)?.name ?? code
}

function fmtDuration(minutes: number): string {
  if (!minutes) return ''
  return minutes >= 60 ? `${Math.floor(minutes / 60)} 小时 ${minutes % 60 ? `${minutes % 60} 分` : ''}`.trim() : `${minutes} 分钟`
}

watch(() => [route.query.lv, route.query.q], () => {
  keyword.value = String(route.query.q ?? '')
  void load(true)
}, { immediate: true })
</script>

<template>
  <div class="container courses-page">
    <header class="courses-head">
      <BaseCrumbs :items="crumbs" />
      <h1>公开课程</h1>
      <p class="courses-sub">跨境电商公开课程，免登录浏览课程大纲与讲师信息（一期仅展示，不含报名与播放）。</p>
      <div class="courses-tools">
        <nav class="lv-tabs" role="tablist" aria-label="课程难度">
          <button
            v-for="l in LEVELS"
            :key="l.code"
            type="button"
            role="tab"
            class="lv-tab"
            :class="{ active: activeLevel === l.code }"
            :aria-selected="activeLevel === l.code"
            @click="navigate(l.code)"
          >{{ l.name }}</button>
        </nav>
        <form class="lv-search" role="search" @submit.prevent="submitSearch">
          <BaseIcon name="search" :size="15" />
          <input v-model="keyword" class="input lv-input" type="search" placeholder="搜课程名、讲师、标签" aria-label="搜索课程" />
        </form>
      </div>
    </header>

    <div v-if="firstLoading" class="course-grid" aria-label="加载中">
      <div v-for="n in 6" :key="n" class="skeleton course-skeleton" />
    </div>

    <section v-else-if="failedMsg && !courses.length" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p>课程列表加载失败，可重试或返回首页。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <section v-else-if="!courses.length" class="empty-state">
      <span class="empty-ico" aria-hidden="true"><BaseIcon name="play" :size="24" /></span>
      <h3>{{ searched ? '没有找到相关课程' : '暂时还没有公开课程' }}</h3>
      <p>{{ searched ? '试试更换关键词，或查看全部课程。' : '运营团队正在整理课程内容，稍后再来看看。' }}</p>
      <RouterLink class="btn btn-ghost btn-sm empty-action" to="/courses">查看全部课程</RouterLink>
    </section>

    <template v-else>
      <ul class="course-grid">
        <li v-for="c in courses" :key="c.id">
          <RouterLink :to="`/course/${c.id}`" class="course-card">
            <span class="course-cover" :class="`lv-${c.level}`" aria-hidden="true">
              <CoverImage :src="c.cover" :alt="c.courseName" fallback-icon="play" :fallback-size="20" />
            </span>
            <span class="course-body">
              <span class="course-title">{{ c.courseName }}</span>
              <span class="course-sub">{{ c.subTitle }}</span>
              <span class="course-meta">
                <span class="meta-teacher"><BaseIcon name="user" :size="12" /> {{ c.lecturer }}</span>
                <span>{{ lessonBadge(c.lessonCount, '节') }}</span>
                <span v-if="c.durationMinutes">{{ fmtDuration(c.durationMinutes) }}</span>
                <span v-if="c.orgName" class="meta-org">{{ c.orgName }}</span>
              </span>
              <span class="course-tags">
                <span class="course-level">{{ levelName(c.level) }}</span>
                <span v-for="t in c.tags.slice(0, 3)" :key="t" class="course-tag">{{ t }}</span>
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>
      <div class="list-foot">
        <p class="foot-count">已加载 {{ courses.length }} / {{ total }}</p>
        <button v-if="hasMore" type="button" class="btn btn-ghost" :disabled="loadingMore" @click="loadMore">
          {{ loadingMore ? '加载中…' : '加载更多' }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.courses-head {
  padding: 22px 0 4px;
}
.courses-head h1 {
  font-size: 24px;
  font-weight: 750;
  margin: 0 0 6px;
}
.courses-sub {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0 0 16px;
}
.courses-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.lv-tabs {
  display: flex;
  gap: 6px;
}
.lv-tab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  padding: 7px 16px;
  border-radius: 999px;
  cursor: pointer;
}
.lv-tab:hover {
  color: var(--brand);
}
.lv-tab.active {
  background: #fff;
  border-color: var(--brand);
  color: var(--brand);
  font-weight: 650;
}
.lv-search {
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
.lv-input {
  border: none;
  box-shadow: none;
  flex: 1;
  padding: 5px 2px;
}
.course-grid {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.course-skeleton {
  height: 168px;
  border-radius: 18px;
}
.course-card {
  display: flex;
  gap: 14px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 16px;
  height: 100%;
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.course-card:hover {
  box-shadow: 0 10px 26px rgb(15 23 42 / 8%);
  transform: translateY(-2px);
}
.course-cover {
  flex-shrink: 0;
  width: 76px;
  height: 96px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(150deg, #1d4ed8, #0ea5e9);
  overflow: hidden;
}
.course-cover.lv-intermediate {
  background: linear-gradient(150deg, #7c3aed, #db2777);
}
.course-cover.lv-advanced {
  background: linear-gradient(150deg, #b45309, #dc2626);
}
.course-body {
  display: grid;
  gap: 5px;
  align-content: start;
  min-width: 0;
}
.course-title {
  font-size: 15.5px;
  font-weight: 680;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-sub {
  color: var(--muted);
  font-size: 13px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12.3px;
  color: var(--muted);
}
.meta-teacher {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.course-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}
.course-level {
  font-size: 11.5px;
  color: var(--brand);
  background: rgb(4 92 242 / 8%);
  border-radius: 6px;
  padding: 1px 8px;
  font-weight: 600;
}
.course-tag {
  font-size: 11.5px;
  color: var(--muted);
  background: #f3f5f9;
  border-radius: 6px;
  padding: 1px 8px;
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
.empty-state p {
  color: var(--muted);
  font-size: 13.5px;
  margin: 0;
}
.empty-action {
  margin-top: 16px;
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
@media (max-width: 1080px) {
  .course-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .course-grid {
    grid-template-columns: 1fr;
  }
  .course-cover {
    width: 60px;
    height: 80px;
  }
}
</style>
