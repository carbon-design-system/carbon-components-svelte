import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Popover a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/popover.html");
    await expect(page.getByTestId("open-popover")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("open-popover").click();
    await expect(page.getByTestId("popover-content")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
