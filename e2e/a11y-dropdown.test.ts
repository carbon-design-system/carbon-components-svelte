import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Dropdown a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/dropdown.html");
    await expect(page.getByTestId("dropdown-contact")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("combobox", { name: "Contact" }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByRole("option", { name: "Slack" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
