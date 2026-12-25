import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DatePicker a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/date-picker.html");
    await expect(page.getByTestId("date-picker-meeting")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByTestId("date-picker-meeting").click();
    await expect(
      page.locator(
        ".bx--date-picker__calendar.bx--date-picker__calendar--open",
      ),
    ).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has no violations with a day line and the months open", async ({
    page,
  }) => {
    await page.goto("/date-picker-day-line.html");
    await expect(page.getByText("Two other windows, both")).toHaveCount(3);
    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("button", { name: "December 2026" }).first().click();
    await expect(page.getByRole("group", { name: "2026" })).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
