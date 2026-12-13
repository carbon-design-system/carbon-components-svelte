import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("RadioButtonGroup a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/radio-button-group.html");
    await expect(page.getByTestId("radio-group-choice")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page
      .getByTestId("radio-group-choice")
      .getByRole("radio", { name: "Option Two" })
      .click({
        force: true,
      });
    await expect(page.getByTestId("selected-value")).toHaveText(
      "Selected: two",
    );

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
