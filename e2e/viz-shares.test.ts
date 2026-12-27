import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz shares and ranks", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-shares.html");
    await expect(page.getByTestId("ranks")).toBeAttached();
  });

  testAxeInThemes();

  test("the parts leave the rest of the whole empty", async ({ page }) => {
    const { filled, whole } = await page
      .getByTestId("disk")
      .evaluate((node) => {
        const width = (selector: string) =>
          [...node.querySelectorAll(selector)].map(
            (part) => part.getBoundingClientRect().width,
          );
        return {
          filled: width(".bx--viz-stacked-bar__segment").reduce(
            (sum, part) => sum + part,
            0,
          ),
          whole: width(".bx--viz-stacked-bar__track")[0],
        };
      });
    expect(filled / whole).toBeCloseTo((318 + 74) / 512, 1);
  });

  test("the part that's left has an edge in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    for (const part of ["track", "swatch--rest"])
      await expect(
        page
          .getByTestId("disk")
          .locator(`.bx--viz-stacked-bar__${part}`)
          .first(),
      ).toHaveCSS("outline-style", "solid");
  });
});
