import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const stamp = Date.now().toString(36)
export default defineConfig({
  plugins: [react()],
  base: './',
  define: { __BUILD_STAMP__: JSON.stringify(stamp) },
})
