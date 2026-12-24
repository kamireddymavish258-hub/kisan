import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  root: 'frontend',
  envDir: '..',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    // Increase chunk size warning limit for large dependencies
    chunkSizeWarningLimit: 1500,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      // Proxy to bypass CORS when connecting to government data.gov.in API
      '/api/datagov': {
        target: 'https://api.data.gov.in',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/datagov/, ''),
        secure: false
      }
    }
  },
  preview: {
    port: 4173,
    proxy: {
      '/api/datagov': {
        target: 'https://api.data.gov.in',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/datagov/, ''),
        secure: false
      }
    }
  }
})
