import type { Locator, Page } from "@playwright/test";

/**
 * Waits for "nothing more will happen" without a fixed sleep.
 *
 * `trackTimers` wraps the page's `setTimeout` so it knows which timeouts are
 * pending. `settled` then resolves once none are, and no animation runs, so
 * a hover or close delay that was going to fire has fired, and its
 * transition has ended. With nothing pending, it resolves in a frame.
 *
 * Call `trackTimers` before the action whose timers count, and `untrackTimers`
 * after the test: the host page outlives it.
 */

// Longer timeouts are caches and the like, not a delay a test waits out.
const MAX_DELAY_MS = 5000;

/** Pending timeouts by id, with their delays. */
type Tracker = { pending: Map<number, number>; restore: () => void };

declare global {
  interface Window {
    __timers?: Tracker;
  }
}

export function trackTimers(page: Page) {
  return page.evaluate((max) => {
    if (window.__timers) return;
    const pending = new Map<number, number>();
    const set = window.setTimeout;
    const clear = window.clearTimeout;
    window.setTimeout = ((handler: TimerHandler, delay = 0, ...args) => {
      if (typeof handler !== "function" || !(delay > 0 && delay <= max))
        return set(handler, delay, ...args);
      const id = set(
        (...params: unknown[]) => {
          pending.delete(id);
          handler(...params);
        },
        delay,
        ...args,
      );
      pending.set(id, delay);
      return id;
    }) as typeof window.setTimeout;
    window.clearTimeout = ((id?: number) => {
      if (id !== undefined) pending.delete(id);
      clear(id);
    }) as typeof window.clearTimeout;
    window.__timers = {
      pending,
      restore: () => {
        window.setTimeout = set;
        window.clearTimeout = clear;
        window.__timers = undefined;
      },
    };
  }, MAX_DELAY_MS);
}

export function untrackTimers(page: Page) {
  return page.evaluate(() => window.__timers?.restore());
}

/** Resolves once no tracked timeout is pending and no animation runs. */
export function settled(page: Page) {
  return page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        // Without the tracker, nothing would look pending.
        if (!window.__timers) {
          reject(new Error("call trackTimers(page) first"));
          return;
        }
        // A timeout that keeps scheduling itself would never let go.
        const deadline = performance.now() + 10_000;
        const frame = () => requestAnimationFrame(check);
        const check = () => {
          const pending = window.__timers?.pending ?? new Map();
          if (pending.size > 0) {
            if (performance.now() < deadline) return frame();
            reject(
              new Error(
                `timeouts still pending after 10 s: ${[...pending.values()].join(", ")} ms`,
              ),
            );
            return;
          }
          // An endless one, such as a skeleton's shimmer, never settles.
          const running = document
            .getAnimations()
            .filter(
              (animation) =>
                animation.playState === "running" &&
                animation.effect?.getComputedTiming().endTime !== Infinity,
            );
          if (running.length > 0) {
            Promise.all(running.map((a) => a.finished.catch(() => {}))).then(
              frame,
            );
            return;
          }
          resolve();
        };
        frame();
      }),
  );
}

/**
 * Resolves after two frames, once every finite animation and transition has
 * finished, so an animation a class change was going to start has started.
 */
export function animationsFinished(page: Page) {
  return page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    await frame();
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((animation) => animation.finished.catch(() => {})),
    );
  });
}

/**
 * Resolves once `scroller` holds still: its scroll offset, its scroll height
 * and the box of everything in it are the same for two frames in a row. A
 * scroll event lands a frame after the scroll, and a virtual list renders,
 * measures and corrects over the frames after that.
 */
export function layoutSettled(scroller: Locator) {
  return scroller.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        const read = () =>
          [el.scrollTop, el.scrollHeight]
            .concat(
              Array.from(el.querySelectorAll("*"), (node) => {
                const box = node.getBoundingClientRect();
                return `${box.top},${box.height}`;
              }),
            )
            .join("|");
        let last = read();
        let still = 0;
        let frames = 0;
        const tick = () => {
          const now = read();
          still = now === last ? still + 1 : 0;
          last = now;
          frames += 1;
          if (still >= 2 || frames > 120) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}
