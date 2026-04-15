import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    port: 5173,
    // Forward /api/* to the Unip Node server so file-based storage works
    // during Vite dev. Start the server first: npm run server
    proxy: {
      "/api": {
        target: "http://127.0.0.1:1420",
        changeOrigin: true,
      },
    },
  },

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
