import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TextInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/text-input.html");
    await expect(page.getByTestId("text-input-username")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
