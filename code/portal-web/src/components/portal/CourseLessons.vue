<script setup lang="ts">
/**
 * 课程课时区（RO-C01 §9.2，契约 02 §9.2/§9.6）：
 * - 课时按 sort_order asc, id asc 展示；文档课时走 Markdown 白名单渲染，
 *   视频课时 <video controls playsinline preload="metadata">（无 autoplay，不自动播放）。
 * - videoUrl 非 https / host 非本站 OSS → 不渲染播放器，展示「视频暂不可用」占位；
 *   播放加载失败给占位与「重试」（重建元素重载）。
 * - lessons 为空数组时不渲染本组件（由父级回退 outline，兼容存量课程）。
 */
import { computed, ref } from 'vue'

import BaseIcon from '@/components/base/BaseIcon.vue'
import { vMediaFallback } from '@/directives/mediaFallback'
import type { LessonVo } from '@/api/types'
import { isImageUrl, safeImageUrl, safeVideoUrl } from '@/utils/media'
import { renderMarkdown } from '@/utils/markdown'

const props = defineProps<{ lessons: LessonVo[] }>()

const ordered = computed(() =>
  [...props.lessons].sort((a, b) => (a.sortOrder - b.sortOrder) || (Number(a.id) - Number(b.id)) || 0),
)
const activeId = ref<string>('')

const active = computed(() => ordered.value.find((l) => l.id === activeId.value) ?? ordered.value[0] ?? null)

/** videoKey 递增触发 <video> 重建，实现失败重试（重新拉流） */
const videoKey = ref(0)
const videoFailed = ref(false)

function select(lesson: LessonVo): void {
  if (activeId.value === lesson.id) return
  activeId.value = lesson.id
  videoFailed.value = false
  videoKey.value += 1
}

const videoSrc = computed(() => safeVideoUrl(active.value?.videoUrl))
const posterSrc = computed(() => {
  const a = active.value
  if (!a || !isImageUrl(a.cover)) return null
  return safeImageUrl(a.cover)
})
const docHtml = computed(() =>
  active.value && active.value.contentType === '0' ? renderMarkdown(active.value.contentMd ?? '') : '',
)
const isVideo = computed(() => active.value?.contentType === '1')

function typeLabel(l: LessonVo): string {
  return l.contentType === '1' ? '视频' : '文档'
}

function fmtSeconds(s: number | null): string {
  if (!s || s <= 0) return ''
  const m = Math.floor(s / 60)
  const rest = s % 60
  return rest ? `${m} 分 ${rest} 秒` : `${m} 分钟`
}

function onVideoError(): void {
  videoFailed.value = true
}

function retryVideo(): void {
  videoFailed.value = false
  videoKey.value += 1
}
</script>

<template>
  <div class="lessons">
    <ol class="lesson-list" aria-label="课时列表">
      <li v-for="(l, i) in ordered" :key="l.id">
        <button
          type="button"
          class="lesson-item"
          :class="{ active: active?.id === l.id }"
          :aria-current="active?.id === l.id ? 'true' : undefined"
          @click="select(l)"
        >
          <span class="lesson-no">{{ i + 1 }}</span>
          <span class="lesson-txt">
            <span class="lesson-title">{{ l.lessonTitle }}</span>
            <span class="lesson-meta">
              <BaseIcon :name="l.contentType === '1' ? 'video' : 'doc'" :size="12" />
              {{ typeLabel(l) }}
              <template v-if="fmtSeconds(l.durationSeconds)"> · {{ fmtSeconds(l.durationSeconds) }}</template>
            </span>
          </span>
        </button>
      </li>
    </ol>

    <section v-if="active" class="lesson-viewer" :aria-label="`课时内容：${active.lessonTitle}`">
      <header class="viewer-head">
        <h3>{{ active.lessonTitle }}</h3>
        <span class="viewer-type"><BaseIcon :name="isVideo ? 'video' : 'doc'" :size="13" /> {{ typeLabel(active) }}</span>
      </header>

      <!-- 视频课时：白名单校验不通过 → 占位（不渲染播放器） -->
      <div v-if="isVideo && !videoSrc" class="video-fallback" role="note">视频暂不可用</div>
      <template v-else-if="isVideo">
        <div class="video-wrap">
          <video
            :key="videoKey"
            controls
            playsinline
            preload="metadata"
            :src="videoSrc ?? ''"
            :poster="posterSrc ?? undefined"
            @error="onVideoError"
          />
        </div>
        <div v-if="videoFailed" class="video-fallback" role="alert">
          视频暂不可用
          <button type="button" class="btn btn-ghost btn-sm video-retry" @click="retryVideo">重试</button>
        </div>
      </template>

      <!-- 文档课时：Markdown 白名单渲染（与资讯正文同口径） -->
      <div v-else v-media-fallback class="md-body lesson-doc" v-html="docHtml"></div>
    </section>
  </div>
</template>

<style scoped>
.lessons {
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.lesson-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.lesson-item {
  display: flex;
  gap: 11px;
  width: 100%;
  text-align: left;
  padding: 11px 13px;
  background: #f8fafc;
  border: 1px solid rgb(10 16 32 / 5.5%);
  border-radius: 12px;
  cursor: pointer;
  font: inherit;
  color: inherit;
  transition: background 0.16s ease, border-color 0.16s ease;
}
.lesson-item:hover {
  background: var(--brand-soft, #edf3ff);
}
.lesson-item.active {
  background: var(--brand-soft, #edf3ff);
  border-color: rgb(4 92 242 / 35%);
}
.lesson-item:focus-visible {
  outline: 2px solid var(--brand, #045cf2);
  outline-offset: 1px;
}
.lesson-no {
  flex-shrink: 0;
  width: 25px;
  height: 25px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: #fff;
  border: 1px solid rgb(10 16 32 / 8%);
  color: var(--brand, #045cf2);
  font-size: 11.5px;
  font-weight: 750;
  font-style: normal;
  font-variant-numeric: tabular-nums;
}
.lesson-txt {
  min-width: 0;
}
.lesson-title {
  display: block;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-2, #1e293b);
}
.lesson-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted, #667085);
}
.lesson-viewer {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 16px;
  padding: 20px 22px;
  min-height: 200px;
}
.viewer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line, rgb(10 16 32 / 8%));
}
.viewer-head h3 {
  font-size: 16px;
  font-weight: 720;
  line-height: 1.45;
  margin: 0;
}
.viewer-type {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--brand, #045cf2);
  background: var(--brand-soft, #edf3ff);
}
.video-wrap {
  border-radius: 14px;
  overflow: hidden;
  background: #0b1220;
}
.video-wrap video {
  display: block;
  width: 100%;
  max-height: 480px;
}
.video-fallback {
  margin-top: 12px;
  padding: 18px;
  border-radius: 12px;
  background: #f5f7fa;
  border: 1px dashed rgb(10 16 32 / 14%);
  font-size: 13px;
  color: var(--muted, #667085);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.video-retry {
  padding: 4px 14px;
}
.lesson-doc {
  font-size: 14.5px;
}
@media (max-width: 980px) {
  .lessons {
    grid-template-columns: 1fr;
  }
  .lesson-list {
    grid-auto-flow: column;
    grid-auto-columns: minmax(200px, 260px);
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: thin;
  }
}
@media (max-width: 640px) {
  .lesson-list {
    grid-auto-flow: row;
    grid-auto-columns: auto;
  }
  .lesson-viewer {
    padding: 16px 15px;
  }
  .video-wrap video {
    max-height: 320px;
  }
}
</style>
