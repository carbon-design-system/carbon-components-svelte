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
      const missed = () =>
        page.evaluate(() => {
          const chart = document.querySelector('[data-testid="groupless"]');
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
        });
      await expect.poll(missed).toBe(0);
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
