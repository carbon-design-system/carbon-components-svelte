import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const box = (page: Page, selector: string, nth = 0) =>
  page
    .locator(selector)
    .nth(nth)
    .evaluate((el) => {
      const { left, right, height } = el.getBoundingClientRect();
      return { left, right, height };
    });

const GRAPHIC = ".bx--cell-graphic__graphic";
const SCALE = ".bx--scale-header__scale";

test.describe("CellGraphic", () => {
  for (const theme of ["white", "g100"]) {
    test(`has no accessibility violations in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 700 });
      await page.goto("/cell-graphic.html");
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );
      // Axe reads colors, which are mid-transition after the theme switch.
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished)),
      );

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  for (const dir of ["ltr", "rtl"]) {
    test(`puts the scale over the graphics, ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 700 });
      await page.goto("/cell-graphic.html");
      await page.evaluate((dir) => {
        document.dir = dir;
      }, dir);
      // The four columns: their scales, and the graphics of the first row.
      const columns = await Promise.all(
        [0, 1, 2, 3].map((i) =>
          Promise.all([box(page, SCALE, i), box(page, GRAPHIC, i)]),
        ),
      );
      for (const [scale, graphic] of columns) {
        expect(scale.left).toBeCloseTo(graphic.left, 0);
        expect(scale.right).toBeCloseTo(graphic.right, 0);
      }

      const middle = ({ left, right }: { left: number; right: number }) =>
        (left + right) / 2;
      const limit = await box(page, ".bx--viz-target__goal");
      const mark = await box(page, ".bx--scale-header__mark");
      expect(Math.abs(middle(mark) - middle(limit))).toBeLessThan(1);
    });
  }

  test("fits the line to the row without making the row taller", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto("/cell-graphic.html?size=compact");
    expect((await box(page, ".bx--sparkline")).height).toBe(16);
    expect((await box(page, "tbody tr")).height).toBe(24);

    await page.goto("/cell-graphic.html?size=tall");
    expect((await box(page, ".bx--sparkline")).height).toBe(32);
    expect((await box(page, "tbody tr")).height).toBe(64);
  });

  test("shows only the numbers on a small screen", async ({ page }) => {
    await page.setViewportSize({ width: 671, height: 700 });
    await page.goto("/cell-graphic.html");
    await expect(
      page.locator(".bx--cell-graphic__number").first(),
    ).toBeVisible();
    await expect(page.locator(GRAPHIC).first()).toBeHidden();
    await expect(page.locator(SCALE).first()).toBeHidden();
  });
});
