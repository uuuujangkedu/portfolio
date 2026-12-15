import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __SITE_UPDATED_AT__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        admin: "admin.html",
        certificates: "certificates.html",
        projects: "projects.html",
      },
    },
  },
});
