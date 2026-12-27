import { expect, test } from "./helpers/host";
import { setDirection, setTheme } from "./helpers/page";
import { parity } from "./helpers/parity";

test.describe("DurationInput a11y", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/duration-input.html");
    await expect(page.getByTestId("duration-default")).toBeVisible();
  });

  test("has no detectable accessibility violations in each theme and direction", async ({
    page,
  }) => {
    for (const theme of ["white", "g100"] as const) {
      for (const dir of ["ltr", "rtl"] as const) {
        await setTheme(page, theme);
        await setDirection(page, dir);
        await parity(page).toHold("axe", { include: "#app" });
      }
    }
  });
});
