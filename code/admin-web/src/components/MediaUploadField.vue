<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getMediaLimits, precheckMedia, uploadMedia } from '../api/media'
import type { MediaBizType, MediaLimits, MediaUploadResult } from '../api/types'
import { showToast } from './toast'
import { hasPerm } from '../stores/auth'

/**
 * 门户媒体上传控件（契约 v1.1 §13.2/§13.5）。
 * - 上传走 POST /portal/admin/media/upload（bizType 决定权限域）；
 * - 本地按 portal.media.* 参数预检类型/大小，服务端终判（固定文案）；
 * - 失败弹提示并保留入口可重试；无上传权限时禁用并提示。
 * v-model 绑定媒体 URL；v-model:oss-id 绑定 sys_oss 主键（字符串）。
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string | null
    bizType: MediaBizType
    kind: 'image' | 'video'
    ossId?: string | null
    disabled?: boolean
    /** 存量旧值（非 https 图标标识）兼容展示 */
    legacyText?: string
    tip?: string
  }>(),
  { modelValue: '', ossId: '', disabled: false, legacyText: '', tip: '' },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:ossId', value: string): void
  (e: 'uploaded', value: MediaUploadResult): void
}>()

const inputRef = ref<HTMLInputElement>()
const busy = ref(false)
const errorText = ref('')
const limits = ref<MediaLimits | null>(null)

onMounted(async () => {
  try {
    limits.value = await getMediaLimits()
  } catch {
    limits.value = null
  }
})

const canUpload = computed(() => !props.disabled && hasPerm(props.bizType === 'course' ? ['portal:course:add', 'portal:course:edit'] : ['portal:article:add', 'portal:article:edit']))

const accept = computed(() => {
  const exts = props.kind === 'image' ? limits.value?.imageExts : limits.value?.videoExts
  return (exts || (props.kind === 'image' ? ['jpg', 'jpeg', 'png', 'webp', 'gif'] : ['mp4', 'webm'])).map((x) => '.' + x).join(',')
})

const sizeHint = computed(() => {
  if (!limits.value) return ''
  const mb = props.kind === 'image' ? Math.round(limits.value.imageMaxBytes / 1024 / 1024) : Math.round(limits.value.videoMaxBytes / 1024 / 1024)
  return `≤${mb}MB`
})

const isImage = computed(() => props.kind === 'image')
const hasValue = computed(() => Boolean(props.modelValue))
const isLegacy = computed(() => Boolean(props.modelValue) && !/^https:\/\//i.test(String(props.modelValue)))

async function pick(): Promise<void> {
  if (!canUpload.value || busy.value) return
  inputRef.value?.click()
}

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  errorText.value = ''
  if (limits.value) {
    const pre = precheckMedia(file, props.kind, limits.value)
    if (pre) {
      errorText.value = pre
      showToast(pre, 'error')
      return
    }
  }
  busy.value = true
  try {
    const res = await uploadMedia(file, props.bizType)
    emit('update:modelValue', res.url)
    emit('update:ossId', res.ossId)
    emit('uploaded', res)
    showToast(props.kind === 'image' ? '图片已上传' : '视频已上传', 'success')
  } catch (e) {
    const msg = e instanceof Error && e.message ? e.message : '文件上传失败，请稍后重试'
    errorText.value = msg
    showToast(msg, 'error')
  } finally {
    busy.value = false
  }
}

function clear(): void {
  emit('update:modelValue', '')
  emit('update:ossId', '')
  errorText.value = ''
}
</script>

<template>
  <div class="media-upload-field">
    <input ref="inputRef" type="file" :accept="accept" class="sr-only-file" :aria-label="kind === 'image' ? '上传图片' : '上传视频'" @change="onFile" />
    <div class="muf-preview" v-if="hasValue">
      <img v-if="isImage && !isLegacy" :src="modelValue || ''" alt="已上传封面预览" class="muf-thumb" loading="lazy" />
      <div v-else-if="!isImage" class="muf-video-chip mono">
        <span aria-hidden="true">▶</span>
        <span class="muf-video-url" :title="modelValue || ''">{{ modelValue }}</span>
      </div>
      <div v-else class="muf-legacy mono" :title="legacyText || modelValue || ''">存量标识：{{ modelValue }}</div>
      <div class="muf-actions">
        <el-button size="small" :disabled="!canUpload" :loading="busy" @click="pick">{{ busy ? '上传中' : '替换' }}</el-button>
        <el-button size="small" text type="danger" :disabled="disabled" @click="clear">移除</el-button>
      </div>
    </div>
    <div v-else class="muf-empty">
      <el-button size="small" type="primary" plain :disabled="!canUpload" :loading="busy" @click="pick">
        {{ busy ? '上传中…' : kind === 'image' ? '上传图片' : '上传视频' }}
      </el-button>
      <span class="muf-hint">{{ tip || (kind === 'image' ? `OSS 图片 ${accept.replace(/,/g, '/')} ${sizeHint}` : `OSS 视频 ${accept.replace(/,/g, '/')} ${sizeHint}`) }}</span>
    </div>
    <div v-if="!canUpload && !disabled" class="muf-hint warn">当前账号无上传权限（需对应内容的新增/编辑权限）</div>
    <div v-if="errorText" class="muf-error" role="alert">{{ errorText }}</div>
  </div>
</template>

<style scoped>
.media-upload-field { width: 100%; }
.muf-empty { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.muf-hint { color: var(--adm-muted, #6b7280); font-size: 12px; }
.muf-hint.warn { color: #b45309; }
.muf-preview { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.muf-thumb { width: 96px; height: 60px; object-fit: cover; border-radius: 8px; border: 1px solid var(--adm-border, #e5e7eb); background: #fff; }
.muf-video-chip { display: inline-flex; align-items: center; gap: 6px; max-width: 320px; padding: 6px 10px; border: 1px solid var(--adm-border, #e5e7eb); border-radius: 8px; font-size: 12px; }
.muf-video-url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.muf-legacy { font-size: 12px; color: var(--adm-muted, #6b7280); }
.muf-actions { display: inline-flex; gap: 6px; }
.muf-error { margin-top: 6px; font-size: 12px; color: #dc2626; }
.sr-only-file { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
</style>
