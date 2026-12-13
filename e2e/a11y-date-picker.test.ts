import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DatePicker a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/date-picker.html");
    await expect(page.getByTestId("date-picker-meeting")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("date-picker-meeting").click();
    await expect(
      page.locator(
        ".bx--date-picker__calendar.bx--date-picker__calendar--open",
      ),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
