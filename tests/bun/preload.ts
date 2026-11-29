// The first preload of `bun run test` (bunfig.toml's `[test]`). Bun runs it
// again for each test file under `--isolate`, and svelte-bun compiles that
// file's components for its environment: for the client in jsdom, and for
// the server in a file marked `@vitest-environment node`.
import { svelte } from "svelte-bun";
import "./globals.ts";

// `test:async` (`SVELTE_ASYNC=1`) compiles every component with Svelte 5's
// `experimental.async`, and loads tests/setup-async.ts.
const asyncMode = !!process.env.SVELTE_ASYNC;

await Bun.plugin(
  svelte({
    // Under `--isolate` each test file loads its modules afresh, so without
    // a cache every file compiles again each component it imports. Keyed by
    // the source, compiler options and side, so a stale entry only misses.
    cache: true,
    // A `*.async.svelte5.test.svelte` fixture compiles with
    // `experimental.async`, which turns on Svelte 5's async runtime for the
    // whole test file, library components included.
    dynamicCompileOptions: ({ filename }) =>
      asyncMode || filename.endsWith(".async.svelte5.test.svelte")
        ? { experimental: { async: true } }
        : undefined,
  }),
);

if (asyncMode) await import("../setup-async.ts");
