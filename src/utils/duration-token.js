// @ts-check

/**
 * The time in ms that the stylesheet uses for a motion step, which a theme
 * can change, for a wait on a CSS transition.
 * @param {Element | null | undefined} element - Reads the token of its theme.
 * @param {string} step - Such as `fast-02`
 * @param {number} fallback - Carbon's time, without a theme's.
 * @returns {number}
 */
export function durationToken(element, step, fallback) {
  const time = getComputedStyle(element ?? document.documentElement)
    .getPropertyValue(`--ccs-duration-${step}`)
    .trim();
  const value = Number.parseFloat(time);
  if (!Number.isFinite(value)) return fallback;
  return time.endsWith("ms") ? value : value * 1000;
}
