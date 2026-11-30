// @ts-check
import {
  RELATIVE_TIME_MAX_WAIT_MS,
  RELATIVE_TIME_REFRESH_GAP_MS,
} from "../constants/timing.js";

/**
 * One `setTimeout` for every live `RelativeTime` on the page, set for the
 * soonest moment any of their texts can change. Each consumer says when
 * that is for its own text; the timer calls back only the consumers whose
 * moment has come, asks each for its next one, and sets itself again for
 * the soonest of all. Subscribing can move the timer sooner; unsubscribing
 * leaves it, and a timer that finds nothing to do sets itself again.
 *
 * A fire reads `Date.now()` rather than trusting that it ran on time, since
 * a background tab or a sleeping computer delays timers. Refreshes stay at
 * least `RELATIVE_TIME_REFRESH_GAP_MS` apart, and no wait is longer than
 * `RELATIVE_TIME_MAX_WAIT_MS`.
 *
 * While `document.hidden` is true, the timer is cleared instead of firing in
 * the background. When the document becomes visible again, it fires at once,
 * so a text that went stale while hidden catches up right away. A single
 * `visibilitychange` listener is attached only while a consumer exists.
 *
 * @typedef {{
 *   nextChange: (now: number) => number,
 *   callback: () => void,
 *   at: number,
 * }} Consumer
 */

/** @type {Set<Consumer>} */
const consumers = new Set();

/** @type {ReturnType<typeof setTimeout> | undefined} */
let timeoutId;
let timeoutAt = Number.POSITIVE_INFINITY;
let lastFireAt = Number.NEGATIVE_INFINITY;
let visibilityListening = false;

function isHidden() {
  return typeof document !== "undefined" && document.hidden;
}

function clearTimer() {
  clearTimeout(timeoutId);
  timeoutId = undefined;
  timeoutAt = Number.POSITIVE_INFINITY;
}

/**
 * Set the timer for `at`, unless it already fires sooner.
 * @param {number} at - Epoch milliseconds.
 */
function schedule(at) {
  // Also skips an infinite or `NaN` time, as `timeoutAt` is at most infinite.
  if (!(at < timeoutAt) || isHidden()) return;
  const now = Date.now();
  // A last fire "after" now means the clock was set back: skip the gap.
  const target =
    lastFireAt <= now
      ? Math.max(at, lastFireAt + RELATIVE_TIME_REFRESH_GAP_MS)
      : at;
  const wait = Math.min(Math.max(target - now, 0), RELATIVE_TIME_MAX_WAIT_MS);
  if (now + wait >= timeoutAt) return;
  clearTimeout(timeoutId);
  timeoutAt = now + wait;
  timeoutId = setTimeout(fire, wait);
}

function fire() {
  clearTimer();
  const now = Date.now();
  lastFireAt = now;
  let soonest = Number.POSITIVE_INFINITY;
  for (const consumer of consumers) {
    if (consumer.at <= now) {
      consumer.callback();
      // The callback can unsubscribe it, as an instance that turns absolute does.
      if (!consumers.has(consumer)) continue;
      consumer.at = consumer.nextChange(now);
    }
    if (consumer.at < soonest) soonest = consumer.at;
  }
  schedule(soonest);
}

function handleVisibilityChange() {
  if (isHidden()) clearTimer();
  else fire();
}

function ensureVisibilityListener() {
  if (visibilityListening || typeof document === "undefined") return;
  visibilityListening = true;
  document.addEventListener("visibilitychange", handleVisibilityChange);
}

function releaseVisibilityListener() {
  if (!visibilityListening) return;
  visibilityListening = false;
  document.removeEventListener("visibilitychange", handleVisibilityChange);
}

/**
 * Call `callback` once the time `nextChange` returns has come, then ask
 * `nextChange` again. `nextChange` receives the current time and returns
 * the epoch milliseconds at which the consumer's text can next change.
 * SSR-unsafe: call only where `window` exists.
 *
 * @param {(now: number) => number} nextChange
 * @param {() => void} callback
 * @returns {() => void} Call to unsubscribe.
 */
export function subscribeRelativeTimeTick(nextChange, callback) {
  /** @type {Consumer} */
  const consumer = { nextChange, callback, at: nextChange(Date.now()) };
  consumers.add(consumer);
  ensureVisibilityListener();
  schedule(consumer.at);
  return () => {
    if (!consumers.delete(consumer) || consumers.size > 0) return;
    clearTimer();
    releaseVisibilityListener();
  };
}
