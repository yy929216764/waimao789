import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

// 后端基线实测（code/ruoyi-ai/ruoyi-admin/src/main/resources/application.yml）：
//   server.port = 6039，server.servlet.context-path = /
// 开发代理：/prod-api/** -> <target>/**（去掉 /prod-api 前缀；与 docs/05 §11 部署口径一致）
// 目标可用 VITE_PROXY_TARGET 覆盖（联调后端跑在 http://192.168.31.183:6039），默认本机 127.0.0.1:6039。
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
      port: 5173,
      strictPort: true,
      proxy: {
        '/prod-api': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/prod-api/, ''),
        },
      },
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy: {
        '/prod-api': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/prod-api/, ''),
        },
      },
    },
  }
})