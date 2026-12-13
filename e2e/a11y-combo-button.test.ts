import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ComboButton a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/combo-button.html");
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Additional actions" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Save as" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
