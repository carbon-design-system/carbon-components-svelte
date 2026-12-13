import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ProgressIndicator a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/progress-indicator.html");
    await expect(page.getByTestId("progress-indicator")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
