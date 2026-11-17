import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development, requests to /api are proxied to the Express server, so the browser
// sees a single origin (no CORS issues, cookies work). The target comes from
// VITE_DEV_API_PROXY in client/.env (default http://localhost:5000).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY || 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  }
})
