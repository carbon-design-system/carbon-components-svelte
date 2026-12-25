import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz marks", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-marks.html");
    await expect(
      page.getByRole("slider", { name: "Latency against CPU" }),
    ).toBeAttached();
  });

  for (const theme of ["white", "g100"]) {
    test(`have no accessibility violations in ${theme}`, async ({ page }) => {
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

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

    await page.evaluate(() =>
      document.documentElement.setAttribute("theme", "g100"),
    );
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
