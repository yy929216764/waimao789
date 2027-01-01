export type ToastType = 'success' | 'error' | 'info'

const DEFAULT_DURATION = 2400
let layer: HTMLDivElement | null = null

function ensureLayer(): HTMLDivElement {
  if (layer && document.body.contains(layer)) return layer
  layer = document.createElement('div')
  layer.className = 'app-toast-layer'
  layer.setAttribute('role', 'status')
  layer.setAttribute('aria-live', 'polite')
  document.body.appendChild(layer)
  return layer
}

/** 最小 Toast 实现（骨架）：底部居中深色 Toast，2–3s 自动消失；WP-07 统一组件化后保留同一签名 */
export function showToast(message: string, type: ToastType = 'info', duration = DEFAULT_DURATION): void {
  if (typeof document === 'undefined') return
  const host = ensureLayer()
  const item = document.createElement('div')
  item.className = `app-toast app-toast-${type}`

  const dot = document.createElement('span')
  dot.className = 'app-toast-dot'
  const text = document.createElement('span')
  text.textContent = message
  item.append(dot, text)
  host.appendChild(item)

  window.setTimeout(() => {
    item.classList.add('is-leaving')
    item.addEventListener('animationend', () => item.remove(), { once: true })
    window.setTimeout(() => item.remove(), 400)
  }, duration)
}
