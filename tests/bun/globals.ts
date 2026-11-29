// What Vitest's `testConfig` (tests/utils.ts) gives every test file that
// `bun test` doesn't: chai's global `assert`, the global `onTestFinished`,
// `clearMocks` and `silent`.
import { beforeEach, onTestFinished, vi } from "bun:test";
import { ok } from "node:assert";

// The tests call it only as `assert(value, message?)`, to narrow a type;
// `vitest/globals` declares it for `test:types`.
function assert(value: unknown, message?: string): asserts value {
  ok(value, message ?? `expected ${String(value)} to be truthy`);
}
// `bun:test` exports `onTestFinished` without making it a global, as it does
// `afterEach`.
Object.assign(globalThis, { assert, onTestFinished });

// `clearMocks: true`: forget every mock's calls before each test, keeping
// its implementation.
beforeEach(() => {
  vi.clearAllMocks();
});

// `silent` in CI: drop what the tests log. A test that spies on `console`
// still sees each call.
if (process.env.CI) {
  for (const method of ["debug", "error", "info", "log", "warn"] as const) {
    console[method] = () => {};
  }
}
