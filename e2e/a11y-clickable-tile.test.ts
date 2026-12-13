import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ClickableTile a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/clickable-tile.html");
    await expect(page.getByTestId("clickable-tile")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("clickable-tile").click();
    await expect(page.getByTestId("clicked-state")).toHaveText("true");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
