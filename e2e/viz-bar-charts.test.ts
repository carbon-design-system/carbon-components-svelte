import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz bar charts", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-bar-charts.html");
    await expect(
      page.getByRole("slider", { name: "Revenue by quarter. USD millions" }),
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

  test("no value label is cut by the chart or crosses an axis", async ({
    page,
  }) => {
    const { count, cut } = await page.evaluate(() => {
      const labels = [
        ...document.querySelectorAll<SVGTextElement>(".bx--viz-labels__label"),
      ];
      return {
        count: labels.length,
        cut: labels
          .filter((label) => {
            const text = label.getBoundingClientRect();
            const svg = label.ownerSVGElement as SVGSVGElement;
            const box = svg.getBoundingClientRect();
            const axis = svg
              .querySelector(".bx--viz-axis--left .bx--viz-axis__line")
              ?.getBoundingClientRect();
            return (
              text.right > box.right || (axis && text.left < axis.right - 0.5)
            );
          })
          .map((label) => label.textContent?.trim()),
      };
    });
    expect(count).toBeGreaterThan(20);
    expect(cut).toEqual([]);
  });

  test("long category names stay inside a narrow container", async ({
    page,
  }) => {
    const outside = await page.getByTestId("narrow").evaluate((node) => {
      const edge = node.getBoundingClientRect();
      return [...node.querySelectorAll(".bx--viz-axis--left text")]
        .filter((label) => label.getBoundingClientRect().left < edge.left - 0.5)
        .map((label) => label.textContent);
    });
    expect(outside).toEqual([]);
  });
});
