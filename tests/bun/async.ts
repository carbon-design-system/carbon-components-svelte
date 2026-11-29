// `bun run test` preloads it for the tests that render a
// `*.async.svelte5.test.svelte` fixture, and for every jsdom test under
// `test:async`. svelte-bun takes one `compilerOptions` for every file, so
// Svelte 5's async runtime is on for the whole process, library components
// included, as it is for those files under Vitest.
import { svelte } from "svelte-bun";
import "./globals.ts";

await Bun.plugin(
  svelte({
    side: "client",
    compilerOptions: { experimental: { async: true } },
  }),
);
