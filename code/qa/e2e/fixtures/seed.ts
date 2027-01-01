/** 种子锚点常量（C4=原型种子；具体 slug/id 待乔峰 WP-01 V1.0.3/V1.0.5 定稿后校准，TODO 标记项执行前核对） */
export const SEED = {
  counts: { agentsOnline: 24, agentsTotal: 26, navSites: 44, categories: 8, articles: 12, courses: 6, toolbox: 128 },
  /** 在线智能体样本（Markdown 输出 outputFormat="0"）——WP-01 定稿后替换为真实 slug */
  agentMdSlug: process.env.QA_SEED_AGENT_MD_SLUG ?? 'TODO-online-markdown-agent',
  /** 在线智能体样本（HTML 看板 outputFormat="1"） */
  agentHtmlSlug: process.env.QA_SEED_AGENT_HTML_SLUG ?? 'TODO-online-html-agent',
  /** 草稿智能体（B11） */
  agentDraftSlug: process.env.QA_SEED_AGENT_DRAFT_SLUG ?? 'TODO-draft-agent',
  /** 下架智能体（B11） */
  agentOffSlug: process.env.QA_SEED_AGENT_OFF_SLUG ?? 'TODO-offline-agent',
  /** 有每日免费额度（quota_type=0）的智能体（A07） */
  agentQuotaSlug: process.env.QA_SEED_AGENT_QUOTA_SLUG ?? 'TODO-quota-agent',
  /** points_per_call=0 免费工具（A06 free_tool） */
  agentFreeSlug: process.env.QA_SEED_AGENT_FREE_SLUG ?? 'TODO-free-tool-agent',
  /** 需积分智能体（A06/A07/A13） */
  agentPaidSlug: process.env.QA_SEED_AGENT_PAID_SLUG ?? 'TODO-paid-agent',
  toolboxItemCode: 'A01',
  searchKeywordMultiHit: '关税',
  searchNoHit: 'zzz必然无结果zzz',
  /** 停用/不存在分类码（E15/B10） */
  badCategoryCode: 'TODO-disabled-cat',
} as const;

/** requestNo：UUID v4（02 契约 §1.1） */
export function uuidv4(): string {
  return crypto.randomUUID();
}
