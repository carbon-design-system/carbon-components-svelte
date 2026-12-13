import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("UIShell a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/uishell.html");
    await expect(page.getByTestId("main-paragraph")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Profile" }).click();
    await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("menuitem", { name: "Submenu" }).click();
    await expect(
      page.getByRole("menuitem", { name: "Sub link one" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
