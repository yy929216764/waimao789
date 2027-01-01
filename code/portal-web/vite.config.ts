import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// 后端基线实测（code/ruoyi-ai/ruoyi-admin/src/main/resources/application.yml）：
//   server.port = 6039，server.servlet.context-path = /
// 开发代理：/prod-api/** -> http://127.0.0.1:6039/**（去掉 /prod-api 前缀；与 docs/05 §11 部署口径一致）
export default defineConfig({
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
        target: 'http://127.0.0.1:6039',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/prod-api/, ''),
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
})
