import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import pkg from './package.json'; // Import your package.json

// https://vite.dev/config/
export default defineConfig({
  base: pkg.appBase,
  plugins: [react()],
  server: {
    proxy: {
      [`${pkg.appBase}-api`]: {
        target: "https://kirbilifesciences.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/api"),
      },
    },
  },
});
