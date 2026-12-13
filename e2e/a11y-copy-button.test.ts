import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("CopyButton a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/copy-button.html");
    await expect(page.getByTestId("copy-button")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Copy to clipboard" }).click();
    await expect(page.getByTestId("copied-value")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
