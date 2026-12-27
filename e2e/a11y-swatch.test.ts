import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";
import { animationsFinished } from "./helpers/timers";

test.describe("Swatch a11y", () => {
  for (const theme of ["white", "g100"]) {
    test(`has no accessibility violations in ${theme}`, async ({ page }) => {
      await page.goto("/swatch.html");
      await setTheme(page, theme);
      await expect(
        page.getByTestId("palette").locator(".bx--swatch"),
      ).toHaveCount(8);
      // Axe reads colors, which are mid-transition after the theme switch.
      await animationsFinished(page);

      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
