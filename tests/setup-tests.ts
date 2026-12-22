/// <reference types="bun-types/test-globals" />
import { asyncMode } from "./utils/async-mode";

// Files marked `// @vitest-environment node` have no DOM to stub or match on,
// and jest-dom is most of their setup time. tests/utils/ssr.ts loads it for
// the ones that parse server HTML.
if (typeof document !== "undefined") {
  await import("./utils/setup-jest-dom");
  await import("./utils/setup-globals");
}

// `test:async`.
if (asyncMode) await import("./setup-async.ts");
