import { configure, matchers } from "plautus";
import { expect } from "statius/test";

/**
 * `expect` with plautus's matchers: `toHold` runs the design rules in
 * contributing/component-guidelines.md (`aligned`, `pitch`, `fits`, `borders`,
 * `overflow`, `ring`) and the axe sweep (`axe`) by name.
 *
 *   await parity(page).toHold("overflow");
 *   await parity([label, input]).toHold("aligned", { edge: "inline-start" });
 *   await parity(page).toHold("axe", { include: "#app" });
 */
export const parity = expect.extend(matchers);

// What the rules skip and step past in this library's markup: screen
// reader text and closed tooltips, ids generated on each mount, and the
// tooltips and triggers that hold the full value of truncated text.
configure({
  hidden: [".bx--visually-hidden", ".bx--tooltip--hidden .bx--assistive-text"],
  unstableIds: /(^|-)(ccs|ctag|cua|structured-list)-/,
  tooltips: '[role="tooltip"], .bx--tooltip-portal__content',
  tooltipTriggers: ".bx--tooltip__trigger, .bx--text-truncate--focusable",
});
