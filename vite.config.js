import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    host: true, // atau '0.0.0.0' agar bisa diakses lewat IP lokal dari HP
    port: 5173,
  },
})