// What every unit test file gets besides `bun test`'s own globals: an
// `assert` global, the global `onTestFinished`, `clearMocks` and `silent`,
// as Vitest's options gave them. Every harness's bunfig.toml preloads it.

import { beforeEach, type expect, onTestFinished, vi } from "bun:test";
import { ok } from "node:assert";
import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

// The tests call it only as `assert(value, message?)`, to narrow a type.
function assert(value: unknown, message?: string): asserts value {
  ok(value, message ?? `expected ${String(value)} to be truthy`);
}
// `bun:test` exports `onTestFinished` without making it a global, as it does
// `afterEach`.
Object.assign(globalThis, { assert, onTestFinished });

declare global {
  var assert: (value: unknown, message?: string) => asserts value;
  var onTestFinished: typeof import("bun:test").onTestFinished;
}

declare module "bun:test" {
  // `bun:test` types the expected value as the received one's type; Vitest,
  // whose types the tests were written against, takes any value, as these
  // matchers do at runtime: `toBe(null)` on an `Element | null`, a
  // `readonly` tuple to `toEqual` a `string[]`. jest-dom's matchers return
  // `void`, as `bun:test`'s do, so the `toBeEmpty` both declare agree.
  // eslint-disable-next-line no-unused-vars -- every declaration of `Matchers` names its type parameter
  interface Matchers<T> extends TestingLibraryMatchers<
    ReturnType<typeof expect.stringContaining>,
    void
  > {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toContain(expected: unknown): void;
  }
}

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
