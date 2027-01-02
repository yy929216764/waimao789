/**
 * v-media-fallback：白名单渲染正文内媒体的加载失败兜底（契约 02 §9.3「加载失败兜底」行）。
 * - img 失败 → 标记 .img-failed（CSS 呈现 alt 占位；无 alt 补「图片加载失败」）；
 * - video 失败 → 隐藏播放器并原位显示「视频暂不可用」占位，不阻断其余正文。
 * 仅操作 DOM 状态，不解析/放行任何新节点来源（白名单仍由 utils/markdown 负责）。
 */
import type { Directive } from 'vue'

const IMG_TEXT = '图片加载失败'
const VIDEO_TEXT = '视频暂不可用'

function markImage(img: HTMLImageElement): void {
  if (img.dataset.mediaFallback === '1') return
  img.dataset.mediaFallback = '1'
  if (!img.getAttribute('alt')) img.setAttribute('alt', IMG_TEXT)
  img.addEventListener(
    'error',
    () => {
      img.classList.add('img-failed')
    },
    { once: true },
  )
}

function markVideo(video: HTMLVideoElement): void {
  if (video.dataset.mediaFallback === '1') return
  video.dataset.mediaFallback = '1'
  video.addEventListener(
    'error',
    () => {
      if (video.nextElementSibling?.classList.contains('media-fallback')) return
      video.classList.add('video-failed')
      const holder = document.createElement('div')
      holder.className = 'media-fallback'
      holder.setAttribute('role', 'note')
      holder.textContent = VIDEO_TEXT
      video.after(holder)
    },
    { once: true },
  )
}

function bind(el: HTMLElement): void {
  el.querySelectorAll('img').forEach((img) => markImage(img as HTMLImageElement))
  el.querySelectorAll('video').forEach((video) => markVideo(video as HTMLVideoElement))
}

export const vMediaFallback: Directive<HTMLElement> = {
  mounted(el) {
    bind(el)
  },
  updated(el) {
    bind(el)
  },
}
