/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 接口基础路径，默认 /prod-api（开发态由 Vite 代理转发到后端 6039） */
  readonly VITE_API_BASE_URL?: string
  /** 门户 sys_client 的 clientid（请求头 clientid 取值；本地 .env.local 填写） */
  readonly VITE_PORTAL_CLIENT_ID?: string
  /** mock 开关：'true' / 'false'；未配置时开发态默认 true、生产构建默认 false */
  readonly VITE_USE_MOCK?: string
  /** dev/preview 代理目标，默认 http://127.0.0.1:6039；联调可设 http://192.168.31.183:6039 */
  readonly VITE_PROXY_TARGET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}