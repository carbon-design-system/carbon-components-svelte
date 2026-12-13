import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tabs overflow a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tabs-overflow.html");
    await expect(page.getByTestId("tabs-overflow")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
