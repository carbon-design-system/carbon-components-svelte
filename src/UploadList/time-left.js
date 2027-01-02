// @ts-check

/** Speed is measured over this long, so that one slow second doesn't show. */
const WINDOW_MS = 15_000;
/** Less than this says little about the speed. */
const MIN_MS = 2000;

/**
 * Estimate how long an upload still takes from how much of it is sent.
 * @type {typeof import("./time-left.js").createTimeLeft}
 */
export function createTimeLeft(now = Date.now) {
  /** @type {Array<{ time: number; sent: number }>} */
  let samples = [];

  return {
    update(sent, total) {
      const time = now();
      const last = samples[samples.length - 1];
      // A file that starts over, or is taken out.
      if (last && sent < last.sent) samples = [];
      samples.push({ time, sent });
      const start = samples.findIndex(
        (sample) => time - sample.time <= WINDOW_MS,
      );
      samples = samples.slice(start);
      const elapsed = time - samples[0].time;
      const gained = sent - samples[0].sent;
      if (elapsed < MIN_MS || gained <= 0) return undefined;
      return ((total - sent) / gained) * (elapsed / 1000);
    },
    reset() {
      samples = [];
    },
  };
}

/**
 * @param {number} count
 * @param {string} unit
 * @param {string | undefined} locale
 */
function about(count, unit, locale) {
  return `about ${count.toLocaleString(locale)} ${unit}${count === 1 ? "" : "s"} left`;
}

/**
 * The time in words, rounded: it is an estimate.
 * @param {number} seconds
 * @param {string} [locale]
 */
export function timeLeftText(seconds, locale) {
  if (seconds < 10) return "a few seconds left";
  if (seconds < 55)
    return about(Math.ceil(seconds / 10) * 10, "second", locale);
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return about(Math.max(1, minutes), "minute", locale);
  return about(Math.round(minutes / 60), "hour", locale);
}
