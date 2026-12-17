import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __SITE_UPDATED_AT__: JSON.stringify(new Date().toISOString()),
  },
  server: {
    proxy: {
      "/api/ai": "http://127.0.0.1:3095",
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        admin: "admin.html",
        certificates: "certificates.html",
        projects: "projects.html",
      },
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, "/");
          if (!normalized.includes("/node_modules/")) return;
          if (
            normalized.includes("/node_modules/react/") ||
            normalized.includes("/node_modules/react-dom/") ||
            normalized.includes("/node_modules/scheduler/")
          ) {
            return "vendor-react";
          }
          if (
            normalized.includes("/node_modules/three/") ||
            normalized.includes("/node_modules/three-stdlib/")
          ) {
            return "vendor-three";
          }
          if (normalized.includes("/node_modules/gsap/")) {
            return "vendor-gsap";
          }
          if (normalized.includes("/node_modules/@supabase/")) {
            return "vendor-supabase";
          }
        },
      },
    },
  },
});
