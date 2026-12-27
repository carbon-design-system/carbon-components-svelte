import { test } from "./host";
import { setTheme } from "./page";
import { parity } from "./parity";

/** Registers an axe test of the page `beforeEach` opened, for each theme. */
export function testAxeInThemes() {
  for (const theme of ["white", "g100"]) {
    test(`have no accessibility violations in ${theme}`, async ({ page }) => {
      await setTheme(page, theme);

      await parity(page).toHold("axe", { include: "#app" });
    });
  }
}
