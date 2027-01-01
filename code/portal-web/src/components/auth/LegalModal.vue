<script setup lang="ts">
import { ref, watch } from 'vue'

import { fetchLegal } from '@/api/public'
import type { LegalDoc } from '@/api/types'
import AppModal from '@/components/base/AppModal.vue'
import { useUiStore } from '@/stores/ui'
import { renderMarkdown } from '@/utils/markdown'

const ui = useUiStore()

const loading = ref(false)
const failed = ref(false)
const doc = ref<LegalDoc | null>(null)

async function load(): Promise<void> {
  loading.value = true
  failed.value = false
  try {
    doc.value = await fetchLegal(ui.legalModal.type)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => [ui.legalModal.open, ui.legalModal.type] as const,
  ([open]) => {
    if (open) void load()
  },
)
</script>

<template>
  <AppModal
    :open="ui.legalModal.open"
    :width="680"
    :ariaLabel="doc?.title ?? '协议与帮助'"
    @close="ui.closeLegal()"
  >
    <div v-if="loading" class="legal-loading" aria-label="加载中">
      <div class="skeleton" style="height: 26px; width: 40%"></div>
      <div class="skeleton" style="height: 14px; margin-top: 18px"></div>
      <div class="skeleton" style="height: 14px; margin-top: 10px; width: 92%"></div>
      <div class="skeleton" style="height: 14px; margin-top: 10px; width: 85%"></div>
      <div class="skeleton" style="height: 14px; margin-top: 10px; width: 70%"></div>
    </div>

    <div v-else-if="failed" class="legal-failed">
      <p>内容加载失败，请重试。</p>
      <button type="button" class="btn btn-ghost" @click="load">重试</button>
    </div>

    <article v-else-if="doc" class="legal-doc">
      <h2>{{ doc.title }}</h2>
      <p class="legal-updated">更新于 {{ doc.updatedAt }}</p>
      <!-- renderMarkdown 输出为白名单标签，原始 HTML 已转义（src/utils/markdown.ts） -->
      <div class="md-body" v-html="renderMarkdown(doc.content)"></div>
    </article>
  </AppModal>
</template>

<style scoped>
.legal-loading {
  padding: 8px 4px;
}

.legal-failed {
  padding: 32px 0;
  text-align: center;
  color: var(--muted);
  display: grid;
  gap: 14px;
  justify-items: center;
}

.legal-doc h2 {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 750;
  padding-right: 40px;
}

.legal-updated {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--muted-2);
}

.md-body {
  margin-top: 16px;
  font-size: 14px;
}
</style>