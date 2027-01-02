<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import BaseIcon from '@/components/base/BaseIcon.vue'
import SandboxFrame from '@/components/tool/SandboxFrame.vue'
import { useAuthStore } from '@/stores/auth'
import { useInvokeStore } from '@/stores/invoke'
import { useUiStore } from '@/stores/ui'
import { formatDateTime, formatDuration } from '@/utils/format'
import { renderMarkdown } from '@/utils/markdown'

/**
 * 调用结果页 #/result/:id（WP-09，契约 §5.5）：
 * - 活跃 SSE 会话直接消费 Store；否则 GET invocations/{id} 兜底，status=0 每 3s 轮询；
 * - outputFormat "0" Markdown 白名单渲染；"1" 沙箱 iframe；
 * - 仅本人可见：403 无权查看 / 601 不存在；未登录当前页弹登录 + redirect 回跳。
 */
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const invoke = useInvokeStore()
const ui = useUiStore()

const initialLoading = ref(false)
const accessDenied = ref(false)
const notFoundMsg = ref('')
const loadFailed = ref(false)
const cancelling = ref(false)

let pollTimer = 0

const resultId = computed(() => String(route.params.id ?? ''))
const sessionMatches = computed(() => invoke.invocationId === resultId.value && invoke.phase !== 'idle')
const isEmptyResult = computed(() => invoke.phase === 'done' && invoke.content.trim() === '')
const showFailure = computed(() => invoke.phase === 'error' || isEmptyResult.value)
const failureMsg = computed(() =>
  isEmptyResult.value ? '模型返回为空，本次消耗已退回' : invoke.errorMsg || '模型调用失败，本次消耗已退回',
)
const showRefund = computed(() => invoke.refunded || isEmptyResult.value)

function stopPolling(): void {
  window.clearInterval(pollTimer)
  pollTimer = 0
}

function ensurePolling(): void {
  if (pollTimer || invoke.phase !== 'generating' || invoke.streaming) return
  pollTimer = window.setInterval(() => {
    if (invoke.phase !== 'generating' || invoke.streaming) {
      stopPolling()
      return
    }
    void invoke.refresh(resultId.value).catch(() => {
      // 轮询失败静默，下一轮重试
    })
  }, 3000)
}

async function load(id: string): Promise<void> {
  stopPolling()
  accessDenied.value = false
  notFoundMsg.value = ''
  loadFailed.value = false
  if (!id) return
  if (!auth.isLoggedIn) {
    ui.openAuth('login', route.fullPath)
    return
  }
  if (invoke.invocationId === id && invoke.phase !== 'idle') {
    ensurePolling()
    return
  }
  initialLoading.value = true
  invoke.reset()
  try {
    await invoke.refresh(id)
    ensurePolling()
  } catch (error) {
    if (error instanceof ApiError && (error.code === 403 || error.kind === 'forbidden')) {
      accessDenied.value = true
    } else if (error instanceof ApiError && error.code === 601) {
      notFoundMsg.value = error.message
    } else if (error instanceof ApiError && error.kind === 'unauthorized') {
      // 全局 401 已弹登录弹窗，此处保持等待态
    } else {
      loadFailed.value = true
    }
  } finally {
    initialLoading.value = false
  }
}

watch(
  () => [resultId.value, auth.isLoggedIn] as const,
  ([id]) => {
    void load(id)
  },
  { immediate: true },
)

watch(
  () => invoke.phase,
  (phase) => {
    if (phase === 'generating') ensurePolling()
    else stopPolling()
  },
)

async function cancel(): Promise<void> {
  if (cancelling.value) return
  cancelling.value = true
  try {
    await invoke.cancel()
  } catch (error) {
    ui.toast(error instanceof ApiError ? error.message : '取消失败，请稍后再试', 'fail')
    void invoke.refresh(resultId.value).catch(() => undefined)
  } finally {
    cancelling.value = false
  }
}

function regenerate(): void {
  if (invoke.agentSlug) void router.push(`/item/${invoke.agentSlug}`)
  else void router.push('/items')
}

onBeforeUnmount(stopPolling)
</script>

