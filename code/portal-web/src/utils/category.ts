/**
 * 分类 / 形态 → 视觉映射（docs/ui/01 §2/§4，8 套 .cat-* 与 5 类形态色，不得引入第 9 套色）
 */

const CATEGORY_CLASS: Record<string, string> = {
  market: 'cat-blue',
  product: 'cat-violet',
  marketing: 'cat-rose',
  sales: 'cat-cyan',
  logistics: 'cat-amber',
  compliance: 'cat-emerald',
  store: 'cat-indigo',
  finance: 'cat-teal',
}

export function categoryColorClass(code: string): string {
  return CATEGORY_CLASS[code] ?? 'cat-blue'
}

const FORM_META: Record<string, { icon: string; colorVar: string }> = {
  ai_assistant: { icon: 'sparkles', colorVar: 'var(--type-ai)' },
  calculator: { icon: 'calculator', colorVar: 'var(--type-calc)' },
  template: { icon: 'doc', colorVar: 'var(--type-template)' },
  data_connector: { icon: 'activity', colorVar: 'var(--type-data)' },
  navigation: { icon: 'globe', colorVar: 'var(--type-nav)' },
}

export function formIcon(formCode: string): string {
  return FORM_META[formCode]?.icon ?? 'box'
}

export function formColorVar(formCode: string): string {
  return FORM_META[formCode]?.colorVar ?? 'var(--type-template)'
}

const CHANNEL_COLOR: Record<string, string> = {
  news: 'var(--channel-news)',
  policy: 'var(--channel-policy)',
  global: 'var(--channel-market)',
}

export function channelColorVar(code: string): string {
  return CHANNEL_COLOR[code] ?? 'var(--channel-news)'
}