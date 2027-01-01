/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_PROXY_TARGET?: string
  readonly VITE_PORTAL_URL?: string
  /** 后台 pc 客户端 clientId（基线 sys_client id=1 的 client_id，非密钥） */
  readonly VITE_ADMIN_CLIENT_ID?: string
  /** 是否启用内置 mock（'true' 时请求层走本地 mock，仅契约冻结结构） */
  readonly VITE_USE_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
