import path from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Сборка кладёт два файла с постоянными именами в ../assets/app/ (variants.js и variants.css).
// Сайт остаётся обычными файлами: GitHub Pages отдаёт их как есть, собирать на сервере нечего.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: {
    outDir: "../assets/app",
    emptyOutDir: true,
    cssCodeSplit: false,
    sourcemap: false,
    target: "es2020",
    rollupOptions: {
      input: "src/main.tsx",
      output: {
        entryFileNames: "variants.js",
        chunkFileNames: "variants-[name].js",
        assetFileNames: "variants[extname]",
      },
    },
  },
})
