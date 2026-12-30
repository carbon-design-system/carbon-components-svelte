import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz rings", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-rings.html");
    await expect(page.getByTestId("sunburst")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [1360, "rtl"],
    [390, "ltr"],
    [320, "rtl"],
  ] as const) {
    test(`the list is beside the rings, or below them, at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const places = () =>
        page.getByTestId("sunburst").evaluate((figure) => {
          const boxOf = (selector: string) =>
            figure.querySelector(selector).getBoundingClientRect();
          const plot = boxOf(".bx--viz-chart__plot");
          const list = boxOf(".bx--viz-legend");
          return {
            side: Math.round(plot.width - plot.height),
            isInside: list.right <= window.innerWidth && list.left >= 0,
            place:
              list.top >= plot.bottom
                ? "below"
                : list.left >= plot.right
                  ? "right"
                  : list.right <= plot.left
                    ? "left"
                    : "over",
          };
        });
      await expect.poll(places).toEqual({
        side: 0,
        isInside: true,
        place: width < 1360 ? "below" : dir === "rtl" ? "left" : "right",
      });
    });
  }

  test("the text in the center stays in the hole", async ({ page }) => {
    const faults = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".bx--viz-chart__svg")].flatMap((svg) => {
          const box = svg.getBoundingClientRect();
          const middle = [box.x + box.width / 2, box.y + box.height / 2];
          const hole = (box.width / 2) * 0.3;
          return [
            ...svg.querySelectorAll(
              ".bx--viz-rings__name tspan, .bx--viz-rings__value tspan",
            ),
          ]
            .filter((text) => {
              const { left, right } = text.getBoundingClientRect();
              return left < middle[0] - hole || right > middle[0] + hole;
            })
            .map((text) => text.textContent);
        }),
      );
    await expect.poll(faults).toEqual([]);
    await expect(
      page.getByTestId("hidden").locator(".bx--viz-rings__name tspan"),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("small").locator("svg text tspan"),
    ).toHaveCount(0);
  });

  test("the center leads back up, and the focus stays in the chart", async ({
    page,
  }) => {
    const chart = page.getByTestId("into");
    await chart.getByRole("slider").press("ArrowRight");
    await chart.getByRole("slider").press("Enter");
    const up = chart.getByRole("button", { name: "Up to Pump P40" });
    await up.click();
    await expect(up).toHaveCount(0);
    await expect(chart.getByRole("slider")).toBeFocused();
  });

  test("the way above the chart never moves the chart", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 1200 });
    const chart = page.getByTestId("trail");
    // As wide as what is in it, as in a column without a width.
    await page.locator("main").evaluate((main) => {
      main.style.gridTemplateColumns = "auto";
    });
    const plot = chart.locator(".bx--viz-chart__plot");
    const top = () => plot.evaluate((node) => (node as HTMLElement).offsetTop);
    const before = await top();
    // Down to the end of the longest way.
    for (let i = 0; i < 5; i++)
      await chart.getByRole("slider").press("ArrowRight");
    await expect(chart.locator(".bx--viz-rings-trail__step")).toHaveCount(5);
    expect(await top()).toBe(before);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(over).toBe(0);
  });
});
