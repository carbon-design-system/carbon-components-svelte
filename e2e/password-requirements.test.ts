import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("PasswordRequirements", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/password-requirements.html?value=harbor7");
    await expect(page.getByRole("list")).toBeVisible();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(
      page.getByText("Use at least 12 characters and a symbol."),
    ).toBeVisible();
  });

  testAxeInThemes();

  test("the error of the field names what is missing, and goes away", async ({
    page,
  }) => {
    const field = page.getByLabel("Password", { exact: true });
    await expect(field).toHaveAccessibleDescription(/A number ?, met/);
    await field.fill("harbor-lights-7");
    await expect(page.getByText(/^Use /)).toHaveCount(0);
    await expect(
      page.locator(".bx--password-requirements__item--met"),
    ).toHaveCount(3);
  });
});
