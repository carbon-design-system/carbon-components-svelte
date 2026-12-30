import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz measures", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-measures.html");
    await expect(page.getByTestId("radar")).toBeVisible();
  });

  testAxeInThemes();

  test("the names around a web stay in the chart, and off the web", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 340, height: 900 });
    const faults = () =>
      page.getByTestId("radar-long").evaluate((figure) => {
        const plot = figure
          .querySelector(".bx--viz-chart__plot")
          .getBoundingClientRect();
        const web = [...figure.querySelectorAll(".bx--viz-radar__line")].map(
          (line) => line.getBoundingClientRect(),
        );
        const left = Math.min(...web.map((box) => box.left));
        const right = Math.max(...web.map((box) => box.right));
        const top = Math.min(...web.map((box) => box.top));
        const bottom = Math.max(...web.map((box) => box.bottom));
        return [
          ...figure.querySelectorAll(
            ".bx--viz-radar__text[text-anchor]:not(.bx--viz-radar__text--scale)",
          ),
        ]
          .filter((text) => {
            const box = text.getBoundingClientRect();
            const isIn =
              box.left >= plot.left - 1 && box.right <= plot.right + 1;
            const isOff =
              box.right <= left ||
              box.left >= right ||
              box.bottom <= top + 2 ||
              box.top >= bottom - 2;
            return !isIn || !isOff;
          })
          .map((text) => text.textContent);
      });
    await expect.poll(faults).toEqual([]);
  });

  test("the tooltip of the keys stands away from the points it is about", async ({
    page,
  }) => {
    const chart = page.getByTestId("radar");
    await chart.getByRole("slider").focus();
    const tooltip = chart.locator(".bx--viz-chart-tooltip");
    for (const name of ["On time", "Undamaged", "Price", "Speed", "Contact"]) {
      await page.keyboard.press("ArrowRight");
      await expect(tooltip).toContainText(name);
      const covered = await chart.evaluate((figure) => {
        const box = figure
          .querySelector(".bx--viz-chart-tooltip")
          .getBoundingClientRect();
        return [...figure.querySelectorAll('.bx--viz-radar__point[r="5"]')].map(
          (point) => {
            const { left, right, top, bottom } = point.getBoundingClientRect();
            return (
              right > box.left &&
              left < box.right &&
              bottom > box.top &&
              top < box.bottom
            );
          },
        );
      });
      expect(covered).toEqual([false, false]);
    }
  });

  test("the pointer sets a range, moves its end and clears it", async ({
    page,
  }) => {
    const strip = page
      .getByTestId("parallel")
      .locator(".bx--viz-parallel__strip")
      .nth(2);
    const kept = page.getByTestId("kept");
    const { x, y, width, height } = await strip.boundingBox();
    const middle = Math.round(x + width / 2);
    const at = (part: number) => Math.round(y + height * part);

    // The axis goes from 0% to 10%.
    await page.mouse.move(middle, at(0.5));
    await page.mouse.down();
    await page.mouse.move(middle, at(0.75), { steps: 4 });
    const value = page.locator(".bx--viz-parallel__value");
    await expect(value).toHaveText("2.5%");
    await page.mouse.move(middle, at(1), { steps: 4 });
    await page.mouse.up();
    await expect(value).toHaveCount(0);
    await expect(kept).toHaveText('16 carriers: {"late":[0,5]}');

    // Off the axis, the pointer still has it.
    await page.mouse.move(middle, at(0.5));
    await page.mouse.down();
    await page.mouse.move(middle + 60, at(0.8), { steps: 4 });
    await page.mouse.up();
    await expect(kept).toHaveText('3 carriers: {"late":[0,2]}');

    await page.mouse.click(middle, at(0.9));
    await expect(kept).toHaveText("25 carriers: {}");
  });

  test("an end of a range shows when the keys are in it, and the plot doesn't", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 340, height: 900 });
    const chart = page.getByTestId("parallel");
    const drawing = chart.locator(".bx--viz-chart__drawing");
    const outline = (element: Element) =>
      getComputedStyle(element).outlineStyle;
    const plot = chart.getByRole("slider", { name: "Carriers compared" });
    await plot.focus();
    await expect.poll(() => drawing.evaluate(outline)).toBe("solid");

    // Past the edge, so the plot scrolls to it.
    const end = chart.getByRole("slider", { name: "CO₂, highest" });
    await end.focus();
    await expect.poll(() => drawing.evaluate(outline)).toBe("none");
    expect(await end.evaluate(outline)).toBe("solid");
    await end.press("Home");
    await expect(end).toHaveAttribute("aria-valuenow", "0");

    const gaps = await chart.evaluate((figure) => {
      const edge = figure
        .querySelector(".bx--viz-chart__drawing")
        .getBoundingClientRect();
      const box = document.activeElement.getBoundingClientRect();
      const axis = [...figure.querySelectorAll(".bx--viz-axis__line")]
        .at(-1)
        .getBoundingClientRect();
      return {
        isIn: box.right <= edge.right + 1 && box.left >= edge.left - 1,
        offAxis: Math.abs((box.left + box.right) / 2 - axis.left),
        offEnd: Math.abs((box.top + box.bottom) / 2 - axis.bottom),
      };
    });
    // Half of its width, since it stays in the plot.
    expect(gaps.offAxis).toBeLessThan(7);
    expect(gaps.offEnd).toBeLessThan(2);
    expect(gaps.isIn).toBe(true);
  });
});
