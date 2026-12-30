import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz change", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-change.html");
    await expect(page.getByTestId("lead")).toBeVisible();
  });

  testAxeInThemes();

  for (const dir of ["ltr", "rtl"] as const) {
    test(`values stay in the drawing and off each other in ${dir}`, async ({
      page,
    }) => {
      await setDirection(page, dir);
      const faults = await page.evaluate(() =>
        [...document.querySelectorAll(".bx--viz-chart__svg")].flatMap((svg) => {
          const room = svg.getBoundingClientRect();
          const boxes = [...svg.querySelectorAll(".bx--viz-labels__label")].map(
            (label) => ({
              text: label.textContent?.trim(),
              box: label.getBoundingClientRect(),
            }),
          );
          return boxes.flatMap(({ text, box }, i) => {
            const isOut =
              box.left < room.left ||
              box.right > room.right ||
              box.top < room.top - 1;
            const isCovered = boxes.some(
              (other, j) =>
                j > i &&
                box.left < other.box.right &&
                other.box.left < box.right &&
                box.top < other.box.bottom - 4 &&
                other.box.top < box.bottom - 4,
            );
            return isOut || isCovered ? [text] : [];
          });
        }),
      );
      expect(faults).toEqual([]);
    });
  }

  test("the gap in a total has the color of what the chart stands on", async ({
    page,
  }) => {
    const colors = await page.getByTestId("near").evaluate((tile) => ({
      gap: getComputedStyle(
        tile.querySelector(".bx--viz-waterfall__cut") as Element,
      ).fill,
      tile: getComputedStyle(tile).backgroundColor,
    }));
    expect(colors.gap).toBe(colors.tile);
  });

  test("the ends of a pair differ in high contrast", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const fills = await page
      .getByTestId("lead")
      .evaluate((node) =>
        ["ring", "dot"].map(
          (part) =>
            getComputedStyle(
              node.querySelector(`.bx--viz-dumbbells__${part}`) as Element,
            ).fill,
        ),
      );
    expect(fills[0]).not.toBe(fills[1]);
    await page.emulateMedia({ forcedColors: "none" });
  });
});
