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

  test("names stay while columns and time scroll by keyboard", async ({
    page,
  }) => {
    const region = page
      .getByTestId("many")
      .locator(".bx--viz-timeline__scroll");
    const name = region.locator(".bx--viz-timeline__name").first();
    const track = region.locator(".bx--viz-timeline__track").first();
    const [nameAt, trackAt] = [
      await name.boundingBox(),
      await track.boundingBox(),
    ];
    expect(trackAt.width).toBeGreaterThanOrEqual(240);
    await region.locator(".bx--viz-timeline__button").first().focus();
    await page.keyboard.press("Shift+Tab");
    await expect(region).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(async () => (await track.boundingBox()).x)
      .toBeLessThan(trackAt.x);
    expect((await name.boundingBox()).x).toBeCloseTo(nameAt.x, 0);
  });

  test("closed time and the shared moment cross small rows in one piece", async ({
    page,
  }) => {
    const chart = page.getByTestId("small");
    await chart.locator(".bx--viz-timeline__track").first().hover();
    for (const part of ["closed", "cursor"]) {
      const pieces = chart.locator(`.bx--viz-timeline__${part}`);
      await expect(pieces).toHaveCount(5);
      const gaps = await pieces.evaluateAll((nodes) => {
        const boxes = nodes.map((node) => node.getBoundingClientRect());
        return boxes.slice(1).map((box, i) => box.top - boxes[i].bottom);
      });
      expect(Math.max(...gaps.map(Math.abs))).toBeLessThan(0.1);
    }
  });

  test("a time of the axis is under the time of the spans beside columns", async ({
    page,
  }) => {
    const apart = () =>
      page.getByTestId("night").evaluate((chart) => {
        const ticks = [...chart.querySelectorAll(".bx--viz-timeline__tick")];
        const track = chart
          .querySelector(".bx--viz-timeline__track")
          .getBoundingClientRect();
        const middle = (node: Element) => {
          const box = node.getBoundingClientRect();
          return (box.left + box.right) / 2;
        };
        // 16 hours from 18:00.
        const at = (hours: number) => track.left + (hours / 16) * track.width;
        const tick = (text: string) =>
          ticks.find((node) => node.textContent === text);
        return Math.max(
          Math.abs(middle(tick("18:00")) - at(0)),
          Math.abs(middle(tick("06:00")) - at(12)),
        );
      });
    await expect.poll(apart).toBeLessThan(1);
  });

  test("a phone has the columns in the tooltip", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1200 });
    const chart = page.getByTestId("many");
    await expect(chart.locator(".bx--viz-timeline__scroll")).toHaveCount(0);
    await chart.locator(".bx--viz-timeline__button").first().focus();
    const tip = chart.locator(".bx--viz-chart-tooltip");
    await expect(tip).toContainText("Daily, 03:00");
    await expect(tip).toContainText("€4.00");
    await expect(chart.getByRole("cell", { name: "Daily, 03:00" })).toHaveCount(
      1,
    );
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
