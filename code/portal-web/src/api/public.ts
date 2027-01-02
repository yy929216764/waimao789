/**
 * 公开只读接口 /portal/public/**（契约 §3，匿名可访问；可选携带门户令牌）
 */
import { http } from './http'
import type { PageQuery } from './http'
import type {
  AgentCard,
  AgentDetail,
  ArticleCard,
  ArticleDetail,
  CourseCard,
  CourseDetail,
  HomeVo,
  LegalDoc,
  LegalType,
  MediaPolicyVo,
  NavCategory,
  NavSitesResult,
  NewsChannel,
  SearchResult,
  ToolboxCard,
  ToolboxDetail,
  ToolboxFacets,
} from './types'

export function fetchHome(): Promise<HomeVo> {
  return http.get<HomeVo>('/portal/public/home')
}

export function fetchNavCategories(): Promise<NavCategory[]> {
  return http.get<NavCategory[]>('/portal/public/nav/categories')
}

export function fetchNavSites(params: { categoryId?: string; categoryCode?: string; q?: string } = {}): Promise<NavSitesResult> {
  return http.get<NavSitesResult>('/portal/public/nav/sites', { query: { ...params } })
}

/** 站点访问计数：失败不阻断外链跳转（契约 §3.4） */
export function reportSiteVisit(id: string): void {
  void http.post(`/portal/public/nav/sites/${id}/visit`).catch(() => undefined)
}

export function fetchNewsChannels(): Promise<NewsChannel[]> {
  return http.get<NewsChannel[]>('/portal/public/news/channels')
}

export function fetchArticles(params: { channelCode?: string; channelId?: string; q?: string } & PageQuery = {}): Promise<{ rows: ArticleCard[]; total: number }> {
  return http.getTable<ArticleCard>('/portal/public/news/articles', { query: { ...params } })
}

export function fetchArticleDetail(id: string): Promise<ArticleDetail> {
  return http.get<ArticleDetail>(`/portal/public/news/articles/${id}`)
}

export function fetchCourses(params: { q?: string; level?: string } & PageQuery = {}): Promise<{ rows: CourseCard[]; total: number }> {
  return http.getTable<CourseCard>('/portal/public/courses', { query: { ...params } })
}

export function fetchCourseDetail(id: string): Promise<CourseDetail> {
  return http.get<CourseDetail>(`/portal/public/courses/${id}`)
}

/** v1.1 §9.4 媒体白名单与限额（匿名可访问；失败由 utils/media 回退内置默认值） */
export function fetchMediaPolicy(): Promise<MediaPolicyVo> {
  return http.get<MediaPolicyVo>('/portal/public/media/policy')
}

export function fetchToolboxFacets(): Promise<ToolboxFacets> {
  return http.get<ToolboxFacets>('/portal/public/toolbox/facets')
}

export function fetchToolbox(params: { stage?: string; form?: string; priority?: string; q?: string } & PageQuery = {}): Promise<{ rows: ToolboxCard[]; total: number }> {
  return http.getTable<ToolboxCard>('/portal/public/toolbox', { query: { ...params } })
}

export function fetchToolboxDetail(code: string): Promise<ToolboxDetail> {
  return http.get<ToolboxDetail>(`/portal/public/toolbox/${code}`)
}

export function fetchAgents(params: {
  categoryCode?: string
  cost?: 'free' | 'points'
  outputFormat?: '0' | '1'
  q?: string
  sort?: 'popular' | 'rating' | 'priceAsc'
} & PageQuery = {}): Promise<{ rows: AgentCard[]; total: number }> {
  return http.getTable<AgentCard>('/portal/public/agents', { query: { ...params } })
}

export function fetchAgentDetail(slug: string): Promise<AgentDetail> {
  return http.get<AgentDetail>(`/portal/public/agents/${slug}`)
}

export function fetchSearch(q: string, type: 'all' | 'sites' | 'agents' | 'toolbox' | 'articles' | 'courses' = 'all'): Promise<SearchResult> {
  return http.get<SearchResult>('/portal/public/search', { query: { q, type } })
}

export function fetchLegal(type: LegalType): Promise<LegalDoc> {
  return http.get<LegalDoc>(`/portal/public/legal/${type}`)
}