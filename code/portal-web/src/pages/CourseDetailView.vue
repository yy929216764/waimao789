<script setup lang="ts">
/**
 * 课程详情（WP-08，docs/ui/02 §#/course/:id + contracts/02 §3.9；RO-C01 v1.1 §9.2/§9.6）：
 * - 免登录；未上架/不存在 → 后端 601 → `.fail-state` + 返回公开课程/首页；非 601 失败给「重试」（btnRetry 锚点）。
 * - v1.1：cover 为 https 图片 URL 时渲染 OSS 封面图（失败/旧图标标识回退原图标）；
 *   新增课时区（文档 Markdown 白名单 / 视频不自动播放 / 失败重试）；lessons=[] 回退 outline 原行为。
 */
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchCourseDetail } from '@/api/public'
import type { CourseCard, CourseDetail } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import CoverImage from '@/components/portal/CoverImage.vue'
import CourseLessons from '@/components/portal/CourseLessons.vue'
import { isImageUrl } from '@/utils/media'
import { lessonBadge } from '@/utils/format'

const LEVEL_LABEL: Record<string, string> = {
  basic: '入门',
  intermediate: '进阶',
  advanced: '高阶',
}
/** 分类色复用既有 8 套 .cat-*（docs/ui/01 §2），按 level 分配避免引入第 9 套 */
const LEVEL_CAT: Record<string, string> = {
  basic: 'cat-blue',
  intermediate: 'cat-emerald',
  advanced: 'cat-violet',
}

const route = useRoute()
const course = ref<CourseDetail | null>(null)
const loading = ref(true)
const failed = ref(false)
const notFound = ref(true)
const failedMsg = ref('')
const currentId = ref('')
let reqSeq = 0

const catClass = () => LEVEL_CAT[course.value?.level ?? ''] ?? 'cat-blue'
const coverIcon = () => course.value?.cover || 'play'
const levelLabel = () => LEVEL_LABEL[course.value?.level ?? ''] ?? course.value?.level ?? '入门'
const outline = () => (Array.isArray(course.value?.outline) ? course.value.outline : [])
const lessons = () => (Array.isArray(course.value?.lessons) ? course.value.lessons : [])
const related = (): CourseCard[] => (Array.isArray(course.value?.related) ? course.value.related : []).slice(0, 3)
const tagLine = () => (course.value?.tags ?? []).join(' / ')

function fmtDuration(minutes: number): string {
  if (!minutes) return '—'
  if (minutes < 60) return `${minutes} 分钟`
  const rest = minutes % 60
  return rest ? `${Math.floor(minutes / 60)} 小时 ${rest} 分` : `${Math.floor(minutes / 60)} 小时`
}