<template>
  <div class="container result-page">
    <!-- 未登录：等待登录弹窗完成 -->
    <section v-if="!auth.isLoggedIn" class="fail-state">
      <span class="fail-icon neutral" aria-hidden="true"><BaseIcon name="shield" :size="30" /></span>
      <h2>登录后可查看调用结果</h2>
      <p>调用结果仅本人可见，请在弹窗中登录或注册。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="ui.openAuth('login', route.fullPath)">立即登录</button>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <!-- 403 仅本人可见 -->
    <section v-else-if="accessDenied" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="shield" :size="30" /></span>
      <h2>无权查看该结果</h2>
      <p>调用结果仅创建者本人可见。</p>
      <div class="fail-actions">
        <RouterLink to="/me/records" class="btn btn-primary">我的调用记录</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <!-- 601 不存在 -->
    <section v-else-if="notFoundMsg" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="x-circle" :size="30" /></span>
      <h2>{{ notFoundMsg }}</h2>
      <p>记录可能已被清理，或链接已失效。</p>
      <div class="fail-actions">
        <RouterLink to="/me/records" class="btn btn-primary">我的调用记录</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <!-- 加载失败重试 -->
    <section v-else-if="loadFailed" class="fail-state">
      <span class="fail-icon neutral" aria-hidden="true"><BaseIcon name="alert" :size="30" /></span>
      <h2>结果加载失败</h2>
      <p>网络异常或服务暂不可用，请重试。</p>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="load(resultId)">重试</button>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <!-- L 初始加载 / 生成中 -->
    <section v-else-if="initialLoading || !sessionMatches || invoke.phase === 'connecting' || invoke.phase === 'generating'" class="gen-panel">
      <header class="gen-head">
        <h1>{{ invoke.agentName || '调用结果' }}</h1>
        <span class="pill pill-warning">
          <span class="dot" aria-hidden="true"></span>
          生成中
        </span>
      </header>
      <p class="gen-hint">AI 正在生成结果，请稍候；离开本页不会中断生成，可稍后在「调用记录」中查看。</p>
      <div class="gen-skeleton" aria-label="结果生成中">
        <span class="skeleton" style="width: 92%"></span>
        <span class="skeleton" style="width: 100%"></span>
        <span class="skeleton" style="width: 78%"></span>
        <span class="skeleton" style="width: 96%"></span>
        <span class="skeleton" style="width: 60%"></span>
      </div>
      <button
        v-if="sessionMatches && invoke.phase === 'generating'"
        type="button"
        class="btn btn-ghost"
        :disabled="cancelling"
        @click="cancel"
      >
        {{ cancelling ? '取消中…' : '取消生成' }}
      </button>
      <p class="cancel-hint">取消后本次消耗的积分 / 免费额度将自动退回。</p>
    </section>

    <!-- X 失败 / 超时 / 取消 / 空结果 -->
    <section v-else-if="showFailure" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="x-circle" :size="30" /></span>
      <h2>{{ failureMsg }}</h2>
      <p v-if="invoke.agentName">工具：{{ invoke.agentName }}</p>
      <span v-if="showRefund" class="refund-note">
        <BaseIcon name="check-circle" :size="14" />
        本次消耗积分已退回
      </span>
      <div class="fail-actions">
        <button type="button" class="btn btn-primary" @click="regenerate">重新生成</button>
        <RouterLink to="/me/records" class="btn btn-ghost">查看调用记录</RouterLink>
      </div>
    </section>

    <!-- 成功结果 -->
    <article v-else class="result-body">
      <header class="result-head">
        <div class="result-title">
          <h1>{{ invoke.agentName }}</h1>
          <div class="result-meta">
            <span class="pill pill-success"><BaseIcon name="check-circle" :size="12" />生成成功</span>
            <span v-if="invoke.replayed" class="pill pill-neutral">幂等重放</span>
            <span class="pill pill-neutral">{{ invoke.outputFormat === '0' ? 'Markdown 报告' : 'HTML 看板' }}</span>
            <span v-if="invoke.costQuota > 0" class="pill pill-success">免费额度 {{ invoke.costQuota }} 次</span>
            <span v-else-if="invoke.costPoints > 0" class="pill pill-warning">消耗 {{ invoke.costPoints }} 积分</span>
            <span v-else class="pill pill-success">免费</span>
            <span v-if="invoke.durationMs > 0" class="pill pill-neutral">
              <BaseIcon name="clock" :size="12" />
              {{ formatDuration(invoke.durationMs) }}
            </span>
          </div>
          <p class="result-time">
            <template v-if="invoke.createTime">发起于 {{ formatDateTime(invoke.createTime) }}</template>
            <template v-if="invoke.finishTime"> · 完成于 {{ formatDateTime(invoke.finishTime) }}</template>
          </p>
        </div>
        <div class="result-actions">
          <RouterLink v-if="invoke.agentSlug" :to="`/item/${invoke.agentSlug}`" class="btn btn-ghost btn-sm">
            <BaseIcon name="refresh" :size="14" />
            再次生成
          </RouterLink>
          <RouterLink to="/me/records" class="btn btn-ghost btn-sm">调用记录</RouterLink>
        </div>
      </header>

      <details v-if="Object.keys(invoke.inputValues).length" class="input-summary">
        <summary>
          <BaseIcon name="file-text" :size="14" />
          本次输入
        </summary>
        <dl>
          <div v-for="(value, key) in invoke.inputValues" :key="key">
            <dt>{{ key }}</dt>
            <dd>{{ value }}</dd>
          </div>
        </dl>
      </details>

      <div v-if="invoke.outputFormat === '0'" class="result-card">
        <!-- renderMarkdown 白名单输出，原始 HTML 已转义（src/utils/markdown.ts） -->
        <div class="md-body" v-html="renderMarkdown(invoke.content)"></div>
      </div>
      <SandboxFrame v-else :html="invoke.content" @regenerate="regenerate" />
    </article>
  </div>
