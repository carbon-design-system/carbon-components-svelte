import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("RangeSlider a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/range-slider.html");
    await expect(page.getByTestId("range-slider")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("slider", { name: "Lower bound" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("value-display")).toHaveText("21");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
