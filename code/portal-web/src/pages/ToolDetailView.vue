<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { ApiError } from '@/api/http'
import { fetchToolboxDetail } from '@/api/public'
import type { ToolboxDetail } from '@/api/types'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { formColorVar, formIcon } from '@/utils/category'
import { domainOf, safeExternalUrl } from '@/utils/format'

const route = useRoute()

const loading = ref(true)
const failedMsg = ref('')
const tool = ref<ToolboxDetail | null>(null)

const sourceHref = computed(() => (tool.value ? safeExternalUrl(tool.value.sourceUrl) : null))

async function load(code: string): Promise<void> {
  loading.value = true
  failedMsg.value = ''
  tool.value = null
  try {
    tool.value = await fetchToolboxDetail(code)
  } catch (error) {
    failedMsg.value = error instanceof ApiError ? error.message : '加载失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.code,
  (code) => {
    if (typeof code === 'string' && code) void load(code)
  },
  { immediate: true },
)

const usageRows = computed(() => {
  if (!tool.value) return []
  const usage = tool.value.usage
  return [
    { label: '适用角色', icon: 'users', text: usage.role },
    { label: '输入', icon: 'file-text', text: usage.input },
    { label: '输出', icon: 'doc', text: usage.output },
    { label: '核对清单', icon: 'check-circle', text: usage.check },
  ].filter((row) => row.text)
})
</script>

<template>
  <div class="container tool-detail">
    <nav class="crumb" aria-label="面包屑">
      <RouterLink to="/items?tab=toolbox">AI 工具 · 工具箱</RouterLink>
      <BaseIcon name="chevron-right" :size="13" />
      <span aria-current="page">{{ tool?.itemName ?? '工具详情' }}</span>
    </nav>

    <div v-if="loading" aria-label="加载中">
      <div class="skeleton" style="height: 64px; width: 64px; border-radius: 18px"></div>
      <div class="skeleton" style="height: 30px; width: 45%; margin-top: 18px"></div>
      <div class="skeleton" style="height: 16px; width: 70%; margin-top: 12px"></div>
      <div class="skeleton" style="height: 220px; margin-top: 24px; border-radius: 20px"></div>
    </div>

    <section v-else-if="failedMsg" class="fail-state">
      <span class="fail-icon" aria-hidden="true"><BaseIcon name="x-circle" :size="30" /></span>
      <h2>{{ failedMsg }}</h2>
      <p>该工具编码可能不存在或已移除，回到工具箱看看其他条目。</p>
      <div class="fail-actions">
        <RouterLink to="/items?tab=toolbox" class="btn btn-primary">返回工具箱</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">返回首页</RouterLink>
      </div>
    </section>

    <article v-else-if="tool" class="tool-body">
      <header class="tool-head">
        <span class="tool-icon" :style="{ color: formColorVar(tool.formCode) }" aria-hidden="true">
          <BaseIcon :name="formIcon(tool.formCode)" :size="30" />
        </span>
        <div>
          <h1>{{ tool.itemName }}</h1>
          <div class="meta-pills">
            <span class="pill pill-neutral">{{ tool.stageName }}</span>
            <span class="pill pill-neutral">{{ tool.formName }}</span>
            <span v-if="tool.isP0" class="pill pill-violet">P0 · 后续接入</span>
            <span v-if="!tool.onlineFlag" class="pill pill-warning">未上线</span>
          </div>
        </div>
      </header>

      <p class="summary">{{ tool.summary }}</p>

      <section v-if="usageRows.length" class="usage-card" aria-label="使用说明">
        <h3>使用说明</h3>
        <dl>
          <div v-for="row in usageRows" :key="row.label">
            <dt><BaseIcon :name="row.icon" :size="15" />{{ row.label }}</dt>
            <dd>{{ row.text }}</dd>
          </div>
        </dl>
      </section>

      <p v-if="sourceHref" class="source-line">
        <BaseIcon name="external" :size="14" />
        来源：
        <a :href="sourceHref" target="_blank" rel="noopener noreferrer nofollow">
          {{ tool.sourceName || domainOf(sourceHref) }}
        </a>
      </p>

      <section v-if="tool.agentSuggestion" class="suggest-card" aria-label="AI 智能体建议">
        <span class="suggest-icon" aria-hidden="true"><BaseIcon name="sparkles" :size="22" /></span>
        <div class="suggest-text">
          <h3>可在站内用 AI 智能体完成</h3>
          <p>{{ tool.agentSuggestion.agentName }} 可自动生成对应结果，失败自动退回积分。</p>
        </div>
        <RouterLink :to="`/item/${tool.agentSuggestion.slug}`" class="btn btn-primary">
          去使用
          <BaseIcon name="arrow-right" :size="15" />
        </RouterLink>
      </section>
      <p v-else class="no-suggest">
        <BaseIcon name="info" :size="14" />
        该条目为目录工具，暂不提供站内 AI 调用；可通过来源链接前往使用。
      </p>
    </article>
  </div>
</template>

<style scoped>
.tool-detail {
  padding-top: 4px;
  max-width: 980px;
}

.crumb {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 20px;
  font-size: 13px;
  color: var(--muted);
}

.crumb a {
  color: var(--muted);
  text-decoration: none;
}

.crumb a:hover {
  color: var(--brand);
}

.crumb span[aria-current] {
  color: var(--ink-2);
  font-weight: 600;
}

.tool-head {
  display: flex;
  gap: 18px;
  align-items: flex-start;
}

.tool-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
  flex-shrink: 0;
}

.tool-head h1 {
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.meta-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.summary {
  margin-top: 20px;
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--ink-2);
}

.usage-card {
  margin-top: 24px;
  padding: 22px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.usage-card h3 {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 14px;
}

.usage-card dl {
  display: grid;
  gap: 14px;
}

.usage-card dt {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 650;
  color: var(--muted);
}

.usage-card dd {
  margin: 5px 0 0 22px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink-2);
}

.source-line {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 18px;
  font-size: 13.5px;
  color: var(--muted);
}

.source-line a {
  color: var(--brand);
  text-decoration: none;
}

.source-line a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.suggest-card {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 26px;
  padding: 20px 22px;
  border-radius: var(--radius-lg);
  background: var(--brand-softer);
  border: 1px solid var(--brand-soft);
}

.suggest-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--brand-grad);
  color: #fff;
  box-shadow: var(--shadow-brand);
  flex-shrink: 0;
}

.suggest-text {
  flex: 1;
  min-width: 0;
}

.suggest-text h3 {
  font-size: 15px;
  font-weight: 700;
}

.suggest-text p {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.6;
}

.no-suggest {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 22px;
  font-size: 13px;
  color: var(--muted);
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

@media (max-width: 640px) {
  .suggest-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>