import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz donut, heatmap and histogram", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-parts-grid.html");
    await expect(
      page.getByRole("table", { name: "Requests by day and time" }),
    ).toBeVisible();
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

  test("a table wider than its box scrolls in it, and with the keyboard", async ({
    page,
  }) => {
    const region = page.getByRole("region", { name: "Errors by hour" });
    await region.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => region.evaluate((node) => node.scrollLeft))
      .toBeGreaterThan(0);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });

  test("the drawn size of a grid follows what it holds", async ({ page }) => {
    const cut = await page
      .getByTestId("heatmap")
      .evaluate((node) =>
        [...node.querySelectorAll("th, td")]
          .filter((cell) => cell.scrollWidth > cell.clientWidth)
          .map((cell) => cell.textContent?.trim()),
      );
    expect(cut).toEqual([]);
  });
});
