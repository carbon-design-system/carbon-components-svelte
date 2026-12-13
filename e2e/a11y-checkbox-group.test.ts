import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("CheckboxGroup a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/checkbox-group.html");
    await expect(page.getByTestId("checkbox-group-options")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("checkbox", { name: "Option A" }).click({
      force: true,
    });
    await expect(page.getByTestId("selected-values")).toHaveText("Selected: a");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
