import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

test.describe("viz marks", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-marks.html");
    await expect(
      page.getByRole("slider", { name: "Latency against CPU" }),
    ).toBeAttached();
  });

  testAxeInThemes();

  test("thresholds are drawn in the text color in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const { lines, text } = await page.evaluate(() => {
      const color = (part: string, name: "stroke" | "fill") =>
        [...document.querySelectorAll(`.bx--viz-${part}`)].map(
          (element) => getComputedStyle(element)[name],
        );
      return {
        lines: color("threshold__line", "stroke"),
        text: color("axis__label", "fill")[0],
      };
    });
    expect(lines.length).toBeGreaterThan(3);
    expect([...new Set(lines)]).toEqual([text]);
  });

  test("a canvas paints the colors of the elements, in the theme of the moment", async ({
    page,
  }) => {
    // Both charts draw the same series, one as elements.
    const missing = () =>
      page.getByTestId("painted").evaluate((node) => {
        const canvas = node.querySelector("canvas") as HTMLCanvasElement;
        const { data } = (
          canvas.getContext("2d") as CanvasRenderingContext2D
        ).getImageData(0, 0, canvas.width, canvas.height);
        const solid = new Set<string>();
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 255)
            solid.add(`rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`);
        }
        const points = document.querySelectorAll(
          "[data-testid=scatter] .bx--viz-points__point",
        );
        return [
          ...new Set(
            [...points].map((point) => getComputedStyle(point).stroke),
          ),
        ].filter((stroke) => !solid.has(stroke));
      });
    await expect.poll(missing).toEqual([]);

    await setTheme(page, "g100");
    await expect.poll(missing).toEqual([]);
  });

  test("a long threshold label stays inside a narrow chart", async ({
    page,
  }) => {
    const over = await page.getByTestId("narrow").evaluate((node) => {
      const box = (selector: string) =>
        (node.querySelector(selector) as Element).getBoundingClientRect();
      return (
        box(".bx--viz-threshold__label").right -
        box(".bx--viz-chart__svg").right
      );
    });
    expect(over).toBeLessThanOrEqual(0);
  });
});
