import { downloadFile } from './http'
import { delData, getData, getTable, postData, putData, type Query } from './helpers'
import type {
  AgentAdminDetail,
  AgentAdminRow,
  AgentFieldDef,
  AgentSaveForm,
  ArticleForm,
  ArticleRow,
  CategoryForm,
  CategoryRow,
  ChannelRow,
  CourseForm,
  CourseRow,
  CreditAccountRow,
  CreditLedgerRow,
  DashboardOverview,
  DemoResetResult,
  InvocationDetail,
  InvocationRow,
  LessonAdminRow,
  LessonSaveForm,
  NavForm,
  NavRow,
  OptionItem,
  PortalUserDetail,
  PortalUserRow,
  ReconcileResult,
  RuleDetail,
  TableData,
} from './types'

/* ---------- dashboard ---------- */
export const getDashboardOverview = (days = 7) => getData<DashboardOverview>('portal/admin/dashboard/overview', { days })

/* ---------- 分类 ---------- */
export const getCategoryList = (query: Query) => getTable<CategoryRow>('portal/admin/category/list', query)
export const getCategory = (id: number) => getData<CategoryRow>(`portal/admin/category/${id}`)
export const createCategory = (body: CategoryForm) => postData('portal/admin/category', body)
export const updateCategory = (body: CategoryForm) => putData('portal/admin/category', body)
export const changeCategoryStatus = (id: number, status: string) => putData('portal/admin/category/changeStatus', { id, status })
export const deleteCategory = (ids: Array<number | string>) => delData(`portal/admin/category/${ids.join(',')}`)

/** 分类下拉选项：契约无独立下拉接口，取 /list 全量 */
export async function getCategoryOptions(): Promise<CategoryRow[]> {
  const res = await getTable<CategoryRow>('portal/admin/category/list', { pageNum: 1, pageSize: 200 })
  return res.rows || []
}

/* ---------- 资源导航 ---------- */
export const getNavList = (query: Query) => getTable<NavRow>('portal/admin/nav/list', query)
export const getNav = (id: number) => getData<NavRow>(`portal/admin/nav/${id}`)
export const createNav = (body: NavForm) => postData('portal/admin/nav', body)
export const updateNav = (body: NavForm) => putData('portal/admin/nav', body)
export const changeNavStatus = (id: number, status: string) => putData('portal/admin/nav/changeStatus', { id, status })
export const deleteNav = (ids: Array<number | string>) => delData(`portal/admin/nav/${ids.join(',')}`)

/* ---------- 资讯 ---------- */
export const getChannelList = () => getData<ChannelRow[]>('portal/admin/news/channel/list')
export const changeChannelStatus = (id: number, status: string) => putData('portal/admin/news/channel/changeStatus', { id, status })
export const getArticleList = (query: Query) => getTable<ArticleRow>('portal/admin/news/article/list', query)
export const getArticle = (id: number) => getData<ArticleRow>(`portal/admin/news/article/${id}`)
export const createArticle = (body: ArticleForm) => postData('portal/admin/news/article', body)
export const updateArticle = (body: ArticleForm) => putData('portal/admin/news/article', body)
export const changeArticleStatus = (id: number, status: string) => putData('portal/admin/news/article/changeStatus', { id, status })
export const deleteArticle = (ids: Array<number | string>) => delData(`portal/admin/news/article/${ids.join(',')}`)

/* ---------- 课程 ---------- */
export const getCourseList = (query: Query) => getTable<CourseRow>('portal/admin/course/list', query)
export const getCourse = (id: number) => getData<CourseRow>(`portal/admin/course/${id}`)
export const createCourse = (body: CourseForm) => postData('portal/admin/course', body)
export const updateCourse = (body: CourseForm) => putData('portal/admin/course', body)
export const changeCourseStatus = (id: number, status: string) => putData('portal/admin/course/changeStatus', { id, status })
export const deleteCourse = (ids: Array<number | string>) => delData(`portal/admin/course/${ids.join(',')}`)