</template>

<style scoped>
.result-page {
  padding-top: 4px;
  max-width: 1080px;
}

.gen-panel {
  padding: 32px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.gen-head {
  display: flex;
  align-items: center;
  gap: 14px;
}

.gen-head h1 {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--warning);
  animation: gen-pulse 1.2s ease infinite;
}

@keyframes gen-pulse {
  50% {
    opacity: 0.35;
  }
}

.gen-hint {
  margin-top: 10px;
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.7;
}

.gen-skeleton {
  display: grid;
  gap: 14px;
  margin: 26px 0;
}

.gen-skeleton .skeleton {
  height: 15px;
}

.cancel-hint {
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--muted);
}

.result-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 20px;
}

.result-title h1 {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.result-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.result-time {
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--muted-2);
}

.result-actions {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.input-summary {
  margin-bottom: 18px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
}

.input-summary summary {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 12px 16px;
  font-size: 13.5px;
  font-weight: 650;
  color: var(--ink-2);
  cursor: pointer;
  list-style: none;
}

.input-summary summary::-webkit-details-marker {
  display: none;
}

.input-summary dl {
  display: grid;
  gap: 10px;
  padding: 4px 16px 16px;
}

.input-summary dt {
  font-size: 12px;
  color: var(--muted);
  font-weight: 600;
}

.input-summary dd {
  margin: 3px 0 0;
  font-size: 13.5px;
  color: var(--ink-2);
  line-height: 1.6;
  word-break: break-word;
}

.result-card {
  padding: 30px 34px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.fail-state {
  max-width: 560px;
  margin: 40px auto;
  padding: 48px 28px;
  border-radius: 22px;
  background: var(--surface);
  border: 1px solid var(--line);
  text-align: center;
}

.fail-icon {
  display: inline-grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--danger-soft);
  color: var(--danger);
}

.fail-icon.neutral {
  background: var(--warning-soft);
  color: var(--warning);
}

.fail-state h2 {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 750;
}

.fail-state p {
  margin-top: 8px;
  font-size: 13.5px;
  color: var(--muted);
}

.refund-note {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding: 6px 13px;
  border-radius: 999px;
  background: var(--success-soft);
  color: var(--success);
  font-size: 12.5px;
  font-weight: 650;
}

.fail-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 22px;
}

@media (max-width: 768px) {
  .result-head {
    flex-direction: column;
  }

  .result-card {
    padding: 22px 18px;
  }

  .gen-panel {
    padding: 22px 18px;
  }
}
</style>