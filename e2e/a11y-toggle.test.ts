import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Toggle a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/toggle.html");
    await expect(page.getByTestId("toggle-notifications")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("toggle-notifications").locator("label").click();
    await expect(
      page.getByRole("switch", { name: "Enable notifications" }),
    ).toBeChecked();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
