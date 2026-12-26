import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz shares and ranks", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-shares.html");
    await expect(page.getByTestId("ranks")).toBeAttached();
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
