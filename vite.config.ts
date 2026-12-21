import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Single-file output so dist/index.html runs from file:// on the demo machine
// with no server and no install (SPEC section 11).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { cssCodeSplit: false, assetsInlineLimit: 100000000 },
})
