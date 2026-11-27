import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: "es2020",
    // Babylon is a big engine; split it out so game code stays cacheable
    chunkSizeWarningLimit: 6000, // the engine itself is ~5 MB; it is split and cached
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes("node_modules/@babylonjs")) return "babylon";
          if (id.includes("node_modules")) return "vendor";
          return undefined;
        },
      },
    },
  },
});
