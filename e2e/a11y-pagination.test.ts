import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Pagination a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/pagination.html");
    await expect(page.getByTestId("pagination")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
