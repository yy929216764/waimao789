<script setup lang="ts">
import { computed } from 'vue'

/** 本地内联 SVG 图标（约束：不引外链 CDN / 图标库；路径为静态常量） */
const PATHS: Record<string, string> = {
  compass: '<circle cx="12" cy="12" r="8.6"/><path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z" fill="currentColor" stroke="none"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  'arrow-right': '<path d="M4 12h15m-6-7 7 7-7 7"/>',
  'arrow-left': '<path d="M20 12H5m6-7-7 7 7 7"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5h5"/>',
  sparkles: '<path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5"/><path d="M12 7.8v.2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.6"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
  alert: '<path d="M12 3.5 21 19.5H3z"/><path d="M12 10v4"/><path d="M12 16.8v.2"/>',
  'shield-check': '<path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 11.8 2.2 2.2 3.8-4"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5"/>',
  users: '<circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 19.5c1-3 3.4-4.5 6.2-4.5s5.2 1.5 6.2 4.5"/><path d="M15.5 5.6a3.4 3.4 0 0 1 0 6"/><path d="M17.8 15.4c1.7.7 2.9 2 3.4 4.1"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M3 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M18 9.5c1.8.4 3 1.3 3 2.5v5c0 1.2-1.2 2.1-3 2.5"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.5V12l3 2"/>',
  'chevron-down': '<path d="m6 9.5 6 6 6-6"/>',
  'chevron-right': '<path d="m9.5 6 6 6-6 6"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2"/><path d="M12 3.4c2.4 2.3 3.6 5.2 3.6 8.6s-1.2 6.3-3.6 8.6c-2.4-2.3-3.6-5.2-3.6-8.6s1.2-6.3 3.6-8.6z"/>',
  box: '<path d="M12 3.5 20 7.8v8.4L12 20.5 4 16.2V7.8z"/><path d="M4 7.8l8 4.3 8-4.3"/><path d="M12 12.1v8.4"/>',
  megaphone: '<path d="M3.5 10.5v3a1.5 1.5 0 0 0 1.5 1.5h2l7.5 4.5v-15L7 9H5a1.5 1.5 0 0 0-1.5 1.5z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5"/><path d="M7.5 15.5 8.5 20"/>',
  truck: '<path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3v3.5h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  store: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.6 2.6 0 0 0 5.3 0 2.6 2.6 0 0 0 5.4 0 2.6 2.6 0 0 0 5.3 0"/><path d="M5 12v8h14v-8"/><path d="M9.5 20v-5h5v5"/>',
  calculator: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 7h7"/><path d="M8.5 11.5h.2m3.3 0h.2m3.3 0h.2M8.5 15h.2m3.3 0h.2m3.3 0h.2M8.5 18h.2m3.3 0h.2m3.3 0h.2"/>',
  radar: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/><path d="M12 12l5.5-5.5"/><path d="M12 12v.2"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16v-5m4 5V8m4 8v-3"/>',
  doc: '<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5v4h4"/><path d="M8.5 12h7m-7 3.5h7"/>',
  'file-text': '<path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5v4h4"/><path d="M8.5 12h7m-7 3.5h7"/>',
  pen: '<path d="m14.5 5.5 4 4L8 20H4v-4z"/><path d="m12.5 7.5 4 4"/>',
  languages: '<path d="M4 5.5h8"/><path d="M8 3.5v2"/><path d="M10.5 5.5c-.8 3.4-3 6.2-6 7.8"/><path d="M5.5 9c1 2 2.8 3.6 5 4.3"/><path d="m13 20 4-9 4 9"/><path d="M14.3 17h5.4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17"/><path d="M8 3v4m8-4v4"/>',
  ship: '<path d="M4 15.5 12 18l8-2.5-1.5-5H5.5z"/><path d="M6.5 10.5V6h11v4.5"/><path d="M12 6V3.5"/><path d="M3 20c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/>',
  route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  receipt: '<path d="M6 3.5h12V21l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6m-6 3.5h6m-6 3.5h4"/>',
  award: '<circle cx="12" cy="9" r="5.2"/><path d="m8.8 13.2-1.3 7 4.5-2.4 4.5 2.4-1.3-7"/>',
  message: '<path d="M4 5.5h16v11H9l-5 4z"/>',
  activity: '<path d="M3 12h4l2.5-7 5 14 2.5-7h4"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M16.5 14.5h.2"/>',
  tag: '<path d="m3.5 12.5 8-8H20v8.5l-8 8z"/><path d="M16 8v.2"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h14"/><path d="M9 7h7"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4.5h-4.5"/>',
  eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  home: '<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  filter: '<path d="M4 5.5h16l-6 7v6l-4-2v-4z"/>',
  logout: '<path d="M14 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h8"/><path d="M10 12h10.5m-4-4 4 4-4 4"/>',
  newspaper: '<path d="M4 5.5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 8.5h3v10a2 2 0 0 1-2 2"/><path d="M7 9h7m-7 3.5h7m-7 3.5h5"/>',
  'graduation-cap': '<path d="m12 4.5 10 4.5-10 4.5L2 9z"/><path d="M6 11v5c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-5"/><path d="M22 9v5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  'x-circle': '<circle cx="12" cy="12" r="8.6"/><path d="m9 9 6 6m0-6-6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
}

const props = withDefaults(defineProps<{ name: string; size?: number | string }>(), { size: 18 })

const inner = computed(() => PATHS[props.name] ?? PATHS.sparkles)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    v-html="inner"
  />
</template>