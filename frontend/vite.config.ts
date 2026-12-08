import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
  build: {
    rolldownOptions: {
      input: [
        path.resolve(import.meta.dirname, "index.html"),
        path.resolve(import.meta.dirname, "titanic.html"),
      ],
    },
  },
  server: {
    proxy: {
      "/api/": {
        target: "http://127.0.0.1:8080",
        changeOrigin: false,
      },
    },
  },
});
