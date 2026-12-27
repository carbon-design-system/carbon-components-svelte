import { settle, watch } from "plautus";
import type { Locator, Page } from "statius/test";

/**
 * Waits for "nothing more will happen" without a fixed sleep, through
 * plautus, with this suite's limits.
 *
 * Call `trackTimers` before the action whose delays count. `settled` then
 * resolves once no tracked timeout is pending and no finite animation
 * runs, so a hover or close delay that was going to fire has fired, and
 * its transition has ended.
 */

/**
 * Tracks timeouts up to 5 s: a toast's dismiss delay counts too. Only
 * the tracker is wanted, so the recording stops at once; the tracker
 * stays in the page for `settled`.
 */
export const trackTimers = async (page: Page) => {
  const run = await watch(page, { maxDelayMs: 5000 });
  run.stop();
};

/** Resolves once the tracked timeouts and their animations are done. */
export const settled = (page: Page) =>
  settle(page, { timers: true, timeoutMs: 10_000 });

/** Resolves once every finite animation and transition has finished. */
export const animationsFinished = (page: Page) => settle(page);

/**
 * Resolves once `scroller` holds still for two frames: a scroll event
 * lands a frame after the scroll, and a virtual list measures and
 * corrects over the frames after that.
 */
export const layoutSettled = (scroller: Locator) =>
  settle(scroller, { timeoutMs: 2000 });

/** Two frames: layout work queued for the next frame has run. */
export const nextFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );

/**
 * Resolves once dismiss.js has armed its outside-click listeners. It
 * arms them on a timer after the click that opened the menu, and Chrome
 * runs queued input before timers, so a click sent the moment the menu
 * shows can land first and be ignored.
 */
export const dismissArmed = (page: Page) =>
  page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve)));
