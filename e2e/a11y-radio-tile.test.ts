import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("RadioTile a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/radio-tile.html");
    await expect(page.getByTestId("radio-tile-group")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("radio-tile-a").click();
    await expect(page.getByTestId("selected-value")).toHaveText("a");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
