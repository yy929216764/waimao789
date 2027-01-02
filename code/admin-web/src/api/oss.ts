import { delData, getData, getTable, postData, putData, type Query } from './helpers'
import type { SysOssConfigRow, TableData } from './types'

/**
 * 基线 OSS 配置管理（契约 v1.1 §13.3，复用 ruoyi「OSS 配置」/resource/oss/config/**）。
 * 安全口径：密钥只进不出——出参 accessKey 为掩码、secretKey 不回显；
 * 保存时留空或保留掩码 = 服务端维持原值，前端不缓存、不打印凭据。
 */
export const getOssConfigList = (query: Query) => getTable<SysOssConfigRow>('resource/oss/config/list', query)
export const getOssConfig = (ossConfigId: number | string) => getData<SysOssConfigRow>(`resource/oss/config/${ossConfigId}`)
export const createOssConfig = (body: Partial<SysOssConfigRow>) => postData('resource/oss/config', body)
export const updateOssConfig = (body: Partial<SysOssConfigRow>) => putData('resource/oss/config', body)
export const deleteOssConfigs = (ids: Array<number | string>) => delData(`resource/oss/config/${ids.join(',')}`)

export type { TableData }
