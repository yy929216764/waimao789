<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchAgentDetail } from '@/api/public'
import { fetchQuote } from '@/api/tool'
import type { AgentDetail, QuoteVo } from '@/api/types'
import BaseCrumbs from '@/components/base/BaseCrumbs.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import AgentForm from '@/components/tool/AgentForm.vue'
import { useAuthStore } from '@/stores/auth'
import { useInvokeStore } from '@/stores/invoke'
import { useUiStore } from '@/stores/ui'
import { categoryColorClass } from '@/utils/category'
import { uuidV4 } from '@/utils/uuid'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const invoke = useInvokeStore()
const ui = useUiStore()

const loading = ref(true)
const failedMsg = ref('')
/** UI-R1.3-08：失败态分域——biz＝服务端结构化业务响应（h2 直透 msg）；load＝网络/未知异常，静态 p 不得断言业务原因 */
const failedBiz = ref(false)
const agent = ref<AgentDetail | null>(null)
const quote = ref<QuoteVo | null>(null)
const values = ref<Record<string, string>>({})
const submitting = ref(false)
const formRef = ref<InstanceType<typeof AgentForm> | null>(null)

/** requestNo：终态前重试沿用同值；终态后重试换新值（契约 §5.4） */
let requestNo = uuidV4()

const catClass = computed(() => categoryColorClass(agent.value?.categoryCode ?? ''))
const canInvoke = computed(() => (quote.value ? quote.value.canInvoke : true))
const shortage = computed(() => quote.value?.shortagePoints ?? 0)

/** 面包屑按原型 app.js:1532：首页 › AI 智能体 › 分类（`?cat=`，与 ItemsView 读键同源） › 名称 */
const crumbs = computed(() => {
  const a = agent.value
  return [
    { label: '首页', to: '/' },
    { label: 'AI 智能体', to: '/items' },
    ...(a ? [{ label: a.categoryName, to: `/items?cat=${a.categoryCode}` }, { label: a.agentName }] : [{ label: '智能体详情' }]),
  ]
})

async function loadQuote(): Promise<void> {
  if (!agent.value || !auth.isLoggedIn) return
  try {
    quote.value = await fetchQuote(agent.value.id)
  } catch {
    quote.value = null
  }
}

async function load(slug: string): Promise<void> {
  loading.value = true
  failedMsg.value = ''
  failedBiz.value = false
  agent.value = null
  quote.value = null
  values.value = {}
  requestNo = uuidV4()
  try {
    agent.value = await fetchAgentDetail(slug)
  } catch (error) {
    /** DEF-UI08-01：normalizeError 把一切异常归一成 ApiError ⇒ instanceof 恒真；biz 只认「msg 确为服务端签发」三型（02 §1.3：401/403/业务码均属业务域）；network/timeout/parse/http(无信封状态映射，含 5xx) 归 load */
    failedBiz.value = error instanceof ApiError && ['business', 'forbidden', 'unauthorized'].includes(error.kind)
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
  } finally {
    loading.value = false
  }
  void loadQuote()
}

watch(
  () => route.params.slug,
  (slug) => {
    if (typeof slug === 'string' && slug) void load(slug)
  },
  { immediate: true },
)

watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) void loadQuote()
    else quote.value = null
  },
)

function trimmedInputs(): Record<string, string> {
  const inputs: Record<string, string> = {}
  for (const field of agent.value?.form ?? []) {
    inputs[field.fieldKey] = (values.value[field.fieldKey] ?? '').trim()
  }
  return inputs
}

