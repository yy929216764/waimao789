/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 接口基础路径，默认 /prod-api（开发态由 Vite 代理转发到 http://127.0.0.1:6039） */
  readonly VITE_API_BASE_URL?: string
  /** 门户 sys_client 的 clientid（请求头 clientid 取值；本地 .env.local 填写） */
  readonly VITE_PORTAL_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
