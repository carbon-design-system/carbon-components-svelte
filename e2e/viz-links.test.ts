import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz links", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1300 });
    await page.goto("/viz-links.html");
    await expect(page.getByTestId("arc")).toBeVisible();
  });

  testAxeInThemes();

  test("names stay inside the chart and off each other, in any width", async ({
    page,
  }) => {
    const faults = () =>
      page.evaluate(() =>
        ["arc", "arc-plain", "hive", "hive-many", "hive-two"].flatMap((id) => {
          const figure = document.querySelector(`[data-testid="${id}"]`);
          const plot = figure
            .querySelector(".bx--viz-chart__plot")
            .getBoundingClientRect();
          const boxes = [
            ...figure.querySelectorAll("g > .bx--viz-graph__name"),
          ].map((name) => name.getBoundingClientRect());
          return boxes.flatMap((box, i) => [
            ...(box.left < plot.left - 1 || box.right > plot.right + 1
              ? [`${id} ${i} is out`]
              : []),
            ...boxes
              .slice(i + 1)
              .filter(
                (other) =>
                  other.left < box.right &&
                  box.left < other.right &&
                  other.top < box.bottom &&
                  box.top < other.bottom,
              )
              .map(() => `${id} ${i} is covered`),
          ]);
        }),
      );
    await expect.poll(faults).toEqual([]);
    await page.setViewportSize({ width: 360, height: 900 });
    await expect.poll(faults).toEqual([]);
  });

  test("a thin arc under the pointer has a tooltip", async ({ page }) => {
    const arc = page.getByTestId("arc").locator(".bx--viz-graph__link").nth(15);
    const { x, y, width, height } = await arc.boundingBox();
    // The lowest point of an arc that runs back, a few pixels off.
    await page.mouse.move(
      Math.round(x + width / 2),
      Math.round(y + height - 4),
    );
    await expect(page.locator(".bx--viz-chart-tooltip")).toContainText(
      "Last look → Painting",
    );
  });

  test("links that bend out are inside the chart", async ({ page }) => {
    const outside = () =>
      page.evaluate(() =>
        ["hive-two", "hive-many", "arc-loop"].filter((id) => {
          const figure = document.querySelector(`[data-testid="${id}"]`);
          const svg = figure
            .querySelector(".bx--viz-chart__svg")
            .getBoundingClientRect();
          return [...figure.querySelectorAll(".bx--viz-graph__link")].some(
            (link) => {
              const { left, right, top } = link.getBoundingClientRect();
              return (
                left < svg.left - 1 ||
                right > svg.right + 1 ||
                top < svg.top - 1
              );
            },
          );
        }),
      );
    await expect.poll(outside).toEqual([]);
    await page.setViewportSize({ width: 360, height: 900 });
    await expect.poll(outside).toEqual([]);
  });

  test("the tooltip of a key is off the hive", async ({ page }) => {
    const hive = page.getByTestId("hive");
    await hive.scrollIntoViewIfNeeded();
    await hive.getByRole("slider").focus();
    await page.keyboard.press("End");
    await expect(hive.locator(".bx--viz-chart-tooltip")).toBeVisible();
    const covered = await hive.evaluate((figure) => {
      const tip = figure
        .querySelector(".bx--viz-chart-tooltip")
        .getBoundingClientRect();
      return [...figure.querySelectorAll(".bx--viz-graph__dot")].filter(
        (each) => {
          const dot = each.getBoundingClientRect();
          return (
            dot.right > tip.left &&
            dot.left < tip.right &&
            dot.bottom > tip.top &&
            dot.top < tip.bottom
          );
        },
      ).length;
    });
    expect(covered).toBe(0);
  });

  test("an upright line is under the title from right to left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 600, height: 900 });
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const arc = page.getByTestId("arc-loop");
    await expect
      .poll(() =>
        arc.evaluate((figure) => {
          const [svg, plot] = [
            ".bx--viz-chart__svg",
            ".bx--viz-chart__plot",
          ].map((each) => figure.querySelector(each).getBoundingClientRect());
          return [
            Math.round(plot.right - svg.right),
            svg.width < plot.width - 20,
          ];
        }),
      )
      .toEqual([0, true]);
  });

  test("a click beside a dot selects it, and so does Enter", async ({
    page,
  }) => {
    const arc = page.getByTestId("arc-selectable");
    await arc.locator("g > .bx--viz-graph__name", { hasText: "Motor" }).click();
    await expect(page.getByTestId("selected")).toHaveText("Motor, 1");
    await arc.getByRole("slider").focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("selected")).toHaveText("Cutting, 2");

    const hive = page.getByTestId("hive-selectable");
    const rings = hive.locator(".bx--viz-graph__ring");
    const ring = await rings.boundingBox();
    const dot = await hive.locator(".bx--viz-graph__dot").first().boundingBox();
    await page.mouse.move(Math.round(dot.x - 5), Math.round(dot.y + 5));
    await page.mouse.click(Math.round(dot.x - 5), Math.round(dot.y + 5));
    await expect(rings).toHaveCount(1);
    await expect
      .poll(async () => (await rings.boundingBox()).x)
      .not.toBe(ring.x);
  });
});
