import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz heatmap heads", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-heatmap-heads.html");
    await expect(page.getByTestId("people")).toBeVisible();
  });

  testAxeInThemes();

  test("columns are as wide as their heads need, and even", async ({
    page,
  }) => {
    const { overflow, widths } = await page
      .getByTestId("people")
      .evaluate((node) => {
        const scroll = node.querySelector(
          ".bx--viz-heatmap__scroll",
        ) as Element;
        return {
          overflow: scroll.scrollWidth - scroll.clientWidth,
          widths: [...node.querySelectorAll("thead th")]
            .slice(1)
            .map((head) => head.getBoundingClientRect().width),
        };
      });
    // Eight names as text would take twice the box.
    expect(overflow).toBe(0);
    expect(widths).toHaveLength(8);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
  });
});
