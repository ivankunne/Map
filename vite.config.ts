import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // The 3D floorplan chunk (three.js + R3F, ~280 kB gzip) is lazy-loaded on
    // the Floorplan route; the app shell stays small.
    chunkSizeWarningLimit: 1200,
  },
})
