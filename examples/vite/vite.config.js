import { svelte } from "@sveltejs/vite-plugin-svelte";
import { optimizeCss, optimizeImports } from "carbon-preprocess-svelte";

/** @type {import('vite').UserConfig} */
export default {
  // Optional: `optimizeImports` lets `optimizeDeps` skip
  // `carbon-components-svelte`, for faster cold starts.
  optimizeDeps: {
    exclude: ["carbon-components-svelte"],
  },
  plugins: [
    svelte({
      preprocess: [optimizeImports()],
    }),
    optimizeCss(),
  ],
};
