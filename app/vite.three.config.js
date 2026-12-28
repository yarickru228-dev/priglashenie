// Отдельная сборка three.js для приглашений: ../assets/invite/lib/three.min.js (window.THREE).
import { defineConfig } from "vite"

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "../assets/invite/lib",
    emptyOutDir: false,
    lib: { entry: "invite/three-entry.js", name: "THREE", formats: ["iife"], fileName: () => "three.min.js" },
  },
})
