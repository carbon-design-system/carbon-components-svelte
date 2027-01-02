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
  // Two beside each other, or each on a line of its own.
  [/code-editor__fix/, 40, 32],
  [/btn--sm.*btn--(ghost|danger$)/, 60, 40],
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
    // The field of a CodeEditor is wider than the box it scrolls in.
    expect(
      areas.filter(
        ({ control, covered }) =>
          covered > 0 && !control.includes("code-editor__field"),
      ),
    ).toEqual([]);

    // The checkboxes of a row of the default height.
    const inRow = await touchAreas(
      page,
      "tbody tr:not(.bx--data-table--compact *)",
    );
    expect(inRow.map(({ answers }) => answers[1] >= 42)).toEqual([true, true]);
  });

  test("the handles of a brush end with their chart", async ({ page }) => {
    await page.goto("/chart-brush.html");
    const handles = page.locator(
      ".bx--viz-brush__handle:not(.bx--viz-brush__handle--horizontal)",
    );
    await expect(handles).toHaveCount(4);
    const boxes = await handles.evaluateAll((all) =>
      all.map((handle) => {
        const { left, right, width } = handle.getBoundingClientRect();
        const chart = handle.closest(".bx--viz-chart")?.getBoundingClientRect();
        return {
          isInside:
            chart !== undefined &&
            left >= chart.left - 1 &&
            right <= chart.right + 1,
          width: Math.round(width),
        };
      }),
    );
    expect(boxes.filter(({ isInside }) => !isInside)).toEqual([]);
    expect(Math.min(...boxes.map(({ width }) => width))).toBe(20);
    expect(Math.max(...boxes.map(({ width }) => width))).toBe(44);
  });
});
