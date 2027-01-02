/**
 * 门户媒体白名单策略（RO-C01 契约 v1.1，contracts/02 §9.3/§9.4）。
 * - 启动/首渲染前调 GET /portal/public/media/policy 取域名与限额；失败使用内置默认值。
 * - 图片：https:// 且 host ∈ ossHosts ∪ allowedImageHosts；视频：仅 https:// + ossHosts + video.extensions。
 * - 零凭据：本模块只处理域名/扩展名/大小上限，不涉及任何 OSS Key。
 */
import { fetchMediaPolicy } from '@/api/public'
import type { MediaPolicyVo } from '@/api/types'

/** 内置默认值（§9.4「接口异常时前台使用内置默认值」；数值与 01 §11.4 参数默认一致） */
export const DEFAULT_MEDIA_POLICY: MediaPolicyVo = {
  image: { maxSizeMb: 5, extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
  video: { maxSizeMb: 200, extensions: ['mp4', 'webm'] },
  ossHosts: [],
  allowedImageHosts: [],
}

let policy: MediaPolicyVo = DEFAULT_MEDIA_POLICY
let loading: Promise<void> | null = null

export function mediaPolicy(): MediaPolicyVo {
  return policy
}

/** 幂等预热：并发调用共享同一请求；失败静默回退默认值，不阻塞渲染 */
export function ensureMediaPolicy(): Promise<void> {
  if (loading) return loading
  loading = fetchMediaPolicy()
    .then((data) => {
      if (data && typeof data === 'object') {
        policy = {
          image: {
            maxSizeMb: data.image?.maxSizeMb ?? DEFAULT_MEDIA_POLICY.image.maxSizeMb,
            extensions: normalizeList(data.image?.extensions) ?? DEFAULT_MEDIA_POLICY.image.extensions,
          },
          video: {
            maxSizeMb: data.video?.maxSizeMb ?? DEFAULT_MEDIA_POLICY.video.maxSizeMb,
            extensions: normalizeList(data.video?.extensions) ?? DEFAULT_MEDIA_POLICY.video.extensions,
          },
          ossHosts: normalizeList(data.ossHosts) ?? [],
          allowedImageHosts: normalizeList(data.allowedImageHosts) ?? [],
        }
      }
    })
    .catch(() => {
      policy = DEFAULT_MEDIA_POLICY
    })
  return loading
}

function normalizeList(list: string[] | null | undefined): string[] | null {
  if (!Array.isArray(list) || list.length === 0) return null
  return list.map((host) => host.trim().toLowerCase()).filter(Boolean)
}

function hostOf(url: URL): string {
  return url.hostname.toLowerCase()
}

function extensionOf(url: URL): string {
  const m = /\.([A-Za-z0-9]+)$/.exec(url.pathname)
  return m ? m[1].toLowerCase() : ''
}

/** cover 字段是否为「图片 URL」语义（§9.2/§9.3：仅 https:// 开头按图片渲染，否则回退占位） */
export function isImageUrl(cover: string | null | undefined): boolean {
  return typeof cover === 'string' && /^https:\/\//i.test(cover.trim())
}

/** 图片 URL 白名单校验：https + host ∈ ossHosts ∪ allowedImageHosts；不通过返回 null（降级纯文本） */
export function safeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  const url = raw.trim()
  if (!/^https:\/\//i.test(url)) return null
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const host = hostOf(parsed)
  const allowed = [...policy.ossHosts, ...policy.allowedImageHosts]
  if (!allowed.includes(host)) return null
  return url
}

/** 视频 URL 白名单校验：仅 https + 本站 OSS 域名 + 扩展名 ∈ video.extensions */
export function safeVideoUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  const url = raw.trim()
  if (!/^https:\/\//i.test(url)) return null
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (!policy.ossHosts.includes(hostOf(parsed))) return null
  if (!policy.video.extensions.includes(extensionOf(parsed))) return null
  return url
}
