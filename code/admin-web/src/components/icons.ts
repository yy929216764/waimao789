/**
 * 本地内置 SVG 图标集（24×24 线性图标，stroke=currentColor）。
 * 约束：不引外链 CDN / 不复制原型 icons.js；生产等价本地图标集，路径自绘。
 */
export const ICON_PATHS = {
  dashboard: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 13 4-4"/><circle cx="12" cy="13" r="1.2"/>',
  tag: '<path d="M3.5 11.2V4.5a1 1 0 0 1 1-1h6.7a1 1 0 0 1 .7.3l8.3 8.3a1 1 0 0 1 0 1.4l-6.7 6.7a1 1 0 0 1-1.4 0L3.8 11.9a1 1 0 0 1-.3-.7Z"/><circle cx="8" cy="8" r="1.4"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  megaphone:
    '<path d="M4 10v4a1 1 0 0 0 1 1h2l9 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M19 9.5a3.5 3.5 0 0 1 0 5"/>',
  video: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5v-5Z"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  route:
    '<circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><path d="M8 18.5h5.5a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7H16"/>',
  zap: '<path d="M13 3 5 13.5h6L11 21l8-10.5h-6L13 3Z"/>',
  activity: '<path d="M3.5 12h4l2.5-6 4 12 2.5-6h4"/>',
  users:
    '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M16 5.6a3.2 3.2 0 0 1 0 5.8"/><path d="M17.5 14.6a5.5 5.5 0 0 1 3 4.9"/>',
  sliders:
    '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  history:
    '<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5"/><path d="M4 4.5v4h4"/><path d="M12 8v4.5l3 1.8"/>',
  depts:
    '<rect x="9.5" y="3.5" width="5" height="4" rx="1"/><rect x="3.5" y="16.5" width="5" height="4" rx="1"/><rect x="15.5" y="16.5" width="5" height="4" rx="1"/><path d="M12 7.5V12M6 16.5V14a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2.5"/>',
  shieldCheck: '<path d="M12 3.5 5 6.2v5.3c0 4.2 2.9 7.4 7 8.9 4.1-1.5 7-4.7 7-8.9V6.2L12 3.5Z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  shieldOff:
    '<path d="M12 3.5 5 6.2v5.3c0 4.2 2.9 7.4 7 8.9 4.1-1.5 7-4.7 7-8.9V6.2L12 3.5Z"/><path d="m9.5 9.5 5 5M14.5 9.5l-5 5"/>',
  layers:
    '<path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z"/><path d="m4 12.5 8 4.3 8-4.3"/><path d="m4 16.5 8 4.3 8-4.3"/>',
  store:
    '<path d="M4 9.5 5.5 4.5h13L20 9.5"/><path d="M4 9.5h16"/><path d="M5.5 11v8.5h13V11"/><path d="M10 19.5v-4.5h4v4.5"/>',
  doc: '<path d="M7 3.5h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z"/><path d="M14 3.5v4h4"/><path d="M9 12h6M9 15.5h6"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6M17.9 17.9l-1.6-1.6M7.7 7.7 6.1 6.1"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.2" r="1.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
  chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
  logout:
    '<path d="M10 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h4"/><path d="M14.5 8 18.5 12l-4 4"/><path d="M18.5 12H10"/>',
  externalLink:
    '<path d="M13.5 5H19v5.5"/><path d="M19 5 11 13"/><path d="M9 6.5H6.5A1.5 1.5 0 0 0 5 8v9.5A1.5 1.5 0 0 0 6.5 19H16a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
  cloud: '<path d="M7 18a4.4 4.4 0 0 1-.4-8.78 5.6 5.6 0 0 1 10.9-1.1A4.1 4.1 0 0 1 17.5 18Z"/><path d="M12 13v5"/><path d="m9.5 15.5 2.5 2.5 2.5-2.5"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
} as const

export type IconName = keyof typeof ICON_PATHS
