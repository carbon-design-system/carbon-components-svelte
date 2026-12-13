import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Breadcrumb a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/breadcrumb.html");
    await expect(page.getByTestId("breadcrumb")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
