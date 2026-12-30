import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz maps", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-maps.html");
    await expect(page.getByTestId("map")).toBeVisible();
  });

  testAxeInThemes();

  test("a map is no higher than it needs to be, and stays in its place", async ({
    page,
  }) => {
    const slack = () =>
      page.getByTestId("map").evaluate((figure) => {
        const plot = figure
          .querySelector(".bx--viz-chart__plot")
          .getBoundingClientRect();
        const regions = [
          ...figure.querySelectorAll(".bx--viz-map__region"),
        ].map((region) => region.getBoundingClientRect());
        const left = Math.min(...regions.map((box) => box.left)) - plot.left;
        const right = plot.right - Math.max(...regions.map((box) => box.right));
        const bottom =
          plot.bottom - Math.max(...regions.map((box) => box.bottom));
        return [left, right, bottom].map((gap) => gap >= 0 && gap < 4);
      });
    await page.setViewportSize({ width: 360, height: 900 });
    await expect.poll(slack).toEqual([true, true, true]);
  });

  test("the pointer finds a region through its lines, and not in its lake", async ({
    page,
  }) => {
    const chart = page.getByTestId("map");
    const lakeland = await chart
      .locator(".bx--viz-map__region")
      .nth(2)
      .boundingBox();
    const mark = chart.locator(".bx--viz-map__mark");
    const x = Math.round(lakeland.x + lakeland.width * 0.2);
    const y = Math.round(lakeland.y + lakeland.height * 0.5);
    await page.mouse.move(x, y);
    await expect(mark).toHaveCount(1);
    await page.mouse.move(x + 1, y);
    await expect(mark).toHaveCount(1);
    // From 24 to 28 of 18 to 33 degrees.
    await page.mouse.move(
      Math.round(lakeland.x + lakeland.width * 0.53),
      Math.round(lakeland.y + lakeland.height * 0.55),
    );
    await expect(mark).toHaveCount(0);
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`tiles line up with the title in ${dir}`, async ({ page }) => {
      await setDirection(page, dir);
      const chart = page.getByTestId("halls");
      const gap = () =>
        chart.evaluate(
          (figure, side) => {
            const edges = [
              ...figure.querySelectorAll(".bx--viz-tile__area"),
            ].map((tile) => tile.getBoundingClientRect()[side]);
            const end =
              side === "left" ? Math.min(...edges) : Math.max(...edges);
            return Math.abs(end - figure.getBoundingClientRect()[side]);
          },
          dir === "ltr" ? ("left" as const) : ("right" as const),
        );
      await expect.poll(gap).toBeLessThan(1);

      // The tooltip of the keys stands at the tile too.
      await chart.getByRole("slider").press("ArrowRight");
      const tip = chart.locator(".bx--viz-chart-tooltip");
      await expect(tip).toContainText("Hall 1");
      const [box, tile] = await Promise.all([
        tip.boundingBox(),
        chart.locator(".bx--viz-tile").first().boundingBox(),
      ]);
      const middle = tile.x + tile.width / 2;
      expect(
        Math.min(
          Math.abs(box.x - middle),
          Math.abs(box.x + box.width - middle),
        ),
      ).toBeLessThan(24);
    });
  }

  test("no text runs out of its tile", async ({ page }) => {
    const faults = () =>
      page.locator(".bx--viz-tile").evaluateAll((tiles) =>
        tiles.flatMap((tile) => {
          const box = tile
            .querySelector(".bx--viz-tile__area")
            .getBoundingClientRect();
          return [...tile.querySelectorAll("text")]
            .filter((text) => {
              const { left, right } = text.getBoundingClientRect();
              return left < box.left - 0.5 || right > box.right + 0.5;
            })
            .map(({ textContent }) => textContent);
        }),
      );
    for (const width of [1360, 900, 320]) {
      await page.setViewportSize({ width, height: 1200 });
      await expect.poll(faults).toEqual([]);
    }
  });
});
