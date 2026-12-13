import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("SelectableTile a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/selectable-tile.html");
    await expect(page.getByTestId("selectable-tile-group")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("selectable-tile-x").click();
    await expect(page.getByTestId("selected-values")).toHaveText("x");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
