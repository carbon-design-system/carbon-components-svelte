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

  test("bins stay apart in forced colors", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const gaps = await page.getByTestId("histogram").evaluate((node) =>
      [...node.querySelectorAll(".bx--viz-bars rect")].flatMap(
        (bar, i, bars) => {
          const next = bars[i + 1];
          if (!next) return [];
          const { stroke, strokeWidth } = getComputedStyle(bar);
          const outline =
            stroke === "none" ? 0 : Number.parseFloat(strokeWidth);
          return [
            next.getBoundingClientRect().left -
              bar.getBoundingClientRect().right -
              outline,
          ];
        },
      ),
    );
    expect(gaps.length).toBeGreaterThan(5);
    expect(Math.min(...gaps)).toBeGreaterThan(0.9);
  });

  test("a ring that loads in a narrow box has the size of the loaded one", async ({
    page,
  }) => {
    const [loading, loaded] = await Promise.all(
      [
        "[data-testid=narrow-loading] .bx--skeleton__placeholder",
        "[data-testid=narrow] .bx--viz-donut__svg",
      ].map((ring) =>
        page.locator(ring).evaluate((node) => {
          const { width, height } = node.getBoundingClientRect();
          return [Math.round(width), Math.round(height)];
        }),
      ),
    );
    expect(loading).toEqual(loaded);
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
