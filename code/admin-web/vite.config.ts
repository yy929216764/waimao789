import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * 后端基线核对（code/ruoyi-ai/ruoyi-admin/src/main/resources/application.yml）：
 * - server.port: 6039
 * - server.servlet.context-path: /
 * - sa-token.token-name: Authorization；common-satoken.yml token-prefix: "Bearer"
 * - clientid 请求头：LoginHelper.CLIENT_KEY = "clientid"（SecurityConfig 校验）
 *
 * 开发环境由 /api 前缀反向代理到后端，并把 /api 前缀重写掉；
 * 端口 5174 固定，避开 portal-web 的 5173。
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://127.0.0.1:6039'

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    preview: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
    },
  }
})
