import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz small multiples", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.goto("/viz-small-multiples.html");
    await expect(page.getByTestId("traffic")).toBeVisible();
  });

  testAxeInThemes();

  test("the columns follow the room of the grid, not of the window", async ({
    page,
  }) => {
    const columns = await page.getByTestId("traffic").evaluate((node) => {
      const grid = node.querySelector(".bx--viz-facets__grid") as Element;
      return [900, 672, 390, 200].map((width) => {
        node.style.inlineSize = `${width}px`;
        const tracks = getComputedStyle(grid).gridTemplateColumns.split(" ");
        return [tracks.length, grid.scrollWidth <= width];
      });
    });
    expect(columns).toEqual([
      [3, true],
      [2, true],
      [1, true],
      [1, true],
    ]);
  });

  test("there are never more columns than asked for", async ({ page }) => {
    const wrong = await page.getByTestId("traffic").evaluate((node) => {
      const grid = node.querySelector(".bx--viz-facets__grid") as Element;
      const widths = Array.from({ length: 80 }, (_, i) => 820 + i * 7.3);
      return widths.filter((width) => {
        node.style.inlineSize = `${width}px`;
        const tracks = getComputedStyle(grid).gridTemplateColumns.split(" ");
        return tracks.length !== 3;
      });
    });
    expect(wrong).toEqual([]);
  });

  test("a value stays beside the title of a narrow chart", async ({ page }) => {
    const heads = await page.getByTestId("plant").evaluate((node) => {
      node.style.inlineSize = "340px";
      return [...node.querySelectorAll(".bx--viz-chart__header")].map(
        (head) => head.getBoundingClientRect().height,
      );
    });
    expect(new Set(heads)).toEqual(new Set([32]));
  });

  test("the cursor goes through every chart", async ({ page }) => {
    const plots = page.getByTestId("traffic").locator(".bx--viz-chart__svg");
    await plots.first().hover();
    await expect(
      page.getByTestId("traffic").locator(".bx--viz-ruler"),
    ).toHaveCount(6);
    await expect(
      page.getByTestId("traffic").locator(".bx--viz-chart-readout--active"),
    ).toHaveCount(6);
  });
});
