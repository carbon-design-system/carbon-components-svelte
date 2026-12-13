import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("PinCodeInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/pin-code-input.html");
    await expect(page.getByTestId("pin-code-input-default")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
