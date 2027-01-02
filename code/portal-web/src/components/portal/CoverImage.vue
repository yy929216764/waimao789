<script setup lang="ts">
/**
 * 封面图（RO-C01 §9.2/§9.3/§9.6）：cover 为 https 图片 URL 时渲染 <img>；
 * 为空、旧图标标识或加载失败时回退调用方提供的图标/占位（不报错、不破版）。
 */
import { computed, ref, watch } from 'vue'

import BaseIcon from '@/components/base/BaseIcon.vue'
import { isImageUrl } from '@/utils/media'

const props = withDefaults(
  defineProps<{
    src: string | null | undefined
    alt?: string
    fallbackIcon?: string
    fallbackSize?: number
    round?: boolean
  }>(),
  { alt: '', fallbackIcon: 'play', fallbackSize: 26, round: false },
)

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })

const usable = computed(() => isImageUrl(props.src) && !failed.value)
</script>

<template>
  <img
    v-if="usable"
    class="cover-img"
    :class="{ 'cover-img--round': round }"
    :src="props.src ?? ''"
    :alt="alt"
    loading="lazy"
    decoding="async"
    @error="failed = true"
  >
  <span v-else class="cover-fallback" aria-hidden="true"><BaseIcon :name="fallbackIcon" :size="fallbackSize" /></span>
</template>

<style scoped>
.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.cover-img--round {
  border-radius: inherit;
}
</style>
