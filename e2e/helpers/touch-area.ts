import type { Page } from "statius/test";

export type TouchArea = {
  /** The control's class names, or its tag. */
  control: string;
  /** The size it draws at, and the size that answers to a press. */
  box: [number, number];
  answers: [number, number];
  /** How many of 25 points inside its box another element answers for. */
  covered: number;
};

/**
 * Goes outward from the middle of each control, a pixel at a time, until
 * something else answers.
 */
export const touchAreas = (page: Page, scope = "#app") =>
  page.evaluate((scope) => {
    const CONTROL =
      'button, a[href], input, select, textarea, summary, [role="button"], [role="option"], [role="menuitem"], [role="tab"], [role="slider"]';
    const controlAt = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y);
      if (!hit) return null;
      const control = hit.closest(CONTROL);
      if (control) return control;
      return hit.closest("label")?.control ?? null;
    };
    const drawn = (control: Element) => {
      if (
        control instanceof HTMLInputElement &&
        (control.type === "checkbox" || control.type === "radio")
      ) {
        return control.labels?.[0] ?? control;
      }
      return control;
    };
    const areas = [];
    for (const control of Array.from(
      document.querySelectorAll(`${scope} :is(${CONTROL})`),
    ).slice(0, 300)) {
      const shape = drawn(control);
      shape.scrollIntoView({ block: "center", inline: "nearest" });
      const { left, top, width, height } = shape.getBoundingClientRect();
      if (width < 2 || height < 2) continue;
      const middle = [left + width / 2, top + height / 2] as const;
      if (controlAt(...middle) !== control) continue;
      const reach = (dx: number, dy: number) => {
        let steps = 0;
        while (
          steps < 30 &&
          controlAt(
            middle[0] + dx * (steps + 1),
            middle[1] + dy * (steps + 1),
          ) === control
        ) {
          steps++;
        }
        return steps;
      };
      let covered = 0;
      for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        for (const y of [0.1, 0.3, 0.5, 0.7, 0.9]) {
          if (controlAt(left + width * x, top + height * y) !== control) {
            covered++;
          }
        }
      }
      areas.push({
        control: shape.className || shape.tagName.toLowerCase(),
        box: [Math.round(width), Math.round(height)],
        answers: [reach(-1, 0) + reach(1, 0), reach(0, -1) + reach(0, 1)],
        covered,
      });
    }
    return areas as TouchArea[];
  }, scope);
