import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Select a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/select.html");
    await expect(page.getByTestId("select-country")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
