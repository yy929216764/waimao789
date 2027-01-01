<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import BaseIcon from '@/components/base/BaseIcon.vue'

/**
 * HTML 看板沙箱渲染（契约 §5.5 / docs/05 §6，与冻结原型握手协议一致）：
 * - iframe sandbox="allow-scripts"（不含 allow-same-origin）+ referrerpolicy=no-referrer；
 * - srcdoc 注入 CSP：default-src 'none'; style-src/script-src 'unsafe-inline'; img-src/font-src data:；
 * - postMessage 握手 {source:'ez', token, type:'ready'|'error'}，校验 ev.source 与 token；
 * - 高度 clamp [360, 20000]，默认 480；8s 加载提示，30s 超时降级 .sandbox-fallback。
 */
const props = defineProps<{ html: string }>()
const emit = defineEmits<{ regenerate: [] }>()

const frame = ref<HTMLIFrameElement | null>(null)
const height = ref(480)
const ready = ref(false)
const failed = ref(false)
const slowHint = ref(false)
const showSource = ref(false)

const token = `tk_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`

let hintTimer = 0
let timeoutTimer = 0

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:;"

const handshake = `<script>(function(){
var token='${token}';
function send(type,extra){try{parent.postMessage(Object.assign({source:'ez',token:token,type:type},extra||{}),'*');}catch(e){}}
function height(){var d=document.documentElement,b=document.body;return Math.max(d?d.scrollHeight:0,b?b.scrollHeight:0);}
function ready(){send('ready',{height:height()});}
window.addEventListener('load',ready);
window.addEventListener('resize',ready);
if(window.ResizeObserver){try{new ResizeObserver(ready).observe(document.documentElement);}catch(e){}}
[80,350,900,1600].forEach(function(t){setTimeout(ready,t);});
window.addEventListener('error',function(e){send('error',{message:String((e&&e.message)||'脚本错误')});});
})();<\/script>`

const srcdoc = computed(
  () =>
    `<!DOCTYPE html><html><head><meta charset="utf-8">` +
    `<meta http-equiv="Content-Security-Policy" content="${CSP}">` +
    `<style>html,body{margin:0;padding:0;}</style>${handshake}</head><body>${props.html}</body></html>`,
)

function onMessage(event: MessageEvent): void {
  if (!frame.value || event.source !== frame.value.contentWindow) return
  const data = event.data as { source?: string; token?: string; type?: string; height?: number; message?: string }
  if (!data || data.source !== 'ez' || data.token !== token) return
  if (data.type === 'ready') {
    ready.value = true
    slowHint.value = false
    if (typeof data.height === 'number' && Number.isFinite(data.height)) {
      height.value = Math.max(360, Math.min(20000, Math.ceil(data.height) + 2))
    }
  } else if (data.type === 'error') {
    failed.value = true
    clearTimers()
  }
}

function clearTimers(): void {
  window.clearTimeout(hintTimer)
  window.clearTimeout(timeoutTimer)
}

function armTimers(): void {
  clearTimers()
  hintTimer = window.setTimeout(() => {
    if (!ready.value && !failed.value) slowHint.value = true
  }, 8000)
  timeoutTimer = window.setTimeout(() => {
    if (!ready.value) failed.value = true
  }, 30000)
}

watch(
  () => props.html,
  () => {
    ready.value = false
    failed.value = false
    slowHint.value = false
    showSource.value = false
    height.value = 480
    armTimers()
  },
)

onMounted(() => {
  window.addEventListener('message', onMessage)
  armTimers()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  clearTimers()
})
</script>

<template>
  <div class="sandbox-root">
    <!-- 降级态：脚本错误 / 30s 未就绪 -->
    <div v-if="failed" class="sandbox-fallback">
      <span class="fallback-icon" aria-hidden="true"><BaseIcon name="alert" :size="26" /></span>
      <h3>看板加载失败</h3>
      <p>结果已生成并保存，但交互看板未能在浏览器中正常渲染。可查看源码或重新生成。</p>
      <div class="fallback-actions">
        <button type="button" class="btn btn-ghost" @click="showSource = !showSource">
          {{ showSource ? '收起源码' : '查看源码' }}
        </button>
        <button type="button" class="btn btn-primary" @click="emit('regenerate')">重新生成</button>
      </div>
      <pre v-if="showSource" class="source-view"><code>{{ html }}</code></pre>
    </div>

    <template v-else>
      <div v-if="!ready" class="sandbox-loading" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <span>{{ slowHint ? '仍在加载结果看板，请稍候…' : '正在加载结果看板…' }}</span>
      </div>
      <iframe
        ref="frame"
        :srcdoc="srcdoc"
        sandbox="allow-scripts"
        referrerpolicy="no-referrer"
        :style="{ height: `${height}px` }"
        :class="{ hidden: !ready }"
        title="AI 工具生成的 HTML 看板（沙箱隔离）"
      ></iframe>
    </template>
  </div>
</template>

<style scoped>
.sandbox-root {
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}

iframe {
  display: block;
  width: 100%;
  border: none;
  transition: height .25s ease;
}

iframe.hidden {
  position: absolute;
  visibility: hidden;
  pointer-events: none;
  width: 100%;
}

.sandbox-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 360px;
  color: var(--muted);
  font-size: 13.5px;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--line-strong);
  border-top-color: var(--brand);
  border-radius: 50%;
  animation: sandbox-spin 0.8s linear infinite;
}

@keyframes sandbox-spin {
  to {
    transform: rotate(360deg);
  }
}

.sandbox-fallback {
  padding: 40px 28px;
  text-align: center;
}

.fallback-icon {
  display: inline-grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--warning-soft);
  color: var(--warning);
}

.sandbox-fallback h3 {
  margin-top: 14px;
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 750;
}

.sandbox-fallback p {
  margin: 8px auto 0;
  max-width: 460px;
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.7;
}

.fallback-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
}

.source-view {
  margin-top: 20px;
  padding: 16px;
  border-radius: 12px;
  background: var(--ink);
  color: var(--surface);
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.7;
  text-align: left;
  max-height: 420px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>