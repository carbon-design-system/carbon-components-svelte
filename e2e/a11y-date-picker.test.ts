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

  test("has no violations while reading back a typed date", async ({
    page,
  }) => {
    await page.goto("/date-picker.html");
    const input = page.getByLabel("Arrival date");
    await input.fill("04/11/2026");
    await input.press("Tab");
    await expect(
      page.getByTestId("date-picker-readback").locator("[id^=readback-]"),
    ).toBeVisible();

    const results = await new AxeBuilder({ page })
      .include("[data-testid=date-picker-readback]")
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
