import type { Locator } from "statius/test";

/** `clip` of an inline tooltip's text: `auto` while it shows. */
export const inlineClip = (trigger: Locator) =>
  trigger.evaluate(
    (el) =>
      getComputedStyle(el.querySelector(".bx--assistive-text") as Element).clip,
  );
