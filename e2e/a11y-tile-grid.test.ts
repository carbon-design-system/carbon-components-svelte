import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TileGrid a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tile-grid.html");
    await expect(page.getByTestId("tile-grid")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
