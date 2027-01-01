import { http } from './http'
import type { R, TableData } from './types'

export type Query = Record<string, string | number | null | undefined>

export async function getData<T>(path: string, query?: Query): Promise<T> {
  const res = await http.get<R<T>>(path, { query })
  return res.data as T
}

export async function postData<T = unknown>(path: string, body?: unknown, query?: Query): Promise<T> {
  const res = await http.post<R<T>>(path, body, { query })
  return res.data as T
}

export async function putData<T = unknown>(path: string, body?: unknown, query?: Query): Promise<T> {
  const res = await http.put<R<T>>(path, body, { query })
  return res.data as T
}

export async function delData(path: string): Promise<void> {
  await http.del(path)
}

export async function getTable<T>(path: string, query?: Query): Promise<TableData<T>> {
  return http.get<TableData<T>>(path, { query })
}
