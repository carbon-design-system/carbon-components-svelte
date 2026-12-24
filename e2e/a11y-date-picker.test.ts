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

    await parity(page).toHold("axe", {
      include: "[data-testid=date-picker-readback]",
    });
  });

  test("has no violations with the weekday and the other reading", async ({
    page,
  }) => {
    await page.goto("/date-picker-read-back.html");
    const input = page.getByLabel("Start", { exact: true });
    await input.fill("04/11/2027");
    await input.press("Enter");
    await input.press("Escape");
    await expect(
      page.getByRole("button", { name: "Or did you mean Nov 4, 2027?" }),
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
