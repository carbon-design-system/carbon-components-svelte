import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Link a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/link.html");
    await expect(page.getByTestId("link-md")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
