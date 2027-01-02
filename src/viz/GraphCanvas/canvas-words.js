// @ts-check
import { GRAPH_WORDS } from "../utils/graph.js";

/** The words for a screen reader, so an app can translate them. */
export const CANVAS_WORDS = {
  ...GRAPH_WORDS,
  open: "Expanded",
  /** @param {number} count @param {string} [locale] */
  folded: (count, locale) =>
    `Collapsed, ${count.toLocaleString(locale)} hidden`,
};
