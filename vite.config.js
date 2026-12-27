import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '')
  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    define: {
      // The auth URL is public. Neon writes it as NEON_AUTH_BASE_URL, so reuse that.
      // Only this one value is copied into the bundle.
      'import.meta.env.VITE_NEON_AUTH_URL': JSON.stringify(env.VITE_NEON_AUTH_URL || env.NEON_AUTH_BASE_URL || ''),
    },
    server: {
      proxy: { '/api': env.API_PROXY_TARGET || 'http://127.0.0.1:8021' },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
})
