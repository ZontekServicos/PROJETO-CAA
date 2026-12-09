import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  // GitHub Pages serves the app under /<repo>/ (set by the deploy workflow).
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
    strictPort: true,
  },
  // `pnpm start` (Railway): Railway sets PORT and serves the app on its own
  // domain, which vite preview would otherwise reject as an unknown host.
  preview: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
    allowedHosts: true,
  },
});
