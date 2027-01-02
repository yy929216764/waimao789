import { uploadFile } from './http'
import { getData } from './helpers'
import type { MediaBizType, MediaLimits, MediaUploadResult } from './types'

/**
 * 门户媒体上传（契约 v1.1 §13.2/§13.3）。
 * 限额来自「参数设置」portal.media.*（V1.0.10 内置，不可删），前端仅作即时提示，
 * 最终以后端 §13.2 校验顺序与固定文案为准。
 */

export async function uploadMedia(file: File, bizType: MediaBizType): Promise<MediaUploadResult> {
  const form = new FormData()
  form.append('file', file, file.name)
  form.append('bizType', bizType)
  const res = await uploadFile<{ code: number; msg: string; data: MediaUploadResult }>(
    'portal/admin/media/upload',
    form,
    { fileName: file.name, size: file.size, bizType },
    { silent: true },
  )
  if (!res?.data?.url) throw new Error('文件上传失败，请稍后重试')
  return res.data
}

const DEFAULT_LIMITS: MediaLimits = {
  imageExts: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
  videoExts: ['mp4', 'webm'],
  imageMaxBytes: 5 * 1024 * 1024,
  videoMaxBytes: 200 * 1024 * 1024,
}

let limitsCache: MediaLimits | null = null

function splitExts(value: string, fallback: string[]): string[] {
  const list = String(value || '')
    .split(',')
    .map((x) => x.trim().toLowerCase().replace(/^\./, ''))
    .filter(Boolean)
  return list.length ? list : fallback
}

/** 读取 portal.media.* 参数（失败时用契约默认值，不阻塞上传入口） */
export async function getMediaLimits(refresh = false): Promise<MediaLimits> {
  if (limitsCache && !refresh) return limitsCache
  const [imgMb, videoMb, imgExt, videoExt] = await Promise.all([
    getData<string>('system/config/configKey/portal.media.image.maxSizeMb').catch(() => ''),
    getData<string>('system/config/configKey/portal.media.video.maxSizeMb').catch(() => ''),
    getData<string>('system/config/configKey/portal.media.image.extensions').catch(() => ''),
    getData<string>('system/config/configKey/portal.media.video.extensions').catch(() => ''),
  ])
  const imgSize = Number(imgMb)
  const videoSize = Number(videoMb)
  limitsCache = {
    imageExts: splitExts(imgExt, DEFAULT_LIMITS.imageExts),
    videoExts: splitExts(videoExt, DEFAULT_LIMITS.videoExts),
    imageMaxBytes: (Number.isFinite(imgSize) && imgSize > 0 ? imgSize : 5) * 1024 * 1024,
    videoMaxBytes: (Number.isFinite(videoSize) && videoSize > 0 ? videoSize : 200) * 1024 * 1024,
  }
  return limitsCache
}

export function fileExt(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : ''
}

export function fmtMb(bytes: number): string {
  return (bytes / 1024 / 1024).toFixed(0)
}

/** 上传前本地预检（与 §13.2 校验④⑤同文案；服务端仍会终判） */
export function precheckMedia(file: File, kind: 'image' | 'video', limits: MediaLimits): string {
  const ext = fileExt(file.name)
  if (kind === 'image') {
    if (!limits.imageExts.includes(ext)) {
      return `不支持的文件类型，仅支持图片 ${limits.imageExts.join(',')} 或视频 ${limits.videoExts.join(',')}`
    }
    if (file.size > limits.imageMaxBytes) return `文件大小超过图片上限 ${fmtMb(limits.imageMaxBytes)}MB`
  } else {
    if (!limits.videoExts.includes(ext)) {
      return `不支持的文件类型，仅支持图片 ${limits.imageExts.join(',')} 或视频 ${limits.videoExts.join(',')}`
    }
    if (file.size > limits.videoMaxBytes) return `文件大小超过视频上限 ${fmtMb(limits.videoMaxBytes)}MB`
  }
  return ''
}
