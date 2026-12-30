import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz graphs", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1000 });
    await page.goto("/viz-graphs.html");
    await expect(page.getByTestId("graph")).toBeVisible();
  });

  testAxeInThemes();

  test("a drag and the wheel move it, and the page scrolls at its end", async ({
    page,
  }) => {
    const chart = page.getByTestId("graph-many");
    await chart.scrollIntoViewIfNeeded();
    const first = chart.locator(".bx--viz-canvas__node").first();
    const box = await chart.locator(".bx--viz-canvas").boundingBox();
    const before = await first.boundingBox();
    const [x, y] = [Math.round(box.x + 60), Math.round(box.y + 180)];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 50, { steps: 4 });
    await page.mouse.up();
    await expect
      .poll(async () => (await first.boundingBox()).y - before.y)
      .toBeCloseTo(50, 0);

    await page.mouse.wheel(0, 120);
    await expect
      .poll(async () => (await first.boundingBox()).y - before.y)
      .toBeCloseTo(-70, 0);

    // All of this one shows from top to bottom.
    const small = page.getByTestId("graph");
    await small.scrollIntoViewIfNeeded();
    const stage = await small.locator(".bx--viz-canvas").boundingBox();
    const scrolled = await page.evaluate(() => window.scrollY);
    await page.mouse.move(Math.round(stage.x + 400), Math.round(stage.y + 20));
    await page.mouse.wheel(0, 120);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .not.toBe(scrolled);
  });

  test("keys bring a node into view, off the map", async ({ page }) => {
    const chart = page.getByTestId("graph");
    await chart.getByRole("slider").focus();
    await page.keyboard.press("End");
    const faults = () =>
      chart.evaluate((figure) => {
        const boxOf = (selector) =>
          figure.querySelector(selector).getBoundingClientRect();
        const stage = boxOf(".bx--viz-canvas");
        const node = boxOf(".bx--viz-canvas__node--active");
        const map = boxOf(".bx--viz-canvas__map");
        return [
          node.left < stage.left || node.right > stage.right ? "out" : "",
          node.right > map.left &&
          node.left < map.right &&
          node.bottom > map.top &&
          node.top < map.bottom
            ? "covered"
            : "",
        ].filter(Boolean);
      });
    await expect.poll(faults).toEqual([]);
    const many = page.getByTestId("graph-many");
    await many.getByRole("slider").focus();
    await page.keyboard.press("End");
    await expect
      .poll(() =>
        many.evaluate((figure) => {
          const [stage, node] = [
            ".bx--viz-canvas",
            ".bx--viz-canvas__node--active",
          ].map((each) => figure.querySelector(each).getBoundingClientRect());
          return node.top >= stage.top && node.bottom <= stage.bottom;
        }),
      )
      .toBe(true);
  });

  test("the map shows all four sides of its frame", async ({ page }) => {
    await expect(page.locator(".bx--viz-canvas__map").first()).toBeVisible();
    const outside = await page
      .locator(".bx--viz-canvas__map")
      .evaluateAll((maps) =>
        maps
          .map((map) => [
            map.getBoundingClientRect(),
            map
              .querySelector(".bx--viz-canvas__map-view")
              .getBoundingClientRect(),
          ])
          .filter(
            ([map, view]) =>
              view.left < map.left ||
              view.right > map.right ||
              view.top < map.top ||
              view.bottom > map.bottom,
          ),
      );
    expect(outside).toEqual([]);
  });

  test("a name that is cut has a tooltip, and a whole one has none", async ({
    page,
  }) => {
    const chart = page.getByTestId("graph-back");
    const tooltip = chart.locator(".bx--viz-chart-tooltip");
    await chart.scrollIntoViewIfNeeded();
    await chart.getByText("Clean all parts").hover();
    await expect(tooltip).toHaveText(
      "Clean all parts, dry them, and look for cracks or wear",
    );
    await chart.getByText("Take the pump apart").hover();
    await expect(tooltip).toHaveCount(0);
  });

  test("a press on the count unfolds a node", async ({ page }) => {
    const chart = page.getByTestId("graph-folded");
    await chart.scrollIntoViewIfNeeded();
    const count = await chart.getByText("+1").boundingBox();
    await page.mouse.click(
      Math.round(count.x + count.width / 2),
      Math.round(count.y + 4),
    );
    await expect(chart.getByText("Line control")).toBeVisible();
    await expect(page.getByTestId("state")).toHaveText(
      "Production plan, 0, open",
    );
  });
});
