/**
 * Vite configuration for the React website (dev server on port 5173 and production build).
 */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Development server:
// - `host: true` also listens on the local network, so the app can be opened on a phone
//   connected to the same Wi-Fi (Vite prints the "Network:" address on startup).
// - Requests to /api are proxied to the Express server (VITE_DEV_API_PROXY, default
//   http://localhost:5000), so the browser sees a single origin and cookies just work.
//   The Origin header is removed on proxied requests: the API's CORS whitelist only knows
//   http://localhost:5173, and a phone would otherwise send http://<laptop-ip>:5173.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    // maplibre-gl (~1.1 MB) is its own chunk, loaded only when the Vet Locator map opens
    build: { chunkSizeWarningLimit: 1200 },
    // maplibre-gl ships as a ready-made ES module and loads its worker from next to itself;
    // pre-bundling it in dev moves the file and breaks that (and can create two copies).
    optimizeDeps: { exclude: ['maplibre-gl'] },
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY || 'http://localhost:5000',
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
          },
        },
      },
    },
  }
})
