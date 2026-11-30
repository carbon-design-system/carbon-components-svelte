/// <reference types="bun-types/test-globals" />

import userEvent from "@testing-library/user-event";
import { asyncMode } from "./async-mode";

/** One animation frame on the fake clock. */
export const FRAME = 16;

/**
 * Longer than any motion token (`slow02` is 700 ms), and as long as
 * `waitFor`'s default timeout.
 */
const SETTLE = 1_000;

/**
 * Run transitions on the fake clock instead of the wall clock.
 *
 * Svelte 5 plays a transition through `element.animate()`, which the mock in
 * `setup-globals.ts` finishes on `setTimeout`. Svelte 3 and 4 step an outro in
 * a `requestAnimationFrame` loop and compare against `performance.now()`.
 * Faking `setTimeout`, `performance` and `Date` together, and running rAF on
 * the faked `setTimeout`, puts all three on one clock, so `advance(ms)` plays
 * exactly `ms` of any transition and an outro can't hang on a clock mismatch.
 *
 * Call it at the top of a test file or `describe`. `waitFor` from Testing
 * Library does not move the fake clock: advance, then assert.
 */
export function useTransitionClock() {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "performance",
        "Date",
      ],
    });
    if (asyncMode) {
      // Async mode's `tick()` waits for a frame or a timer, whichever comes
      // first (tests/setup-async.ts). Both are on the fake clock here, so an
      // `await rerender()` would wait for an `advance()` that never comes.
      // Bun leaves `setImmediate` real, so frames run on it: `tick()` settles
      // on the next turn, and Svelte 5's transitions still play on the fake
      // clock through the `animate()` mock.
      vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
        setImmediate(() => callback(performance.now())),
      );
      vi.stubGlobal(
        "cancelAnimationFrame",
        (id: ReturnType<typeof setImmediate>) => clearImmediate(id),
      );
    } else {
      vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
        setTimeout(() => callback(performance.now()), FRAME),
      );
      vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    }
  });

  afterEach(async () => {
    // Play out whatever a test left running. Svelte 3 and 4 share one rAF
    // loop across components and only schedule a frame while it is empty, so
    // a transition dropped mid-play would stall every later one in the file.
    await playOut();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
}

/**
 * Move the fake clock `ms` forward, running every timer, frame and microtask
 * due on the way.
 */
export async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
}

/**
 * Play out every transition in flight, whatever its length. Use it where a
 * test only needs the exit to end, as it would `waitFor` the element to go.
 */
export async function playOut() {
  await advance(SETTLE);
}

/**
 * Make every media query match `reduce`, as `prefers-reduced-motion: reduce`
 * does. `useTransitionClock` unstubs it after each test.
 */
export function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: reduce,
    media,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** A `userEvent` whose delays run on the fake clock. */
export function setupUser() {
  return userEvent.setup({ advanceTimers: advance });
}
