import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz prices", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-prices.html");
    await expect(
      page.getByRole("slider", { name: "Price, volume and average" }),
    ).toBeAttached();
  });

  testAxeInThemes();

  test("the panes of a chart share one left edge, with the numbers inside", async ({
    page,
  }) => {
    const panes = await page
      .getByTestId("indicators")
      .locator("figure")
      .evaluateAll((figures) =>
        figures.map((figure) => {
          const edge = figure.getBoundingClientRect().left;
          const grid = figure.querySelector(
            ".bx--viz-grid line, .bx--viz-grid path",
          );
          const labels = [
            ...figure.querySelectorAll(
              ".bx--viz-axis--left .bx--viz-axis__label",
            ),
          ].map((label) => label.getBoundingClientRect().left);
          return {
            plot: Math.round((grid?.getBoundingClientRect().left ?? 0) - edge),
            isInside: Math.min(...labels) >= edge,
          };
        }),
      );
    expect(panes).toHaveLength(3);
    expect(panes[0].plot).toBeGreaterThan(0);
    expect(panes).toEqual(
      panes.map(() => ({ plot: panes[0].plot, isInside: true })),
    );
  });

  test("a rising candle stays hollow in forced colors, in the text color", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const { up, down, text, surface } = await page.evaluate(() => {
      const body = (direction: string) => {
        const element = document.querySelector(
          `[data-testid="volume"] .bx--viz-candle--${direction} .bx--viz-candle__body`,
        ) as Element;
        const { fill, stroke } = getComputedStyle(element);
        return { fill, stroke };
      };
      return {
        up: body("up"),
        down: body("down"),
        text: getComputedStyle(
          document.querySelector(".bx--viz-axis__label") as Element,
        ).fill,
        surface: getComputedStyle(document.body).backgroundColor,
      };
    });
    expect(up).toEqual({ fill: surface, stroke: text });
    expect(down).toEqual({ fill: text, stroke: text });
  });
});