async function load(id: string): Promise<void> {
  const seq = ++reqSeq
  loading.value = true
  failed.value = false
  course.value = null
  try {
    const data = await fetchCourseDetail(id)
    if (seq !== reqSeq) return
    course.value = data
  } catch (error) {
    if (seq !== reqSeq) return
    failed.value = true
    notFound.value = error instanceof ApiError && error.code === 601
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

function retry(): void {
  if (currentId.value) void load(currentId.value)
}

watch(() => route.params.id, (id) => {
  if (route.name !== 'course-detail' || typeof id !== 'string') return
  currentId.value = id
  void load(id)
}, { immediate: true })
</script>

<template>
  <div class="container course-detail-page">
    <nav class="crumbs" aria-label="面包屑">
      <RouterLink to="/">首页</RouterLink>
      <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
      <RouterLink to="/courses">公开课程</RouterLink>
      <template v-if="course">
        <span class="sep" aria-hidden="true"><BaseIcon name="chevron-right" :size="13" /></span>
        <span class="current" aria-current="page">{{ course.courseName }}</span>
      </template>
    </nav>

    <div v-if="loading" class="detail-skeleton" aria-label="加载中">
      <div class="skeleton" style="height: 128px; border-radius: 24px" />
      <div class="skeleton-row">
        <div class="skeleton" style="height: 132px; border-radius: 20px" />
        <div class="skeleton" style="height: 132px; border-radius: 20px" />
      </div>
    </div>

    <section v-else-if="failed && notFound" class="fail-state">
      <span class="fail-ico" aria-hidden="true"><BaseIcon name="play" :size="26" /></span>
      <h2>未找到这门课程</h2>
      <p>课程可能已下线，或链接已失效。</p>
      <div class="fail-actions">
        <RouterLink to="/courses" class="btn btn-primary">浏览公开课程</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <section v-else-if="failed" class="fail-state">
      <span class="fail-ico" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
      <h2>课程暂时加载不出来</h2>
      <p>{{ failedMsg }}</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="retry">重试</button>
        <RouterLink to="/courses" class="btn btn-ghost">返回公开课程</RouterLink>
      </div>
    </section>

    <template v-else-if="course">
      <section class="course-hero" :class="catClass()">
        <div class="course-hero-cover" :class="{ 'is-img': isImageUrl(course.cover) }">
          <CoverImage :src="course.cover" :alt="course.courseName" :fallback-icon="coverIcon()" :fallback-size="40" />
        </div>
        <div class="course-hero-main">
          <div class="detail-badges">
            <span class="pill pill-neutral"><BaseIcon name="award" :size="13" /> {{ levelLabel() }}</span>
            <span class="pill pill-neutral"><BaseIcon name="video" :size="13" /> {{ lessonBadge(course.lessonCount) }}</span>
          </div>
          <h1>{{ course.courseName }}</h1>
          <p class="course-hero-sub">{{ course.subTitle }}</p>
          <div class="detail-meta">
            <span><BaseIcon name="user" :size="14" /> {{ course.lecturer }}</span>
            <template v-if="course.orgName">
              <span class="dot-sep" />
              <span><BaseIcon name="store" :size="14" /> {{ course.orgName }}</span>
            </template>
            <span class="dot-sep" />
            <span><BaseIcon name="clock" :size="14" /> {{ fmtDuration(course.durationMinutes) }}</span>
            <template v-if="tagLine()">
              <span class="dot-sep" />
              <span><BaseIcon name="tag" :size="14" /> {{ tagLine() }}</span>
            </template>
          </div>
        </div>
      </section>

      <div class="course-detail-grid">
        <section class="course-card-panel">
          <h2><BaseIcon name="info" :size="18" /> 课程简介</h2>
          <p>{{ course.intro || '本课程简介整理中，可先查看下方大纲了解学习内容。' }}</p>
        </section>
        <section class="course-card-panel">
          <h2><BaseIcon name="grid" :size="18" /> 课程大纲</h2>
          <p v-if="!outline().length" class="outline-empty">大纲整理中，敬请期待。</p>
          <ol v-else class="course-outline">
            <li v-for="(s, i) in outline()" :key="`${s.sortOrder}-${i}`">
              <i>{{ s.sortOrder || i + 1 }}</i>
              <div class="outline-txt">
                <span>{{ s.sectionTitle }}</span>
                <p v-if="s.content">{{ s.content }}</p>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <!-- v1.1 课时区：lessons=[] 时整体不渲染（回退上方大纲，兼容存量课程） -->
      <section v-if="lessons().length" class="course-lessons-section">
        <h2 class="lessons-head"><BaseIcon name="video" :size="18" /> 课程课时</h2>
        <CourseLessons :lessons="lessons()" />
      </section>

      <section v-if="related().length" class="related-section">
        <div class="home-head">
          <h2>更多课程</h2>
          <RouterLink to="/courses" class="home-more">全部课程 <BaseIcon name="arrow-right" :size="14" /></RouterLink>
        </div>
        <ul class="course-grid">
          <li v-for="c in related()" :key="c.id" :class="LEVEL_CAT[c.level] ?? 'cat-blue'">
            <RouterLink class="course-card" :to="`/course/${c.id}`">
              <div class="course-cover">
                <span class="course-icon" :class="{ 'is-img': isImageUrl(c.cover) }">
                  <CoverImage :src="c.cover" :alt="c.courseName" fallback-icon="play" :fallback-size="26" />
                </span>
                <span class="course-lessons">{{ lessonBadge(c.lessonCount) }}</span>
              </div>
              <div class="course-body">
                <h3>{{ c.courseName }}</h3>
                <p>{{ c.subTitle }}</p>
                <div class="course-meta">
                  <span><BaseIcon name="user" :size="12" /> {{ c.lecturer }}</span>
                  <span><BaseIcon name="clock" :size="12" /> {{ fmtDuration(c.durationMinutes) }}</span>
                </div>
              </div>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.course-detail-page {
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
.detail-skeleton {
  display: grid;
  gap: 18px;
}
.detail-skeleton-row,
.skeleton-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}
.course-hero {
  position: relative;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 28px 32px;
  margin-bottom: 22px;
  background: var(--cat-grad, linear-gradient(135deg, #eef4ff, #dbe8ff));
  border: 1px solid rgb(255 255 255 / 90%);
  border-radius: 24px;
  overflow: hidden;
}
.course-hero::after {
  content: '';
  position: absolute;
  top: -90px;
  right: -60px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: rgb(255 255 255 / 30%);
}
.course-hero-cover,
.course-hero-main {
  position: relative;
  z-index: 1;
}
.course-hero-cover {
  flex-shrink: 0;
  width: 108px;
  height: 108px;
  border-radius: 25px;
  background: #fff;
  display: grid;
  place-items: center;
  color: var(--cat);
}
.course-hero-cover.is-img {
  background: #fff;
  overflow: hidden;
}
.course-icon {
  display: grid;
  place-items: center;
  color: var(--cat);
}
.course-lessons-section {
  margin-bottom: 32px;
}
.lessons-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 720;
  margin: 0 0 12px;
}
.lessons-head svg {
  color: var(--brand, #045cf2);
}
.course-hero-main {
  min-width: 0;
}
.detail-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.course-hero-main h1 {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.28;
  margin: 8px 0 7px;
}
.course-hero-sub {
  font-size: 15px;
  line-height: 1.65;
  color: var(--ink-2, #1e293b);
  margin: 0 0 12px;
}
.detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  font-size: 12.5px;
  color: var(--muted, #667085);
}
.detail-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dot-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentcolor;
  opacity: 0.5;
}
.course-detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 32px;
}
.course-card-panel {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  padding: 26px 28px;
  box-shadow: var(--shadow-xs);
}
.course-card-panel h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 720;
  margin: 0 0 14px;
}
.course-card-panel h2 svg {
  color: var(--brand, #045cf2);
}
.course-card-panel p {
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--muted, #667085);
  margin: 0;
}
.outline-empty {
  font-size: 13.5px;
  color: var(--muted-2, #98a2b3);
}
.course-outline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 9px;
}
.course-outline li {
  display: flex;
  gap: 11px;
  padding: 10px 13px;
  background: #f8fafc;
  border: 1px solid rgb(10 16 32 / 5.5%);
  border-radius: 12px;
}
.course-outline li i {
  flex-shrink: 0;
  width: 25px;
  height: 25px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
  font-size: 11.5px;
  font-weight: 750;
  font-style: normal;
  font-variant-numeric: tabular-nums;
}
.outline-txt {
  min-width: 0;
}
.outline-txt span {
  display: block;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--ink-2, #1e293b);
}
.outline-txt p {
  margin: 5px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--muted, #667085);
}
.related-section {
  margin-top: 46px;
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
.course-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.course-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  overflow: hidden;
  box-shadow: var(--shadow-xs);
  text-decoration: none;
  color: inherit;
  transition: box-shadow 0.18s ease, transform 0.18s ease;
}
.course-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}
.course-cover {
  position: relative;
  height: 122px;
  padding: 18px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  background: var(--cat-grad, linear-gradient(135deg, #eef4ff, #dbe8ff));
  border-bottom: 1px solid rgb(10 16 32 / 6%);
  overflow: hidden;
}
.course-cover::after {
  content: '';
  position: absolute;
  right: -30px;
  bottom: -46px;
  width: 132px;
  height: 132px;
  border-radius: 50%;
  background: rgb(255 255 255 / 45%);
  box-shadow: 0 0 0 18px rgb(255 255 255 / 22%);
}
.course-cover .course-icon {
  position: relative;
  z-index: 1;
  width: 54px;
  height: 54px;
  border-radius: 16px;
  background: #fff;
  color: var(--cat);
}
.course-cover .course-icon.is-img {
  overflow: hidden;
}
.course-lessons {
  position: relative;
  z-index: 1;
  height: 25px;
  padding: 0 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  background: rgb(255 255 255 / 82%);
  font-size: 11.5px;
  font-weight: 650;
  color: var(--cat);
}
.course-body {
  display: flex;
  flex-direction: column;
  padding: 18px 20px;
  flex: 1;
}
.course-body h3 {
  font-size: 17px;
  font-weight: 720;
  line-height: 1.4;
  margin: 0 0 6px;
  min-height: 48px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-body p {
  flex: 1;
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted, #667085);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line, rgb(10 16 32 / 8%));
  font-size: 12px;
  color: var(--muted-2, #98a2b3);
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
  .course-detail-grid,
  .course-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 768px) {
  .course-detail-page {
    padding: 16px 0 56px;
  }
  .course-hero {
    padding: 22px 20px;
    gap: 16px;
    border-radius: 20px;
  }
  .course-hero-cover {
    width: 76px;
    height: 76px;
    border-radius: 18px;
  }
  .course-hero-cover .course-icon svg {
    width: 34px;
    height: 34px;
  }
  .course-hero-main h1 {
    font-size: 24px;
  }
  .detail-meta .dot-sep {
    display: none;
  }
}
@media (max-width: 640px) {
  .course-hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .course-grid {
    gap: 12px;
  }
  .course-card {
    border-radius: 17px;
  }
  .course-cover {
    height: 108px;
  }
  .course-body h3 {
    min-height: 0;
  }
}
</style>
