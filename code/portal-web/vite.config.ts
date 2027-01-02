import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

// 后端基线实测（code/ruoyi-ai/ruoyi-admin/src/main/resources/application.yml）：
//   server.port = 6039，server.servlet.context-path = /
// 开发代理：/prod-api/** -> <target>/**（去掉 /prod-api 前缀；与 docs/05 §11 部署口径一致）
// 目标可用 VITE_PROXY_TARGET 覆盖（联调后端跑在 http://192.168.31.183:6039），默认本机 127.0.0.1:6039。
// G4（docs/07 V3.156）：单智能体超时上限 600s，SSE 长调用经代理不得先断——
//   proxyTimeout/timeout ≥ 610s；FE 不设独立等待超时，以 SSE error / 调用记录终态为准。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://127.0.0.1:6039'
  const SSE_PROXY_TIMEOUT_MS = 610_000
  const portalProxy = {
    target: proxyTarget,
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/prod-api/, ''),
    timeout: SSE_PROXY_TIMEOUT_MS,
    proxyTimeout: SSE_PROXY_TIMEOUT_MS,
  }
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/prod-api': portalProxy,
      },
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy: {
        '/prod-api': portalProxy,
      },
    },
  }
})