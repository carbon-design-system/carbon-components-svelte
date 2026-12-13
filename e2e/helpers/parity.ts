import { parityMatchers, setRuleDefaults } from "plautus";
import { expect } from "statius/test";

/**
 * `expect` with plautus's matchers: the design rules in
 * COMPONENT_GUIDELINES.md (`toBeAligned`, `toKeepPitch`, `toFitText`,
 * `toHaveNoNestedBorders`, `toHaveNoPageOverflow`, `toHaveSingleRing`)
 * and the axe sweep (`toHaveNoAxeViolations`).
 *
 *   await parity(page).toHaveNoPageOverflow();
 *   await parity([label, input]).toBeAligned({ edge: "inline-start" });
 *   await parity(page).toHaveNoAxeViolations({ include: "#app" });
 */
export const parity = expect.extend(parityMatchers);

// What the rules skip and step past in this library's markup: screen
// reader text and closed tooltips, ids generated on each mount, and the
// tooltips and triggers that hold the full value of truncated text.
setRuleDefaults({
  hidden: [".bx--visually-hidden", ".bx--tooltip--hidden .bx--assistive-text"],
  unstableIds: /(^|-)(ccs|ctag|cua|structured-list)-/,
  tooltips: '[role="tooltip"], .bx--tooltip-portal__content',
  tooltipTriggers: ".bx--tooltip__trigger, .bx--text-truncate--focusable",
});
