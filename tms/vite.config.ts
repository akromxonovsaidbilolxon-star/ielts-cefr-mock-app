import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The app is served behind a preview proxy, so it must bind all interfaces
// and accept any Host header / origin.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5175,
    allowedHosts: true,
  },
})
