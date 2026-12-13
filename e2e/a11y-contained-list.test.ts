import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ContainedList a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/contained-list.html");
    await expect(page.getByTestId("contained-list")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByText("Item 1").click();
    await expect(page.getByTestId("clicked-item")).toHaveText("1");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
