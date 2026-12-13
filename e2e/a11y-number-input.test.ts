import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NumberInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/number-input.html");
    await expect(page.getByTestId("number-input-quantity")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page
      .getByRole("button", { name: "Increment number" })
      .first()
      .click();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
