import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz rows over an axis of values", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-ranges.html");
    await expect(page.getByTestId("forest")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [390, "ltr"],
    [390, "rtl"],
  ] as const) {
    test(`the texts of a row stay in the drawing and apart at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const faults = () =>
        page.evaluate(() =>
          [
            ...document.querySelectorAll(
              ".bx--viz-forest__row, .bx--viz-ridge",
            ),
          ].flatMap((row) => {
            const room = (
              row.closest("svg") as SVGSVGElement
            ).getBoundingClientRect();
            const boxes = [...row.querySelectorAll("text")].map((text) =>
              text.getBoundingClientRect(),
            );
            const isWrong = boxes.some(
              (box, i) =>
                box.left < room.left - 1 ||
                box.right > room.right + 1 ||
                boxes.slice(i + 1).some((next) => next.left < box.right),
            );
            return isWrong ? [row.textContent?.trim()] : [];
          }),
        );
      await expect.poll(faults).toEqual([]);
    });
  }

  test("the part of a ridge over the row above belongs to its own row", async ({
    page,
  }) => {
    const chart = page.getByTestId("ridgeline");
    const last = chart.locator(".bx--viz-ridge").last();
    const median = await last
      .locator(".bx--viz-ridge__median")
      .evaluate((line) => {
        const box = line.getBoundingClientRect();
        return { x: box.x, top: box.top };
      });
    await page.mouse.move(median.x - 4, median.top + 8);
    await expect(last.locator("text")).toHaveCSS("font-weight", "600");
  });
});
