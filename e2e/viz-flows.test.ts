import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz flows", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1300 });
    await page.goto("/viz-flows.html");
    await expect(page.getByTestId("flow")).toBeVisible();
  });

  testAxeInThemes();

  test("names stay inside the chart and off each other, in any width", async ({
    page,
  }) => {
    const faults = () =>
      page.evaluate(() =>
        ["flow", "chord", "chord-many"].flatMap((id) => {
          const figure = document.querySelector(`[data-testid="${id}"]`);
          const plot = figure
            .querySelector(".bx--viz-chart__plot")
            .getBoundingClientRect();
          const boxes = [
            ...figure.querySelectorAll("g > .bx--viz-flow__name"),
          ].map((name) => {
            const { left, right, top, bottom } = name.getBoundingClientRect();
            const middle = (top + bottom) / 2;
            return { left, right, top: middle - 5, bottom: middle + 5 };
          });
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

  test("a ribbon under the pointer has a tooltip with both directions", async ({
    page,
  }) => {
    const svg = page.getByTestId("chord").locator(".bx--viz-chart__svg");
    await svg.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await svg.boundingBox();
    await page.mouse.move(
      Math.round(x + width / 2 + 45),
      Math.round(y + height / 2 + 5),
    );
    const tip = page.locator(".bx--viz-chart-tooltip");
    await expect(tip).toContainText("Turin → Ghent");
    await expect(tip).toContainText("Ghent → Turin");
  });

  test("a click selects a name, and so does Enter", async ({ page }) => {
    const chart = page.getByTestId("flow-selectable");
    const name = (text: string) =>
      chart.locator("g > .bx--viz-flow__name", { hasText: text });
    await name("Motor").click();
    await expect(page.getByTestId("selected")).toHaveText("Motor, 1");

    await chart.getByRole("slider").focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("selected")).toHaveText("Customer, 2");
  });
});
