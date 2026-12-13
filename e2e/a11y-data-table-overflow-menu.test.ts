import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DataTable OverflowMenu a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/data-table-overflow-menu.html");
    await expect(page.getByTestId("data-table-overflow")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Options" }).first().click();
    await expect(
      page.getByRole("menuitem", { name: "Edit" }).first(),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