/* ---------- 课时管理（契约 v1.1 §13.4） ---------- */
export const getLessonList = (courseId: number | string) => getData<LessonAdminRow[]>(`portal/admin/course/${courseId}/lesson/list`)
export const getLesson = (courseId: number | string, id: string) => getData<LessonAdminRow>(`portal/admin/course/${courseId}/lesson/${id}`)
export const createLesson = (courseId: number | string, body: LessonSaveForm) => postData<LessonAdminRow>(`portal/admin/course/${courseId}/lesson`, body)
export const updateLesson = (courseId: number | string, body: LessonSaveForm) => putData<LessonAdminRow>(`portal/admin/course/${courseId}/lesson`, body)
export const sortLessons = (courseId: number | string, lessonIds: string[]) => putData(`portal/admin/course/${courseId}/lesson/sort`, { lessonIds })
export const deleteLessons = (courseId: number | string, ids: string[]) => delData(`portal/admin/course/${courseId}/lesson/${ids.join(',')}`)

/* ---------- AI 工具（智能体） ---------- */
export const getAgentList = (query: Query) => getTable<AgentAdminRow>('portal/admin/agent/list', query)
export const getAgent = (id: number) => getData<AgentAdminDetail>(`portal/admin/agent/${id}`)
export const createAgent = (body: AgentSaveForm) => postData<AgentAdminDetail>('portal/admin/agent', body)
export const updateAgent = (body: AgentSaveForm) => putData<AgentAdminDetail>('portal/admin/agent', body)
export const changeAgentPublishStatus = (id: number, publishStatus: string) => putData('portal/admin/agent/publishStatus', { id, publishStatus })
export const changeAgentHome = (id: number, homeFlag: boolean | string, homeSort?: number) =>
  putData('portal/admin/agent/home', { id, homeFlag, homeSort })
export const deleteAgent = (ids: Array<number | string>) => delData(`portal/admin/agent/${ids.join(',')}`)
export const getAgentFields = (id: number) => getData<AgentFieldDef[]>(`portal/admin/agent/${id}/fields`)
export const saveAgentFields = (id: number, fields: AgentFieldDef[]) => putData(`portal/admin/agent/${id}/fields`, fields)

/* ---------- 门户用户 ---------- */
export const getPortalUserList = (query: Query) => getTable<PortalUserRow>('portal/admin/user/portal/list', query)
export const getPortalUser = (userId: number) => getData<PortalUserDetail>(`portal/admin/user/portal/${userId}`)
export const changePortalUserStatus = (userId: number, status: string) => putData(`portal/admin/user/portal/${userId}/status`, { status })
export const exportPortalUsers = (query: Query) => downloadFile('portal/admin/user/portal/export', query, '门户用户.xlsx')

/* ---------- 积分 / 规则 ---------- */
export const getCreditAccountList = (query: Query) => getTable<CreditAccountRow>('portal/admin/credit/account/list', query)
export const adjustCredit = (body: { userId: number; points: number; reason: string }) =>
  postData<{ userId: number; points: number; recordId: number }>('portal/admin/credit/adjust', body)
export const getCreditRecordList = (query: Query) => getTable<CreditLedgerRow>('portal/admin/credit/record/list', query)
export const exportCreditRecords = (query: Query) => downloadFile('portal/admin/credit/record/export', query, '积分流水.xlsx')
export const getCreditReconcile = () => getData<ReconcileResult>('portal/admin/credit/reconcile')
export const exportCreditReconcile = () => downloadFile('portal/admin/credit/reconcile/export', {}, '积分对账.xlsx')

export const getRuleDetail = () => getData<RuleDetail>('portal/admin/rule/detail')
export const updateRuleDetail = (body: Omit<RuleDetail, 'updatedBy' | 'updatedTime'>) => putData<RuleDetail>('portal/admin/rule', body)

/* ---------- 调用记录 ---------- */
export const getInvocationList = (query: Query) => getTable<InvocationRow>('portal/admin/invocation/list', query)
export const getInvocation = (id: number) => getData<InvocationDetail>(`portal/admin/invocation/${id}`)
export const exportInvocations = (query: Query) => downloadFile('portal/admin/invocation/export', query, '调用记录.xlsx')
export const reconcileInvocationTimeout = () =>
  postData<{ scanned: number; failedCount: number; timeoutCount: number }>('portal/admin/invocation/reconcile/timeout', {})

/* ---------- 演示数据 ---------- */
export const resetDemoData = () => postData<DemoResetResult>('portal/admin/demo/reset', {})

/* ---------- 选项工具 ---------- */
export const getProviderOptions = () => getData<OptionItem[]>('system/model/providerOptions')
export const getMcpOptions = () => getData<Array<{ id: number; name: string; type?: string; status?: string }>>('mcp/tool/options')

export type { TableData }
