import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Library code changes rarely, the app code on every release. Splitting them means a returning visitor
// re-downloads only the app chunks, and the big libraries stay in the browser cache.
// Leaflet is not listed on purpose: only the lazy-loaded map screens import it, so it stays in its own async chunk.
const vendorChunk = (id) => {
  if (!id.includes("node_modules")) return undefined;
  if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
  if (/node_modules\/(react-router|react-router-dom|@remix-run)\//.test(id)) return "router";
  if (/node_modules\/@clerk\//.test(id)) return "clerk";
  if (/node_modules\/lucide-react\//.test(id)) return "icons";
  return undefined;
};

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2020", // every browser still in use; avoids extra transpiling
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks: vendorChunk } },
  },
});