async function submit(): Promise<void> {
  if (!agent.value || submitting.value) return
  if (!auth.isLoggedIn) {
    // 游客点「使用」：当前页弹登录弹窗 + redirect 回跳，草稿保留（docs/ui/02 §2）
    ui.openAuth('login', route.fullPath)
    return
  }
  if (!formRef.value?.validate()) return
  if (quote.value && !quote.value.canInvoke) return
  submitting.value = true
  try {
    await invoke.start(agent.value, trimmedInputs(), requestNo, (event) => {
      void router.push(`/result/${event.invocationId}`)
    })
    requestNo = uuidV4()
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data as { invocationId?: string; status?: string } | undefined
      if (error.message === '该请求正在处理中，请稍候' && data?.invocationId) {
        void router.push(`/result/${data.invocationId}`)
        return
      }
      ui.toast(error.message, 'fail')
      if (data?.status === '2' || data?.status === '3' || error.message === '请求号已被使用') {
        requestNo = uuidV4()
      }
      if (error.message.startsWith('积分不足')) void loadQuote()
    } else {
      ui.toast('网络异常，请稍后再试', 'fail')
    }
  } finally {
    submitting.value = false
    void loadQuote()
  }
}
</script>

<template>
  <div class="container item-detail">
    <BaseCrumbs :items="crumbs" />

    <!-- L 加载骨架 -->
    <div v-if="loading" class="detail-grid" aria-label="加载中">
      <div>
        <div class="skeleton" style="height: 64px; width: 64px; border-radius: 18px"></div>
        <div class="skeleton" style="height: 30px; width: 55%; margin-top: 18px"></div>
        <div class="skeleton" style="height: 16px; width: 80%; margin-top: 12px"></div>
        <div class="skeleton" style="height: 120px; margin-top: 24px"></div>
      </div>
      <div class="skeleton" style="height: 420px; border-radius: 20px"></div>
    </div>

    <!-- X 失败态（不存在 / 草稿 / 下架） -->
    <section v-else-if="failedMsg" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="x-circle" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p v-if="failedBiz">链接可能已失效，或该 AI 智能体已被移除。你可以先看看其他 AI 智能体。</p>
      <p v-else>网络异常或服务暂时不可用，请稍后重试。</p>
      <div class="fail-actions">
        <RouterLink to="/items" class="btn btn-primary">返回 AI 工具</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <div v-else-if="agent" class="detail-grid" :class="catClass">
      <!-- 左：介绍 -->
      <article class="detail-info">
        <header class="info-head">
          <span class="agent-icon" aria-hidden="true"><BaseIcon :name="agent.icon" :size="30" /></span>
          <div>
            <h1>{{ agent.agentName }}</h1>
            <p class="subtitle">{{ agent.subtitle }}</p>
          </div>
        </header>

        <div class="meta-pills">
          <span class="pill cat-pill">{{ agent.categoryName }}</span>
          <span class="pill pill-neutral">{{ agent.outputFormat === '0' ? 'Markdown 报告' : 'HTML 看板' }}</span>
          <span v-if="agent.isFree" class="pill pill-success">含免费额度</span>
          <span class="pill pill-warning">
            <BaseIcon name="award" :size="12" />
            {{ agent.rating.toFixed(1) }}
          </span>
          <span class="pill pill-neutral">热度 {{ agent.heatScore }}</span>
        </div>

        <p class="desc">{{ agent.description }}</p>

        <section v-if="agent.highlights.length" class="highlights" aria-label="能力亮点">
          <h3>能力亮点</h3>
          <ul>
            <li v-for="(item, index) in agent.highlights" :key="index">
              <BaseIcon name="check-circle" :size="16" />
              {{ item }}
            </li>
          </ul>
        </section>

        <div v-if="agent.tags.length" class="tag-row" aria-label="标签">
          <span v-for="tag in agent.tags" :key="tag" class="tag">#{{ tag }}</span>
        </div>
      </article>

      <!-- 右：运行卡 -->
      <aside class="run-card" aria-label="调用面板">
        <h2>开始使用</h2>

        <div class="quote-box">
          <template v-if="auth.isLoggedIn && quote">
            <div class="quote-line">
              <span>本次消耗</span>
              <strong v-if="quote.costPreview === 'free'" class="quote-free">
                免费额度
                <template v-if="quote.freeQuota.remaining >= 0">（余 {{ quote.freeQuota.remaining }} 次）</template>
                <template v-else>（不限次）</template>
              </strong>
              <strong v-else-if="quote.costPreview === 'free_tool'" class="quote-free">免费工具</strong>
              <strong v-else class="quote-cost">{{ quote.pointsPerCall }} 积分 / 次</strong>
            </div>
            <div class="quote-line">
              <span>我的积分</span>
              <strong>{{ quote.balance.toLocaleString('zh-CN') }}</strong>
            </div>
          </template>
          <template v-else-if="auth.isLoggedIn">
            <div class="skeleton" style="height: 16px"></div>
            <div class="skeleton" style="height: 16px; margin-top: 8px; width: 70%"></div>
          </template>
          <template v-else>
            <div class="quote-line">
              <span>调用价格</span>
              <strong v-if="agent.pointsPerCall === 0" class="quote-free">免费工具</strong>
              <strong v-else class="quote-cost">{{ agent.pointsPerCall }} 积分 / 次</strong>
            </div>
            <p class="guest-hint">注册即赠积分，登录后可调用</p>
          </template>
        </div>

        <AgentForm ref="formRef" v-model="values" :fields="agent.form" />

        <p v-if="auth.isLoggedIn && !canInvoke && shortage > 0" class="shortage-hint" role="alert">
          <BaseIcon name="alert" :size="15" />
          积分不足，还差 {{ shortage }} 积分
        </p>

        <button
          type="button"
          class="btn btn-primary btn-lg invoke-btn"
          :disabled="submitting || (auth.isLoggedIn && !canInvoke)"
          @click="submit"
        >
          <span v-if="submitting" class="spinner" aria-hidden="true"></span>
          <BaseIcon v-else name="sparkles" :size="17" />
          {{ submitting ? '生成中…' : auth.isLoggedIn ? '开始使用' : '登录后使用' }}
        </button>

        <p v-if="agent.invokeHint" class="invoke-hint">{{ agent.invokeHint }}</p>
        <p class="refund-hint">
          <BaseIcon name="shield-check" :size="13" />
          调用失败 / 超时 / 取消自动退回本次消耗
        </p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.item-detail {
  padding-top: 4px;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: 32px;
  align-items: start;
}

