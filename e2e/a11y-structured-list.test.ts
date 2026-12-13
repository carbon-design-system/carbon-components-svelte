import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("StructuredList a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/structured-list.html");
    await expect(page.getByTestId("structured-list")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByText("Row A").click();
    await expect(page.getByTestId("selected-value")).toHaveText("a");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
