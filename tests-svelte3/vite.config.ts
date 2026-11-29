import path from "node:path";
import { fileURLToPath } from "node:url";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";
import { testConfig } from "../tests/utils.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "carbon-components-svelte": path.resolve(__dirname, "../src"),
    },
    conditions: ["browser"],
  },
  // @ts-expect-error
  plugins: [svelte({ preprocess: [vitePreprocess()] })],
  server: {
    fs: {
      allow: [".."],
    },
  },
  test: {
    ...testConfig,
    include: ["../tests/**/*.test.ts"],
    // `svelte/server` only exists in Svelte 5, and the hydration harness
    // builds with the root (Svelte 5) install.
    exclude: [
      "../tests/Snippets/**",
      "../tests/**/*.svelte5.test.ts",
      "../tests/**/*.ssr.test.ts",
      "../tests/**/*.hydrate.test.ts",
      "../tests/utils/ssr.test.ts",
      // Compiled SCSS does not depend on the Svelte version; the root harness
      // covers it.
      "../tests/css/**",
      // Plain TypeScript that never touches Svelte: repo tooling and the
      // `/syntax` tokenizer. The root harness covers them.
      "../tests/scripts/**",
      "../tests/syntax/**",
      // The slowest of the same kind elsewhere in tests/: pure logic, or a
      // scan of source text, which Svelte's version can't change.
      "../tests/QRCode/qr-encode.test.ts",
      "../tests/DatePicker/calendar.conformance.test.ts",
      "../tests/i18n/hard-coded-english.test.ts",
      "../tests/utils/linkify.test.ts",
      "../tests/utils/zoned-time.sweep.test.ts",
      "../tests/utils/zoned-time.temporal.test.ts",
    ],
    setupFiles: ["./setup-tests.ts"],
    // A cold CI runner can stall the first render of a large component, such
    // as MultiSelect, past the 5 s default while other workers transform.
    testTimeout: 15_000,
    // `@testing-library/*` resolve from the root `node_modules`, outside this
    // harness. On Node 22 the `vmThreads` loader can't load those externally
    // (`@testing-library/dom` ships ESM in a CommonJS package), so let Vite
    // transform them. Inline all of them so jest-dom extends the same `expect`.
    server: { deps: { inline: [/@testing-library\//] } },
  },
});
