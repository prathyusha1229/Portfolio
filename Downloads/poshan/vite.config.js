import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// API runs on 5180, Vite dev server on 5181 and proxies /api to the backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5181,
    proxy: {
      '/api': 'http://localhost:5180',
    },
  },
  build: {
    outDir: 'dist',
  },
})
