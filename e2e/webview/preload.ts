/**
 * Points the e2e suite's Playwright imports at the WebView harness, so the
 * test files run unchanged under `bun test`.
 */
import { join } from "node:path";

const dir = import.meta.dir;
const HOST_HELPER = join(dir, "..", "helpers", "host");
const PLAYWRIGHT = /^@playwright\/test$/;
const AXE = /^@axe-core\/playwright$/;
const HOST = /(^|\/)host$/;

Bun.plugin({
  name: "webview-harness",
  setup(build) {
    build.onResolve({ filter: PLAYWRIGHT }, () => ({
      path: join(dir, "playwright.ts"),
    }));
    build.onResolve({ filter: AXE }, () => ({ path: join(dir, "axe.ts") }));
    // `./helpers/host` from a test file, `./host` from another helper.
    build.onResolve({ filter: HOST }, (args) =>
      join(args.importer, "..", args.path) === HOST_HELPER
        ? { path: join(dir, "host.ts") }
        : undefined,
    );
  },
});
