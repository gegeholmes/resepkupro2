import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext' // Menggunakan fitur JS modern untuk menghindari polyfill yang butuh eval
  }
})