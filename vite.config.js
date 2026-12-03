import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Libraries that change only when their version changes go into their own chunk, so returning
// visitors keep it cached across releases instead of downloading it again with the app code.
const VENDOR = /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run|@tanstack)[\\/]/;

export default defineConfig({
  plugins: [react()],
  server: { port: 3001 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (VENDOR.test(id)) return "vendor";
          return undefined;
        },
      },
    },
  },
});
