import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  publicDir: "public",
  build: {
    outDir: "dist",
  },
  define: {
    // Make env vars available at build time
    "import.meta.env.VITE_DECART_API_KEY": JSON.stringify(
      process.env.VITE_DECART_API_KEY
    ),
  },
});
