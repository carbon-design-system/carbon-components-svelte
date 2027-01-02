// @ts-check
import { formatShare } from "../utils/format-compact.js";
import { getShares } from "../utils/shares.js";
import { withoutPrior } from "./model.js";

/**
 * The share of each visible series at an x, in percent that add up to 100.
 * A value below zero has no share.
 *
 * @param {ReadonlyArray<Pick<import("./model.js").ChartGroup<any>, "key" | "xs" | "ys" | "hidden" | "ghost">>} groups
 * @param {number} x
 * @param {string} [locale]
 * @returns {Map<import("./model.js").ChartSeriesKey, string>}
 */
export function shareTexts(groups, x, locale) {
  const items = withoutPrior(groups)
    .filter((group) => !group.hidden)
    .map((group) => ({
      id: group.key,
      label: "",
      value: group.ys[group.xs.indexOf(x)],
    }))
    .filter((item) => item.value >= 0);
  return new Map(
    getShares(items).segments.map(({ item, share, rounded }) => [
      item.id,
      formatShare(share, rounded, locale),
    ]),
  );
}

/** @param {string} value @param {string} [share] */
export const withShare = (value, share) =>
  share === undefined ? value : `${value} (${share})`;