.info-head {
  display: flex;
  gap: 18px;
  align-items: flex-start;
}

.agent-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: var(--cat-grad);
  color: var(--cat);
  flex-shrink: 0;
}

.info-head h1 {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.subtitle {
  margin-top: 6px;
  font-size: 14.5px;
  color: var(--muted);
  line-height: 1.6;
}

.meta-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.cat-pill {
  background: var(--cat-soft);
  color: var(--cat);
}

.desc {
  margin-top: 20px;
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--ink-2);
}

.highlights {
  margin-top: 26px;
}

.highlights h3 {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
}

.highlights ul {
  list-style: none;
  display: grid;
  gap: 10px;
}

.highlights li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 14px;
  color: var(--ink-2);
  line-height: 1.6;
}

.highlights li svg {
  margin-top: 3px;
  color: var(--success);
  flex-shrink: 0;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;
}

.tag {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--muted);
}

.run-card {
  position: sticky;
  top: calc(var(--header-h) + 20px);
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.run-card h2 {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 750;
  margin-bottom: 14px;
}

.quote-box {
  padding: 13px 14px;
  border-radius: 13px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  margin-bottom: 18px;
}

.quote-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13.5px;
  color: var(--muted);
}

.quote-line + .quote-line {
  margin-top: 8px;
}

.quote-line strong {
  color: var(--ink);
  font-weight: 700;
}

.quote-free {
  color: var(--success) !important;
}

.quote-cost {
  color: var(--warning) !important;
}

.guest-hint {
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--muted);
}

.shortage-hint {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--warning-soft);
  color: var(--warning);
  font-size: 13px;
  font-weight: 600;
}

.invoke-btn {
  width: 100%;
  margin-top: 18px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: invoke-spin 0.8s linear infinite;
}

@keyframes invoke-spin {
  to {
    transform: rotate(360deg);
  }
}

.invoke-hint {
  margin-top: 12px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
}

.refund-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--success);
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

.fail-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 22px;
}

@media (max-width: 1180px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr) 360px;
    gap: 24px;
  }
}

@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .run-card {
    position: static;
  }
}
</style>