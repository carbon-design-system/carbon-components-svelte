import { test as touchTest } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz heatmap tooltip", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-heatmap-tooltip.html");
    await expect(page.getByTestId("requests")).toBeVisible();
  });

  testAxeInThemes();

  for (const direction of ["ltr", "rtl"] as const) {
    test(`stays in the chart at its edges, beside its cell (${direction})`, async ({
      page,
    }) => {
      await setDirection(page, direction);
      const chart = page.getByTestId("requests");
      const tip = chart.locator(".bx--viz-chart-tooltip");
      for (const [index, text] of [
        [0, "Mon, 00:00"],
        [11, "Mon, 22:00"],
        [72, "Sun, 00:00"],
        [83, "Sun, 22:00"],
      ] as const) {
        const cell = chart.locator("tbody td").nth(index);
        await cell.hover();
        await expect(tip).toContainText(text);
        const [box, at, around] = await Promise.all([
          tip.boundingBox(),
          cell.boundingBox(),
          chart.boundingBox(),
        ]);
        if (!box || !at || !around) throw new Error("not drawn");
        expect(box.x).toBeGreaterThanOrEqual(around.x);
        expect(box.x + box.width).toBeLessThanOrEqual(around.x + around.width);
        expect(box.y).toBeGreaterThanOrEqual(around.y);
        expect(box.y + box.height).toBeLessThanOrEqual(
          around.y + around.height,
        );
        // It doesn't cover what it is about.
        expect(
          box.y >= at.y + at.height - 1 || box.y + box.height <= at.y + 1,
        ).toBe(true);
      }
    });
  }

  test("a cell too small for its value says it, and one with room doesn't", async ({
    page,
  }) => {
    const chart = page.getByTestId("revenue");
    const tip = chart.locator(".bx--viz-chart-tooltip");
    await chart.getByRole("button", { name: "South, Q4: 3,751,200" }).hover();
    await expect(tip).toContainText("3,751,200");
    await chart.getByRole("button", { name: "North, Q1: 40" }).hover();
    await expect(tip).toHaveCount(0);
  });
});

touchTest.describe("viz heatmap tooltip, touch", () => {
  touchTest.use({ hasTouch: true });

  touchTest("a tap shows it", async ({ page }) => {
    await page.goto("/viz-heatmap-tooltip.html");
    const chart = page.getByTestId("requests");
    await chart.locator("tbody td").nth(64).tap();
    await expect(chart.locator(".bx--viz-chart-tooltip")).toContainText(
      "Not measured",
    );
  });
});
