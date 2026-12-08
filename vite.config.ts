import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { storagePlugin } from './scripts/storage-plugin'

export default defineConfig({
  plugins: [react(), storagePlugin()],
  server: { host: '127.0.0.1' },
})
