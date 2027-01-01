import { delData, getData, getTable, postData, putData, type Query } from './helpers'
import type { McpToolForm, McpToolRow, ModelForm, ModelRow, ProviderForm, ProviderRow } from './types'

/* ---------- 模型供应商（基线 /system/provider，列表扩展 modelCount / agentCount） ---------- */
export const getProviderList = (query: Query) => getTable<ProviderRow>('system/provider/list', query)
export const getProvider = (id: number) => getData<ProviderRow>(`system/provider/${id}`)
export const createProvider = (body: ProviderForm) => postData('system/provider', body)
export const updateProvider = (body: ProviderForm) => putData('system/provider', body)
export const deleteProvider = (ids: Array<number | string>) => delData(`system/provider/${ids.join(',')}`)
/** 供应商状态开关：基线无独立 changeStatus 接口，取详情后 PUT 完整 Bo */
export async function changeProviderStatus(id: number, status: string): Promise<void> {
  const detail = await getProvider(id)
  const { id: _id, modelCount: _mc, agentCount: _ac, ...bo } = detail
  await updateProvider({ ...bo, id, status })
}

/* ---------- 模型管理（基线 /system/model，列表扩展 status / maxOutput / agentCount） ---------- */
export const getModelList = (query: Query) => getTable<ModelRow>('system/model/list', query)
export const getModel = (id: number) => getData<ModelRow>(`system/model/${id}`)
export const createModel = (body: ModelForm) => postData('system/model', body)
export const updateModel = (body: ModelForm) => putData('system/model', body)
/** 模型状态开关：基线无独立 changeStatus 接口，取详情后 PUT 完整 Bo（契约 03 v1.1：apiKey 不回显，剔除只读位避免误覆盖密钥） */
export async function changeModelStatus(id: number, status: string): Promise<void> {
  const detail = await getModel(id)
  const { id: _id, agentCount: _ac, apiKeyConfigured: _ack, createTime: _ct, ...bo } = detail
  await updateModel({ ...bo, id, status })
}
export const deleteModel = (ids: Array<number | string>) => delData(`system/model/${ids.join(',')}`)
export const getModelOptions = (query: Query) =>
  getData<Array<{ id: number; modelName: string; providerCode?: string; category?: string; modelDescribe?: string }>>(
    'system/model/modelList',
    query,
  )
export const batchKeyByProvider = (body: { providerCode: string; apiKey: string }) =>
  putData('system/model/batchKeyByProvider', body)

/* ---------- MCP 工具（基线 /mcp/tool） ---------- */
export const getMcpToolList = (query: Query) => getTable<McpToolRow>('mcp/tool/list', query)
export const getMcpTool = (id: number) => getData<McpToolRow>(`mcp/tool/${id}`)
export const createMcpTool = (body: McpToolForm) => postData('mcp/tool', body)
export const updateMcpTool = (body: McpToolForm) => putData('mcp/tool', body)
export const deleteMcpTool = (ids: Array<number | string>) => delData(`mcp/tool/${ids.join(',')}`)
export const changeMcpToolStatus = (id: number, status: string) => putData(`mcp/tool/${id}/status`, undefined, { status })
export const testMcpTool = (id: number) => postData<{ success?: boolean; message?: string }>(`mcp/tool/${id}/test`, {})
/** 契约中 MCP 工具「被引用禁止删除 / 停用影响提示」由后端 R.msg 守卫；前端额外在 agent 列表交叉查询引用数 */
export async function getMcpToolReferences(toolId: number): Promise<number> {
  try {
    const res = await getTable<{ mcpToolIds?: number[] }>('portal/admin/agent/list', { pageNum: 1, pageSize: 500 })
    return (res.rows || []).filter((a) => Array.isArray(a.mcpToolIds) && a.mcpToolIds.includes(toolId)).length
  } catch {
    return 0
  }
}
