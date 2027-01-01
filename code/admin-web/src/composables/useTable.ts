import { reactive, ref, type Ref } from 'vue'
import type { TableData } from '../api/types'
import type { Query } from '../api/helpers'

export interface UseTableOptions {
  immediate?: boolean
  pageSize?: number
  defaultQuery?: Query
}

/** 通用列表引擎：分页、加载、失败重试、清空筛选 */
export function useTable<T>(fetcher: (query: Query) => Promise<TableData<T>>, options: UseTableOptions = {}) {
  const { immediate = true, pageSize = 10, defaultQuery = {} } = options
  const initial: Query = { pageNum: 1, pageSize, ...defaultQuery }
  const query = reactive<Query>({ ...initial })
  const rows = ref([]) as Ref<T[]>
  const total = ref(0)
  const loading = ref(false)
  const loaded = ref(false)
  const loadError = ref('')

  async function load(): Promise<void> {
    loading.value = true
    loadError.value = ''
    try {
      const clean: Query = {}
      for (const [k, v] of Object.entries(query)) {
        if (v !== '' && v !== null && v !== undefined) clean[k] = v
      }
      const res = await fetcher(clean)
      rows.value = res.rows || []
      total.value = res.total || 0
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : '加载失败'
      rows.value = []
      total.value = 0
    } finally {
      loading.value = false
      loaded.value = true
    }
  }

  function search(): Promise<void> {
    query.pageNum = 1
    return load()
  }

  function reset(): Promise<void> {
    for (const key of Object.keys(query)) delete query[key]
    Object.assign(query, initial)
    return load()
  }

  function onPageChange(page: number): void {
    query.pageNum = page
    void load()
  }

  function onSizeChange(size: number): void {
    query.pageSize = size
    query.pageNum = 1
    void load()
  }

  if (immediate) void load()

  return { query, rows, total, loading, loaded, loadError, load, search, reset, onPageChange, onSizeChange }
}
