import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("MenuButton a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/menu-button.html");
    await expect(page.getByRole("button", { name: "Actions" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Actions" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Cut" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
