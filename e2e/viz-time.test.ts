import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz charts of what happened when", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-time.html");
    await expect(page.getByTestId("states")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [390, "rtl"],
  ] as const) {
    test(`three charts of one day have the same time under the same place at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const spread = () =>
        page.evaluate(() => {
          const boxes = [
            ".bx--viz-timeline__track",
            ".bx--viz-horizon__track",
            ".stack .bx--viz-chart__svg .bx--viz-grid__line",
          ].map((selector) =>
            (
              document.querySelector(selector) as Element
            ).getBoundingClientRect(),
          );
          const apart = (values: number[]) =>
            Math.max(...values) - Math.min(...values);
          return Math.max(
            apart(boxes.map((box) => box.left)),
            apart(boxes.map((box) => box.right)),
          );
        });
      await expect.poll(spread).toBeLessThan(1);
    });
  }

  test("a state is named in its span only where the whole name fits", async ({
    page,
  }) => {
    const names = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".bx--viz-timeline__state")].map(
          (name) => {
            const span = (
              name.closest(".bx--viz-timeline__span") as Element
            ).getBoundingClientRect();
            const box = name.getBoundingClientRect();
            const inside =
              box.left >= span.left - 1 && box.right <= span.right + 1;
            return box.top >= span.bottom - 1 ? "gone" : inside ? "in" : "cut";
          },
        ),
      );
    await page.setViewportSize({ width: 390, height: 1200 });
    await expect.poll(async () => new Set(await names())).toContain("gone");
    expect(await names()).toContain("in");
    expect(await names()).not.toContain("cut");
  });

  test("a year that doesn't fit starts at its last day, beside the weekdays", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 1200 });
    const chart = page.getByTestId("narrow");
    const scroller = chart.locator(".bx--viz-calendar__scroll");
    await chart.locator(".bx--viz-heatmap__legend").scrollIntoViewIfNeeded();
    await expect(chart.locator('[data-day="2026-12-18"]')).toBeInViewport({
      ratio: 1,
    });
    const weekday = chart.locator(".bx--viz-calendar__weekday").nth(1);
    const left = async () => (await weekday.boundingBox())?.x ?? Number.NaN;
    const before = await left();
    await scroller.evaluate((node) => {
      node.scrollLeft = 0;
    });
    await expect(chart.locator('[data-day="2026-01-05"]')).toBeInViewport();
    // The gap between two days is 2px.
    expect(Math.abs((await left()) - before)).toBeLessThanOrEqual(2);
  });
});
