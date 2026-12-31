import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-plan.html");
    await expect(page.getByTestId("plan")).toBeVisible();
  });

  testAxeInThemes();

  for (const width of [1360, 390])
    test(`a link ends at the bar of its task at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      const missed = (name: string) =>
        page.evaluate((id) => {
          const chart = document.querySelector(`[data-testid="${id}"]`);
          const bars = [...chart.querySelectorAll(".bx--viz-gantt__bar")].map(
            (bar) => bar.getBoundingClientRect(),
          );
          return [...chart.querySelectorAll(".bx--viz-gantt__head")].filter(
            (head) => {
              const { left, right, bottom } = head.getBoundingClientRect();
              const x = (left + right) / 2;
              return !bars.some(
                (bar) =>
                  x >= bar.left - 1 &&
                  x <= bar.right + 1 &&
                  Math.abs(bottom - bar.top) <= 1.5,
              );
            },
          ).length;
        }, name);
      for (const name of ["groupless", "columns", "many"])
        await expect.poll(() => missed(name)).toBe(0);
    });

  test("names are above the bars on a phone", async ({ page }) => {
    const chart = page.getByTestId("plan");
    const [name, bar] = [
      chart.locator(".bx--viz-gantt__name").first(),
      chart.locator(".bx--viz-gantt__bar").first(),
    ];
    const isAbove = async () => {
      const [a, b] = [await name.boundingBox(), await bar.boundingBox()];
      return a.y + a.height <= b.y;
    };
    expect(await isAbove()).toBe(false);
    await page.setViewportSize({ width: 390, height: 1200 });
    await expect.poll(isAbove).toBe(true);
  });

  test("names stay while columns and bars scroll", async ({ page }) => {
    const chart = page.getByTestId("many").locator(".bx--viz-gantt");
    const name = chart.locator(".bx--viz-gantt__name").first();
    const bar = chart.locator(".bx--viz-gantt__track").first();
    expect((await bar.boundingBox()).width).toBeGreaterThanOrEqual(240);
    const [nameAt, barAt] = [await name.boundingBox(), await bar.boundingBox()];
    await chart.evaluate((node) => {
      node.scrollLeft = 150;
    });
    expect((await name.boundingBox()).x).toBeCloseTo(nameAt.x, 0);
    expect((await bar.boundingBox()).x).toBeCloseTo(barAt.x - 150, 0);
  });

  test("the keyboard scrolls to the last columns", async ({ page }) => {
    const chart = page.getByTestId("many").locator(".bx--viz-gantt");
    const scrolled = () => chart.evaluate((node) => node.scrollLeft);
    const tasks = chart.locator(".bx--viz-gantt__button");
    await tasks.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(tasks.nth(1)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(chart).toBeFocused();
    const before = await scrolled();
    await page.keyboard.press("ArrowRight");
    await expect.poll(scrolled).toBeGreaterThan(before);
  });

  test("a phone has the columns in the tooltip", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1200 });
    const chart = page.getByTestId("many");
    await expect(chart.locator(".bx--viz-gantt--narrow")).toBeVisible();
    await chart.locator(".bx--viz-gantt__button").first().focus();
    const tip = chart.locator(".bx--viz-chart-tooltip");
    await expect(tip).toContainText("Kofi Mensah");
    await expect(tip).toContainText("Porto, hall 3");
    await expect(chart.getByRole("cell", { name: "Kofi Mensah" })).toHaveCount(
      3,
    );
  });

  test("a focused task isn't under the names", async ({ page }) => {
    const chart = page.getByTestId("many").locator(".bx--viz-gantt");
    await chart.evaluate((node) => {
      node.scrollLeft = 400;
    });
    await chart.locator(".bx--viz-gantt__button").first().focus();
    const covered = () =>
      chart.evaluate((node) => {
        const button = document.activeElement.getBoundingClientRect();
        const side = node
          .querySelector(".bx--viz-gantt__side")
          .getBoundingClientRect();
        return button.left < side.right;
      });
    await expect.poll(covered).toBe(false);
  });

  test("the text of a late task stays in the chart", async ({ page }) => {
    for (const width of [1360, 390]) {
      await page.setViewportSize({ width, height: 1200 });
      const outside = () =>
        page.evaluate(
          () =>
            [...document.querySelectorAll(".bx--viz-gantt__late")].filter(
              (text) => {
                const own = text.getBoundingClientRect();
                const chart = text.closest("figure").getBoundingClientRect();
                return own.left < chart.left || own.right > chart.right;
              },
            ).length,
        );
      await expect.poll(outside).toBe(0);
    }
  });
});
