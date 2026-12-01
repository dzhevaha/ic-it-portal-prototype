import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works on GitHub Pages (any sub-path) and locally.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5175 },
})
