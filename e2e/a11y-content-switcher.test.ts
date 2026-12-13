import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ContentSwitcher a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/content-switcher.html");
    await expect(page.getByTestId("content-switcher")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("tab", { name: "Second" }).click();
    await expect(page.getByTestId("selected-index")).toHaveText("Selected: 1");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
