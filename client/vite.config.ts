import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // API_PROXY: another port, when 9000 is taken
      "/api": process.env.API_PROXY || "http://localhost:9000",
    },
  },
})
