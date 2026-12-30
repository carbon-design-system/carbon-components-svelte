import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz donut, heatmap and histogram", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-parts-grid.html");
    await expect(
      page.getByRole("table", { name: "Requests by day and time" }),
    ).toBeVisible();
  });

  testAxeInThemes();

  test("a table wider than its box scrolls in it, and with the keyboard", async ({
    page,
  }) => {
    const region = page.getByRole("region", { name: "Errors by hour" });
    await region.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => region.evaluate((node) => node.scrollLeft))
      .toBeGreaterThan(0);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });

  test("the titles of different charts line up in a row", async ({ page }) => {
    const tops = await page.evaluate(() =>
      ["donut", "heatmap", "histogram"].map((id) => {
        const box = document.querySelector(`[data-testid="${id}"]`) as Element;
        const text = document.createRange();
        text.selectNodeContents(
          box.querySelector(".bx--viz-chart__title") as Element,
        );
        return Math.round(
          text.getBoundingClientRect().top - box.getBoundingClientRect().top,
        );
      }),
    );
    expect(new Set(tops).size).toBe(1);
  });

  test("the drawn size of a grid follows what it holds", async ({ page }) => {
    const cut = await page
      .getByTestId("heatmap")
      .evaluate((node) =>
        [...node.querySelectorAll("th, td")]
          .filter((cell) => cell.scrollWidth > cell.clientWidth)
          .map((cell) => cell.textContent?.trim()),
      );
    expect(cut).toEqual([]);
  });
});
