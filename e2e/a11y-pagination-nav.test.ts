import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("PaginationNav a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/pagination-nav.html");
    await expect(page.getByTestId("pagination-nav")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.locator('button[data-page="3"]').click();
    await expect(page.locator('button[data-page="3"]')).toHaveAttribute(
      "aria-current",
      "page",
    );

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
