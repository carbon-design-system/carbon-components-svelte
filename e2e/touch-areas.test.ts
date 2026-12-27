import { expect, test } from "statius/test";
import { touchAreas } from "./helpers/touch-area";

/** The least each control answers in, inline and block, in px. */
const LEAST: [RegExp, number, number][] = [
  [/toggletip-button/, 36, 42],
  [/tooltip--a11y/, 36, 28],
  [/tooltip__trigger$/, 36, 36],
  [/overflow-menu--sm/, 30, 42],
  // A compact row is 24px high.
  [/checkbox-label/, 34, 23],
  [/radio-button__label/, 34, 28],
  [/list-box__selection/, 26, 38],
  [/number__control-btn/, 20, 42],
  [/tag__close-icon/, 24, 24],
];

test.describe("touch areas", () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 1400 } });

  test("a small control answers in the space around it, and covers no other", async ({
    page,
  }) => {
    await page.goto("/touch-areas.html");
    await expect(page.getByRole("combobox")).toBeVisible();
    const areas = await touchAreas(page);

    for (const [name, inline, block] of LEAST) {
      const matches = areas.filter(({ control }) => name.test(control));
      expect(matches.length, String(name)).toBeGreaterThan(0);
      expect(
        matches.filter(
          ({ answers }) => answers[0] < inline || answers[1] < block,
        ),
      ).toEqual([]);
    }
    expect(areas.filter(({ covered }) => covered > 0)).toEqual([]);

    // The checkboxes of a row of the default height.
    const inRow = await touchAreas(
      page,
      "tbody tr:not(.bx--data-table--compact *)",
    );
    expect(inRow.map(({ answers }) => answers[1] >= 42)).toEqual([true, true]);
  });
});
